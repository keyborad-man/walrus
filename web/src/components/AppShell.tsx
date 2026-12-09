import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Activity,
  Archive,
  Bell,
  ChevronDown,
  ChevronRight,
  Download,
  FolderOpen,
  Gamepad2,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  ScrollText,
  Search,
  Settings,
  Sliders,
  Sun,
  Terminal,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { api } from '@/lib/api'
import { cn, getClusterHealth } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard'
import { setLanguage } from '@/i18n'
import { CollapsibleContent } from '@/components/ui/collapsible'
import { SeasonBadge, ShardStateBadge } from '@/components/StatusBadge'
import { CommandPalette } from '@/components/CommandPalette'
import { WalrusLogo } from '@/components/WalrusLogo'

export const OPEN_COMMAND_EVENT = 'walrus:open-command'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function AppShell() {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const { guardAction } = useUnsavedGuard()
  const { id: activeClusterId } = useParams<{ id?: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [drawerMounted, setDrawerMounted] = useState(false)
  const [drawerEntered, setDrawerEntered] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [worldsPopoverOpen, setWorldsPopoverOpen] = useState(false)
  const [clusterMenuOpen, setClusterMenuOpen] = useState(false)
  const [expandedClusterId, setExpandedClusterId] = useState<string | null>(activeClusterId ?? null)

  const drawerRef = useRef<HTMLElement | null>(null)
  const menuBtnRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const worldsBtnRef = useRef<HTMLButtonElement | null>(null)
  const clusterMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (mobileOpen) {
      setDrawerMounted(true)
      let raf2 = 0
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setDrawerEntered(true))
      })
      return () => {
        window.cancelAnimationFrame(raf1)
        window.cancelAnimationFrame(raf2)
      }
    }
    setDrawerEntered(false)
    const timer = window.setTimeout(() => setDrawerMounted(false), 260)
    return () => window.clearTimeout(timer)
  }, [mobileOpen])

  useEffect(() => {
    if (activeClusterId) setExpandedClusterId(activeClusterId)
  }, [activeClusterId])

  // Close popovers on route change or outside click / Escape
  useEffect(() => {
    setWorldsPopoverOpen(false)
    setClusterMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!worldsPopoverOpen && !clusterMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        worldsPopoverOpen &&
        !popoverRef.current?.contains(target) &&
        !worldsBtnRef.current?.contains(target)
      ) {
        setWorldsPopoverOpen(false)
      }
      if (clusterMenuOpen && !clusterMenuRef.current?.contains(target)) {
        setClusterMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWorldsPopoverOpen(false)
        setClusterMenuOpen(false)
      }
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [worldsPopoverOpen, clusterMenuOpen])

  // Global Ctrl/Cmd + K, bare "/", and custom OPEN_COMMAND_EVENT
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((v) => !v)
        return
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement?.tagName ?? '').toLowerCase()
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          (document.activeElement as HTMLElement | null)?.isContentEditable
        if (!isEditable) {
          e.preventDefault()
          setCommandOpen(true)
        }
      }
    }
    const onCustomOpen = () => setCommandOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_COMMAND_EVENT, onCustomOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_COMMAND_EVENT, onCustomOpen)
    }
  }, [])

  // Accessible mobile drawer: scroll lock & restore focus
  useEffect(() => {
    if (!mobileOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
      menuBtnRef.current?.focus()
    }
  }, [mobileOpen])

  // Accessible mobile drawer: Escape close & focus trap
  useEffect(() => {
    if (!mobileOpen || !drawerMounted) return
    const timer = window.setTimeout(() => {
      const first = drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
      first?.focus()
    }, 0)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setMobileOpen(false)
        return
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null,
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen, drawerMounted])

  const { data: clustersData } = useQuery({
    queryKey: ['clusters'],
    queryFn: api.listClusters,
    refetchInterval: 5000,
  })
  const { data: steamData } = useQuery({
    queryKey: ['steam-status'],
    queryFn: api.steamStatus,
    refetchInterval: 30000,
  })
  const { data: versionData } = useQuery({
    queryKey: ['system-version'],
    queryFn: api.systemVersion,
    refetchInterval: 60000,
    retry: false,
  })

  const clusters = clustersData?.clusters ?? []
  const updateNeeded = Boolean(steamData?.status?.installed && steamData.status.update_needed)
  const panelVersion = versionData?.info?.current_version
  const panelUpdateAvailable = versionData?.info?.update_available ?? false
  const activeCluster = clusters.find((c) => c.cluster_id === activeClusterId)
  const anyCrashed = clusters.some(
    (c) => getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep) === 'crashed',
  )

  const currentSubPage = (() => {
    const p = location.pathname
    if (p.endsWith('/console')) return 'console'
    if (p.endsWith('/config')) return 'config'
    if (p.endsWith('/mods')) return 'mods'
    if (p.endsWith('/players')) return 'players'
    if (p.endsWith('/backups')) return 'backups'
    if (p.endsWith('/files')) return 'files'
    return 'overview'
  })()

  const currentPageLabel = (() => {
    const p = location.pathname
    if (p === '/') return t('nav.dashboard')
    if (p === '/clusters/new') return t('createWorld.pageTitle')
    if (p.endsWith('/overview')) return t('nav.overview')
    if (p.endsWith('/console')) return t('nav.console')
    if (p.endsWith('/config')) return t('nav.config')
    if (p.endsWith('/mods')) return t('nav.mods')
    if (p.endsWith('/players')) return t('nav.players')
    if (p.endsWith('/backups')) return t('nav.backups')
    if (p.endsWith('/files')) return t('nav.files')
    if (p === '/steam') return t('nav.steam')
    if (p === '/webhooks') return t('nav.webhooks')
    if (p === '/users') return t('nav.users')
    if (p === '/settings') return t('nav.settings')
    if (p === '/audit') return t('nav.audit')
    return t('common.appName')
  })()

  const guardedNavigate = (to: string, e?: React.MouseEvent) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      e.preventDefault()
    }
    if (location.pathname === to) {
      setMobileOpen(false)
      setWorldsPopoverOpen(false)
      return
    }
    guardAction(() => {
      setMobileOpen(false)
      setWorldsPopoverOpen(false)
      navigate(to)
    })
  }

  const handleLogout = async () => {
    guardAction(async () => {
      await logout()
      navigate('/login', { replace: true })
    })
  }

  const toggleLang = () => {
    const next = i18n.language === 'en-US' ? 'zh-CN' : 'en-US'
    void setLanguage(next)
  }

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

  const railBtnClass = (active: boolean) =>
    cn(
      'relative flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-150 cursor-pointer pressable',
      focusRing,
      active
        ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] border-[2px] border-[var(--ink-border)] shadow-[0_4px_12px_-4px_rgba(42,47,90,0.28)]'
        : 'bg-card/85 text-foreground/85 border-[1.5px] border-border hover:bg-[var(--surface-hover)] hover:text-foreground hover:border-[var(--ink-border)]/70',
    )

  const drawerLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-2.5 h-9 rounded-xl px-3 text-[13px] transition-colors duration-150',
      focusRing,
      isActive
        ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] font-semibold border border-[var(--shelf-lilac-border)]'
        : 'text-muted-foreground hover:bg-[var(--surface-hover)]/75 hover:text-foreground',
    )

  const healthDot = (health: ReturnType<typeof getClusterHealth>) => {
    if (health === 'running') {
      return (
        <span className="relative inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500/45 dst-live-ring" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
        </span>
      )
    }
    const cls =
      health === 'crashed'
        ? 'bg-red-600 dark:bg-red-400'
        : health === 'degraded' || health === 'starting' || health === 'stopping'
          ? 'bg-amber-500'
          : 'bg-muted-foreground/45'
    return <span className={cn('h-2 w-2 shrink-0 rounded-full', cls)} aria-hidden="true" />
  }

  const clusterSubTabs = activeCluster
    ? [
        { key: 'overview', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/overview`, label: t('nav.overview'), icon: Activity },
        { key: 'console', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/console`, label: t('nav.console'), icon: Terminal },
        { key: 'players', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/players`, label: t('nav.players'), icon: UserCheck },
        { key: 'config', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/config`, label: t('nav.config'), icon: Sliders },
        { key: 'mods', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/mods`, label: t('nav.mods'), icon: Package },
        { key: 'backups', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/backups`, label: t('nav.backups'), icon: Archive },
        { key: 'files', to: `/clusters/${encodeURIComponent(activeCluster.cluster_id)}/files`, label: t('nav.files'), icon: FolderOpen },
      ]
    : []

  /* Full cluster + system navigation used inside Mobile Drawer */
  const mobileDrawerContent = (
    <div className="flex h-full flex-col px-3.5 py-4 gap-4">
      <div className="flex items-center justify-between px-1 shrink-0">
        <Link
          to="/"
          onClick={(e) => guardedNavigate('/', e)}
          className={cn('flex items-center gap-2.5 min-w-0 rounded-xl', focusRing)}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card border-[1.5px] border-[var(--ink-border)]/35 ring-2 ring-[var(--sticker-keyline)]">
            <WalrusLogo className="h-8 w-8" />
          </span>
          <span className="font-display text-[19px] font-bold text-foreground truncate">{t('common.appName')}</span>
          {panelVersion && (
            <span className="rounded-full bg-[var(--shelf-lilac)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--shelf-lilac-ink)] shrink-0">
              {panelVersion}
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label={t('common.closeNav')}
          title={t('common.closeNav')}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground cursor-pointer pressable',
            focusRing,
          )}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setMobileOpen(false)
          setCommandOpen(true)
        }}
        className={cn(
          'flex w-full h-10 items-center justify-between gap-2 rounded-full border-[1.5px] border-[var(--border-strong)] bg-card px-3.5 text-[12.5px] text-muted-foreground hover:border-[var(--ink-border)] hover:text-foreground transition-colors cursor-pointer pressable',
          focusRing,
        )}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t('nav.openCommand')}</span>
        </span>
        <kbd className="inline-flex items-center rounded-md border border-border bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground shrink-0">
          Ctrl K
        </kbd>
      </button>

      <nav aria-label={t('common.appName')} className="flex-1 overflow-y-auto -mx-1 px-1 space-y-4">
        <NavLink to="/" end className={drawerLinkClass} onClick={(e) => guardedNavigate('/', e)}>
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>{t('nav.dashboard')}</span>
        </NavLink>

        <div className="space-y-1.5 pt-2 border-t border-dashed border-[var(--border-strong)]">
          <div className="flex items-center justify-between px-2.5 text-[11.5px] font-semibold text-muted-foreground">
            <span>{t('nav.clusters')}</span>
            <span className="font-mono text-[11px] tabular-nums">{clusters.length}</span>
          </div>
          {clusters.length === 0 ? (
            <p className="px-2.5 py-1 text-xs text-muted-foreground/80">{t('common.noData')}</p>
          ) : (
            <div className="space-y-1">
              {clusters.map((c) => {
                const health = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
                const isSelected = activeClusterId === c.cluster_id
                const isExpanded = expandedClusterId === c.cluster_id
                const players = c.world_info?.online_players?.length ?? 0
                const base = `/clusters/${encodeURIComponent(c.cluster_id)}`
                return (
                  <div key={c.cluster_id}>
                    <div
                      className={cn(
                        'flex items-center justify-between rounded-xl text-[13px] transition-colors',
                        isSelected
                          ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] font-semibold'
                          : 'text-muted-foreground hover:bg-[var(--surface-hover)]/65 hover:text-foreground',
                      )}
                    >
                      <Link
                        to={`${base}/overview`}
                        onClick={(e) => {
                          setExpandedClusterId(c.cluster_id)
                          guardedNavigate(`${base}/overview`, e)
                        }}
                        className={cn('flex flex-1 items-center gap-2.5 min-w-0 h-9 px-2.5 rounded-l-xl', focusRing)}
                      >
                        {healthDot(health)}
                        <span className="sr-only">{t(`common.${health}`)}</span>
                        <span className="truncate flex-1">{c.cluster_name || c.cluster_id}</span>
                        <span className="font-mono text-[11.5px] tabular-nums opacity-80 shrink-0">
                          {health === 'running' ? `${players}/${c.max_players}` : t(`common.${health}`)}
                        </span>
                      </Link>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={t('common.expandClusterNamed', { name: c.cluster_name || c.cluster_id })}
                        onClick={() => setExpandedClusterId(isExpanded ? null : c.cluster_id)}
                        className={cn(
                          'flex h-9 w-8 shrink-0 items-center justify-center rounded-r-xl text-muted-foreground hover:text-foreground cursor-pointer',
                          focusRing,
                        )}
                      >
                        <ChevronRight
                          className={cn('h-3.5 w-3.5 transition-transform duration-180', isExpanded && 'rotate-90 text-foreground')}
                        />
                      </button>
                    </div>
                    <CollapsibleContent open={isExpanded}>
                      <div className="mt-1 ml-3.5 space-y-0.5 border-l border-dashed border-[var(--border-strong)] pl-2.5 py-1">
                        {[
                          { sub: 'overview', icon: Activity, label: t('nav.overview') },
                          { sub: 'console', icon: Terminal, label: t('nav.console') },
                          { sub: 'players', icon: UserCheck, label: t('nav.players') },
                          { sub: 'config', icon: Sliders, label: t('nav.config') },
                          { sub: 'mods', icon: Package, label: t('nav.mods') },
                          { sub: 'backups', icon: Archive, label: t('nav.backups') },
                          { sub: 'files', icon: FolderOpen, label: t('nav.files') },
                        ].map((item) => (
                          <NavLink
                            key={item.sub}
                            to={`${base}/${item.sub}`}
                            className={drawerLinkClass}
                            onClick={(e) => guardedNavigate(`${base}/${item.sub}`, e)}
                          >
                            <item.icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{item.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    </CollapsibleContent>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {user?.role === 'admin' && (
          <div className="space-y-1 pt-2 border-t border-dashed border-[var(--border-strong)]">
            <div className="px-2.5 pb-1 text-[11.5px] font-semibold text-muted-foreground">{t('nav.system')}</div>
            <NavLink to="/steam" className={drawerLinkClass} onClick={(e) => guardedNavigate('/steam', e)}>
              <Download className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{t('nav.steam')}</span>
              {updateNeeded && (
                <span className="rounded-full bg-[var(--shelf-butter)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--shelf-butter-ink)] shrink-0">
                  {t('nav.steamUpdateBadge')}
                </span>
              )}
            </NavLink>
            <NavLink to="/webhooks" className={drawerLinkClass} onClick={(e) => guardedNavigate('/webhooks', e)}>
              <Bell className="h-4 w-4 shrink-0" />
              <span>{t('nav.webhooks')}</span>
            </NavLink>
            <NavLink to="/users" className={drawerLinkClass} onClick={(e) => guardedNavigate('/users', e)}>
              <Users className="h-4 w-4 shrink-0" />
              <span>{t('nav.users')}</span>
            </NavLink>
            <NavLink to="/settings" className={drawerLinkClass} onClick={(e) => guardedNavigate('/settings', e)}>
              <Settings className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{t('nav.settings')}</span>
              {panelUpdateAvailable && (
                <span className="rounded-full bg-[var(--shelf-butter)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--shelf-butter-ink)] shrink-0">
                  {t('nav.panelUpdateBadge')}
                </span>
              )}
            </NavLink>
            <NavLink to="/audit" className={drawerLinkClass} onClick={(e) => guardedNavigate('/audit', e)}>
              <ScrollText className="h-4 w-4 shrink-0" />
              <span>{t('nav.audit')}</span>
            </NavLink>
          </div>
        )}
      </nav>

      <div className="border-t border-dashed border-[var(--border-strong)] pt-3 px-1 flex items-center gap-2 shrink-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--shelf-lilac)] border border-[var(--shelf-lilac-border)] text-xs font-bold text-[var(--shelf-lilac-ink)] uppercase">
          {user?.username?.slice(0, 1) || 'U'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-foreground leading-tight">{user?.username}</div>
          <div className="text-[11px] text-muted-foreground truncate mt-0.5">
            {user?.role ? t(`users.roles.${user.role}`, user.role) : ''}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('common.switchLang')}
            title={i18n.language === 'en-US' ? 'Switch to 中文' : 'Switch to English'}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground cursor-pointer pressable',
              focusRing,
            )}
          >
            <Globe className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t('common.toggleTheme')}
            title={t('common.toggleTheme')}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground cursor-pointer pressable',
              focusRing,
            )}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-[var(--shelf-blush)] hover:text-[var(--shelf-blush-ink)] cursor-pointer pressable',
              focusRing,
            )}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        {t('common.skipToContent')}
      </a>

      {/* Desktop Slim Collector Icon Rail (72px) */}
      <aside
        aria-label={t('common.appName')}
        className="hidden lg:flex lg:w-[72px] lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-40 items-center justify-between py-4 border-r border-dashed border-[var(--border-strong)] bg-[var(--surface-sidebar)]"
      >
        {/* Top Mascot Emblem + Primary Navigation Stack */}
        <div className="flex flex-col items-center gap-3 w-full">
          <Link
            to="/"
            onClick={(e) => guardedNavigate('/', e)}
            aria-label={t('common.appName')}
            title={`${t('common.appName')}${panelVersion ? ` ${panelVersion}` : ''}`}
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full bg-card border-[1.5px] border-[var(--ink-border)]/35 ring-2 ring-[var(--sticker-keyline)] shadow-[0_4px_12px_-4px_rgba(42,47,90,0.22)] transition-transform duration-180 motion-safe:hover:scale-105',
              focusRing,
            )}
          >
            <WalrusLogo className="h-10 w-10" />
          </Link>

          <div className="w-8 border-t border-dashed border-[var(--border-strong)] my-0.5" aria-hidden="true" />

          <nav aria-label={t('common.appName')} className="flex flex-col items-center gap-2.5">
            <NavLink
              to="/"
              end
              title={t('nav.dashboard')}
              aria-label={t('nav.dashboard')}
              onClick={(e) => guardedNavigate('/', e)}
              className={({ isActive }) => railBtnClass(isActive)}
            >
              <LayoutDashboard className="h-5 w-5" strokeWidth={2.2} />
            </NavLink>

            <button
              ref={worldsBtnRef}
              type="button"
              onClick={() => setWorldsPopoverOpen((v) => !v)}
              aria-expanded={worldsPopoverOpen}
              aria-label={t('nav.clusters')}
              title={`${t('nav.clusters')} (${clusters.length})`}
              className={railBtnClass(Boolean(activeClusterId) || worldsPopoverOpen)}
            >
              <Gamepad2 className="h-5 w-5" strokeWidth={2.2} />
              {anyCrashed ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-destructive ring-2 ring-[var(--surface-sidebar)]"
                />
              ) : clusters.length > 0 ? (
                <span
                  aria-hidden="true"
                  className="font-display absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10.5px] font-bold text-primary-foreground ring-2 ring-[var(--surface-sidebar)]"
                >
                  {clusters.length}
                </span>
              ) : null}
            </button>

            {user?.role === 'admin' && (
              <>
                <NavLink
                  to="/steam"
                  title={updateNeeded ? `${t('nav.steam')} · ${t('nav.steamUpdateBadge')}` : t('nav.steam')}
                  aria-label={t('nav.steam')}
                  onClick={(e) => guardedNavigate('/steam', e)}
                  className={({ isActive }) => railBtnClass(isActive)}
                >
                  <Download className="h-5 w-5" strokeWidth={2.2} />
                  {updateNeeded && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[var(--shelf-butter-ribbon)] ring-2 ring-[var(--surface-sidebar)]"
                    />
                  )}
                </NavLink>

                <NavLink
                  to="/webhooks"
                  title={t('nav.webhooks')}
                  aria-label={t('nav.webhooks')}
                  onClick={(e) => guardedNavigate('/webhooks', e)}
                  className={({ isActive }) => railBtnClass(isActive)}
                >
                  <Bell className="h-5 w-5" strokeWidth={2.2} />
                </NavLink>

                <NavLink
                  to="/users"
                  title={t('nav.users')}
                  aria-label={t('nav.users')}
                  onClick={(e) => guardedNavigate('/users', e)}
                  className={({ isActive }) => railBtnClass(isActive)}
                >
                  <Users className="h-5 w-5" strokeWidth={2.2} />
                </NavLink>

                <NavLink
                  to="/audit"
                  title={t('nav.audit')}
                  aria-label={t('nav.audit')}
                  onClick={(e) => guardedNavigate('/audit', e)}
                  className={({ isActive }) => railBtnClass(isActive)}
                >
                  <ScrollText className="h-5 w-5" strokeWidth={2.2} />
                </NavLink>

                <NavLink
                  to="/settings"
                  title={panelUpdateAvailable ? `${t('nav.settings')} · ${t('nav.panelUpdateBadge')}` : t('nav.settings')}
                  aria-label={t('nav.settings')}
                  onClick={(e) => guardedNavigate('/settings', e)}
                  className={({ isActive }) => railBtnClass(isActive)}
                >
                  <Settings className="h-5 w-5" strokeWidth={2.2} />
                  {panelUpdateAvailable && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[var(--shelf-butter-ribbon)] ring-2 ring-[var(--surface-sidebar)]"
                    />
                  )}
                </NavLink>
              </>
            )}
          </nav>
        </div>

        {/* Bottom Utility Stack: Theme, Language, Sign Out */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={t('common.toggleTheme')}
            title={t('common.toggleTheme')}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl text-foreground/80 hover:bg-[var(--surface-hover)] hover:text-foreground cursor-pointer pressable',
              focusRing,
            )}
          >
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('common.switchLang')}
            title={i18n.language === 'en-US' ? 'Switch to 中文' : 'Switch to English'}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl font-display text-[12px] font-bold text-foreground/80 hover:bg-[var(--surface-hover)] hover:text-foreground cursor-pointer pressable',
              focusRing,
            )}
          >
            {i18n.language === 'en-US' ? '中' : 'EN'}
          </button>

          <div className="w-7 border-t border-dashed border-[var(--border-strong)] my-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => void handleLogout()}
            aria-label={t('nav.logout')}
            title={`${user?.username ?? ''} · ${t('nav.logout')}`}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-[var(--shelf-blush)] hover:text-[var(--shelf-blush-ink)] cursor-pointer pressable',
              focusRing,
            )}
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </aside>

      {/* Desktop Clusters Quick Switcher Popover (attached to slim icon rail) */}
      {worldsPopoverOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t('nav.clusters')}
          className="hidden lg:flex flex-col fixed left-[80px] top-[72px] z-50 w-72 max-h-[calc(100vh-96px)] rounded-[20px] border-[1.5px] border-[var(--border-strong)] bg-popover ring-2 ring-[var(--sticker-keyline)] shadow-[0_18px_48px_-14px_rgba(42,47,90,0.28)] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-dashed border-[var(--border-strong)] bg-[var(--surface-sidebar)]/65">
            <span className="font-display text-[14px] font-semibold text-foreground">{t('nav.clusters')}</span>
            <span className="rounded-full bg-[var(--shelf-lilac)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--shelf-lilac-ink)]">
              {clusters.length}
            </span>
          </div>
          <div className="overflow-y-auto p-2.5 space-y-1">
            {clusters.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">{t('common.noData')}</p>
            ) : (
              clusters.map((c) => {
                const health = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
                const players = c.world_info?.online_players?.length ?? 0
                const base = `/clusters/${encodeURIComponent(c.cluster_id)}`
                const isSelected = activeClusterId === c.cluster_id
                return (
                  <div key={c.cluster_id} className="space-y-1">
                    <Link
                      to={`${base}/overview`}
                      onClick={(e) => guardedNavigate(`${base}/overview`, e)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors',
                        focusRing,
                        isSelected
                          ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] font-semibold border border-[var(--shelf-lilac-border)]'
                          : 'hover:bg-[var(--surface-hover)]/75 text-foreground',
                      )}
                    >
                      {healthDot(health)}
                      <span className="truncate flex-1">{c.cluster_name || c.cluster_id}</span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {health === 'running' ? `${players}/${c.max_players}` : t(`common.${health}`)}
                      </span>
                    </Link>
                  </div>
                )
              })
            )}
          </div>
          {user?.role === 'admin' && (
            <div className="border-t border-dashed border-[var(--border-strong)] p-2.5 bg-[var(--surface-sidebar)]/40">
              <Link
                to="/clusters/new"
                onClick={(e) => guardedNavigate('/clusters/new', e)}
                className={cn(
                  'flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-[var(--primary-hover)] transition-colors',
                  focusRing,
                )}
              >
                + {t('dashboard.createCluster')}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Accessible Mobile Drawer */}
      {drawerMounted && (
        <div className={cn('fixed inset-0 z-50 lg:hidden flex', !drawerEntered && 'pointer-events-none')}>
          <div
            className={cn(
              'fixed inset-0 bg-[#1a1c36]/55 backdrop-blur-[2px] transition-opacity duration-[220ms]',
              drawerEntered ? 'opacity-100' : 'opacity-0',
            )}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('common.appName')}
            className={cn(
              'relative z-10 w-72 max-w-[85vw] bg-[var(--surface-sidebar)] border-r border-dashed border-[var(--border-strong)] shadow-2xl [transition:translate_240ms_var(--ease-drawer),transform_240ms_var(--ease-drawer),opacity_180ms_ease] motion-reduce:[transition:opacity_180ms_ease]',
              drawerEntered ? 'translate-x-0 opacity-100' : 'motion-safe:-translate-x-full motion-reduce:opacity-0',
            )}
          >
            {mobileDrawerContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-[72px] min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-dashed border-[var(--border-strong)] bg-[var(--surface-sidebar)]/95 backdrop-blur-sm px-3 lg:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t('common.openNav')}
              title={t('common.openNav')}
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border text-foreground hover:bg-[var(--surface-hover)] cursor-pointer pressable',
                focusRing,
              )}
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <Link
              to="/"
              onClick={(e) => guardedNavigate('/', e)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card border border-[var(--ink-border)]/30"
              aria-label={t('common.appName')}
            >
              <WalrusLogo className="h-7 w-7" />
            </Link>
            <span className="font-display text-[15px] font-semibold truncate text-foreground">{currentPageLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {location.pathname !== '/' && (
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label={t('nav.openCommand')}
                title={t('nav.openCommand')}
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground/85 hover:bg-[var(--surface-hover)] cursor-pointer pressable',
                  focusRing,
                )}
              >
                <Search className="h-4 w-4" />
              </button>
            )}
            {location.pathname === '/' && user?.role === 'admin' && (
              <Link
                to="/clusters/new"
                onClick={(e) => guardedNavigate('/clusters/new', e)}
                aria-label={t('dashboard.createCluster')}
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-xl bg-primary px-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-[var(--primary-hover)] transition-colors',
                  focusRing,
                )}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('dashboard.createCluster')}</span>
              </Link>
            )}
            {updateNeeded && user?.role === 'admin' && (
              <Link
                to="/steam"
                onClick={(e) => guardedNavigate('/steam', e)}
                className={cn(
                  'inline-flex h-8 items-center rounded-full bg-[var(--shelf-butter)] border border-[var(--shelf-butter-border)] px-2.5 text-[11px] font-semibold text-[var(--shelf-butter-ink)]',
                  focusRing,
                )}
              >
                {t('nav.steamUpdateBadge')}
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('common.toggleTheme')}
              title={t('common.toggleTheme')}
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground/85 hover:bg-[var(--surface-hover)] cursor-pointer pressable',
                focusRing,
              )}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Cluster Switcher & Sub-Nav Strip (< lg) */}
        {activeCluster && (
          <div className="flex flex-col lg:hidden border-b border-dashed border-[var(--border-strong)] bg-card/85 px-3 py-2 gap-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                {clusters.length > 1 ? (
                  <select
                    aria-label={t('nav.selectCluster')}
                    value={activeCluster.cluster_id}
                    onChange={(e) => {
                      const nextId = e.target.value
                      if (nextId && nextId !== activeCluster.cluster_id) {
                        guardedNavigate(`/clusters/${encodeURIComponent(nextId)}/${currentSubPage}`)
                      }
                    }}
                    className={cn(
                      'h-8 max-w-[190px] truncate rounded-xl border border-input bg-background px-2.5 py-0.5 text-xs font-semibold text-foreground cursor-pointer',
                      focusRing,
                    )}
                  >
                    {clusters.map((c) => (
                      <option key={c.cluster_id} value={c.cluster_id}>
                        {c.cluster_name || c.cluster_id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="font-semibold text-foreground truncate">
                    {activeCluster.cluster_name || activeCluster.cluster_id}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0" aria-live="polite">
                <SeasonBadge
                  season={activeCluster.world_info?.season}
                  day={activeCluster.world_info?.day}
                  phase={activeCluster.world_info?.phase}
                  size="sm"
                />
                <ShardStateBadge
                  state={getClusterHealth(
                    activeCluster.master_status,
                    activeCluster.caves_enabled,
                    activeCluster.caves_status,
                    activeCluster.caves_idle_sleep,
                  )}
                />
              </div>
            </div>
            <nav aria-label={t('nav.clusters')} className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {clusterSubTabs.map((tab) => (
                <NavLink
                  key={tab.key}
                  to={tab.to}
                  onClick={(e) => guardedNavigate(tab.to, e)}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors',
                      isActive
                        ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] border border-[var(--shelf-lilac-border)]'
                        : 'text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground',
                    )
                  }
                >
                  <tab.icon className="h-3 w-3 shrink-0" />
                  <span>{tab.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        )}

        {/* Desktop Cluster Context Header + 7-Pill Sub-Navigation (>= lg) */}
        {activeCluster && (
          <header className="hidden lg:block sticky top-0 z-30 border-b border-dashed border-[var(--border-strong)] bg-background/94 backdrop-blur-sm">
            <div className="max-w-[1320px] mx-auto px-8 py-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Link
                    to="/"
                    onClick={(e) => guardedNavigate('/', e)}
                    className={cn(
                      'font-semibold text-muted-foreground hover:text-foreground transition-colors rounded-lg px-1.5 py-0.5',
                      focusRing,
                    )}
                  >
                    {t('nav.dashboard')}
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" aria-hidden="true" />
                  {clusters.length > 1 ? (
                    <div ref={clusterMenuRef} className="relative inline-flex items-center">
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={clusterMenuOpen}
                        aria-label={t('nav.selectCluster')}
                        title={t('nav.switchClusterHint')}
                        onClick={() => setClusterMenuOpen((v) => !v)}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-full border-[1.5px] border-[var(--border-strong)] bg-card pl-3 pr-2.5 text-xs font-semibold text-foreground hover:border-[var(--ink-border)] cursor-pointer transition-colors pressable',
                          focusRing,
                        )}
                      >
                        <span className="max-w-[180px] truncate">{activeCluster.cluster_name || activeCluster.cluster_id}</span>
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 shrink-0',
                            clusterMenuOpen && 'rotate-180 text-foreground',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      {clusterMenuOpen && (
                        <div
                          role="listbox"
                          aria-label={t('nav.selectCluster')}
                          className="absolute left-0 top-[calc(100%+6px)] z-50 w-60 rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-popover p-1.5 ring-2 ring-[var(--sticker-keyline)] shadow-[0_14px_34px_-12px_rgba(42,47,90,0.28)] space-y-0.5"
                        >
                          {clusters.map((c) => {
                            const h = getClusterHealth(c.master_status, c.caves_enabled, c.caves_status, c.caves_idle_sleep)
                            const selected = c.cluster_id === activeCluster.cluster_id
                            const players = c.world_info?.online_players?.length ?? 0
                            return (
                              <button
                                key={c.cluster_id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setClusterMenuOpen(false)
                                  if (!selected) {
                                    guardedNavigate(`/clusters/${encodeURIComponent(c.cluster_id)}/${currentSubPage}`)
                                  }
                                }}
                                className={cn(
                                  'flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                                  selected
                                    ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] font-semibold'
                                    : 'text-foreground hover:bg-[var(--surface-hover)]/75',
                                )}
                              >
                                {healthDot(h)}
                                <span className="truncate flex-1">{c.cluster_name || c.cluster_id}</span>
                                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                  {h === 'running' ? `${players}/${c.max_players}` : t(`common.${h}`)}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="font-semibold text-foreground truncate">
                      {activeCluster.cluster_name || activeCluster.cluster_id}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0" aria-live="polite">
                  <SeasonBadge
                    season={activeCluster.world_info?.season}
                    day={activeCluster.world_info?.day}
                    phase={activeCluster.world_info?.phase}
                    size="md"
                  />
                  <ShardStateBadge
                    state={getClusterHealth(
                      activeCluster.master_status,
                      activeCluster.caves_enabled,
                      activeCluster.caves_status,
                      activeCluster.caves_idle_sleep,
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-card px-2.5 text-xs font-medium text-muted-foreground hover:border-[var(--ink-border)] hover:text-foreground transition-colors cursor-pointer',
                      focusRing,
                    )}
                  >
                    <Search className="h-3 w-3" />
                    <kbd className="font-mono text-[10.5px]">Ctrl K</kbd>
                  </button>
                </div>
              </div>

              {/* 7-Page Cluster Sub-Navigation Pills */}
              <nav aria-label={t('nav.clusters')} className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {clusterSubTabs.map((tab) => (
                  <NavLink
                    key={tab.key}
                    to={tab.to}
                    onClick={(e) => guardedNavigate(tab.to, e)}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-150',
                        focusRing,
                        isActive
                          ? 'bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)] border-[1.5px] border-[var(--ink-border)]/80 shadow-[0_2px_6px_-3px_rgba(42,47,90,0.22)]'
                          : 'text-muted-foreground border-[1.5px] border-transparent hover:bg-[var(--surface-hover)]/75 hover:text-foreground',
                      )
                    }
                  >
                    <tab.icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </header>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-5 sm:px-7 sm:py-6 lg:px-8 lg:py-6 max-w-[1320px] w-full mx-auto focus:outline-none"
        >
          <div key={location.pathname} className="dst-page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        clusters={clusters}
        activeClusterId={activeClusterId}
        currentSubPage={currentSubPage}
        updateNeeded={updateNeeded}
        onNavigate={(to) => guardedNavigate(to)}
      />
    </div>
  )
}
