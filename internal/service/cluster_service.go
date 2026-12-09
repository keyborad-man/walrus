package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"strings"
	"sync"
	"time"

	"walrus/internal/apperr"
	"walrus/internal/db"
	"walrus/internal/dst"
	"walrus/internal/lua"
	"walrus/internal/runtime"
)

type ClusterSummary struct {
	ClusterID        string                   `json:"cluster_id"`
	ClusterName      string                   `json:"cluster_name"`
	Description      string                   `json:"description"`
	ClusterPassword  string                   `json:"cluster_password,omitempty"`
	GameMode         string                   `json:"game_mode"`
	MaxPlayers       int                      `json:"max_players"`
	CavesEnabled     bool                     `json:"caves_enabled"`
	CavesIdleSleep   bool                     `json:"caves_idle_sleep"`
	CavesIdleMinutes int                      `json:"caves_idle_minutes"`
	AutoRestart      bool                     `json:"auto_restart"`
	MasterPort       int                      `json:"master_port"`
	CavesPort        int                      `json:"caves_port,omitempty"`
	MasterStatus     runtime.ShardStatus      `json:"master_status"`
	CavesStatus      *runtime.ShardStatus     `json:"caves_status,omitempty"`
	WorldInfo        runtime.WorldRuntimeInfo `json:"world_info"`
	EffectiveRole    db.Role                  `json:"effective_role"`
	HasToken         bool                     `json:"has_token"`
}

type ClusterDetail struct {
	ClusterID          string                   `json:"cluster_id"`
	Meta               db.ClusterMeta           `json:"meta"`
	ClusterINI         dst.ClusterINI           `json:"cluster_ini"`
	MasterServerINI    dst.ServerINI            `json:"master_server_ini"`
	CavesServerINI     *dst.ServerINI           `json:"caves_server_ini,omitempty"`
	MaskedClusterToken string                   `json:"masked_cluster_token"`
	HasClusterToken    bool                     `json:"has_cluster_token"`
	UsingDefaultToken  bool                     `json:"using_default_token"`
	MasterStatus       runtime.ShardStatus      `json:"master_status"`
	CavesStatus        *runtime.ShardStatus     `json:"caves_status,omitempty"`
	WorldInfo          runtime.WorldRuntimeInfo `json:"world_info"`
}

type CreateClusterRequest struct {
	ClusterID          string         `json:"cluster_id" binding:"required"`
	ClusterName        string         `json:"cluster_name" binding:"required"`
	ClusterDescription string         `json:"cluster_description"`
	ClusterPassword    string         `json:"cluster_password"`
	GameMode           string         `json:"game_mode"`
	MaxPlayers         int            `json:"max_players"`
	PVP                bool           `json:"pvp"`
	PauseWhenEmpty     *bool          `json:"pause_when_empty"`
	ClusterIntention   string         `json:"cluster_intention"`
	OfflineCluster     bool           `json:"offline_cluster"`
	LanOnlyCluster     bool           `json:"lan_only_cluster"`
	CavesEnabled       bool           `json:"caves_enabled"`
	MasterPreset       string         `json:"master_preset"`
	CavesPreset        string         `json:"caves_preset"`
	MasterOverrides    map[string]any `json:"master_overrides"`
	CavesOverrides     map[string]any `json:"caves_overrides"`
	ClusterToken       string         `json:"cluster_token"`
	AutoRestart        *bool          `json:"auto_restart"`
}

type UpdateClusterConfigRequest struct {
	ClusterINI       *dst.ClusterINI `json:"cluster_ini"`
	MasterServerINI  *dst.ServerINI  `json:"master_server_ini"`
	CavesServerINI   *dst.ServerINI  `json:"caves_server_ini"`
	CavesEnabled     *bool           `json:"caves_enabled"`
	CavesIdleSleep   *bool           `json:"caves_idle_sleep"`
	CavesIdleMinutes *int            `json:"caves_idle_minutes"`
	AutoRestart      *bool           `json:"auto_restart"`
	ModSyncEnabled   *bool           `json:"mod_sync_enabled"`
	ClusterToken     *string         `json:"cluster_token"` // nil = keep unchanged; "" = clear to fall back to default
}

const (
	defaultStaggerPollInterval    = 250 * time.Millisecond
	defaultStaggerWaitTimeout     = 8 * time.Minute
	defaultCavesIdleMinutes       = 15
	minCavesIdleMinutes           = 5
	maxCavesIdleMinutes           = 180
	defaultCavesIdleCheckInterval = 30 * time.Second
)

type ClusterService struct {
	store                  *db.Store
	fs                     *dst.FS
	driver                 runtime.Driver
	modSvc                 *ModService
	staggerPollInterval    time.Duration
	staggerWaitTimeout     time.Duration
	cavesIdleCheckInterval time.Duration

	monitorMu     sync.Mutex
	monitorCancel context.CancelFunc
	monitorDone   chan struct{}

	cavesOpsMu    sync.Mutex
	cavesSleeping map[string]bool
	cavesWaking   map[string]bool
}

