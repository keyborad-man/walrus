import React from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
  compact?: boolean
}

export function EmptyState({ icon, title, description, action, className, compact = false }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-[18px] border-[1.5px] border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)]/45',
        compact ? 'py-7 px-4 gap-2.5' : 'py-11 px-6 gap-3',
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-[1.5px] border-[var(--border)] bg-card text-muted-foreground shadow-xs">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <div className="font-display text-[15px] font-semibold text-foreground">{title}</div>
        {description && <p className="text-xs text-muted-foreground leading-relaxed text-pretty">{description}</p>}
      </div>
      {action && <div className="pt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  )
}
