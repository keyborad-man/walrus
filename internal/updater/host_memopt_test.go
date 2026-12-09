package updater

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func TestParseProcSwapsHasZram(t *testing.T) {
	onlyDisk := "Filename\t\t\t\tType\t\tSize\t\tUsed\t\tPriority\n/swap.img                               file\t\t3999740\t\t889000\t\t-2\n"
	if parseProcSwapsHasZram(onlyDisk) {
		t.Fatal("expected false when only /swap.img is active")
	}
	withZram := onlyDisk + "/dev/zram0                              partition\t2097148\t\t0\t\t100\n"
	if !parseProcSwapsHasZram(withZram) {
		t.Fatal("expected true when /dev/zram0 is active")
	}
}

func TestComputeZramBytesFromMemInfo(t *testing.T) {
	// 4 GiB RAM -> 2 GiB zram (50%)
	if got := computeZramBytesFromMemInfo("MemTotal:        4194304 kB\n"); got != 2048*1024*1024 {
		t.Fatalf("4GiB -> got %d, want %d", got, int64(2048*1024*1024))
	}
	// Tiny RAM clamps to 512 MiB
	if got := computeZramBytesFromMemInfo("MemTotal:         524288 kB\n"); got != 512*1024*1024 {
		t.Fatalf("512MiB -> got %d, want %d", got, int64(512*1024*1024))
	}
	// Huge RAM clamps to 8192 MiB
	if got := computeZramBytesFromMemInfo("MemTotal:       67108864 kB\n"); got != 8192*1024*1024 {
		t.Fatalf("64GiB -> got %d, want %d", got, int64(8192*1024*1024))
	}
}

func TestEnsureHostMemOptSkipsWhenAlreadyActive(t *testing.T) {
	dockerCalls := 0
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		dockerCalls++
		w.WriteHeader(http.StatusOK)
	}))
	defer ts.Close()

	svc := NewService("owner/repo", "ghcr.io/owner/repo", "/var/run/docker.sock", "linux")
	svc.dockerClient = NewDockerClientWithHTTP(ts.URL, ts.Client())
	svc.detectInDocker = func() bool { return true }
	svc.detectSelfID = func() string { return "self123" }

	directCalled := false
	svc.ensureHostMemOptWith(
		context.Background(),
		func() HostMemOptStatus {
			return HostMemOptStatus{KSMSupported: true, KSMActive: true, ZramActive: true}
		},
		func(context.Context) error {
			directCalled = true
			return nil
		},
	)
	if dockerCalls != 0 || directCalled {
		t.Fatalf("expected zero docker/direct calls when KSM & zram already active, got docker=%d direct=%v", dockerCalls, directCalled)
	}
}

func TestEnsureHostMemOptLaunchesDockerHelper(t *testing.T) {
	var (
		mu             sync.Mutex
		createdPayload map[string]any
		started        bool
		waited         bool
		removed        bool
	)

	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/_ping":
			w.WriteHeader(http.StatusOK)
		case r.Method == http.MethodGet && r.URL.Path == "/containers/self123/json":
			_ = json.NewEncoder(w).Encode(ContainerInspect{
				ID:    "self123",
				Name:  "/walrus",
				Image: "sha256:walrusimg",
				Config: &ContainerConfig{
					Image: "ghcr.io/keyborad-man/walrus:v0.7.1",
				},
			})
		case r.Method == http.MethodPost && r.URL.Path == "/containers/create":
			_ = json.NewDecoder(r.Body).Decode(&createdPayload)
			_ = json.NewEncoder(w).Encode(map[string]string{"Id": "helper999"})
		case r.Method == http.MethodPost && r.URL.Path == "/containers/helper999/start":
			started = true
			w.WriteHeader(http.StatusNoContent)
		case r.Method == http.MethodPost && r.URL.Path == "/containers/helper999/wait":
			waited = true
			_ = json.NewEncoder(w).Encode(map[string]int{"StatusCode": 0})
		case r.Method == http.MethodDelete && r.URL.Path == "/containers/helper999":
			removed = true
			w.WriteHeader(http.StatusNoContent)
		default:
			if strings.HasPrefix(r.URL.Path, "/images/") {
				_ = json.NewEncoder(w).Encode(ImageInspect{ID: "sha256:walrusimg"})
				return
			}
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer ts.Close()

	svc := NewService("owner/repo", "ghcr.io/owner/repo", "/var/run/docker.sock", "linux")
	svc.dockerClient = NewDockerClientWithHTTP(ts.URL, ts.Client())
	svc.detectInDocker = func() bool { return true }
	svc.detectSelfID = func() string { return "self123" }

	calls := 0
	svc.ensureHostMemOptWith(
		context.Background(),
		func() HostMemOptStatus {
			calls++
			if calls == 1 {
				return HostMemOptStatus{KSMSupported: true, KSMActive: false, ZramActive: false}
			}
			return HostMemOptStatus{KSMSupported: true, KSMActive: true, ZramActive: true}
		},
		func(context.Context) error {
			t.Error("did not expect direct apply when Docker helper is available")
			return nil
		},
	)

	mu.Lock()
	defer mu.Unlock()
	if !started || !waited || !removed {
		t.Fatalf("expected helper lifecycle start+wait+remove, got started=%v waited=%v removed=%v", started, waited, removed)
	}
	if createdPayload["Image"] != "sha256:walrusimg" {
		t.Fatalf("expected helper to reuse local image sha256:walrusimg, got %v", createdPayload["Image"])
	}
	hc, _ := createdPayload["HostConfig"].(map[string]any)
	if hc["Privileged"] != true || hc["PidMode"] != "host" || hc["AutoRemove"] != false {
		t.Fatalf("unexpected helper HostConfig: %+v", hc)
	}
}