func NewClusterService(store *db.Store, fs *dst.FS, driver runtime.Driver) *ClusterService {
	svc := &ClusterService{
		store:                  store,
		fs:                     fs,
		driver:                 driver,
		staggerPollInterval:    defaultStaggerPollInterval,
		staggerWaitTimeout:     defaultStaggerWaitTimeout,
		cavesIdleCheckInterval: defaultCavesIdleCheckInterval,
		cavesSleeping:          make(map[string]bool),
		cavesWaking:            make(map[string]bool),
	}
	if driver != nil {
		driver.SetChatHook(svc.handleChatMessage)
	}
	return svc
}

func (s *ClusterService) SetModService(modSvc *ModService) {
	s.modSvc = modSvc
}

func (s *ClusterService) ListClusters(u *db.User) ([]ClusterSummary, error) {
	ids, err := s.fs.ListClusterIDs()
	if err != nil {
		return nil, err
	}
	metas, err := s.store.ListClustersMeta()
	if err != nil {
		return nil, err
	}
	sysSettings, _ := s.store.GetSystemSettings(false)
	hasGlobalToken := sysSettings != nil && sysSettings.HasDefaultToken

	out := make([]ClusterSummary, 0, len(ids))
	for _, id := range ids {
		effRole, err := s.store.EffectiveClusterRole(u, id)
		if err != nil || effRole == "" {
			continue
		}
		ci, err := s.fs.ReadClusterINI(id)
		if err != nil {
			continue
		}
		var masterPort int
		if ms, err := s.fs.ReadServerINI(id, "master"); err == nil {
			masterPort = ms.ServerPort
		}

		meta, hasMeta := metas[id]
		cavesEnabled := s.fs.HasCavesDir(id)
		cavesIdleSleep := false
		cavesIdleMinutes := defaultCavesIdleMinutes
		autoRestart := true
		if hasMeta {
			cavesEnabled = meta.CavesEnabled
			cavesIdleSleep = meta.CavesIdleSleep
			cavesIdleMinutes = clampCavesIdleMinutes(meta.CavesIdleMinutes)
			autoRestart = meta.AutoRestart
		}

		masterSt := s.driver.GetShardStatus(id, "master")
		var cavesSt *runtime.ShardStatus
		var cavesPort int
		if cavesEnabled {
			cs := s.driver.GetShardStatus(id, "caves")
			cavesSt = &cs
			if cini, err := s.fs.ReadServerINI(id, "caves"); err == nil {
				cavesPort = cini.ServerPort
			}
		}

		tok, _ := s.fs.ReadClusterToken(id)
		summary := ClusterSummary{
			ClusterID:        id,
			ClusterName:      ci.ClusterName,
			Description:      ci.ClusterDescription,
			ClusterPassword:  ci.ClusterPassword,
			GameMode:         ci.GameMode,
			MaxPlayers:       ci.MaxPlayers,
			CavesEnabled:     cavesEnabled,
			CavesIdleSleep:   cavesIdleSleep,
			CavesIdleMinutes: cavesIdleMinutes,
			AutoRestart:      autoRestart,
			MasterPort:       masterPort,
			CavesPort:        cavesPort,
			MasterStatus:     masterSt,
			CavesStatus:      cavesSt,
			WorldInfo:        s.driver.GetWorldInfo(id),
			EffectiveRole:    effRole,
			HasToken:         tok != "" || hasGlobalToken,
		}
		out = append(out, summary)
	}
	return out, nil
}

func (s *ClusterService) GetCluster(clusterID string) (*ClusterDetail, error) {
	if !s.fs.ClusterExists(clusterID) {
		return nil, db.ErrNotFound
	}
	ci, err := s.fs.ReadClusterINI(clusterID)
	if err != nil {
		return nil, err
	}
	ms, err := s.fs.ReadServerINI(clusterID, "master")
	if err != nil {
		return nil, err
	}

	meta, err := s.store.GetClusterMeta(clusterID)
	if errors.Is(err, db.ErrNotFound) {
		meta = &db.ClusterMeta{
			ClusterID:      clusterID,
			DisplayName:    ci.ClusterName,
			Description:    ci.ClusterDescription,
			CavesEnabled:   s.fs.HasCavesDir(clusterID),
			ModSyncEnabled: true,
			AutoRestart:    true,
		}
		_ = s.store.UpsertClusterMeta(meta)
	} else if err != nil {
		return nil, err
	}

	var csINI *dst.ServerINI
	var cavesSt *runtime.ShardStatus
	if meta.CavesEnabled {
		c, _ := s.fs.ReadServerINI(clusterID, "caves")
		csINI = c
		st := s.driver.GetShardStatus(clusterID, "caves")
		cavesSt = &st
	}

	tok, _ := s.fs.ReadClusterToken(clusterID)
	sysSettings, _ := s.store.GetSystemSettings(false)
	usingDefault := tok == "" && sysSettings != nil && sysSettings.HasDefaultToken
	masked := db.MaskSecret(tok)
	if usingDefault {
		masked = sysSettings.DefaultClusterToken
	}

	return &ClusterDetail{
		ClusterID:          clusterID,
		Meta:               *meta,
		ClusterINI:         *ci,
		MasterServerINI:    *ms,
		CavesServerINI:     csINI,
		MaskedClusterToken: masked,
		HasClusterToken:    tok != "" || usingDefault,
		UsingDefaultToken:  usingDefault,
		MasterStatus:       s.driver.GetShardStatus(clusterID, "master"),
		CavesStatus:        cavesSt,
		WorldInfo:          s.driver.GetWorldInfo(clusterID),
	}, nil
}

