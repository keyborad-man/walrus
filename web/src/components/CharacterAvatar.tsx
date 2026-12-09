import { getCharacterAvatar } from '@/lib/dst'
import { cn } from '@/lib/utils'

/** First visible character, taken by code point so emoji stay whole; skips the private-use glyphs DST puts in names. */
function initialOf(name: string): string {
  return Array.from(name).find((ch) => !/[\s\p{Co}]/u.test(ch)) ?? ''
}

/**
 * Survivor portrait badge with a crisp white sticker keyline ring.
 */
export function CharacterAvatar({
  prefab,
  name,
  className,
  ringBg,
}: {
  prefab: string
  name: string
  className?: string
  ringBg?: string
}) {
  const src = getCharacterAvatar(prefab)
  return (
    <span
      aria-hidden="true"
      style={ringBg ? { backgroundColor: ringBg } : undefined}
      className={cn(
        'h-8 w-8 shrink-0 overflow-hidden rounded-full bg-card text-foreground border-[1.5px] border-[var(--ink-border)]/35 ring-2 ring-[var(--sticker-keyline)] shadow-[0_2px_6px_-2px_rgba(42,47,90,0.2)] inline-flex items-center justify-center text-[11px] font-bold uppercase',
        className,
      )}
    >
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-[1px]" /> : initialOf(name)}
    </span>
  )
}
