package runtime

import (
	"fmt"
	"os"
	"path/filepath"
	goruntime "runtime"
	"strconv"
	"strings"
)

const (
	// DefaultMemOptLibDir is where the Docker image stages 32-bit and 64-bit
	// KSM/THP preload shared libraries for DST server shards.
	DefaultMemOptLibDir = "/usr/local/lib/walrus"

	// DefaultJemallocConf is used only if an operator explicitly opts into jemalloc.
	DefaultJemallocConf = "narenas:2,dirty_decay_ms:1000,muzzy_decay_ms:0,thp:never,metadata_thp:disabled"
)

func detectBinaryArch(binPath string) string {
	base := strings.ToLower(filepath.Base(binPath))
	dir := strings.ToLower(filepath.Base(filepath.Dir(binPath)))
	if strings.HasSuffix(base, "_x64") || dir == "bin64" {
		return "64"
	}
	return "32"
}

func isEnvDisabled(v string) bool {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case "0", "false", "off", "no":
		return true
	default:
		return false
	}
}

func getEnvSlice(env []string, key string) (string, bool) {
	prefix := key + "="
	for i := len(env) - 1; i >= 0; i-- {
		if strings.HasPrefix(env[i], prefix) {
			return env[i][len(prefix):], true
		}
	}
	return "", false
}

func setEnvSlice(env []string, key, value string) []string {
	prefix := key + "="
	for i := range env {
		if strings.HasPrefix(env[i], prefix) {
			env[i] = prefix + value
			return env
		}
	}
	return append(env, prefix+value)
}

func fileExistsRegular(path string) bool {
	fi, err := os.Stat(path)
	return err == nil && !fi.IsDir()
}

// buildShardMemoryEnv constructs the child process environment for a DST shard binary,
// injecting matching-architecture jemalloc and KSM preload libraries when available
// and falling back to low-fragmentation glibc malloc tuning otherwise.
// It never mutates the parent process environment (so SteamCMD/Walrus are unaffected).
func buildShardMemoryEnv(baseEnv []string, binPath, libDir string) ([]string, string) {
	env := make([]string, len(baseEnv))
	copy(env, baseEnv)

	arch := detectBinaryArch(binPath)
	if v, ok := getEnvSlice(env, "WALRUS_DST_MEMOPT"); ok && isEnvDisabled(v) {
		return env, arch + "-bit, memopt=off"
	}

	if libDir == "" {
		if customDir, ok := getEnvSlice(env, "WALRUS_MEMOPT_LIB_DIR"); ok && strings.TrimSpace(customDir) != "" {
			libDir = strings.TrimSpace(customDir)
		} else {
			libDir = DefaultMemOptLibDir
		}
	}

	// Default to glibc with low-fragmentation tuning: Valve's closed-source 32-bit
	// steamclient.so segfaults inside SteamGameServer_Init when malloc is replaced
	// via LD_PRELOAD=libjemalloc.so.
	allocator := "glibc"
	if v, ok := getEnvSlice(env, "WALRUS_DST_ALLOCATOR"); ok && strings.TrimSpace(v) != "" {
		allocator = strings.ToLower(strings.TrimSpace(v))
	}
	ksmEnabled := true
	if v, ok := getEnvSlice(env, "WALRUS_DST_KSM"); ok && isEnvDisabled(v) {
		ksmEnabled = false
	}

	var preloads []string
	usedJemalloc := false
	usedKSM := false

	if allocator == "jemalloc" {
		jePath := filepath.Join(libDir, "libjemalloc_"+arch+".so")
		if fileExistsRegular(jePath) {
			preloads = append(preloads, jePath)
			usedJemalloc = true
			if _, hasConf := getEnvSlice(env, "MALLOC_CONF"); !hasConf {
				conf := DefaultJemallocConf
				if customConf, ok := getEnvSlice(env, "WALRUS_DST_MALLOC_CONF"); ok && strings.TrimSpace(customConf) != "" {
					conf = strings.TrimSpace(customConf)
				}
				env = setEnvSlice(env, "MALLOC_CONF", conf)
			}
		}
	}

	if !usedJemalloc {
		// Low-fragmentation glibc tuning: cap arena proliferation and pin mmap/trim/top-pad
		// thresholds to 64 KiB so large startup/save allocations use independent mmap() blocks
		// and return to the OS immediately on free() instead of pinning brk() [heap].
		if _, ok := getEnvSlice(env, "MALLOC_ARENA_MAX"); !ok {
			env = setEnvSlice(env, "MALLOC_ARENA_MAX", "2")
		}
		if _, ok := getEnvSlice(env, "MALLOC_MMAP_THRESHOLD_"); !ok {
			env = setEnvSlice(env, "MALLOC_MMAP_THRESHOLD_", "65536")
		}
		if _, ok := getEnvSlice(env, "MALLOC_TRIM_THRESHOLD_"); !ok {
			env = setEnvSlice(env, "MALLOC_TRIM_THRESHOLD_", "65536")
		}
		if _, ok := getEnvSlice(env, "MALLOC_TOP_PAD_"); !ok {
			env = setEnvSlice(env, "MALLOC_TOP_PAD_", "65536")
		}
	}

	if ksmEnabled {
		ksmPath := filepath.Join(libDir, "libwalrus_memopt_"+arch+".so")
		if fileExistsRegular(ksmPath) {
			preloads = append(preloads, ksmPath)
			usedKSM = true
		}
	}

	if len(preloads) > 0 {
		existing, _ := getEnvSlice(env, "LD_PRELOAD")
		existing = strings.TrimSpace(existing)
		merged := make([]string, 0, len(preloads)+1)
		seen := make(map[string]struct{}, len(preloads)+1)
		for _, p := range preloads {
			if _, dup := seen[p]; !dup {
				seen[p] = struct{}{}
				merged = append(merged, p)
			}
		}
		if existing != "" {
			for _, part := range strings.FieldsFunc(existing, func(r rune) bool { return r == ':' || r == ' ' || r == '\t' }) {
				if part == "" {
					continue
				}
				if _, dup := seen[part]; !dup {
					seen[part] = struct{}{}
					merged = append(merged, part)
				}
			}
		}
		env = setEnvSlice(env, "LD_PRELOAD", strings.Join(merged, ":"))
	}

	mode := "glibc-tuned"
	if usedJemalloc {
		mode = "jemalloc"
	}
	if usedKSM {
		mode += "+KSM"
	}
	return env, fmt.Sprintf("%s-bit, %s", arch, mode)
}

// parseSmapsRollupPSSKB extracts the Pss (Proportional Set Size) in KiB from
// Linux /proc/<pid>/smaps_rollup content.
func parseSmapsRollupPSSKB(content string) (int64, bool) {
	for _, line := range strings.Split(content, "\n") {
		if !strings.HasPrefix(line, "Pss:") {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		kb, err := strconv.ParseInt(fields[1], 10, 64)
		if err != nil || kb < 0 {
			return 0, false
		}
		return kb, true
	}
	return 0, false
}

// readProcessPSSMB returns a Linux process's Proportional Set Size in MiB so KSM-merged
// and shared pages are apportioned accurately instead of double-counted across shards.
func readProcessPSSMB(pid int) (float64, bool) {
	if goruntime.GOOS != "linux" || pid <= 0 {
		return 0, false
	}
	data, err := os.ReadFile(fmt.Sprintf("/proc/%d/smaps_rollup", pid))
	if err != nil {
		return 0, false
	}
	kb, ok := parseSmapsRollupPSSKB(string(data))
	if !ok {
		return 0, false
	}
	return round1(float64(kb) / 1024), true
}