func (s *ClusterService) PreviewNextPorts() (*dst.PortSet, error) {
	st, err := s.store.GetSystemSettings(false)
	if err != nil {
		return nil, err
	}
	return s.fs.AllocatePorts(st.PortPoolStart, st.PortPoolEnd)
}

func (s *ClusterService) CreateCluster(req CreateClusterRequest) (*ClusterDetail, error) {
	req.ClusterID = strings.TrimSpace(req.ClusterID)
	if err := dst.ValidateClusterID(req.ClusterID); err != nil {
		return nil, err
	}
	if s.fs.ClusterExists(req.ClusterID) {
		return nil, apperr.Newf(apperr.CodeClusterAlreadyExists, map[string]any{"cluster_id": req.ClusterID}, "cluster %q already exists", req.ClusterID)
	}

	st, err := s.store.GetSystemSettings(true)
	if err != nil {
		return nil, err
	}
	ports, err := s.fs.AllocatePorts(st.PortPoolStart, st.PortPoolEnd)
	if err != nil {
		return nil, err
	}

	ci := dst.DefaultClusterINI(strings.TrimSpace(req.ClusterName), ports.ClusterMasterPort, req.CavesEnabled)
	if req.ClusterDescription != "" {
		ci.ClusterDescription = req.ClusterDescription
	}
	ci.ClusterPassword = req.ClusterPassword
	if req.GameMode != "" {
		ci.GameMode = req.GameMode
	}
	if req.MaxPlayers > 0 {
		ci.MaxPlayers = req.MaxPlayers
	}
	ci.PVP = req.PVP
	if req.PauseWhenEmpty != nil {
		ci.PauseWhenEmpty = *req.PauseWhenEmpty
	}
	if req.ClusterIntention != "" {
		ci.ClusterIntention = req.ClusterIntention
	}
	ci.OfflineCluster = req.OfflineCluster
	ci.LanOnlyCluster = req.LanOnlyCluster

	if err := s.fs.WriteClusterINI(req.ClusterID, &ci); err != nil {
		return nil, err
	}

	masterINI := &dst.ServerINI{
		ServerPort:         ports.MasterServerPort,
		IsMaster:           true,
		Name:               "Master",
		ID:                 "1",
		EncodeUserPath:     true,
		MasterServerPort:   ports.MasterSteamPort,
		AuthenticationPort: ports.MasterAuthPort,
	}
	if err := s.fs.WriteServerINI(req.ClusterID, "master", masterINI); err != nil {
		return nil, err
	}

	presetID := req.MasterPreset
	if presetID == "" {
		presetID = ci.GameMode
	}
	masterLua := dst.PresetLuaByID(presetID, "master")
	if len(req.MasterOverrides) > 0 {
		patched, err := lua.PatchLevelOverrides(masterLua, req.MasterOverrides, false)
		if err != nil {
			return nil, err
		}
		masterLua = patched
	}
	if err := s.fs.WriteLevelData(req.ClusterID, "master", masterLua); err != nil {
		return nil, err
	}
	if err := s.fs.WriteModOverrides(req.ClusterID, "master", dst.DefaultModOverridesLua); err != nil {
		return nil, err
	}

	if req.CavesEnabled {
		cavesINI := &dst.ServerINI{
			ServerPort:         ports.CavesServerPort,
			IsMaster:           false,
			Name:               "Caves",
			ID:                 "2",
			EncodeUserPath:     true,
			MasterServerPort:   ports.CavesSteamPort,
			AuthenticationPort: ports.CavesAuthPort,
		}
		if err := s.fs.WriteServerINI(req.ClusterID, "caves", cavesINI); err != nil {
			return nil, err
		}
		cavesPresetID := req.CavesPreset
		if cavesPresetID == "" {
			cavesPresetID = "caves_default"
		}
		cavesLua := dst.PresetLuaByID(cavesPresetID, "caves")
		if len(req.CavesOverrides) > 0 {
			patched, err := lua.PatchLevelOverrides(cavesLua, req.CavesOverrides, false)
			if err != nil {
				return nil, err
			}
			cavesLua = patched
		}
		if err := s.fs.WriteLevelData(req.ClusterID, "caves", cavesLua); err != nil {
			return nil, err
		}
		if err := s.fs.WriteModOverrides(req.ClusterID, "caves", dst.DefaultModOverridesLua); err != nil {
			return nil, err
		}
	}

	if strings.TrimSpace(req.ClusterToken) != "" {
		if err := s.fs.WriteClusterToken(req.ClusterID, req.ClusterToken); err != nil {
			return nil, err
		}
	}

	autoRestart := true
	if req.AutoRestart != nil {
		autoRestart = *req.AutoRestart
	}
	meta := &db.ClusterMeta{
		ClusterID:      req.ClusterID,
		DisplayName:    ci.ClusterName,
		Description:    ci.ClusterDescription,
		CavesEnabled:   req.CavesEnabled,
		ModSyncEnabled: true,
		AutoRestart:    autoRestart,
	}
	if err := s.store.UpsertClusterMeta(meta); err != nil {
		return nil, err
	}

	return s.GetCluster(req.ClusterID)
}

