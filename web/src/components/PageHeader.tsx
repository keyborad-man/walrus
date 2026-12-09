import React from 'react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  /** Kept for backwards compatibility */
  eyebrow?: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  badge?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  titleClassName?: string
  actionsClassName?: string
}

export function PageHeader({ title, subtitle, badge, actions, className, titleClassName, actionsClassName }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col md:flex-row md:items-end md:justify-between gap-3.5', className)}>
      <div className="space-y-1 min-w-0">
        <div className={cn('flex items-center gap-2.5 flex-wrap', titleClassName)}>
          <h1 className="font-display text-[22px] sm:text-[25px] font-semibold tracking-[-0.015em] leading-tight text-foreground">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-[13px] text-muted-foreground leading-relaxed text-pretty max-w-2xl">{subtitle}</p>
        )}
      </div>
      {actions && <div className={cn('flex flex-wrap items-center gap-2 shrink-0', actionsClassName)}>{actions}</div>}
    </div>
  )
}
