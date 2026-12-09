package updater

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"os/exec"
	goruntime "runtime"
	"strconv"
	"strings"
	"time"
)

const (
	ksmDirPath       = "/sys/kernel/mm/ksm"
	procSwapsPath    = "/proc/swaps"
	procMemInfoPath  = "/proc/meminfo"
	procSysVMDirPath = "/proc/sys/vm"
)

// HostMemOptStatus summarizes host kernel KSM and zram availability and state.
type HostMemOptStatus struct {
	KSMSupported bool
	KSMActive    bool
	KSMSharingMB int64
	ZramActive   bool
}

func (st HostMemOptStatus) needsWork() bool {
	if st.KSMSupported && !st.KSMActive {
		return true
	}
	return !st.ZramActive
}

// InspectHostMemOpt reads host KSM sysfs and /proc/swaps without requiring elevated privileges.
func InspectHostMemOpt() HostMemOptStatus {
	if goruntime.GOOS != "linux" {
		return HostMemOptStatus{}
	}
	var st HostMemOptStatus
	if rawRun, err := os.ReadFile(ksmDirPath + "/run"); err == nil {
		st.KSMSupported = true
		st.KSMActive = strings.TrimSpace(string(rawRun)) == "1"
		if rawSharing, err := os.ReadFile(ksmDirPath + "/pages_sharing"); err == nil {
			if pages, err := strconv.ParseInt(strings.TrimSpace(string(rawSharing)), 10, 64); err == nil && pages > 0 {
				st.KSMSharingMB = (pages * int64(os.Getpagesize())) / (1024 * 1024)
			}
		}
	}
	if rawSwaps, err := os.ReadFile(procSwapsPath); err == nil {
		st.ZramActive = parseProcSwapsHasZram(string(rawSwaps))
	}
	return st
}

func parseProcSwapsHasZram(content string) bool {
	for i, line := range strings.Split(content, "\n") {
		if i == 0 {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) > 0 && strings.HasPrefix(fields[0], "/dev/zram") {
			return true
		}
	}
	return false
}

func computeZramBytesFromMemInfo(content string) int64 {
	var totalKB int64
	for _, line := range strings.Split(content, "\n") {
		if !strings.HasPrefix(line, "MemTotal:") {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) >= 2 {
			totalKB, _ = strconv.ParseInt(fields[1], 10, 64)
		}
		break
	}
	sizeMB := totalKB / 1024 / 2
	if sizeMB < 512 {
		sizeMB = 512
	}
	if sizeMB > 8192 {
		sizeMB = 8192
	}
	return sizeMB * 1024 * 1024
}

// ApplyHostMemOptDirect applies Linux KSM and ZSTD zram optimization directly on the host.
// It is invoked either natively (when Walrus runs as root on Linux) or inside the short-lived
// privileged --host-memopt-helper container spawned via Docker Socket.
func ApplyHostMemOptDirect(ctx context.Context) error {
	if goruntime.GOOS != "linux" {
		return nil
	}

	var errs []string
	ksmApplied := false
	zramApplied := false

	// 1. Enable KSM (Kernel Samepage Merging) so identical Master/Caves pages deduplicate.
	if _, err := os.Stat(ksmDirPath + "/run"); err == nil {
		if err := writeSysfs(ksmDirPath+"/pages_to_scan", "2000"); err != nil {
			errs = append(errs, "ksm pages_to_scan: "+err.Error())
		} else {
			_ = writeSysfs(ksmDirPath+"/sleep_millisecs", "20")
			if _, statErr := os.Stat(ksmDirPath + "/merge_across_nodes"); statErr == nil {
				_ = writeSysfs(ksmDirPath+"/merge_across_nodes", "1")
			}
			if err := writeSysfs(ksmDirPath+"/run", "1"); err != nil {
				errs = append(errs, "ksm run: "+err.Error())
			} else {
				ksmApplied = true
			}
		}
	}

	// 2. Enable ZSTD/LZ4 zram compressed swap at priority 100 (above disk swap).
	swapsRaw, _ := os.ReadFile(procSwapsPath)
	if !parseProcSwapsHasZram(string(swapsRaw)) {
		memInfoRaw, _ := os.ReadFile(procMemInfoPath)
		zramBytes := computeZramBytesFromMemInfo(string(memInfoRaw))
		if err := enableZram(ctx, zramBytes); err != nil {
			errs = append(errs, "zram: "+err.Error())
		} else {
			zramApplied = true
		}
	} else {
		zramApplied = true
	}

	// 3. Tune VM paging parameters for zram (best effort, runtime only; leaves host /etc untouched).
	if zramApplied {
		_ = writeSysfs(procSysVMDirPath+"/swappiness", "60")
		_ = writeSysfs(procSysVMDirPath+"/page-cluster", "0")
		if _, err := os.Stat(procSysVMDirPath + "/watermark_boost_factor"); err == nil {
			_ = writeSysfs(procSysVMDirPath+"/watermark_boost_factor", "0")
		}
	}

	slog.Info("host memory optimization helper finished",
		"ksm_enabled", ksmApplied,
		"zram_enabled", zramApplied,
		"warnings", strings.Join(errs, "; "),
	)
	if !ksmApplied && !zramApplied && len(errs) > 0 {
		return fmt.Errorf("%s", strings.Join(errs, "; "))
	}
	return nil
}

func writeSysfs(path, value string) error {
	return os.WriteFile(path, []byte(value+"\n"), 0o644)
}