func (s *ClusterService) UpdateClusterConfig(clusterID string, req UpdateClusterConfigRequest) (*ClusterDetail, error) {
	detail, err := s.GetCluster(clusterID)
	if err != nil {
		return nil, err
	}

	ci := detail.ClusterINI
	if req.ClusterINI != nil {
		ci = *req.ClusterINI
	}
	ms := detail.MasterServerINI
	if req.MasterServerINI != nil {
		ms = *req.MasterServerINI
		ms.IsMaster = true
	}

	cavesEnabled := detail.Meta.CavesEnabled
	if req.CavesEnabled != nil {
		cavesEnabled = *req.CavesEnabled
	}
	ci.ShardEnabled = cavesEnabled

	var cs dst.ServerINI
	if detail.CavesServerINI != nil {
		cs = *detail.CavesServerINI
	} else if cavesEnabled {
		// Newly enabling Caves: allocate non-conflicting ports.
		st, _ := s.store.GetSystemSettings(false)
		ports, err := s.fs.AllocatePorts(st.PortPoolStart, st.PortPoolEnd)
		if err != nil {
			return nil, err
		}
		cs = dst.ServerINI{
			ServerPort:         ports.CavesServerPort,
			IsMaster:           false,
			Name:               "Caves",
			ID:                 "2",
			EncodeUserPath:     true,
			MasterServerPort:   ports.CavesSteamPort,
			AuthenticationPort: ports.CavesAuthPort,
		}
	}
	if req.CavesServerINI != nil {
		cs = *req.CavesServerINI
		cs.IsMaster = false
	}

	portCheck := dst.PortSet{
		MasterServerPort:  ms.ServerPort,
		MasterAuthPort:    ms.AuthenticationPort,
		MasterSteamPort:   ms.MasterServerPort,
		ClusterMasterPort: ci.MasterPort,
		CavesServerPort:   cs.ServerPort,
		CavesAuthPort:     cs.AuthenticationPort,
		CavesSteamPort:    cs.MasterServerPort,
	}
	if err := s.fs.ValidatePortConflicts(clusterID, portCheck, cavesEnabled); err != nil {
		return nil, err
	}

	if err := s.fs.WriteClusterINI(clusterID, &ci); err != nil {
		return nil, err
	}
	if err := s.fs.WriteServerINI(clusterID, "master", &ms); err != nil {
		return nil, err
	}
	if cavesEnabled {
		if err := s.fs.WriteServerINI(clusterID, "caves", &cs); err != nil {
			return nil, err
		}
		if !s.fs.HasCavesDir(clusterID) || detail.CavesServerINI == nil {
			// Ensure Caves leveldataoverride & modoverrides exist if missing.
			if cur, err := s.fs.ReadLevelData(clusterID, "caves"); err == nil {
				_ = s.fs.WriteLevelData(clusterID, "caves", cur)
			}
			if curM, err := s.fs.ReadModOverrides(clusterID, "caves"); err == nil {
				_ = s.fs.WriteModOverrides(clusterID, "caves", curM)
			}
		}
	}

	if req.ClusterToken != nil {
		tok := strings.TrimSpace(*req.ClusterToken)
		if tok == "" {
			dir, _ := s.fs.ClusterDir(clusterID)
			_ = os.Remove(dir + "/cluster_token.txt")
		} else {
			if err := s.fs.WriteClusterToken(clusterID, tok); err != nil {
				return nil, err
			}
		}
	}

	meta := detail.Meta
	meta.DisplayName = ci.ClusterName
	meta.Description = ci.ClusterDescription
	meta.CavesEnabled = cavesEnabled
	if req.CavesIdleSleep != nil {
		meta.CavesIdleSleep = *req.CavesIdleSleep
	}
	if req.CavesIdleMinutes != nil {
		meta.CavesIdleMinutes = clampCavesIdleMinutes(*req.CavesIdleMinutes)
	} else {
		meta.CavesIdleMinutes = clampCavesIdleMinutes(meta.CavesIdleMinutes)
	}
	if req.AutoRestart != nil {
		meta.AutoRestart = *req.AutoRestart
	}
	if req.ModSyncEnabled != nil {
		meta.ModSyncEnabled = *req.ModSyncEnabled
	}
	if err := s.store.UpsertClusterMeta(&meta); err != nil {
		return nil, err
	}

	return s.GetCluster(clusterID)
}

