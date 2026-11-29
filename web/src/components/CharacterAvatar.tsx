import { getCharacterAvatar } from '@/lib/dst'
import { cn } from '@/lib/utils'

/** The player's character portrait; falls back to the player's initial while no character is picked yet. */
export function CharacterAvatar({ prefab, name, className }: { prefab: string; name: string; className?: string }) {
  const src = getCharacterAvatar(prefab)
  return (
    <span
      aria-hidden="true"
      className={cn(
        'h-7 w-7 shrink-0 overflow-hidden rounded-full bg-[var(--surface-hover)] text-foreground inline-flex items-center justify-center text-[11px] font-semibold uppercase',
        className,
      )}
    >
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain" /> : name.slice(0, 1)}
    </span>
  )
}
