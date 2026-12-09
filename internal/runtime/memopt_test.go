package runtime

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestBuildShardMemoryEnv(t *testing.T) {
	libDir := t.TempDir()
	for _, name := range []string{
		"libjemalloc_32.so",
		"libjemalloc_64.so",
		"libwalrus_memopt_32.so",
		"libwalrus_memopt_64.so",
	} {
		if err := os.WriteFile(filepath.Join(libDir, name), []byte("elf"), 0o644); err != nil {
			t.Fatalf("write %s: %v", name, err)
		}
	}

	// 1. 32-bit binary defaults to glibc low-fragmentation tuning + 32-bit KSM preload (no jemalloc).
	env32, summary32 := buildShardMemoryEnv([]string{"PATH=/usr/bin"}, "/data/dst-server/bin/dontstarve_dedicated_server_nullrenderer", libDir)
	if summary32 != "32-bit, glibc-tuned+KSM" {
		t.Fatalf("unexpected 32-bit summary: %q", summary32)
	}
	preload32, ok := getEnvSlice(env32, "LD_PRELOAD")
	if !ok {
		t.Fatal("expected LD_PRELOAD to be set for 32-bit KSM helper")
	}
	wantPreload32 := filepath.Join(libDir, "libwalrus_memopt_32.so")
	if preload32 != wantPreload32 {
		t.Fatalf("LD_PRELOAD 32-bit = %q, want %q", preload32, wantPreload32)
	}
	if v, _ := getEnvSlice(env32, "MALLOC_ARENA_MAX"); v != "2" {
		t.Fatalf("expected MALLOC_ARENA_MAX=2, got %q", v)
	}
	if v, _ := getEnvSlice(env32, "MALLOC_MMAP_THRESHOLD_"); v != "65536" {
		t.Fatalf("expected MALLOC_MMAP_THRESHOLD_=65536, got %q", v)
	}
	if v, _ := getEnvSlice(env32, "MALLOC_TOP_PAD_"); v != "65536" {
		t.Fatalf("expected MALLOC_TOP_PAD_=65536, got %q", v)
	}

	// 2. 64-bit binary picks 64-bit KSM library and preserves existing LD_PRELOAD.
	env64, summary64 := buildShardMemoryEnv([]string{"LD_PRELOAD=/custom/foo.so"}, "/data/dst-server/bin64/dontstarve_dedicated_server_nullrenderer_x64", libDir)
	if summary64 != "64-bit, glibc-tuned+KSM" {
		t.Fatalf("unexpected 64-bit summary: %q", summary64)
	}
	preload64, _ := getEnvSlice(env64, "LD_PRELOAD")
	wantPreload64 := filepath.Join(libDir, "libwalrus_memopt_64.so") + ":/custom/foo.so"
	if preload64 != wantPreload64 {
		t.Fatalf("LD_PRELOAD 64-bit = %q, want %q", preload64, wantPreload64)
	}

	// 3. Explicit jemalloc opt-in still works when library exists.
	envJe, summaryJe := buildShardMemoryEnv([]string{"WALRUS_DST_ALLOCATOR=jemalloc"}, "/data/dst-server/bin/dontstarve_dedicated_server_nullrenderer", libDir)
	if summaryJe != "32-bit, jemalloc+KSM" {
		t.Fatalf("unexpected jemalloc summary: %q", summaryJe)
	}
	if conf, _ := getEnvSlice(envJe, "MALLOC_CONF"); conf != DefaultJemallocConf {
		t.Fatalf("MALLOC_CONF = %q, want %q", conf, DefaultJemallocConf)
	}
	if p, _ := getEnvSlice(envJe, "LD_PRELOAD"); !strings.Contains(p, "libjemalloc_32.so") || !strings.Contains(p, "libwalrus_memopt_32.so") {
		t.Fatalf("expected jemalloc + KSM preload, got %q", p)
	}

	// 4. Missing preload directory falls back cleanly to glibc tuning without setting LD_PRELOAD.
	emptyDir := t.TempDir()
	envFallback, summaryFallback := buildShardMemoryEnv([]string{"PATH=/usr/bin"}, "/data/dst-server/bin/dontstarve_dedicated_server_nullrenderer", emptyDir)
	if summaryFallback != "32-bit, glibc-tuned" {
		t.Fatalf("unexpected fallback summary: %q", summaryFallback)
	}
	if _, hasPreload := getEnvSlice(envFallback, "LD_PRELOAD"); hasPreload {
		t.Fatal("expected no LD_PRELOAD when preload directory is empty")
	}
	if v, _ := getEnvSlice(envFallback, "MALLOC_TRIM_THRESHOLD_"); v != "65536" {
		t.Fatalf("expected MALLOC_TRIM_THRESHOLD_=65536, got %q", v)
	}

	// 5. WALRUS_DST_MEMOPT=0 disables all injection.
	envOff, summaryOff := buildShardMemoryEnv([]string{"WALRUS_DST_MEMOPT=0"}, "/data/dst-server/bin/dontstarve_dedicated_server_nullrenderer", libDir)
	if summaryOff != "32-bit, memopt=off" {
		t.Fatalf("unexpected disabled summary: %q", summaryOff)
	}
	if _, hasPreload := getEnvSlice(envOff, "LD_PRELOAD"); hasPreload {
		t.Fatal("expected no LD_PRELOAD when WALRUS_DST_MEMOPT=0")
	}
}

func TestParseSmapsRollupPSSKB(t *testing.T) {
	sample := `08048000-f7f9e000 ---p 00000000 00:00 0                                  [rollup]
Rss:             1554484 kB
Pss:              842100 kB
Pss_Dirty:        810000 kB
Pss_Anon:         830000 kB
Anonymous:       1540416 kB
Swap:                  0 kB
`
	kb, ok := parseSmapsRollupPSSKB(sample)
	if !ok || kb != 842100 {
		t.Fatalf("parseSmapsRollupPSSKB = (%d, %v), want (842100, true)", kb, ok)
	}
	if _, ok := parseSmapsRollupPSSKB("Rss: 1234 kB\n"); ok {
		t.Fatal("expected false when Pss line is absent")
	}
}

func TestParseCavesProbeLine(t *testing.T) {
	if n, ok := ParseCavesProbeLine(`[00:24:49]: __WALRUS_CAVES_PROBE__:0`); !ok || n != 0 {
		t.Fatalf("ParseCavesProbeLine(0) = (%d, %v), want (0, true)", n, ok)
	}
	if n, ok := ParseCavesProbeLine(`__WALRUS_CAVES_PROBE__:3`); !ok || n != 3 {
		t.Fatalf("ParseCavesProbeLine(3) = (%d, %v), want (3, true)", n, ok)
	}
	// Player chat mentioning the prefix must not be mistaken for a probe line.
	if _, ok := ParseCavesProbeLine(`[00:24:49]: [Say] (KU_123) Troll: __WALRUS_CAVES_PROBE__:5`); ok {
		t.Fatal("forged chat line must not parse as caves probe")
	}
}