func (s *ClusterService) ReadWorldLua(clusterID, shard string) (string, error) {
	return s.fs.ReadLevelData(clusterID, shard)
}

type WorldConfigView struct {
	Shard  string                 `json:"shard"`
	Lua    string                 `json:"lua"`
	Parsed *lua.ParsedLevelData   `json:"parsed,omitempty"`
	Schema []dst.WorldOptionGroup `json:"schema"`
}

func (s *ClusterService) ReadWorldConfig(clusterID, shard string) (*WorldConfigView, error) {
	raw, err := s.fs.ReadLevelData(clusterID, shard)
	if err != nil {
		return nil, err
	}
	parsed, _ := lua.ParseLevelData(raw)
	return &WorldConfigView{
		Shard:  strings.ToLower(shard),
		Lua:    raw,
		Parsed: parsed,
		Schema: dst.WorldSchema(strings.ToLower(shard)),
	}, nil
}

func (s *ClusterService) SaveWorldOverrides(clusterID, shard string, overrides map[string]any) (string, error) {
	raw, err := s.fs.ReadLevelData(clusterID, shard)
	if err != nil {
		return "", err
	}
	patched, err := lua.PatchLevelOverrides(raw, overrides, false)
	if err != nil {
		return "", err
	}
	if err := s.fs.WriteLevelData(clusterID, shard, patched); err != nil {
		return "", err
	}
	return patched, nil
}

func (s *ClusterService) WriteWorldLua(clusterID, shard, content string) error {
	if err := lua.ValidateLevelLua(content); err != nil {
		if _, ok := err.(*apperr.Error); ok {
			return err
		}
		return apperr.WrapDetail(apperr.CodeLuaValidationFailed, err, "Lua syntax validation failed: %v", err)
	}
	return s.fs.WriteLevelData(clusterID, shard, content)
}

// --- Player Lists & Chat ---

type PlayerLists struct {
	AdminList []string           `json:"adminlist"`
	WhiteList []string           `json:"whitelist"`
	BlockList []string           `json:"blocklist"`
	History   []db.PlayerHistory `json:"history"`
}

func (s *ClusterService) GetPlayerLists(clusterID string) (*PlayerLists, error) {
	if !s.fs.ClusterExists(clusterID) {
		return nil, db.ErrNotFound
	}
	admins, err := s.fs.ReadListFile(clusterID, "adminlist.txt")
	if err != nil {
		return nil, err
	}
	whites, err := s.fs.ReadListFile(clusterID, "whitelist.txt")
	if err != nil {
		return nil, err
	}
	blocks, err := s.fs.ReadListFile(clusterID, "blocklist.txt")
	if err != nil {
		return nil, err
	}
	hist, _ := s.store.ListPlayerHistory(clusterID, 200)
	if hist == nil {
		hist = []db.PlayerHistory{}
	}
	return &PlayerLists{
		AdminList: admins,
		WhiteList: whites,
		BlockList: blocks,
		History:   hist,
	}, nil
}

func (s *ClusterService) SavePlayerLists(clusterID string, admins, whites, blocks []string) error {
	if !s.fs.ClusterExists(clusterID) {
		return db.ErrNotFound
	}
	if err := s.fs.WriteListFile(clusterID, "adminlist.txt", admins); err != nil {
		return err
	}
	if err := s.fs.WriteListFile(clusterID, "whitelist.txt", whites); err != nil {
		return err
	}
	return s.fs.WriteListFile(clusterID, "blocklist.txt", blocks)
}

func (s *ClusterService) PlayerAction(clusterID, action, kuID string) error {
	kuID = strings.TrimSpace(kuID)
	if kuID == "" || strings.ContainsAny(kuID, "\"'\\\n\r") {
		return apperr.New(apperr.CodeInvalidPlayerKUID, "invalid player KU_ID")
	}
	switch action {
	case "kick":
		return s.driver.SendCommand(clusterID, "master", fmt.Sprintf(`TheNet:Kick("%s")`, kuID))
	case "ban":
		if err := s.driver.SendCommand(clusterID, "master", fmt.Sprintf(`TheNet:Ban("%s")`, kuID)); err != nil {
			return err
		}
		blocks, _ := s.fs.ReadListFile(clusterID, "blocklist.txt")
		blocks = append(blocks, kuID)
		return s.fs.WriteListFile(clusterID, "blocklist.txt", blocks)
	case "revive":
		cmd := fmt.Sprintf(`for _,p in ipairs(AllPlayers) do if p.userid=="%s" and p:HasTag("playerghost") then p:PushEvent("respawnfromghost") end end`, kuID)
		return s.driver.SendCommand(clusterID, "master", cmd)
	default:
		return apperr.Newf(apperr.CodeUnknownPlayerAction, map[string]any{"action": action}, "unknown player action: %s", action)
	}
}

