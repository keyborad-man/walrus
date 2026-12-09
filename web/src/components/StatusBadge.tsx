import { useTranslation } from 'react-i18next'
import { Flame, Loader2, Snowflake, Flower2, Sun } from 'lucide-react'
import type { ShardState } from '@/types/api'
import { cn, type CompositeClusterHealth } from '@/lib/utils'

export function ShardStateBadge({ state }: { state?: ShardState | CompositeClusterHealth }) {
  const { t } = useTranslation()
  const st = state ?? 'stopped'

  if (st === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)] px-2.5 py-0.5 text-xs font-semibold text-[var(--shelf-mint-ink)]">
        <span className="relative inline-flex h-2 w-2 items-center justify-center shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500/45 dst-live-ring" />
          <span className="relative inline-flex h-[7px] w-[7px] rounded-full bg-emerald-600 dark:bg-emerald-400" />
        </span>
        {t('common.running')}
      </span>
    )
  }
  if (st === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] px-2.5 py-0.5 text-xs font-semibold text-[var(--shelf-butter-ink)]">
        <span className="h-[7px] w-[7px] rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
        {t('common.degraded')}
      </span>
    )
  }
  if (st === 'starting' || st === 'stopping') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] px-2.5 py-0.5 text-xs font-semibold text-[var(--shelf-butter-ink)]">
        <Loader2 className="h-3 w-3 animate-spin shrink-0" aria-hidden="true" />
        {t(`common.${st}`)}
      </span>
    )
  }
  if (st === 'crashed') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] px-2.5 py-0.5 text-xs font-semibold text-[var(--shelf-blush-ink)]">
        <span className="h-[7px] w-[7px] rounded-full bg-red-600 dark:bg-red-400 shrink-0" aria-hidden="true" />
        {t('common.crashed')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--shelf-dormant-border)] bg-[var(--shelf-dormant)] px-2.5 py-0.5 text-xs font-semibold text-[var(--shelf-dormant-ink)]">
      <span className="h-[7px] w-[7px] rounded-full bg-muted-foreground/50 shrink-0" aria-hidden="true" />
      {t('common.stopped')}
    </span>
  )
}

/** Crisp ink-outlined Day/Dusk/Night Clock Dial sticker badge */
export function DSTClockDial({ phase, className }: { phase?: string; className?: string }) {
  const angle = phase === 'night' ? 310 : phase === 'dusk' ? 215 : 65
  const known = phase === 'day' || phase === 'dusk' || phase === 'night'

  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('h-6 w-6 shrink-0 text-foreground', className)}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="16" cy="16" r="14" fill="var(--card)" stroke="var(--ink-border)" strokeWidth="1.8" />
      <path
        d="M 16 4.8 A 11.2 11.2 0 0 1 27.2 16 A 11.2 11.2 0 0 1 21.6 25.7"
        fill="none"
        stroke={known ? 'var(--phase-day)' : 'currentColor'}
        strokeWidth="3.6"
        strokeLinecap="butt"
        className="transition-opacity duration-200"
        opacity={!known ? '0.18' : phase === 'day' ? '1' : '0.35'}
      />
      <path
        d="M 21.6 25.7 A 11.2 11.2 0 0 1 8.1 23.9"
        fill="none"
        stroke={known ? 'var(--phase-dusk)' : 'currentColor'}
        strokeWidth="3.6"
        strokeLinecap="butt"
        className="transition-opacity duration-200"
        opacity={!known ? '0.18' : phase === 'dusk' ? '1' : '0.35'}
      />
      <path
        d="M 8.1 23.9 A 11.2 11.2 0 0 1 16 4.8"
        fill="none"
        stroke={known ? 'var(--phase-night)' : 'currentColor'}
        strokeWidth="3.6"
        strokeLinecap="butt"
        className="transition-opacity duration-200"
        opacity={!known ? '0.18' : phase === 'night' ? '1' : '0.35'}
      />
      <circle cx="16" cy="16" r="7" fill="var(--card)" stroke="var(--ink-border)" strokeWidth="1.2" opacity="0.85" />
      <line
        x1="16"
        y1="16"
        x2="16"
        y2="7.5"
        stroke="var(--ink-border)"
        strokeWidth="2"
        opacity={known ? 1 : 0.4}
        strokeLinecap="round"
        className="transition-transform duration-300 ease-in-out motion-reduce:transition-none"
        style={{ transform: `rotate(${angle}deg)`, transformOrigin: '16px 16px' }}
      />
      <circle cx="16" cy="16" r="2" fill="var(--ink-border)" />
    </svg>
  )
}

