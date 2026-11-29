package steam

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"testing"
	"time"
)

// fakeSteamCMD mimics workshop_download_item: each item grows under workshop/downloads in two
// steps, then moves to workshop/content. Like the real SteamCMD it prints no byte progress.
const fakeSteamCMD = `#!/bin/sh
dir=""; ids=""
while [ $# -gt 0 ]; do
  case "$1" in
    +force_install_dir) dir="$2"; shift 2 ;;
    +workshop_download_item) ids="$ids $3"; shift 3 ;;
    *) shift ;;
  esac
done
for id in $ids; do
  dl="$dir/steamapps/workshop/downloads/322330/$id"
  content="$dir/steamapps/workshop/content/322330"
  mkdir -p "$dl" "$content"
  echo "Downloading item $id ..."
  printf 'name = "x"\n' > "$dl/modinfo.lua"
  head -c 489 /dev/zero > "$dl/part1"
  sleep 0.4
  head -c 500 /dev/zero > "$dl/part2"
  sleep 0.4
  rm -rf "$content/$id"
  mv "$dl" "$content/$id"
  echo "Success. Downloaded item $id to \"$content/$id\" (1000 bytes)"
done
`

func TestDownloadWorkshopModsReportsProgress(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("fake SteamCMD is a shell script")
	}
	old := downloadProgressInterval
	downloadProgressInterval = 20 * time.Millisecond
	t.Cleanup(func() { downloadProgressInterval = old })

	tmp := t.TempDir()
	mgr := NewManager(filepath.Join(tmp, "steamcmd"), filepath.Join(tmp, "dst-server"), "linux")
	if err := os.MkdirAll(filepath.Join(tmp, "steamcmd"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(mgr.SteamCMDPath(), []byte(fakeSteamCMD), 0o755); err != nil {
		t.Fatal(err)
	}

	detailsSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = r.ParseForm()
		var items []map[string]any
		for _, id := range []string{r.FormValue("publishedfileids[0]"), r.FormValue("publishedfileids[1]")} {
			if id != "" {
				items = append(items, map[string]any{"publishedfileid": id, "result": 1, "file_size": "1000"})
			}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"response": map[string]any{"publishedfiledetails": items}})
	}))
	defer detailsSrv.Close()
	wc := NewWorkshopClient("linux")
	wc.SetDetailsEndpoint(detailsSrv.URL)
	mgr.SetWorkshopClient(wc)

	done := make(chan error, 1)
	go func() { done <- mgr.DownloadWorkshopMods(context.Background(), []string{"111", "222"}, nil) }()

	var sawPartial, sawSecond, sawComplete bool
	for running := true; running; {
		select {
		case err := <-done:
			if err != nil {
				t.Fatalf("download: %v", err)
			}
			running = false
		case <-time.After(10 * time.Millisecond):
			p := mgr.Status("").DownloadProgress
			if p == nil || p.WorkshopID == "" {
				continue
			}
			if p.Count != 2 || p.TotalBytes != 1000 && p.TotalBytes != 0 {
				t.Fatalf("unexpected progress %+v", p)
			}
			if p.TotalBytes == 1000 && p.DownloadedBytes > 0 && p.DownloadedBytes < 1000 {
				sawPartial = true
			}
			if p.WorkshopID == "222" && p.Index == 2 {
				sawSecond = true
			}
			if p.DownloadedBytes == 1000 {
				sawComplete = true
			}
		}
	}
	if !sawPartial || !sawSecond || !sawComplete {
		t.Fatalf("progress not observed: partial=%v second=%v complete=%v", sawPartial, sawSecond, sawComplete)
	}
	if p := mgr.Status("").DownloadProgress; p != nil {
		t.Fatalf("progress should clear after the run, got %+v", p)
	}
	for _, id := range []string{"111", "222"} {
		if _, err := os.Stat(filepath.Join(tmp, "dst-server", "mods", "workshop-"+id, "modinfo.lua")); err != nil {
			t.Fatalf("mod %s not installed: %v", id, err)
		}
	}
}