func (s *ClusterService) ReadRecentChat(clusterID string, limit int) ([]runtime.ChatMessage, error) {
	return s.driver.ReadRecentChat(clusterID, limit)
}

func (s *ClusterService) TriggerWorldProbe(clusterID string) error {
	return s.driver.TriggerProbe(clusterID)
}

func (s *ClusterService) ensureTokenReady(clusterID string) error {
	tok, err := s.fs.ReadClusterToken(clusterID)
	if err != nil {
		return err
	}
	if tok != "" {
		return nil
	}
	st, err := s.store.GetSystemSettings(true)
	if err != nil {
		return err
	}
	if st.DefaultClusterToken != "" {
		return s.fs.WriteClusterToken(clusterID, st.DefaultClusterToken)
	}
	if s.driver.Mode() == "mock" {
		// Mock mode does not require a real Klei token.
		return nil
	}
	return apperr.New(apperr.CodeClusterTokenMissing, "cluster_token.txt is empty and no global default Klei token is configured")
}

func (s *ClusterService) ensureLevelDataReady(clusterID, shard string) {
	if !s.fs.HasLevelData(clusterID, shard) {
		return
	}
	raw, err := s.fs.ReadLevelData(clusterID, shard)
	if err != nil {
		return
	}
	patched, changed, err := lua.EnsureLevelDataDefaults(raw, shard)
	if err != nil || !changed {
		return
	}
	_ = s.fs.WriteLevelData(clusterID, shard, patched)
}

func (s *ClusterService) StartShard(ctx context.Context, clusterID, shard string) error {
	return s.startShard(ctx, clusterID, shard, false)
}

func (s *ClusterService) startShard(ctx context.Context, clusterID, shard string, waitForMaster bool) error {
	detail, err := s.GetCluster(clusterID)
	if err != nil {
		return err
	}
	normShard := strings.ToLower(shard)
	if normShard == "caves" && !detail.Meta.CavesEnabled {
		return apperr.New(apperr.CodeCavesDisabled, "caves shard is disabled for this cluster")
	}
	if err := s.ensureTokenReady(clusterID); err != nil {
		return err
	}
	s.ensureLevelDataReady(clusterID, normShard)
	st, _ := s.store.GetSystemSettings(false)
	arch := "32"
	if st != nil && st.DSTArch != "" {
		arch = st.DSTArch
	}
	opts := runtime.StartOptions{
		AutoRestart: detail.Meta.AutoRestart,
		Arch:        arch,
	}
	shouldWaitMaster := waitForMaster && normShard == "caves"
	if shouldWaitMaster || s.modSvc != nil {
		modSvc := s.modSvc
		opts.Prepare = func(prepCtx context.Context, logFn func(level, msg string)) error {
			if shouldWaitMaster {
				if err := s.waitForMasterReady(prepCtx, clusterID, logFn); err != nil {
					return err
				}
			}
			if modSvc != nil {
				return modSvc.EnsureShardModsReady(prepCtx, clusterID, normShard, logFn)
			}
			return nil
		}
	}
	return s.driver.StartShard(ctx, clusterID, normShard, opts)
}

func (s *ClusterService) waitForMasterReady(ctx context.Context, clusterID string, logFn func(level, msg string)) error {
	emit := func(level, msg string) {
		if logFn != nil {
			logFn(level, msg)
		}
	}

	st := s.driver.GetShardStatus(clusterID, "master")
	if st.State == runtime.StateRunning {
		return nil
	}
	if isMasterLaunchAborted(st) {
		emit("system", "[walrus] Forest (Master) is not starting; cancelled Caves launch.")
		return context.Canceled
	}

	emit("system", "[walrus] Staggered startup: waiting for Forest (Master) shard to finish loading before launching Caves...")

	poll := s.staggerPollInterval
	if poll <= 0 {
		poll = defaultStaggerPollInterval
	}
	timeout := s.staggerWaitTimeout
	if timeout <= 0 {
		timeout = defaultStaggerWaitTimeout
	}

	ticker := time.NewTicker(poll)
	defer ticker.Stop()
	timer := time.NewTimer(timeout)
	defer timer.Stop()

	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-timer.C:
			emit("warn", "[walrus] Timed out waiting for Forest (Master) to finish loading; launching Caves now.")
			return nil
		case <-ticker.C:
			st := s.driver.GetShardStatus(clusterID, "master")
			if st.State == runtime.StateRunning {
				emit("system", "[walrus] Forest (Master) is ready; launching Caves shard...")
				return nil
			}
			if isMasterLaunchAborted(st) {
				emit("system", "[walrus] Forest (Master) stopped or failed before becoming ready; cancelled Caves launch.")
				return context.Canceled
			}
		}
	}
}

func isMasterLaunchAborted(st runtime.ShardStatus) bool {
	switch st.State {
	case runtime.StateStopped, runtime.StateStopping:
		return true
	case runtime.StateCrashed:
		return !st.AutoRestartPending
	default:
		return false
	}
}

func (s *ClusterService) StopShard(ctx context.Context, clusterID, shard string) error {
	return s.driver.StopShard(ctx, clusterID, shard)
}