/** Illustrated 16-segment World Clock Medallion for Dashboard & Cluster Overview */
export function DSTClockHeroDial({
  day,
  phase = 'day',
  season = 'autumn',
  className,
}: {
  day?: number
  phase?: string
  season?: string
  className?: string
}) {
  const angle = phase === 'night' ? 310 : phase === 'dusk' ? 215 : 68
  const ticks = Array.from({ length: 16 }, (_, i) => i * 22.5)
  const seasonTone = `var(--season-${['winter', 'spring', 'summer'].includes(season) ? season : 'autumn'})`

  return (
    <svg
      viewBox="0 0 96 96"
      className={cn('h-20 w-20 shrink-0 select-none text-foreground', className)}
      aria-hidden="true"
      focusable="false"
    >
      {/* White sticker keyline outer halo + ink bezel */}
      <circle cx="48" cy="48" r="46" fill="var(--sticker-keyline)" />
      <circle cx="48" cy="48" r="42.5" fill="var(--card)" stroke="var(--ink-border)" strokeWidth="2.4" />

      {ticks.map((deg) => (
        <line
          key={deg}
          x1="48"
          y1="8"
          x2="48"
          y2={deg % 90 === 0 ? '13' : '10.5'}
          stroke="var(--ink-border)"
          strokeWidth={deg % 90 === 0 ? '1.6' : '1'}
          opacity={deg % 90 === 0 ? '0.55' : '0.24'}
          transform={`rotate(${deg} 48 48)`}
        />
      ))}

      {/* Day segment */}
      <path
        d="M 48 16.5 A 31.5 31.5 0 0 1 79.5 48 A 31.5 31.5 0 0 1 63.8 75.3"
        fill="none"
        stroke="var(--phase-day)"
        strokeWidth="9"
        strokeLinecap="butt"
        className="transition-opacity duration-300"
        opacity={phase === 'day' || !phase || phase === 'unknown' ? '1' : '0.52'}
      />
      {/* Dusk segment */}
      <path
        d="M 63.8 75.3 A 31.5 31.5 0 0 1 22.5 66.7"
        fill="none"
        stroke="var(--phase-dusk)"
        strokeWidth="9"
        strokeLinecap="butt"
        className="transition-opacity duration-300"
        opacity={phase === 'dusk' ? '1' : '0.52'}
      />
      {/* Night segment */}
      <path
        d="M 22.5 66.7 A 31.5 31.5 0 0 1 48 16.5"
        fill="none"
        stroke="var(--phase-night)"
        strokeWidth="9"
        strokeLinecap="butt"
        className="transition-opacity duration-300"
        opacity={phase === 'night' ? '1' : '0.52'}
      />

      <circle cx="48" cy="48" r="23" fill="var(--background)" stroke="var(--ink-border)" strokeWidth="2" />

      <g
        className="transition-transform duration-500 [transition-timing-function:var(--ease-out)] motion-reduce:transition-none"
        style={{ transform: `rotate(${angle}deg)`, transformOrigin: '48px 48px' }}
      >
        <polygon points="48,11 44.5,20 51.5,20" fill="var(--ink-border)" />
      </g>

      {day && day > 0 ? (
        <text
          x="48"
          y={day >= 1000 ? 54 : day >= 100 ? 55 : 57}
          textAnchor="middle"
          fill="var(--foreground)"
          fontSize={day >= 1000 ? 15 : day >= 100 ? 19 : 24}
          className="font-display"
        >
          {day}
        </text>
      ) : (
        <circle cx="48" cy="48" r="4.5" fill={seasonTone} opacity="0.8" />
      )}
    </svg>
  )
}

export function SeasonBadge({
  season,
  day,
  phase,
  size = 'sm',
}: {
  season: string
  day: number
  phase?: string
  size?: 'sm' | 'md'
}) {
  const { t } = useTranslation()
  if (!season || season === 'unknown' || day <= 0) return null

  const seasonIcon: Record<string, React.ReactNode> = {
    autumn: <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--season-autumn)]" />,
    winter: <Snowflake className="h-3.5 w-3.5 shrink-0 text-[var(--season-winter)]" />,
    spring: <Flower2 className="h-3.5 w-3.5 shrink-0 text-[var(--season-spring)]" />,
    summer: <Sun className="h-3.5 w-3.5 shrink-0 text-[var(--season-summer)]" />,
  }
  const phaseLabel = phase && phase !== 'unknown' ? t(`dashboard.phases.${phase}`, '') : ''

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-0.5 font-semibold tabular-nums text-xs text-foreground',
        size === 'md' ? 'text-[12.5px]' : 'text-xs',
      )}
    >
      {size === 'md' ? <DSTClockDial phase={phase} className="h-4.5 w-4.5" /> : (seasonIcon[season] ?? seasonIcon.autumn)}
      <span>{t(`dashboard.seasons.${season}`, season)}</span>
      <span aria-hidden="true" className="opacity-45">
        ·
      </span>
      <span className="font-display">{t('dashboard.day', { day })}</span>
      {phaseLabel && size === 'md' && <span className="text-muted-foreground font-normal">({phaseLabel})</span>}
    </span>
  )
}
