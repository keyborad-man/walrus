package runtime

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"time"
)

func TestBuildShardArgsSkipsBuiltinModUpdates(t *testing.T) {
	d := NewLinuxDriver("/data", "/data/dst-server", nil)
	got := d.buildShardArgs("cluster_1", "Master")
	want := []string{
		"-console",
		"-persistent_storage_root", "/data",
		"-conf_dir", "clusters",
		"-cluster", "cluster_1",
		"-shard", "Master",
		"-skip_update_server_mods",
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("buildShardArgs mismatch:\ngot:  %v\nwant: %v", got, want)
	}
}

func TestPrepareHookFailureAndCancellation(t *testing.T) {
	tmp := t.TempDir()
	dstDir := filepath.Join(tmp, "dst-server")
	binDir := filepath.Join(dstDir, "bin64")
	if err := os.MkdirAll(binDir, 0o755); err != nil {
		t.Fatalf("mkdir bin64: %v", err)
	}
	fakeBin := filepath.Join(binDir, "dontstarve_dedicated_server_nullrenderer_x64")
	if err := os.WriteFile(fakeBin, []byte("fake"), 0o755); err != nil {
		t.Fatalf("write fake binary: %v", err)
	}

	d := NewLinuxDriver(tmp, dstDir, nil)

	// 1. Failing Prepare must abort launch and mark shard crashed without running the binary.
	err := d.StartShard(context.Background(), "c1", "master", StartOptions{
		Arch: "64",
		Prepare: func(ctx context.Context, logFn func(level, msg string)) error {
			logFn("system", "[walrus] downloading missing mod...")
			return errors.New("workshop 1909182187 failed")
		},
	})
	if err != nil {
		t.Fatalf("StartShard with Prepare should return immediately, got %v", err)
	}

	deadline := time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		st := d.GetShardStatus("c1", "master")
		if st.State == StateCrashed {
			if !strings.Contains(st.LastError, "1909182187") {
				t.Fatalf("expected LastError to mention failed mod, got %q", st.LastError)
			}
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if st := d.GetShardStatus("c1", "master"); st.State != StateCrashed {
		t.Fatalf("expected StateCrashed after failed Prepare, got %+v", st)
	} else {
		if st.LastCrashAt == nil || time.Since(*st.LastCrashAt) > time.Minute {
			t.Fatalf("expected LastCrashAt to record the crash, got %v", st.LastCrashAt)
		}
		if st.AutoRestartPending {
			t.Fatalf("a failed Prepare must not report a pending auto-restart")
		}
	}

	// 2. Stopping while Prepare is in flight must cancel Prepare context and transition cleanly to stopped.
	started := make(chan struct{})
	cancelled := make(chan struct{})
	err = d.StartShard(context.Background(), "c2", "master", StartOptions{
		Arch: "64",
		Prepare: func(ctx context.Context, logFn func(level, msg string)) error {
			close(started)
			<-ctx.Done()
			close(cancelled)
			return ctx.Err()
		},
	})
	if err != nil {
		t.Fatalf("StartShard c2: %v", err)
	}
	<-started
	if err := d.StopShard(context.Background(), "c2", "master"); err != nil {
		t.Fatalf("StopShard during Prepare: %v", err)
	}
	select {
	case <-cancelled:
	case <-time.After(2 * time.Second):
		t.Fatal("expected Prepare context to be cancelled on StopShard")
	}
	if st := d.GetShardStatus("c2", "master"); st.State != StateStopped {
		t.Fatalf("expected StateStopped after cancelling Prepare, got %+v", st)
	}
}

func TestFatalStartupErrorDetection(t *testing.T) {
	d := NewLinuxDriver(t.TempDir(), t.TempDir(), nil)

	mp := &managedProc{
		clusterID: "test01",
		shard:     "master",
		state:     StateStarting,
		doneCh:    make(chan struct{}),
	}
	// Close doneCh so terminateHungProc exits immediately without attempting to signal a nil Process.
	close(mp.doneCh)

	d.checkFatalStartupLine(mp, `[00:00:07]: DoLuaFile Error: #[string "scripts/map/level.lua"]:92: Must specify the task set for a level!`)
	if mp.fatalError != "" {
		t.Fatalf("expected fatalError to stay empty before worldgen failure marker, got %q", mp.fatalError)
	}

	d.checkFatalStartupLine(mp, `[00:00:07]: WorldSim::SimThread::Main() ERROR`)
	if !strings.Contains(mp.fatalError, "world generation failed") {
		t.Fatalf("expected fatalError to mention world generation failed, got %q", mp.fatalError)
	}
	if !strings.Contains(mp.fatalError, "Must specify the task set for a level!") {
		t.Fatalf("expected fatalError to include Lua detail, got %q", mp.fatalError)
	}

	// Running shards must not be terminated by startup error checks.
	running := &managedProc{
		clusterID: "test01",
		shard:     "master",
		state:     StateRunning,
		doneCh:    make(chan struct{}),
	}
	close(running.doneCh)
	d.checkFatalStartupLine(running, `[00:00:07]: Worldgen had an error, displaying...`)
	if running.fatalError != "" {
		t.Fatalf("expected running shard to ignore startup error marker, got %q", running.fatalError)
	}
}

func TestBinaryPathDefaultsTo32BitWithFallback(t *testing.T) {
	// Both 32-bit and 64-bit installed: "" and "32" pick bin/, "64" picks bin64/.
	dstBoth := filepath.Join(t.TempDir(), "dst-server")
	bin32 := filepath.Join(dstBoth, "bin", "dontstarve_dedicated_server_nullrenderer")
	bin64 := filepath.Join(dstBoth, "bin64", "dontstarve_dedicated_server_nullrenderer_x64")
	for _, p := range []string{bin32, bin64} {
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatalf("mkdir %s: %v", p, err)
		}
		if err := os.WriteFile(p, []byte("fake"), 0o755); err != nil {
			t.Fatalf("write %s: %v", p, err)
		}
	}

	d := NewLinuxDriver(t.TempDir(), dstBoth, nil)
	for _, arch := range []string{"", "32"} {
		_, got, err := d.binaryPath(arch)
		if err != nil || got != bin32 {
			t.Fatalf("binaryPath(%q) = (%q, %v), want %q", arch, got, err, bin32)
		}
	}
	_, got64, err := d.binaryPath("64")
	if err != nil || got64 != bin64 {
		t.Fatalf("binaryPath(\"64\") = (%q, %v), want %q", got64, err, bin64)
	}

	// Only 64-bit installed: "32" / "" falls back to bin64/.
	dstOnly64 := filepath.Join(t.TempDir(), "dst-server")
	only64 := filepath.Join(dstOnly64, "bin64", "dontstarve_dedicated_server_nullrenderer_x64")
	if err := os.MkdirAll(filepath.Dir(only64), 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	if err := os.WriteFile(only64, []byte("fake"), 0o755); err != nil {
		t.Fatalf("write: %v", err)
	}
	dOnly64 := NewLinuxDriver(t.TempDir(), dstOnly64, nil)
	_, gotFallback64, err := dOnly64.binaryPath("32")
	if err != nil || gotFallback64 != only64 {
		t.Fatalf("expected fallback to 64-bit when 32-bit missing, got (%q, %v)", gotFallback64, err)
	}

	// Only 32-bit installed: "64" falls back to bin/.
	dstOnly32 := filepath.Join(t.TempDir(), "dst-server")
	only32 := filepath.Join(dstOnly32, "bin", "dontstarve_dedicated_server_nullrenderer")
	if err := os.MkdirAll(filepath.Dir(only32), 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	if err := os.WriteFile(only32, []byte("fake"), 0o755); err != nil {
		t.Fatalf("write: %v", err)
	}
	dOnly32 := NewLinuxDriver(t.TempDir(), dstOnly32, nil)
	_, gotFallback32, err := dOnly32.binaryPath("64")
	if err != nil || gotFallback32 != only32 {
		t.Fatalf("expected fallback to 32-bit when 64-bit missing, got (%q, %v)", gotFallback32, err)
	}
}

func TestPrepareReturningContextCanceledStopsCleanly(t *testing.T) {
	tmp := t.TempDir()
	dstDir := filepath.Join(tmp, "dst-server")
	binPath := filepath.Join(dstDir, "bin", "dontstarve_dedicated_server_nullrenderer")
	if err := os.MkdirAll(filepath.Dir(binPath), 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	if err := os.WriteFile(binPath, []byte("fake"), 0o755); err != nil {
		t.Fatalf("write: %v", err)
	}

	d := NewLinuxDriver(tmp, dstDir, nil)
	crashEvents := 0
	d.SetEventHook(func(event, _, _, _ string) {
		if event == "server.crash" {
			crashEvents++
		}
	})

	if err := d.StartShard(context.Background(), "c1", "caves", StartOptions{
		Arch: "32",
		Prepare: func(ctx context.Context, logFn func(level, msg string)) error {
			return context.Canceled
		},
	}); err != nil {
		t.Fatalf("StartShard: %v", err)
	}

	deadline := time.Now().Add(2 * time.Second)
	for time.Now().Before(deadline) {
		if st := d.GetShardStatus("c1", "caves"); st.State == StateStopped {
			break
		}
		time.Sleep(15 * time.Millisecond)
	}
	if st := d.GetShardStatus("c1", "caves"); st.State != StateStopped {
		t.Fatalf("expected StateStopped on context.Canceled, got %+v", st)
	}
	if crashEvents != 0 {
		t.Fatalf("expected no server.crash event on context.Canceled, got %d", crashEvents)
	}
}
