import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Flower2,
  Link2,
  Loader2,
  Play,
  Plus,
  RotateCw,
  Search,
  Server,
  Sliders,
  Snowflake,
  Square,
  Sun,
  Terminal,
  Upload,
  Users,
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatCharacterName, formatConnectCommand } from '@/lib/dst'
import { cn, formatUptime, getClusterHealth } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { OPEN_COMMAND_EVENT } from '@/components/AppShell'
import { Button, buttonVariants } from '@/components/ui/button'
import { CopyButton, copyTextWithFallback } from '@/components/ui/copy-button'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import { DSTClockDial, DSTClockHeroDial, ShardStateBadge } from '@/components/StatusBadge'
import { RibbonFlag, SparkleAccent, type ShelfTone } from '@/components/RibbonFlag'
import { ImportClusterDialog } from '@/components/ImportClusterDialog'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { QueryErrorCard } from '@/components/QueryErrorCard'
import { CharacterAvatar } from '@/components/CharacterAvatar'
import type { AuditLog, ClusterSummary, HostMetrics, ShardStatus, SteamStatus } from '@/types/api'

type ClusterFilter = 'all' | 'running' | 'stopped'

const FILTER_MIN_CLUSTERS = 4
const MAX_CARD_AVATARS = 4

const isClusterActive = (c: ClusterSummary) =>
  c.master_status.state === 'running' ||
  c.master_status.state === 'starting' ||
  (c.caves_enabled && (c.caves_status?.state === 'running' || c.caves_status?.state === 'starting'))

const clusterName = (c: ClusterSummary) => c.cluster_name || c.cluster_id

const isCrashed = (c: ClusterSummary) =>
  getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep) === 'crashed'

const crashErrors = (c: ClusterSummary) =>
  [c.master_status, c.caves_enabled ? c.caves_status : undefined]
    .filter((s): s is ShardStatus => Boolean(s && s.state === 'crashed' && s.last_error))
    .map((s) => s.last_error as string)

const crashedShardNames = (c: ClusterSummary, t: TFunction) =>
  [
    c.master_status.state === 'crashed' ? t('common.masterShort') : null,
    c.caves_enabled && c.caves_status?.state === 'crashed' ? t('common.cavesShort') : null,
  ].filter((x): x is string => Boolean(x))

type CrashDiagnosisKind = { kind: 'mod'; modId: string } | { kind: 'oom' } | null

function diagnoseCrash(errors: string[]): CrashDiagnosisKind {
  const text = errors.join('\n')
  const mod = text.match(/workshop-(\d+)/)
  if (mod) return { kind: 'mod', modId: mod[1] }
  if (/out of memory|cannot allocate memory|bad_alloc/i.test(text)) return { kind: 'oom' }
  return null
}

