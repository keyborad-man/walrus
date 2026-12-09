import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-4',
  {
    variants: {
      variant: {
        default: 'border-[var(--shelf-lilac-border)] bg-[var(--shelf-lilac)] text-[var(--shelf-lilac-ink)]',
        secondary: 'border-border bg-[var(--surface-elevated)] text-muted-foreground',
        success: 'border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)] text-[var(--shelf-mint-ink)]',
        warning: 'border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] text-[var(--shelf-butter-ink)]',
        destructive: 'border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] text-[var(--shelf-blush-ink)]',
        info: 'border-[var(--shelf-sky-border)] bg-[var(--shelf-sky)] text-[var(--shelf-sky-ink)]',
        muted: 'border-[var(--shelf-dormant-border)] bg-[var(--shelf-dormant)] text-[var(--shelf-dormant-ink)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