func (s *ClusterService) StartCluster(ctx context.Context, clusterID string) error {
	detail, err := s.GetCluster(clusterID)
	if err != nil {
		return err
	}
	if err := s.startShard(ctx, clusterID, "master", false); err != nil {
		return err
	}
	// When Caves idle sleep is enabled, leave Caves stopped on cluster boot to save RAM
	// until a player wakes it via the panel or in-game chat (#开洞 / #caves).
	if detail.Meta.CavesEnabled && !detail.Meta.CavesIdleSleep {
		_ = s.startShard(ctx, clusterID, "caves", true)
	}
	return nil
}

func (s *ClusterService) StopCluster(ctx context.Context, clusterID string) error {
	detail, err := s.GetCluster(clusterID)
	if err != nil {
		return err
	}
	if detail.Meta.CavesEnabled {
		_ = s.driver.StopShard(ctx, clusterID, "caves")
	}
	return s.driver.StopShard(ctx, clusterID, "master")
}

func (s *ClusterService) RestartCluster(ctx context.Context, clusterID string) error {
	if err := s.StopCluster(ctx, clusterID); err != nil {
		return err
	}
	return s.StartCluster(ctx, clusterID)
}

func (s *ClusterService) SendCommand(clusterID, shard, command string) error {
	return s.driver.SendCommand(clusterID, shard, command)
}

func (s *ClusterService) DeleteCluster(ctx context.Context, clusterID string) error {
	if err := dst.ValidateClusterID(clusterID); err != nil {
		return err
	}
	_ = s.driver.StopShard(ctx, clusterID, "caves")
	_ = s.driver.StopShard(ctx, clusterID, "master")

	dir, err := s.fs.ClusterDir(clusterID)
	if err != nil {
		return err
	}
	if err := os.RemoveAll(dir); err != nil {
		return err
	}
	return s.store.DeleteClusterMeta(clusterID)
}

func clampCavesIdleMinutes(m int) int {
	if m <= 0 {
		return defaultCavesIdleMinutes
	}
	if m < minCavesIdleMinutes {
		return minCavesIdleMinutes
	}
	if m > maxCavesIdleMinutes {
		return maxCavesIdleMinutes
	}
	return m
}

// StartBackgroundMonitors starts periodic background checks (such as Caves idle auto-sleep).
func (s *ClusterService) StartBackgroundMonitors() {
	s.monitorMu.Lock()
	defer s.monitorMu.Unlock()
	if s.monitorCancel != nil {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	s.monitorCancel = cancel
	s.monitorDone = done

	interval := s.cavesIdleCheckInterval
	if interval <= 0 {
		interval = defaultCavesIdleCheckInterval
	}
	go func() {
		defer close(done)
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				s.checkIdleCavesOnce(ctx)
			}
		}
	}()
}

// StopBackgroundMonitors gracefully stops background cluster monitors.
func (s *ClusterService) StopBackgroundMonitors() {
	s.monitorMu.Lock()
	cancel := s.monitorCancel
	done := s.monitorDone
	s.monitorCancel = nil
	s.monitorDone = nil
	s.monitorMu.Unlock()

	if cancel != nil {
		cancel()
	}
	if done != nil {
		<-done
	}
}

func (s *ClusterService) checkIdleCavesOnce(ctx context.Context) {
	metas, err := s.store.ListClustersMeta()
	if err != nil {
		return
	}
	now := time.Now().UTC()
	for _, meta := range metas {
		if !meta.CavesEnabled || !meta.CavesIdleSleep {
			continue
		}
		act := s.driver.GetCavesActivity(meta.ClusterID)
		if !act.Running || !act.HasPlayerSample || act.PlayerCount > 0 {
			continue
		}
		idleMin := clampCavesIdleMinutes(meta.CavesIdleMinutes)
		if now.Sub(act.LastActiveAt) < time.Duration(idleMin)*time.Minute {
			continue
		}
		s.sleepCavesShard(ctx, meta.ClusterID, idleMin)
	}
}

func (s *ClusterService) sleepCavesShard(ctx context.Context, clusterID string, idleMinutes int) {
	s.cavesOpsMu.Lock()
	if s.cavesSleeping[clusterID] {
		s.cavesOpsMu.Unlock()
		return
	}
	s.cavesSleeping[clusterID] = true
	s.cavesOpsMu.Unlock()

	go func() {
		defer func() {
			s.cavesOpsMu.Lock()
			delete(s.cavesSleeping, clusterID)
			s.cavesOpsMu.Unlock()
		}()
		msg := fmt.Sprintf("洞穴已无人超过 %d 分钟，已自动存档休眠以节省内存（公屏发送 #开洞 可随时唤醒）", idleMinutes)
		s.announceOnMaster(clusterID, msg)
		stopCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
		defer cancel()
		if err := s.driver.StopShard(stopCtx, clusterID, "caves"); err != nil {
			slog.Warn("caves idle auto-sleep failed", "cluster_id", clusterID, "err", err)
		} else {
			slog.Info("caves shard entered idle sleep", "cluster_id", clusterID, "idle_minutes", idleMinutes)
		}
	}()
}