function formatWhen(iso: string | undefined, locale: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const diffSec = Math.round((d.getTime() - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (Math.abs(diffSec) < 60) return rtf.format(diffSec, 'second')
  if (Math.abs(diffSec) < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (Math.abs(diffSec) < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  return d.toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatShortTime(iso: string | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

const isAutoRecovering = (c: ClusterSummary) =>
  Boolean(
    (c.master_status.state === 'crashed' && c.master_status.auto_restart_pending) ||
      (c.caves_enabled && c.caves_status?.state === 'crashed' && c.caves_status.auto_restart_pending),
  )

const PLACEHOLDER_MOD_NAME = /^(工坊模组|Workshop Mod) #\d+$/

const lastCrashAt = (c: ClusterSummary) =>
  [c.master_status.last_crash_at, c.caves_enabled ? c.caves_status?.last_crash_at : undefined]
    .filter((x): x is string => Boolean(x))
    .sort()
    .pop()

const totalRestarts = (c: ClusterSummary) =>
  (c.master_status.restart_count ?? 0) + (c.caves_enabled ? (c.caves_status?.restart_count ?? 0) : 0)

function pickShelfTone(c: ClusterSummary, idx: number): ShelfTone {
  if (isCrashed(c)) return 'blush'
  // Always differentiate active worlds across pastel shelf boards (season rides inside the clock & season pill).
  const cycle: ShelfTone[] = ['mint', 'sky', 'lilac', 'butter', 'blush']
  return cycle[idx % cycle.length]
}

const SHELF_STYLES: Record<ShelfTone, { bg: string; border: string; ink: string }> = {
  blush: { bg: 'var(--shelf-blush)', border: 'var(--shelf-blush-border)', ink: 'var(--shelf-blush-ink)' },
  mint: { bg: 'var(--shelf-mint)', border: 'var(--shelf-mint-border)', ink: 'var(--shelf-mint-ink)' },
  sky: { bg: 'var(--shelf-sky)', border: 'var(--shelf-sky-border)', ink: 'var(--shelf-sky-ink)' },
  lilac: { bg: 'var(--shelf-lilac)', border: 'var(--shelf-lilac-border)', ink: 'var(--shelf-lilac-ink)' },
  butter: { bg: 'var(--shelf-butter)', border: 'var(--shelf-butter-border)', ink: 'var(--shelf-butter-ink)' },
  dormant: { bg: 'var(--shelf-dormant)', border: 'var(--shelf-dormant-border)', ink: 'var(--shelf-dormant-ink)' },
}

const AVATAR_RING_TINTS = [
  'var(--shelf-blush)',
  'var(--shelf-lilac)',
  'var(--shelf-mint)',
  'var(--shelf-butter)',
  'var(--shelf-sky)',
]

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const isEn = i18n.language === 'en-US'
  const { user } = useAuth()
  const qc = useQueryClient()
  const navigate = useNavigate()

  const [importOpen, setImportOpen] = useState(false)
  const [clusterFilter, setClusterFilter] = useState<ClusterFilter>('all')
  const [busyClusterId, setBusyClusterId] = useState<string | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)
  const [stopAllConfirmOpen, setStopAllConfirmOpen] = useState(false)
  const [startedHere, setStartedHere] = useState<Set<string>>(() => new Set())
  const [pendingAction, setPendingAction] = useState<{ kind: 'stop' | 'restart'; cluster: ClusterSummary } | null>(null)

  const { data: metricsData } = useQuery({
    queryKey: ['system-metrics'],
    queryFn: api.metrics,
    refetchInterval: 4000,
  })
  const { data: publicIpData } = useQuery({
    queryKey: ['system-public-ip'],
    queryFn: api.publicIP,
    staleTime: 10 * 60 * 1000,
    retry: false,
  })
  const {
    data: clustersData,
    isLoading,
    isError: clustersErrorFlag,
    error: clustersError,
    refetch: refetchClusters,
    dataUpdatedAt: clustersUpdatedAt,
  } = useQuery({
    queryKey: ['clusters'],
    queryFn: api.listClusters,
    refetchInterval: 4000,
  })
  const { data: steamData } = useQuery({
    queryKey: ['steam-status'],
    queryFn: api.steamStatus,
    refetchInterval: 30000,
  })

  const isAdmin = user?.role === 'admin'
  const { data: auditData } = useQuery({
    queryKey: ['dashboard-recent-audit'],
    queryFn: () => api.auditLogs(6),
    enabled: isAdmin,
    staleTime: 15000,
    retry: false,
  })

  const metrics = metricsData?.metrics
  const connectHost = publicIpData?.ip || window.location.hostname
  const clusters = clustersData?.clusters ?? []
  const steamStatus = steamData?.status
  const serverInstalled = steamStatus ? steamStatus.installed : true
  const enforceStartPrereqs = steamStatus ? steamStatus.runtime_mode !== 'mock' : false

  const onlineClusters = clusters.filter(
    (c) => c.master_status.state === 'running' || c.caves_status?.state === 'running',
  )
  const allCrashedClusters = clusters.filter(isCrashed)
  const totalOnlinePlayers = clusters.reduce((sum, c) => sum + (c.world_info?.online_players?.length ?? 0), 0)
  const operableClusters = clusters.filter((c) => c.effective_role === 'admin' || c.effective_role === 'operator')

  const startBlockReason = (c: ClusterSummary): string | null => {
    if (!enforceStartPrereqs) return null
    if (!serverInstalled) return t('dashboard.startBlockedNoServer')
    if (!c.has_token) return t('dashboard.startBlockedNoToken')
    return null
  }

  const stoppedOperable = operableClusters.filter((c) => !isClusterActive(c) && !isCrashed(c))
  const batchStartTargets = stoppedOperable.filter((c) => !startBlockReason(c))
  const batchStopTargets = operableClusters.filter(
    (c) => c.master_status.state === 'running' || c.caves_status?.state === 'running',
  )
  const playersOnStop = batchStopTargets
    .map((c) => ({ name: clusterName(c), count: c.world_info?.online_players?.length ?? 0 }))
    .filter((x) => x.count > 0)
  const playersOnStopTotal = playersOnStop.reduce((sum, x) => sum + x.count, 0)

  const filteredClusters = clusters.filter((c) => {
    const running = c.master_status.state === 'running' || c.caves_status?.state === 'running'
    if (clusterFilter === 'running') return running
    if (clusterFilter === 'stopped') return !running
    return true
  })

  const afterClusterChange = () => void qc.invalidateQueries({ queryKey: ['clusters'] })

  const startMut = useMutation({
    mutationFn: (id: string) => {
      setBusyClusterId(id)
      return api.startCluster(id)
    },
    onSuccess: (_, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.success(t('dashboard.toastStarting', { name: target ? clusterName(target) : id }))
      setStartedHere((prev) => new Set(prev).add(id))
      afterClusterChange()
    },
    onError: (err: Error, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.error(t('dashboard.toastStartFailed', { name: target ? clusterName(target) : id }), {
        description: err.message,
      })
    },
    onSettled: () => setBusyClusterId(null),
  })

  const stopMut = useMutation({
    mutationFn: (id: string) => {
      setBusyClusterId(id)
      return api.stopCluster(id)
    },
    onSuccess: (_, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.success(t('dashboard.toastStopped', { name: target ? clusterName(target) : id }))
      setPendingAction(null)
      afterClusterChange()
    },
    onError: (err: Error, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.error(t('dashboard.toastStopFailed', { name: target ? clusterName(target) : id }), {
        description: err.message,
      })
    },
    onSettled: () => setBusyClusterId(null),
  })

  const restartMut = useMutation({
    mutationFn: (id: string) => {
      setBusyClusterId(id)
      return api.restartCluster(id)
    },
    onSuccess: (_, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.success(t('dashboard.toastRestarted', { name: target ? clusterName(target) : id }))
      setPendingAction(null)
      afterClusterChange()
    },
    onError: (err: Error, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.error(t('dashboard.toastRestartFailed', { name: target ? clusterName(target) : id }), {
        description: err.message,
      })
    },
    onSettled: () => setBusyClusterId(null),
  })

  const wakeCavesMut = useMutation({
    mutationFn: (id: string) => {
      setBusyClusterId(id)
      return api.startCluster(id, 'caves')
    },
    onSuccess: (_, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.success(t('dashboard.toastWakingCaves', { name: target ? clusterName(target) : id }))
      afterClusterChange()
    },
    onError: (err: Error, id) => {
      const target = clusters.find((c) => c.cluster_id === id)
      toast.error(t('dashboard.toastStartFailed', { name: target ? clusterName(target) : id }), {
        description: err.message,
      })
    },
    onSettled: () => setBusyClusterId(null),
  })

  const startCrashedShards = async (c: ClusterSummary) => {
    const shards = (['master', 'caves'] as const).filter((sh) =>
      sh === 'master' ? c.master_status.state === 'crashed' : c.caves_enabled && c.caves_status?.state === 'crashed',
    )
    setBusyClusterId(c.cluster_id)
    try {
      for (const sh of shards) await api.startCluster(c.cluster_id, sh)
      toast.success(
        t('dashboard.toastShardRestarting', { name: clusterName(c), shards: crashedShardNames(c, t).join('、') }),
      )
    } catch (err) {
      toast.error(t('dashboard.toastStartFailed', { name: clusterName(c) }), {
        description: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setBusyClusterId(null)
      afterClusterChange()
    }
  }

  const requestClusterAction = (kind: 'stop' | 'restart', c: ClusterSummary) => {
    const players = c.world_info?.online_players?.length ?? 0
    if (players > 0) {
      setPendingAction({ kind, cluster: c })
    } else if (kind === 'stop') {
      stopMut.mutate(c.cluster_id)
    } else {
      restartMut.mutate(c.cluster_id)
    }
  }

  const runBatch = async (kind: 'start' | 'stop', targets: ClusterSummary[]) => {
    if (targets.length === 0) return
    setBatchBusy(true)
    try {
      const results = await Promise.allSettled(
        targets.map((c) => (kind === 'start' ? api.startCluster(c.cluster_id) : api.stopCluster(c.cluster_id))),
      )
      const failures = results.flatMap((r, i) =>
        r.status === 'rejected'
          ? [`${clusterName(targets[i])}：${r.reason instanceof Error ? r.reason.message : String(r.reason)}`]
          : [],
      )
      const ok = targets.length - failures.length
      const doneKey = kind === 'start' ? 'dashboard.batchStartDone' : 'dashboard.batchStopDone'
      if (failures.length === 0) {
        toast.success(t(doneKey, { count: ok }))
      } else if (ok === 0) {
        toast.error(t(kind === 'start' ? 'dashboard.batchStartFailed' : 'dashboard.batchStopFailed'), {
          description: failures.join('\n'),
        })
      } else {
        toast.warning(t('dashboard.batchPartial', { ok, total: targets.length }), {
          description: failures.join('\n'),
        })
      }
      if (kind === 'stop') setStopAllConfirmOpen(false)
      afterClusterChange()
    } finally {
      setBatchBusy(false)
    }
  }

  const tokenMissing = clusters.filter((c) => !c.has_token)
  const showHeaderCreate = isAdmin && clusters.length > 0
  const showFilter = clusters.length >= FILTER_MIN_CLUSTERS
  const showBatchStart = stoppedOperable.length >= 2
  const showBatchStop = batchStopTargets.length >= 2

  const stillComingUp = (c: ClusterSummary) => startedHere.has(c.cluster_id) && c.master_status.state === 'starting'
  // Order shelf cards: crashed worlds lead first (badge #1), followed by active worlds.
  const shelfClusters = [
    ...filteredClusters.filter((c) => isCrashed(c)),
    ...filteredClusters.filter((c) => !isCrashed(c) && isClusterActive(c) && !stillComingUp(c)),
  ]
  const asleepClusters = filteredClusters.filter((c) => (!isClusterActive(c) && !isCrashed(c)) || stillComingUp(c))

  useEffect(() => {
    setStartedHere((prev) => {
      const next = new Set(
        [...prev].filter((id) => clusters.find((c) => c.cluster_id === id)?.master_status.state === 'starting'),
      )
      return next.size === prev.size ? prev : next
    })
  }, [clusters])

  const prevHealth = useRef<Record<string, string>>({})
  const [liveMessage, setLiveMessage] = useState('')
  useEffect(() => {
    const messages: string[] = []
    for (const c of clusters) {
      const h = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
      const before = prevHealth.current[c.cluster_id]
      if (before && before !== h) {
        if (h === 'crashed') messages.push(t('dashboard.liveCrashed', { name: clusterName(c) }))
        else if (h === 'running') messages.push(t('dashboard.liveRunning', { name: clusterName(c) }))
        else if (h === 'stopped') messages.push(t('dashboard.liveStopped', { name: clusterName(c) }))
      }
      prevHealth.current[c.cluster_id] = h
    }
    if (messages.length > 0) setLiveMessage(messages.join('；'))
  }, [clusters, t])

  // Aggregate real online survivors across all active worlds for the bottom roster card
  const allOnlineSurvivors = clusters.flatMap((c) =>
    (c.world_info?.online_players ?? []).map((p) => ({
      ...p,
      clusterId: c.cluster_id,
      clusterTitle: clusterName(c),
    })),
  )

  return (
    <div className="space-y-4">
      {/* 1. Command-First Header Bar */}
      <header className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="hidden lg:inline-flex items-center gap-1.5 shrink-0">
          <h1 className="font-display text-[25px] font-bold tracking-[-0.01em] text-foreground">
            {t('dashboard.consoleBrandTitle')}
          </h1>
          <SparkleAccent className="h-5 w-5 -mt-1" />
        </div>
        <h1 className="sr-only lg:hidden">{t('dashboard.consoleBrandTitle')}</h1>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN_COMMAND_EVENT))}
          className="flex-1 min-w-[220px] max-w-2xl h-11 rounded-full border-[1.5px] border-[var(--border-strong)] bg-card px-4 flex items-center justify-between gap-3 text-[13px] text-muted-foreground shadow-[0_3px_12px_-6px_rgba(42,47,90,0.18)] hover:border-[var(--ink-border)] hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pressable"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Search className="h-4 w-4 shrink-0 text-foreground/75" aria-hidden="true" />
            <span className="truncate">{t('dashboard.commandBarPlaceholder')}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 shrink-0" aria-hidden="true">
            <kbd className="rounded-md border border-border bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground/80">
              Ctrl
            </kbd>
            <kbd className="rounded-md border border-border bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground/80">
              K
            </kbd>
          </span>
        </button>

        {showHeaderCreate && (
          <div className="hidden sm:flex items-center gap-2.5 ml-auto shrink-0">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              {t('importCluster.btn')}
            </Button>
            <Button variant="default" onClick={() => navigate('/clusters/new')}>
              <Plus className="h-4 w-4" />
              {t('dashboard.createCluster')}
            </Button>
          </div>
        )}
      </header>

      {/* 2. Unified 4-Segment Pastel Summary Ribbon */}
      {!isLoading && (
        <SummaryRibbon
          onlineCount={onlineClusters.length}
          playerCount={totalOnlinePlayers}
          crashedClusters={allCrashedClusters}
          metrics={metrics}
          steamStatus={steamStatus}
          isAdmin={isAdmin}
        />
      )}

      {/* Setup Blockers (only when truly blocking starts: never contradict active worlds or mock runtime) */}
      <SetupNotices
        items={[
          ...(isAdmin && steamStatus && !steamStatus.installed && enforceStartPrereqs && onlineClusters.length === 0 && clusters.length > 0
            ? [
                {
                  key: 'server',
                  title: t('dashboard.serverMissingTitle'),
                  desc: t('dashboard.serverMissingDesc'),
                  href: '/steam',
                  action: t('dashboard.goSteamSetup'),
                },
              ]
            : []),
          ...(tokenMissing.length > 0
            ? [
                {
                  key: 'token',
                  title:
                    tokenMissing.length === 1
                      ? t('dashboard.tokenMissingOneTitle', { name: clusterName(tokenMissing[0]) })
                      : t('dashboard.tokensMissingTitle', { count: tokenMissing.length }),
                  desc: (
                    <>
                      {t('dashboard.tokenMissingWhy')}
                      <br />
                      {t('dashboard.tokenWherePrefix')}
                      <a
                        href="https://accounts.klei.com/account/game/servers?game=DontStarveTogether"
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-foreground underline underline-offset-2 hover:opacity-80"
                      >
                        accounts.klei.com
                      </a>
                      {t('dashboard.tokenWhereSuffix')}
                      {isAdmin ? t('dashboard.tokensMissingFix') : t('dashboard.tokenAskOwner')}
                    </>
                  ),
                  href: isAdmin ? '/settings' : undefined,
                  action: t('dashboard.goSettingsToken'),
                },
              ]
            : []),
        ]}
      />

      {/* Optional Filter & Batch Bar (shown only when 4+ clusters or batchable) */}
      {(showFilter || showBatchStart || showBatchStop) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {showFilter ? (
            <div
              role="group"
              aria-label={t('dashboard.filterLabel')}
              className="inline-flex items-center rounded-full border-[1.5px] border-border bg-card p-1 text-xs shadow-xs"
            >
              {(
                [
                  { key: 'all', label: `${t('dashboard.filterAll')} ${clusters.length}` },
                  { key: 'running', label: `${t('dashboard.filterRunning')} ${onlineClusters.length}` },
                  { key: 'stopped', label: `${t('dashboard.filterStopped')} ${clusters.length - onlineClusters.length}` },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={clusterFilter === item.key}
                  onClick={() => setClusterFilter(item.key)}
                  className={cn(
                    'min-h-7 rounded-full px-3.5 font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    clusterFilter === item.key
                      ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] border border-[var(--shelf-lilac-border)]'
                      : 'text-muted-foreground hover:text-foreground border border-transparent',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {showBatchStart && (
              <Button
                size="sm"
                variant="outline"
                disabled={batchBusy || batchStartTargets.length === 0}
                title={batchStartTargets.length === 0 ? (startBlockReason(stoppedOperable[0]) ?? undefined) : undefined}
                onClick={() => void runBatch('start', batchStartTargets)}
              >
                <Play className="h-3.5 w-3.5" />
                {t('dashboard.startAllClusters')}
              </Button>
            )}
            {showBatchStop && (
              <Button size="sm" variant="warning" disabled={batchBusy} onClick={() => setStopAllConfirmOpen(true)}>
                <Square className="h-3 w-3" />
                {t('dashboard.stopAllClusters')}
              </Button>
            )}
          </div>
        </div>
      )}

      {clustersErrorFlag && clustersData && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl border-[1.5px] border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] px-4 py-2.5 text-[13px] font-medium text-[var(--shelf-butter-ink)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('dashboard.staleData', { seconds: Math.max(1, Math.round((Date.now() - clustersUpdatedAt) / 1000)) })}
        </p>
      )}

      {/* 3. Main 3-Column Collectible World Catalog Shelf + Dormant Archive Strip */}
      <section aria-label={t('dashboard.clustersHeading')} className="space-y-4">
        {isLoading ? (
          <DashboardSkeleton />
        ) : clustersErrorFlag && !clustersData ? (
          <QueryErrorCard error={clustersError} onRetry={() => void refetchClusters()} />
        ) : clusters.length === 0 ? (
          <EmptyLobby
            isAdmin={isAdmin}
            serverInstalled={serverInstalled}
            onCreate={() => navigate('/clusters/new')}
            onImport={() => setImportOpen(true)}
          />
        ) : filteredClusters.length === 0 ? (
          <div className="rounded-[20px] border-[1.5px] border-dashed border-[var(--border-strong)] bg-card/70 py-10 px-4 text-center text-[13px] text-muted-foreground">
            {t('dashboard.filterEmpty')}
          </div>
        ) : (
          <>
            {shelfClusters.length > 0 && (
              <div
                className={cn(
                  'grid gap-5 items-stretch',
                  shelfClusters.length === 1
                    ? 'grid-cols-1 max-w-xl'
                    : shelfClusters.length === 2
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
                )}
              >
                {shelfClusters.map((c, idx) => (
                  <WorldShelfCard
                    key={c.cluster_id}
                    rank={idx + 1}
                    tone={pickShelfTone(c, idx)}
                    cluster={c}
                    connectHost={connectHost}
                    hostIsGuess={!publicIpData?.ip}
                    isAdmin={isAdmin}
                    isEn={isEn}
                    busy={busyClusterId === c.cluster_id || batchBusy}
                    restarting={busyClusterId === c.cluster_id && restartMut.isPending}
                    startBlockReason={startBlockReason(c)}
                    onStop={() => requestClusterAction('stop', c)}
                    onRestart={() => requestClusterAction('restart', c)}
                    onWakeCaves={() => wakeCavesMut.mutate(c.cluster_id)}
                    onRecover={() =>
                      isClusterActive(c) ? void startCrashedShards(c) : startMut.mutate(c.cluster_id)
                    }
                  />
                ))}
              </div>
            )}

            {/* Compact Dormant Archive Strip */}
            {asleepClusters.length > 0 && (
              <div
                id="dashboard-asleep"
                className="rounded-[18px] border-[1.5px] border-[var(--shelf-dormant-border)] bg-[var(--shelf-dormant)]/90 px-4 py-3 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-[13px] font-semibold text-[var(--shelf-dormant-ink)]">
                    {t('dashboard.dormantStripLabel', { count: asleepClusters.length })}
                  </span>
                </div>
                <ul className="divide-y divide-[var(--shelf-dormant-border)]/70">
                  {asleepClusters.map((c) => (
                    <DormantWorldRow
                      key={c.cluster_id}
                      cluster={c}
                      busy={busyClusterId === c.cluster_id || batchBusy}
                      startBlockReason={startBlockReason(c)}
                      onStart={() => startMut.mutate(c.cluster_id)}
                    />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      {/* 4. Two-Part Operational Footer Band: Live Online Survivors + Real Recent Activity */}
      {!isLoading && clusters.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
          {/* Left: Online Survivors Showcase */}
          <div className="lg:col-span-7 rounded-[20px] sticker-card bg-card p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-bold text-foreground flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{t('dashboard.liveSurvivorsTitle')}</span>
              </h2>
              <span className="rounded-full bg-[var(--shelf-mint)] border border-[var(--shelf-mint-border)] px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-[var(--shelf-mint-ink)] tabular-nums">
                {totalOnlinePlayers}
              </span>
            </div>

            {allOnlineSurvivors.length === 0 ? (
              <p className="text-[13px] text-muted-foreground py-3 leading-relaxed">
                {t('dashboard.liveSurvivorsEmpty')}
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2.5">
                {allOnlineSurvivors.map((p, idx) => (
                  <li key={`${p.clusterId}-${p.ku_id || p.name}`}>
                    <Link
                      to={`/clusters/${encodeURIComponent(p.clusterId)}/players`}
                      className="group flex flex-col items-center gap-1 w-[70px] rounded-2xl p-1 hover:bg-[var(--surface-hover)]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <CharacterAvatar
                        prefab={p.prefab}
                        name={p.name}
                        ringBg={AVATAR_RING_TINTS[idx % AVATAR_RING_TINTS.length]}
                        className="h-11 w-11 text-xs transition-transform duration-180 motion-safe:group-hover:-translate-y-0.5"
                      />
                      <span className="w-full truncate text-center text-[11.5px] font-semibold text-foreground leading-tight">
                        {p.name}
                      </span>
                      <span className="max-w-full truncate rounded-full bg-[var(--shelf-lilac)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--shelf-lilac-ink)] leading-none">
                        {p.clusterTitle}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: Recent Real Activity & Status */}
          <div className="lg:col-span-5 rounded-[20px] sticker-card bg-card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-bold text-foreground">
                {t('dashboard.recentEventsTitle')}
              </h2>
              {isAdmin && (
                <Link
                  to="/audit"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('nav.audit')}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            <RecentActivityList
              logs={auditData?.logs ?? []}
              clusters={clusters}
              crashedClusters={allCrashedClusters}
              steamStatus={steamStatus}
              locale={i18n.language}
            />
          </div>
        </section>
      )}

      <p className="sr-only" aria-live="polite">
        {liveMessage}
      </p>

      {/* Mobile compact import shortcut (primary create sits in mobile header) */}
      {showHeaderCreate && (
        <div className="flex sm:hidden">
          <Button variant="outline" className="w-full" onClick={() => setImportOpen(true)}>
            <Upload className="h-3.5 w-3.5" />
            {t('importCluster.btn')}
          </Button>
        </div>
      )}

      <ImportClusterDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(cid) => navigate(`/clusters/${encodeURIComponent(cid)}/overview`)}
      />

      <ConfirmDialog
        open={!!pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return
          if (pendingAction.kind === 'stop') stopMut.mutate(pendingAction.cluster.cluster_id)
          else restartMut.mutate(pendingAction.cluster.cluster_id)
        }}
        title={
          pendingAction?.kind === 'restart'
            ? t('dashboard.restartOnlineConfirmTitle')
            : t('dashboard.stopOnlineConfirmTitle')
        }
        description={t(
          pendingAction?.kind === 'restart' ? 'dashboard.restartOnlineConfirmDesc' : 'dashboard.stopOnlineConfirmDesc',
          {
            name: pendingAction ? clusterName(pendingAction.cluster) : '',
            count: pendingAction?.cluster.world_info?.online_players?.length ?? 0,
          },
        )}
        confirmLabel={pendingAction?.kind === 'restart' ? t('dashboard.restartAll') : t('dashboard.stopAll')}
        tone="warning"
        loading={stopMut.isPending || restartMut.isPending}
      />

      <ConfirmDialog
        open={stopAllConfirmOpen}
        onClose={() => setStopAllConfirmOpen(false)}
        onConfirm={() => void runBatch('stop', batchStopTargets)}
        title={t('dashboard.stopAllConfirmTitle', { count: batchStopTargets.length })}
        description={
          playersOnStopTotal > 0
            ? t('dashboard.stopAllConfirmDescPlayers', {
                count: playersOnStopTotal,
                detail: playersOnStop.map((x) => t('dashboard.playersInWorld', { name: x.name, count: x.count })).join('、'),
              })
            : t('dashboard.stopAllConfirmDescEmpty')
        }
        confirmLabel={t('dashboard.stopAllClusters')}
        tone="warning"
        loading={batchBusy}
      />
    </div>
  )
}

/* ---------------- Unified 4-Segment Pastel Summary Ribbon ---------------- */

function SummaryRibbon({
  onlineCount,
  playerCount,
  crashedClusters,
  metrics,
  steamStatus,
  isAdmin,
}: {
  onlineCount: number
  playerCount: number
  crashedClusters: ClusterSummary[]
  metrics?: HostMetrics
  steamStatus?: SteamStatus
  isAdmin: boolean
}) {
  const { t } = useTranslation()
  const firstCrashed = crashedClusters[0]
  const crashHref = firstCrashed ? `/clusters/${encodeURIComponent(firstCrashed.cluster_id)}/console` : undefined

  const hostHigh = Boolean(
    metrics && (metrics.cpu_percent >= 85 || metrics.memory_percent >= 85 || metrics.disk_percent >= 85),
  )

  return (
    <section
      aria-label={t('dashboard.hostStripLabel')}
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,0.95fr)] rounded-[18px] overflow-hidden border-[1.5px] border-border bg-card shadow-[0_4px_16px_-10px_rgba(42,47,90,0.18)] divide-y sm:divide-y-0 sm:divide-x divide-border/70 text-[12.5px] font-semibold tabular-nums"
    >
      {/* Segment 1: Mint — Live worlds & online survivors */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[var(--shelf-mint)] text-[var(--shelf-mint-ink)]">
        <span className="relative inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center" aria-hidden="true">
          {onlineCount > 0 && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500/45 dst-live-ring" />}
          <span className={cn('relative inline-flex h-2 w-2 rounded-full', onlineCount > 0 ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-muted-foreground/50')} />
        </span>
        <span className="truncate">
          {t('dashboard.ribbonOnlineSummary', { running: onlineCount, players: playerCount })}
        </span>
      </div>

      {/* Segment 2: Blush — Urgent Crash Shortcut OR Lilac All Healthy */}
      {firstCrashed ? (
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[var(--shelf-blush)] text-[var(--shelf-blush-ink)]">
          <span className="flex items-center gap-1.5 min-w-0">
            <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t('dashboard.ribbonCrashSummary', { count: crashedClusters.length, name: clusterName(firstCrashed) })}
            </span>
          </span>
          {crashHref && (
            <Link
              to={crashHref}
              className="shrink-0 inline-flex items-center gap-0.5 underline underline-offset-2 hover:opacity-80"
            >
              {t('dashboard.ribbonFixNow')}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{t('dashboard.ribbonAllHealthy')}</span>
        </div>
      )}

      {/* Segment 3: Sky — Host CPU / RAM / Disk */}
      <div
        className={cn(
          'flex items-center gap-2 px-4 py-2.5 truncate',
          hostHigh
            ? 'bg-[var(--shelf-blush)] text-[var(--shelf-blush-ink)]'
            : 'bg-[var(--shelf-sky)] text-[var(--shelf-sky-ink)]',
        )}
      >
        {hostHigh && <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        <span className="truncate">
          {metrics
            ? t('dashboard.ribbonHostSummary', {
                cpu: Math.round(metrics.cpu_percent),
                memUsed: (metrics.memory_used_mb / 1024).toFixed(1),
                memTotal: (metrics.memory_total_mb / 1024).toFixed(0),
                disk: Math.round(metrics.disk_used_gb),
              })
            : `${t('dashboard.hostStripLabel')} —`}
        </span>
      </div>

      {/* Segment 4: Butter — DST Server Build / Update */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[var(--shelf-butter)] text-[var(--shelf-butter-ink)]">
        {steamStatus ? (
          steamStatus.installed ? (
            steamStatus.update_needed && isAdmin ? (
              <Link to="/steam" className="truncate hover:underline flex items-center gap-1.5 w-full justify-between">
                <span className="truncate">
                  {t('dashboard.ribbonServerUpdate', { version: steamStatus.local_version || '—' })}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : (
              <span className="truncate">
                {t('dashboard.ribbonServerUpToDate', { version: steamStatus.local_version || '—' })}
              </span>
            )
          ) : isAdmin ? (
            <Link to="/steam" className="truncate hover:underline flex items-center gap-1.5 w-full justify-between">
              <span>{t('steam.notInstalled')}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          ) : (
            <span>{t('steam.notInstalled')}</span>
          )
        ) : (
          <span>{t('dashboard.serverVersion')} —</span>
        )}
      </div>
    </section>
  )
}

/* ---------------- Collectible 3-Column World Shelf Card ---------------- */

const SEASON_ICON: Record<string, typeof Flame> = {
  autumn: Flame,
  winter: Snowflake,
  spring: Flower2,
  summer: Sun,
}

function useSuspectMod(c: ClusterSummary) {
  const { i18n } = useTranslation()
  const diagnosis = diagnoseCrash(crashErrors(c))
  const modId = diagnosis?.kind === 'mod' ? `workshop-${diagnosis.modId}` : null
  const shard: 'master' | 'caves' = c.master_status.state === 'crashed' ? 'master' : 'caves'
  const { data: libraryData } = useQuery({
    queryKey: ['mod-library'],
    queryFn: api.listModLibrary,
    enabled: !!modId,
    staleTime: 5 * 60 * 1000,
  })
  const { data: modsData } = useQuery({
    queryKey: ['cluster-mods', c.cluster_id, shard, i18n.language],
    queryFn: () => api.getClusterMods(c.cluster_id, shard, i18n.language),
    enabled: !!modId,
  })
  const libraryName =
    diagnosis?.kind === 'mod'
      ? libraryData?.mods.find((m) => m.workshop_id === diagnosis.modId || m.mod_id === modId)?.name
      : undefined
  const installed = modId ? modsData?.mods.find((m) => m.mod_id === modId) : undefined
  return {
    diagnosis,
    modId,
    shard,
    libraryName,
    modKnown: Boolean(libraryName && !PLACEHOLDER_MOD_NAME.test(libraryName)),
    disabled: Boolean(installed && !installed.enabled),
  }
}

function WorldShelfCard({
  rank,
  tone,
  cluster: c,
  connectHost,
  hostIsGuess,
  isAdmin,
  isEn,
  busy,
  restarting,
  startBlockReason,
  onStop,
  onRestart,
  onWakeCaves,
  onRecover,
}: {
  rank: number
  tone: ShelfTone
  cluster: ClusterSummary
  connectHost: string
  hostIsGuess: boolean
  isAdmin: boolean
  isEn: boolean
  busy: boolean
  restarting: boolean
  startBlockReason: string | null
  onStop: () => void
  onRestart: () => void
  onWakeCaves: () => void
  onRecover: () => void
}) {
  const { t, i18n } = useTranslation()
  const [joinOpen, setJoinOpen] = useState(false)
  const [pwdVisible, setPwdVisible] = useState(false)

  const name = clusterName(c)
  const health = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
  const crashed = health === 'crashed'
  const running = c.master_status.state === 'running'
  const canOperate = c.effective_role === 'admin' || c.effective_role === 'operator'
  const players = c.world_info?.online_players ?? []
  const shownPlayers = players.slice(0, MAX_CARD_AVATARS)
  const extraPlayers = Math.max(0, players.length - shownPlayers.length)
  const info = c.world_info
  const clockKnown = Boolean(info?.season && info.season !== 'unknown' && info.day > 0)
  const SeasonIcon = SEASON_ICON[info?.season ?? 'autumn'] ?? Flame
  const base = `/clusters/${encodeURIComponent(c.cluster_id)}`
  const overviewHref = `${base}/overview`
  const forWorld = (action: string) => t('dashboard.ariaFor', { action, name })
  const palette = SHELF_STYLES[tone]

  const connectCmd = c.master_port ? formatConnectCommand(connectHost, c.master_port, c.cluster_password) : ''
  const copyConnect = async () => {
    if (!connectCmd) return
    const ok = await copyTextWithFallback(connectCmd)
    if (ok) toast.success(t('dashboard.connectCopied'))
    else toast.error(t('common.copyFailed'))
  }

  const { diagnosis, modId, shard, libraryName, modKnown, disabled } = useSuspectMod(c)
  const errors = crashErrors(c)
  const pendingRecover = isAutoRecovering(c)
  const fixHref =
    crashed && modId && !disabled && canOperate ? `${base}/mods?shard=${shard}&mod=${encodeURIComponent(modId)}` : null
  const crashedShardsText = crashedShardNames(c, t).join('、')
  const crashTime = formatWhen(lastCrashAt(c), i18n.language)

  return (
    <article
      aria-label={name}
      style={{ animationDelay: `${Math.min(rank - 1, 5) * 40}ms` }}
      className="relative sticker-outer surface-interactive surface-lift shelf-settle flex flex-col"
    >
      {/* Signature Notched Corner Ribbon Flag */}
      <RibbonFlag rank={rank} tone={tone} className="absolute -top-1.5 left-5 z-10" />

      {/* Inner Pastel Collectible Board wrapped inside crisp white vinyl sticker frame */}
      <div
        className="flex flex-1 flex-col rounded-[18px] border-[1.5px] px-4.5 pt-4 pb-4.5 gap-3.5"
        style={{
          backgroundColor: palette.bg,
          borderColor: palette.border,
        }}
      >

      {/* Header: Centered World Title + Compact Power Utilities */}
      <header className="flex items-start justify-between gap-2 pl-9 min-h-[30px]">
        <div className="min-w-0 flex-1 text-center">
          <h2 className="min-w-0">
            <Link
              to={overviewHref}
              className="font-display block truncate text-[20px] font-bold leading-tight text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              {name}
            </Link>
          </h2>
        </div>

        {/* Compact quick stop/restart utilities for running worlds */}
        {canOperate && !crashed && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={onRestart}
              title={t('dashboard.restartAll')}
              aria-label={forWorld(t('dashboard.restartAll'))}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-card/80 border border-border text-muted-foreground hover:border-[var(--ink-border)] hover:text-foreground transition-colors cursor-pointer pressable disabled:opacity-45"
            >
              <RotateCw className={cn('h-3.5 w-3.5', restarting && 'animate-spin')} />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onStop}
              title={t('dashboard.stopAll')}
              aria-label={forWorld(t('dashboard.stopAll'))}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-card/80 border border-border text-muted-foreground hover:border-[var(--shelf-blush-border)] hover:bg-[var(--shelf-blush)] hover:text-[var(--shelf-blush-ink)] transition-colors cursor-pointer pressable disabled:opacity-45"
            >
              <Square className="h-3 w-3" />
            </button>
          </div>
        )}
      </header>

      {/* Centerpiece Cast & Clock Showcase (directly honoring Comp 3) */}
      <div className="flex flex-wrap items-center justify-center gap-3 py-1 min-h-[68px]">
        <DSTClockHeroDial
          day={clockKnown ? info.day : undefined}
          phase={clockKnown ? info.phase : undefined}
          season={clockKnown ? info.season : 'autumn'}
          className={cn('h-15 w-15 shrink-0', !running && !clockKnown && 'opacity-70')}
        />

        {players.length > 0 ? (
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {shownPlayers.map((p, idx) => (
              <div
                key={p.ku_id || p.name}
                title={formatCharacterName(p.prefab, isEn) || p.name}
                className="flex flex-col items-center gap-1 w-12"
              >
                <CharacterAvatar
                  prefab={p.prefab}
                  name={p.name}
                  ringBg={AVATAR_RING_TINTS[(idx + rank) % AVATAR_RING_TINTS.length]}
                  className="h-10 w-10 text-[10px]"
                />
                <span className="w-full truncate text-center text-[10.5px] font-semibold text-foreground/90 leading-none">
                  {p.name}
                </span>
              </div>
            ))}
            {extraPlayers > 0 && (
              <span className="font-display flex h-9 w-9 items-center justify-center rounded-full bg-card border-[1.5px] border-[var(--ink-border)]/35 ring-2 ring-[var(--sticker-keyline)] text-xs font-bold text-foreground">
                +{extraPlayers}
              </span>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={!connectCmd || !c.has_token}
            onClick={() => setJoinOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--ink-border)]/70 bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default pressable"
          >
            <Link2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{c.has_token ? t('dashboard.directConnectReady') : t('dashboard.tokenMissing')}</span>
          </button>
        )}
      </div>

      {/* Centered Season / Day / Capacity Nameplate Pill */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--ink-border)]/75 bg-card px-3.5 py-1 text-xs font-semibold text-foreground tabular-nums shadow-2xs">
          {clockKnown ? (
            <>
              <SeasonIcon
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: `var(--season-${info.season})` }}
                aria-hidden="true"
              />
              <span>{t(`dashboard.seasons.${info.season}`, info.season)}</span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span className="font-display">{t('dashboard.day', { day: info.day })}</span>
            </>
          ) : (
            <span>{t('dashboard.worldWaking')}</span>
          )}
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span className="font-mono">
            {players.length}/{c.max_players}
          </span>
        </div>
      </div>

      {/* Prominent Crash Banner Pill + Diagnosis Details (when crashed) */}
      {crashed && (
        <div className="space-y-2">
          <div
            role="alert"
            className="rounded-full bg-destructive px-3.5 py-1.5 text-center text-xs font-bold text-destructive-foreground shadow-xs truncate"
          >
            {pendingRecover
              ? t('dashboard.autoRecovering')
              : `${t('dashboard.shardCrashed', { shards: crashedShardsText })}${
                  diagnosis?.kind === 'mod'
                    ? ` · ${modKnown ? libraryName : `#${diagnosis.modId}`}`
                    : crashTime
                      ? ` · ${crashTime}`
                      : ''
                }`}
          </div>

          <div className="rounded-2xl border border-[var(--shelf-blush-border)] bg-card/90 px-3 py-2 text-[12px] text-foreground space-y-1">
            <p className="leading-snug text-pretty">
              {diagnosis?.kind === 'mod' && disabled ? (
                t('dashboard.diagnoseModDisabled', {
                  name: modKnown ? libraryName : t('dashboard.workshopModId', { id: diagnosis.modId }),
                })
              ) : diagnosis?.kind === 'mod' ? (
                modKnown ? (
                  t('dashboard.diagnoseMod', { name: libraryName })
                ) : (
                  <>
                    {t('dashboard.diagnoseModUnnamedPrefix')}
                    <a
                      href={`https://steamcommunity.com/sharedfiles/filedetails/?id=${diagnosis.modId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline underline-offset-2"
                    >
                      {t('dashboard.workshopModId', { id: diagnosis.modId })}
                      <ExternalLink className="ml-0.5 inline h-3 w-3 align-[-1px]" aria-label={t('dashboard.opensSteam')} />
                    </a>
                    {t('dashboard.diagnoseModUnnamedSuffix')}
                  </>
                )
              ) : diagnosis?.kind === 'oom' ? (
                t('dashboard.diagnoseOom')
              ) : (
                t('dashboard.crashedHint')
              )}
            </p>
            {errors.length > 0 && (
              <details className="group">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[11.5px] font-semibold text-muted-foreground underline underline-offset-2 hover:text-foreground [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">{t('dashboard.showFullError')}</span>
                  <span className="hidden group-open:inline">{t('dashboard.hideFullError')}</span>
                </summary>
                <pre className="mt-1.5 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--surface-terminal)] px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[#f6f2ec]">
                  {errors.join('\n\n')}
                </pre>
              </details>
            )}
          </div>
        </div>
      )}

      {/* Paired Master / Caves Status Chips */}
      <div className="grid grid-cols-2 gap-2">
        <ShardPill label={t('common.masterShort')} status={c.master_status} />
        {c.caves_enabled && c.caves_status ? (
          <ShardPill
            label={t('common.cavesShort')}
            status={c.caves_status}
            sleeping={Boolean(c.caves_idle_sleep && c.master_status.state === 'running' && c.caves_status.state === 'stopped')}
            onWake={
              canOperate && !busy && c.caves_idle_sleep && c.master_status.state === 'running' && c.caves_status.state === 'stopped'
                ? onWakeCaves
                : undefined
            }
          />
        ) : (
          <div className="flex items-center justify-center gap-1.5 rounded-full border border-border/70 bg-card/75 px-2.5 py-1.5 text-[11.5px] font-semibold text-muted-foreground truncate">
            <span>{t('common.cavesShort')}</span>
            <span className="opacity-75">{t('dashboard.cavesOff')}</span>
          </div>
        )}
      </div>

      {/* Inline Expandable Direct Connect & Room Info Drawer */}
      {joinOpen && (
        <div className="rounded-2xl border border-border bg-card/95 p-3 text-xs space-y-2">
          {!c.has_token ? (
            <div className="space-y-1.5">
              <p className="text-muted-foreground leading-snug">{t('dashboard.joinBlockedByToken')}</p>
              {isAdmin && (
                <Link to="/settings" className="font-semibold text-primary hover:underline inline-flex items-center gap-1">
                  {t('dashboard.goSettingsToken')}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{t('dashboard.roomPassword')}</span>
                {c.cluster_password ? (
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-foreground">
                    <span>{pwdVisible ? c.cluster_password : '••••••'}</span>
                    <button
                      type="button"
                      onClick={() => setPwdVisible((v) => !v)}
                      aria-label={pwdVisible ? t('dashboard.hidePassword') : t('dashboard.showPassword')}
                      className="p-0.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      {pwdVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <CopyButton value={c.cluster_password} label={t('dashboard.copyPassword')} />
                  </span>
                ) : (
                  <span className="text-muted-foreground">{t('dashboard.noPassword')}</span>
                )}
              </div>
              {connectCmd && (
                <Button size="sm" variant="outline" className="w-full" onClick={() => void copyConnect()}>
                  <Copy className="h-3.5 w-3.5" />
                  {t('dashboard.copyDirectConnect')}
                </Button>
              )}
              {hostIsGuess && (
                <p className="text-[11px] text-[var(--shelf-butter-ink)] leading-snug">
                  {t('dashboard.hostGuessWarning', { host: connectHost })}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Bottom Twin Action Row (matching Comp 3's crisp dual buttons) */}
      <footer className="mt-auto grid grid-cols-2 gap-2.5 pt-1">
        {crashed ? (
          <>
            <Link
              to={`${base}/console`}
              aria-label={forWorld(t('dashboard.viewLogs'))}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full h-9 rounded-xl')}
            >
              <Terminal className="h-3.5 w-3.5" />
              {t('dashboard.viewLogs')}
            </Link>
            {fixHref ? (
              <Link
                to={fixHref}
                aria-label={forWorld(t('dashboard.fixMod'))}
                className={cn(buttonVariants({ variant: 'default', size: 'sm' }), 'w-full h-9 rounded-xl')}
              >
                {t('dashboard.fixMod')}
              </Link>
            ) : canOperate && !pendingRecover ? (
              <Button
                size="sm"
                variant="default"
                className="w-full h-9 rounded-xl"
                disabled={busy || !!startBlockReason}
                onClick={onRecover}
                aria-label={forWorld(t('dashboard.recoverWorld'))}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                {isClusterActive(c)
                  ? t('dashboard.restartShard', { shard: crashedShardsText })
                  : t('dashboard.recoverWorld')}
              </Button>
            ) : (
              <Link
                to={overviewHref}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full h-9 rounded-xl')}
              >
                {t('dashboard.openCluster')}
              </Link>
            )}
          </>
        ) : (
          <>
            {players.length > 0 ? (
              <Link
                to={`${base}/console`}
                aria-label={forWorld(t('dashboard.quickConsole'))}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full h-9 rounded-xl')}
              >
                <Terminal className="h-3.5 w-3.5" />
                {t('dashboard.quickConsole')}
              </Link>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="w-full h-9 rounded-xl"
                disabled={!connectCmd || !c.has_token}
                onClick={() => void copyConnect()}
                aria-label={forWorld(t('dashboard.copyDirectConnect'))}
              >
                <Copy className="h-3.5 w-3.5" />
                {t('common.copyConnectCmd')}
              </Button>
            )}
            <Link
              to={overviewHref}
              aria-label={forWorld(t('dashboard.openCluster'))}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full h-9 rounded-xl')}
            >
              {t('dashboard.openCluster')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        )}
      </footer>
      </div>
    </article>
  )
}

function ShardPill({
  label,
  status,
  sleeping,
  onWake,
}: {
  label: string
  status: ShardStatus
  sleeping?: boolean
  onWake?: () => void
}) {
  const { t } = useTranslation()
  const running = status.state === 'running'
  const crashed = status.state === 'crashed'
  const transitioning = status.state === 'starting' || status.state === 'stopping'

  if (sleeping && onWake) {
    return (
      <button
        type="button"
        onClick={onWake}
        title={t('dashboard.wakeCavesHint')}
        className="flex items-center justify-center gap-1.5 rounded-full border border-[var(--shelf-sky-border)] bg-[var(--shelf-sky)]/85 px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--shelf-sky-ink)] hover:border-[var(--ink-border)] transition-colors cursor-pointer pressable truncate"
      >
        <span className="truncate">{label}</span>
        <span className="font-mono text-[11px] shrink-0">{t('dashboard.cavesSleepingWake')}</span>
      </button>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11.5px] font-semibold tabular-nums truncate',
        running
          ? 'border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)] text-[var(--shelf-mint-ink)]'
          : crashed
            ? 'border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] text-[var(--shelf-blush-ink)]'
            : transitioning
              ? 'border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] text-[var(--shelf-butter-ink)]'
              : sleeping
                ? 'border-[var(--shelf-sky-border)] bg-[var(--shelf-sky)]/80 text-[var(--shelf-sky-ink)]'
                : 'border-border bg-card/75 text-muted-foreground',
      )}
    >
      <span className="truncate">{label}</span>
      <span className="font-mono text-[11px] shrink-0">
        {running
          ? status.memory_mb > 0
            ? `${Math.round(status.memory_mb)}MB`
            : 'OK'
          : crashed
            ? t('common.crashed')
            : transitioning
              ? t(`common.${status.state}`)
              : sleeping
                ? t('dashboard.cavesSleeping')
                : t('common.stopped')}
      </span>
    </div>
  )
}

/* ---------------- Compact Dormant Archive Row ---------------- */

function DormantWorldRow({
  cluster: c,
  busy,
  startBlockReason,
  onStart,
}: {
  cluster: ClusterSummary
  busy: boolean
  startBlockReason: string | null
  onStart: () => void
}) {
  const { t } = useTranslation()
  const name = clusterName(c)
  const health = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
  const canOperate = c.effective_role === 'admin' || c.effective_role === 'operator'
  const base = `/clusters/${encodeURIComponent(c.cluster_id)}`
  const forWorld = (action: string) => t('dashboard.ariaFor', { action, name })
  const note = !canOperate ? t('dashboard.needOperator') : startBlockReason

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 first:pt-0 last:pb-0">
      <DSTClockDial className="h-7 w-7 opacity-55" />
      <div className="min-w-0 flex-1 basis-56 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
        <Link
          to={`${base}/overview`}
          className="font-display text-[15px] font-bold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm truncate"
        >
          {name}
        </Link>
        <ShardStateBadge state={health} />
        <span className="text-xs text-muted-foreground truncate">
          {[
            t(`dashboard.modes.${c.game_mode}`, c.game_mode),
            c.caves_enabled ? t('dashboard.worldsForestCaves') : t('dashboard.worldsForestOnly'),
            t('dashboard.maxPlayers', { count: c.max_players }),
          ].join(' · ')}
        </span>
      </div>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
        <Link
          to={`${base}/config`}
          aria-label={forWorld(t('dashboard.quickConfig'))}
          className={cn(buttonVariants({ size: 'sm', variant: 'outline' }), 'h-8 rounded-xl')}
        >
          <Sliders className="h-3.5 w-3.5" />
          {t('dashboard.quickConfig')}
        </Link>
        {canOperate && !isClusterActive(c) && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-xl"
            disabled={busy || !!startBlockReason}
            onClick={onStart}
            aria-label={forWorld(t('dashboard.startWorld'))}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {t('dashboard.startWorld')}
          </Button>
        )}
      </div>
    </li>
  )
}

/* ---------------- Real Recent Activity & Status Feed ---------------- */

function RecentActivityList({
  logs,
  clusters,
  crashedClusters,
  steamStatus,
  locale,
}: {
  logs: AuditLog[]
  clusters: ClusterSummary[]
  crashedClusters: ClusterSummary[]
  steamStatus?: SteamStatus
  locale: string
}) {
  const { t } = useTranslation()
  const clusterTitleMap = new Map(clusters.map((c) => [c.cluster_id, clusterName(c)]))

  const items: { id: string; time: string; badge: string; tone: 'blush' | 'mint' | 'butter' | 'lilac'; text: string }[] = []

  // 1. Live crashes (real timestamps from backend)
  for (const c of crashedClusters.slice(0, 2)) {
    const at = lastCrashAt(c)
    items.push({
      id: `crash-${c.cluster_id}`,
      time: formatShortTime(at) || '—',
      badge: t('common.crashed'),
      tone: 'blush',
      text: `${clusterName(c)} · ${crashedShardNames(c, t).join(' / ')}${totalRestarts(c) > 0 ? ` (${totalRestarts(c)}x)` : ''}`,
    })
  }

  // 2. Real audit log entries (localized action + human world name)
  for (const log of logs.slice(0, Math.max(0, 4 - items.length))) {
    const act = log.action || 'action'
    const isDanger = /delete|stop|ban|kick|crash/i.test(act)
    const isOk = /start|backup|create|save/i.test(act)
    const label = t(`dashboard.auditActions.${act}`, { defaultValue: act.replace(/[._]/g, ' ') })
    const rawTarget = log.target || log.detail
    const resolvedTarget = rawTarget ? (clusterTitleMap.get(rawTarget) ?? rawTarget) : ''
    const parts = [log.actor, resolvedTarget && resolvedTarget !== log.actor ? resolvedTarget : ''].filter(Boolean)
    items.push({
      id: `audit-${log.id}`,
      time: formatShortTime(log.created_at) || formatWhen(log.created_at, locale),
      badge: label,
      tone: isDanger ? 'blush' : isOk ? 'mint' : 'lilac',
      text: parts.join(' · '),
    })
  }

  // 3. Real Steam version cue if still room
  if (items.length < 3 && steamStatus?.installed && steamStatus.local_version) {
    items.push({
      id: 'steam-ver',
      time: 'Steam',
      badge: steamStatus.update_needed ? t('nav.steamUpdateBadge') : t('dashboard.serverVersion'),
      tone: 'butter',
      text: `#${steamStatus.local_version}${steamStatus.remote_version && steamStatus.update_needed ? ` → #${steamStatus.remote_version}` : ''}`,
    })
  }

  if (items.length === 0) {
    return <p className="text-[13px] text-muted-foreground py-3">{t('dashboard.recentEventsEmpty')}</p>
  }

  const badgeCls = (tone: 'blush' | 'mint' | 'butter' | 'lilac') =>
    tone === 'blush'
      ? 'bg-[var(--shelf-blush)] text-[var(--shelf-blush-ink)] border-[var(--shelf-blush-border)]'
      : tone === 'mint'
        ? 'bg-[var(--shelf-mint)] text-[var(--shelf-mint-ink)] border-[var(--shelf-mint-border)]'
        : tone === 'butter'
          ? 'bg-[var(--shelf-butter)] text-[var(--shelf-butter-ink)] border-[var(--shelf-butter-border)]'
          : 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] border-[var(--shelf-lilac-border)]'

  return (
    <ul className="space-y-2.5">
      {items.slice(0, 4).map((item) => (
        <li key={item.id} className="flex items-center gap-2.5 text-xs min-w-0">
          <span className="font-mono text-[11.5px] font-semibold text-muted-foreground tabular-nums w-11 shrink-0">
            {item.time}
          </span>
          <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-semibold shrink-0', badgeCls(item.tone))}>
            {item.badge}
          </span>
          <span className="truncate text-foreground/90 font-medium">{item.text}</span>
        </li>
      ))}
    </ul>
  )
}

/* ---------------- Setup Notices & Empty Lobby ---------------- */

interface SetupNotice {
  key: string
  title: string
  desc: ReactNode
  href?: string
  action: string
}

function SetupNotices({ items }: { items: SetupNotice[] }) {
  const { t } = useTranslation()
  if (items.length === 0) return null

  return (
    <div className="rounded-[20px] border-[1.5px] border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)]/75 shadow-xs">
      {items.length > 1 && (
        <p className="flex items-center gap-2 px-4 pt-3.5 font-display text-[14px] font-bold text-[var(--shelf-butter-ink)]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('dashboard.setupRemaining', { count: items.length })}
        </p>
      )}
      <ul className={cn(items.length > 1 && 'divide-y divide-[var(--shelf-butter-border)]/70')}>
        {items.map((item) => (
          <li
            key={item.key}
            className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3 min-w-0">
              {items.length === 1 ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--shelf-butter-ink)]" aria-hidden="true" />
              ) : (
                <span className="mt-[7px] ml-[4px] mr-[2px] h-2 w-2 shrink-0 rounded-full bg-[var(--shelf-butter-ribbon)]" aria-hidden="true" />
              )}
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13.5px] font-bold text-foreground">{item.title}</p>
                <p className="text-[12.5px] text-foreground/80 text-pretty leading-relaxed">{item.desc}</p>
              </div>
            </div>
            {item.href && (
              <Link
                to={item.href}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0 self-start sm:self-auto bg-card')}
              >
                {item.action}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function EmptyLobby({
  isAdmin,
  serverInstalled,
  onCreate,
  onImport,
}: {
  isAdmin: boolean
  serverInstalled: boolean
  onCreate: () => void
  onImport: () => void
}) {
  const { t } = useTranslation()
  const steps = [
    { label: t('dashboard.quickStartStep1'), state: serverInstalled ? 'done' : 'current', tone: 'mint' as const },
    { label: t('dashboard.quickStartStep2'), state: serverInstalled ? 'current' : 'todo', tone: 'lilac' as const },
    { label: t('dashboard.quickStartStep3'), state: 'todo', tone: 'sky' as const },
  ]

  return (
    <div className="rounded-[24px] sticker-card bg-card py-11 px-6 flex flex-col items-center justify-center text-center gap-5">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--shelf-lilac)] border border-[var(--shelf-lilac-border)] text-[var(--shelf-lilac-ink)]">
        <Server className="h-6 w-6" />
      </div>
      <div className="space-y-1.5 max-w-lg">
        <h2 className="font-display text-xl font-bold text-foreground">{t('dashboard.emptyTitle')}</h2>
        <p className="text-[13px] text-muted-foreground leading-relaxed text-pretty">{t('dashboard.emptyDesc')}</p>
      </div>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
        {steps.map((step, i) => (
          <li
            key={step.label}
            className={cn(
              'rounded-2xl border-[1.5px] px-4 py-3.5 text-[13px] space-y-1',
              step.state === 'done'
                ? 'border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)]'
                : step.state === 'current'
                  ? 'border-[var(--shelf-lilac-border)] bg-[var(--shelf-lilac)]'
                  : 'border-border bg-[var(--surface-elevated)]/60',
            )}
          >
            <div className="flex items-center justify-between gap-1 text-[11.5px] font-semibold">
              <span className="font-display tabular-nums text-muted-foreground">{t('dashboard.stepN', { n: i + 1 })}</span>
              {step.state === 'done' && (
                <span className="inline-flex items-center gap-1 text-[var(--shelf-mint-ink)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t('dashboard.stepInstalled')}
                </span>
              )}
              {step.state === 'current' && <span className="text-[var(--shelf-lilac-ink)]">{t('dashboard.stepPending')}</span>}
            </div>
            <div className="font-semibold text-foreground">{step.label}</div>
          </li>
        ))}
      </ol>
      {isAdmin && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {!serverInstalled && (
            <Link to="/steam" className={buttonVariants({ variant: 'default' })}>
              <Download className="h-4 w-4" />
              {t('dashboard.goSteamSetup')}
            </Link>
          )}
          <Button variant={serverInstalled ? 'default' : 'outline'} onClick={onCreate}>
            <Plus className="h-4 w-4" />
            {t('dashboard.createCluster')}
          </Button>
          <Button variant="outline" onClick={onImport}>
            <Upload className="h-4 w-4" />
            {t('importCluster.btn')}
          </Button>
        </div>
      )}
    </div>
  )
}