func enableZram(ctx context.Context, zramBytes int64) error {
	script := fmt.Sprintf(`set -eu
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${PATH:-}"
modprobe zram num_devices=1
if grep -q '^/dev/zram' /proc/swaps 2>/dev/null; then
  exit 0
fi
if [ ! -b /dev/zram0 ] && [ -e /sys/class/zram-control/hot_add ]; then
  cat /sys/class/zram-control/hot_add >/dev/null
fi
echo 1 > /sys/block/zram0/reset
if grep -qw zstd /sys/block/zram0/comp_algorithm 2>/dev/null; then
  echo zstd > /sys/block/zram0/comp_algorithm
elif grep -qw lz4 /sys/block/zram0/comp_algorithm 2>/dev/null; then
  echo lz4 > /sys/block/zram0/comp_algorithm
fi
echo %d > /sys/block/zram0/disksize
mkswap /dev/zram0 >/dev/null
swapon -p 100 /dev/zram0
`, zramBytes)

	var cmd *exec.Cmd
	if IsInDocker() {
		// Inside the privileged PidMode=host helper container, enter the host mount namespace
		// so host modprobe, /lib/modules, and /dev/zram0 are used cleanly.
		cmd = exec.CommandContext(ctx, "nsenter", "-t", "1", "-m", "--", "/bin/sh", "-c", script)
	} else {
		cmd = exec.CommandContext(ctx, "/bin/sh", "-c", script)
	}
	out, err := cmd.CombinedOutput()
	if err != nil {
		msg := strings.TrimSpace(string(out))
		if msg != "" {
			return fmt.Errorf("%v: %s", err, msg)
		}
		return err
	}
	return nil
}

// EnsureHostMemOpt automatically enables Linux host KSM and zram on startup when needed.
// Inside Docker (with /var/run/docker.sock mounted), it runs a short-lived self-removing
// helper container using Walrus's own image so users never have to run host scripts manually.
func (s *Service) EnsureHostMemOpt(ctx context.Context) {
	if s.runtimeMode != "linux" {
		return
	}
	s.ensureHostMemOptWith(ctx, InspectHostMemOpt, ApplyHostMemOptDirect)
}

func (s *Service) ensureHostMemOptWith(
	ctx context.Context,
	inspectFn func() HostMemOptStatus,
	directApplyFn func(context.Context) error,
) {
	before := inspectFn()
	if !before.needsWork() {
		slog.Info("host memory optimization already active",
			"ksm_supported", before.KSMSupported,
			"ksm_active", before.KSMActive,
			"zram_active", before.ZramActive,
		)
		return
	}

	probeCtx, cancelProbe := context.WithTimeout(ctx, 3*time.Second)
	capInfo, _ := s.probeDocker(probeCtx)
	cancelProbe()

	if !capInfo.InDocker {
		if err := directApplyFn(ctx); err != nil {
			slog.Info("host KSM/zram auto-optimization skipped (requires root)", "detail", err.Error())
		}
		return
	}

	if !capInfo.CanSelfUpgrade || capInfo.ContainerID == "" {
		// Container lacks Docker socket; attempt direct write in case container itself is privileged.
		if err := directApplyFn(ctx); err != nil {
			slog.Info("host KSM/zram auto-optimization skipped (Docker socket not mounted)", "reason", capInfo.UnavailableReason)
		}
		return
	}

	if err := s.runHostMemOptDockerHelper(ctx, capInfo.ContainerID); err != nil {
		slog.Warn("host KSM/zram Docker helper failed", "err", err)
		return
	}

	after := inspectFn()
	slog.Info("host memory optimization completed automatically",
		"ksm_active", after.KSMActive,
		"zram_active", after.ZramActive,
	)
}

func (s *Service) runHostMemOptDockerHelper(ctx context.Context, selfID string) error {
	inspCtx, cancelInsp := context.WithTimeout(ctx, 10*time.Second)
	defer cancelInsp()
	self, err := s.dockerClient.InspectContainer(inspCtx, selfID)
	if err != nil {
		return fmt.Errorf("inspect self container: %w", err)
	}

	helperImage := self.Image
	if helperImage == "" && self.Config != nil {
		helperImage = self.Config.Image
	}
	if helperImage == "" {
		return fmt.Errorf("cannot resolve helper image from container %s", selfID)
	}

	helperName := fmt.Sprintf("walrus-memopt-%d", time.Now().UnixNano())
	helperPayload := map[string]any{
		"Image":      helperImage,
		"Entrypoint": []string{"/usr/local/bin/walrus"},
		"Cmd":        []string{"--host-memopt-helper"},
		"HostConfig": map[string]any{
			"Privileged": true,
			"PidMode":    "host",
			"AutoRemove": false,
		},
	}

	createCtx, cancelCreate := context.WithTimeout(ctx, 15*time.Second)
	defer cancelCreate()
	helperID, err := s.dockerClient.CreateContainer(createCtx, helperName, helperPayload)
	if err != nil {
		return fmt.Errorf("create host memopt helper: %w", err)
	}
	defer func() {
		rmCtx, cancelRm := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancelRm()
		_ = s.dockerClient.RemoveContainer(rmCtx, helperID, true)
	}()

	startCtx, cancelStart := context.WithTimeout(ctx, 15*time.Second)
	defer cancelStart()
	if err := s.dockerClient.StartContainer(startCtx, helperID); err != nil {
		return fmt.Errorf("start host memopt helper: %w", err)
	}

	waitCtx, cancelWait := context.WithTimeout(ctx, 20*time.Second)
	defer cancelWait()
	code, err := s.dockerClient.WaitContainer(waitCtx, helperID)
	if err != nil {
		return fmt.Errorf("wait host memopt helper: %w", err)
	}
	if code != 0 {
		return fmt.Errorf("host memopt helper exited with status %d", code)
	}
	return nil
}