func (s *ClusterService) announceOnMaster(clusterID, message string) {
	if st := s.driver.GetShardStatus(clusterID, "master"); st.State != runtime.StateRunning {
		return
	}
	_ = s.driver.SendCommand(clusterID, "master", "c_announce("+lua.QuoteString(message)+")")
}

func isCavesWakeCommand(text string) bool {
	switch strings.ToLower(strings.TrimSpace(text)) {
	case "#开洞", "#洞穴", "#开启洞穴", "#唤醒洞穴", "#caves", "#cave", "!caves", "!cave":
		return true
	default:
		return false
	}
}

func isCavesSleepCommand(text string) bool {
	switch strings.ToLower(strings.TrimSpace(text)) {
	case "#关洞", "#休眠洞穴", "#sleepcaves", "!sleepcaves":
		return true
	default:
		return false
	}
}

func (s *ClusterService) handleChatMessage(clusterID, shard string, msg runtime.ChatMessage) {
	if shard != "master" || msg.Kind != "say" {
		return
	}
	if isCavesWakeCommand(msg.Message) {
		s.handleChatWakeCaves(clusterID)
		return
	}
	if isCavesSleepCommand(msg.Message) {
		s.handleChatSleepCaves(clusterID)
	}
}

func (s *ClusterService) handleChatWakeCaves(clusterID string) {
	meta, err := s.store.GetClusterMeta(clusterID)
	if err != nil || !meta.CavesEnabled {
		return
	}
	st := s.driver.GetShardStatus(clusterID, "caves")
	switch st.State {
	case runtime.StateRunning:
		s.announceOnMaster(clusterID, "洞穴已在线，可以直接跳洞进入。")
		return
	case runtime.StateStarting:
		s.announceOnMaster(clusterID, "洞穴正在启动中，请稍候…")
		return
	case runtime.StateStopping:
		s.announceOnMaster(clusterID, "洞穴正在保存休眠，请数秒后再试。")
		return
	}

	s.cavesOpsMu.Lock()
	if s.cavesWaking[clusterID] {
		s.cavesOpsMu.Unlock()
		s.announceOnMaster(clusterID, "洞穴正在启动中，请稍候…")
		return
	}
	s.cavesWaking[clusterID] = true
	s.cavesOpsMu.Unlock()

	s.announceOnMaster(clusterID, "收到唤醒指令，正在启动洞穴分片（约 30–60 秒），就绪后将全服通知…")
	if err := s.StartShard(context.Background(), clusterID, "caves"); err != nil {
		s.cavesOpsMu.Lock()
		delete(s.cavesWaking, clusterID)
		s.cavesOpsMu.Unlock()
		s.announceOnMaster(clusterID, "洞穴唤醒失败，请管理员查看面板日志。")
		return
	}

	go s.waitAndAnnounceCavesReady(clusterID)
}

func (s *ClusterService) waitAndAnnounceCavesReady(clusterID string) {
	defer func() {
		s.cavesOpsMu.Lock()
		delete(s.cavesWaking, clusterID)
		s.cavesOpsMu.Unlock()
	}()
	poll := s.staggerPollInterval
	if poll <= 0 {
		poll = defaultStaggerPollInterval
	}
	timeout := s.staggerWaitTimeout
	if timeout <= 0 {
		timeout = defaultStaggerWaitTimeout
	}
	ticker := time.NewTicker(poll)
	defer ticker.Stop()
	timer := time.NewTimer(timeout)
	defer timer.Stop()

	for {
		select {
		case <-timer.C:
			return
		case <-ticker.C:
			st := s.driver.GetShardStatus(clusterID, "caves")
			if st.State == runtime.StateRunning {
				s.announceOnMaster(clusterID, "洞穴已就绪，现在可以跳洞进入！")
				return
			}
			if st.State == runtime.StateStopped || st.State == runtime.StateCrashed {
				s.announceOnMaster(clusterID, "洞穴启动失败或已中止，请查看面板日志。")
				return
			}
		}
	}
}

func (s *ClusterService) handleChatSleepCaves(clusterID string) {
	meta, err := s.store.GetClusterMeta(clusterID)
	if err != nil || !meta.CavesEnabled || !meta.CavesIdleSleep {
		return
	}
	act := s.driver.GetCavesActivity(clusterID)
	if !act.Running {
		s.announceOnMaster(clusterID, "洞穴当前已处于休眠状态。")
		return
	}
	if !act.HasPlayerSample || act.PlayerCount > 0 {
		s.announceOnMaster(clusterID, "洞穴内仍有玩家（或在线状态尚未同步），暂不能休眠。")
		return
	}
	s.announceOnMaster(clusterID, "正在存档并休眠洞穴分片以释放内存（发送 #开洞 可随时唤醒）…")
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	_ = s.driver.StopShard(ctx, clusterID, "caves")
}
