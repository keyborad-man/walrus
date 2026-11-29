package steam

import (
	"context"
	"io/fs"
	"path/filepath"
	"regexp"
	"slices"
	"time"
)

// DownloadProgress describes the Workshop download SteamCMD is running right now.
// SteamCMD prints no progress for workshop_download_item, so DownloadedBytes is measured from
// the item's folder under steamapps/workshop/downloads while it grows, and TotalBytes is the
// file_size Steam reports for the item (0 when unknown).
type DownloadProgress struct {
	WorkshopID      string `json:"workshop_id"` // "" until SteamCMD starts the first item
	Index           int    `json:"index"`       // 1-based position of WorkshopID in this run
	Count           int    `json:"count"`
	DownloadedBytes int64  `json:"downloaded_bytes"`
	TotalBytes      int64  `json:"total_bytes"`
}

var (
	downloadingItemRe = regexp.MustCompile(`Downloading item (\d+)`)
	downloadedItemRe  = regexp.MustCompile(`Success\. Downloaded item (\d+)`)
)

var downloadProgressInterval = 500 * time.Millisecond

// SetWorkshopClient lets the manager look up Workshop item sizes for download progress.
func (m *Manager) SetWorkshopClient(c *WorkshopClient) {
	m.mu.Lock()
	m.workshop = c
	m.mu.Unlock()
}

// trackDownloadProgress publishes progress for a SteamCMD run downloading ids into staging
// until the returned stop function is called.
func (m *Manager) trackDownloadProgress(ctx context.Context, staging string, ids []string) (stop func()) {
	ctx, cancel := context.WithCancel(ctx)
	m.mu.Lock()
	m.dlIDs = ids
	m.dlSizes = map[string]int64{}
	m.dlProgress = &DownloadProgress{Count: len(ids)}
	workshop := m.workshop
	m.mu.Unlock()

	if workshop != nil {
		go func() {
			lookupCtx, cancelLookup := context.WithTimeout(ctx, 15*time.Second)
			defer cancelLookup()
			items, err := workshop.GetPublishedFileDetails(lookupCtx, ids)
			if err != nil {
				return
			}
			m.mu.Lock()
			defer m.mu.Unlock()
			if m.dlProgress == nil || ctx.Err() != nil {
				return
			}
			for _, it := range items {
				m.dlSizes[it.WorkshopID] = it.FileSize
			}
			m.dlProgress.TotalBytes = m.dlSizes[m.dlProgress.WorkshopID]
		}()
	}

	downloadsDir := filepath.Join(staging, "steamapps", "workshop", "downloads", DSTGameAppID)
	go func() {
		ticker := time.NewTicker(downloadProgressInterval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
			}
			m.mu.RLock()
			wid := ""
			if m.dlProgress != nil {
				wid = m.dlProgress.WorkshopID
			}
			m.mu.RUnlock()
			if wid == "" {
				continue
			}
			size := dirSize(filepath.Join(downloadsDir, wid))
			m.mu.Lock()
			// SteamCMD moves the folder to content/ when done, so only ever move forward.
			if m.dlProgress != nil && m.dlProgress.WorkshopID == wid && size > m.dlProgress.DownloadedBytes {
				m.dlProgress.DownloadedBytes = size
			}
			m.mu.Unlock()
		}
	}()

	return func() {
		cancel()
		m.mu.Lock()
		m.dlIDs, m.dlSizes, m.dlProgress = nil, nil, nil
		m.mu.Unlock()
	}
}

// observeDownloadLine advances download progress from a SteamCMD output line.
func (m *Manager) observeDownloadLine(line string) {
	started := downloadingItemRe.FindStringSubmatch(line)
	finished := downloadedItemRe.FindStringSubmatch(line)
	if started == nil && finished == nil {
		return
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	p := m.dlProgress
	if p == nil {
		return
	}
	if started != nil && started[1] != p.WorkshopID {
		p.WorkshopID = started[1]
		p.Index = slices.Index(m.dlIDs, started[1]) + 1
		p.DownloadedBytes = 0
		p.TotalBytes = m.dlSizes[started[1]]
	}
	if finished != nil && finished[1] == p.WorkshopID && p.TotalBytes > 0 {
		p.DownloadedBytes = p.TotalBytes
	}
}

func (m *Manager) downloadProgressSnapshot() *DownloadProgress {
	if m.dlProgress == nil {
		return nil
	}
	p := *m.dlProgress
	return &p
}

func dirSize(dir string) int64 {
	var total int64
	_ = filepath.WalkDir(dir, func(_ string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if !d.IsDir() {
			if info, err := d.Info(); err == nil {
				total += info.Size()
			}
		}
		return nil
	})
	return total
}
