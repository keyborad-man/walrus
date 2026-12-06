package db

import (
	"database/sql"
	"path/filepath"
	"testing"
)

func TestDefaultDSTArchAndOneTimeMigration(t *testing.T) {
	// 1. Fresh database defaults to 32-bit DST server binary.
	freshPath := filepath.Join(t.TempDir(), "fresh.db")
	store, err := Open(freshPath)
	if err != nil {
		t.Fatalf("open fresh db: %v", err)
	}
	st, err := store.GetSystemSettings(false)
	if err != nil {
		t.Fatalf("get fresh settings: %v", err)
	}
	if st.DSTArch != "32" {
		t.Fatalf("expected fresh db dst_arch=32, got %q", st.DSTArch)
	}
	_ = store.Close()

	// 2. Legacy database with dst_arch=64 (and no migration marker) migrates once to 32.
	legacyPath := filepath.Join(t.TempDir(), "legacy.db")
	rawDB, err := sql.Open("sqlite", "file:"+legacyPath)
	if err != nil {
		t.Fatalf("open raw legacy db: %v", err)
	}
	if _, err := rawDB.Exec(`CREATE TABLE system_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
		INSERT INTO system_settings(key, value) VALUES ('dst_arch', '64');`); err != nil {
		t.Fatalf("seed legacy db: %v", err)
	}
	_ = rawDB.Close()

	legacyStore, err := Open(legacyPath)
	if err != nil {
		t.Fatalf("open legacy db: %v", err)
	}
	st, err = legacyStore.GetSystemSettings(false)
	if err != nil {
		t.Fatalf("get migrated settings: %v", err)
	}
	if st.DSTArch != "32" {
		t.Fatalf("expected legacy dst_arch=64 to migrate to 32, got %q", st.DSTArch)
	}

	// 3. Explicit admin switch back to 64 persists across restarts.
	if err := legacyStore.SetSetting("dst_arch", "64"); err != nil {
		t.Fatalf("set dst_arch=64: %v", err)
	}
	_ = legacyStore.Close()

	reopened, err := Open(legacyPath)
	if err != nil {
		t.Fatalf("reopen db: %v", err)
	}
	defer reopened.Close()
	st, err = reopened.GetSystemSettings(false)
	if err != nil {
		t.Fatalf("get reopened settings: %v", err)
	}
	if st.DSTArch != "64" {
		t.Fatalf("expected manual dst_arch=64 to be preserved after reopen, got %q", st.DSTArch)
	}
}
