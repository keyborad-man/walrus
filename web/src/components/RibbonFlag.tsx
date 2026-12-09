import { cn } from '@/lib/utils'

export type ShelfTone = 'blush' | 'mint' | 'sky' | 'lilac' | 'butter' | 'dormant'

interface RibbonFlagProps {
  rank?: number | string
  /** Optional drawn vector mark inside the pennant instead of a numeral (never Unicode). */
  icon?: 'sparkle'
  tone?: ShelfTone
  className?: string
}

const TONE_FILL: Record<ShelfTone, string> = {
  blush: 'var(--shelf-blush-ribbon)',
  mint: 'var(--shelf-mint-ribbon)',
  sky: 'var(--shelf-sky-ribbon)',
  lilac: 'var(--shelf-lilac-ribbon)',
  butter: 'var(--shelf-butter-ribbon)',
  dormant: 'var(--shelf-dormant-ribbon)',
}

/**
 * Signature notched bookmark corner ribbon pennant for collector-shelf world cards.
 */
export function RibbonFlag({ rank, icon, tone = 'mint', className }: RibbonFlagProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative inline-flex h-[38px] w-[30px] shrink-0 items-start justify-center select-none', className)}
    >
      <svg
        viewBox="0 0 30 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_2px_4px_rgba(42,47,90,0.2)]"
      >
        <path
          d="M2 1H28V35.2L15 27.6L2 35.2V1Z"
          fill={TONE_FILL[tone]}
          stroke="var(--ink-border)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display absolute top-[5px] inset-x-0 flex items-center justify-center text-[13.5px] font-bold leading-none text-white dark:text-[#141628]">
        {icon === 'sparkle' ? (
          <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
            <path d="M8 1.5L9.7 6.3L14.5 8L9.7 9.7L8 14.5L6.3 9.7L1.5 8L6.3 6.3L8 1.5Z" />
          </svg>
        ) : (
          rank
        )}
      </span>
    </span>
  )
}

/**
 * Drawn 4-point stationery sparkle accent native to the Character Goods Catalog world.
 */
export function SparkleAccent({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5 shrink-0 select-none', className)}
    >
      <path
        d="M10 2L11.7 7.3L17 9L11.7 10.7L10 16L8.3 10.7L3 9L8.3 7.3L10 2Z"
        fill="var(--phase-day)"
      />
      <path
        d="M18.5 13L19.4 15.6L22 16.5L19.4 17.4L18.5 20L17.6 17.4L15 16.5L17.6 15.6L18.5 13Z"
        fill="var(--primary)"
        opacity="0.8"
      />
    </svg>
  )
}
