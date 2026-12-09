import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-[13px] font-semibold [transition:color_150ms_ease,background-color_150ms_ease,border-color_150ms_ease,box-shadow_150ms_ease,opacity_150ms_ease,transform_150ms_var(--ease-bounce),scale_150ms_var(--ease-bounce)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none cursor-pointer motion-safe:active:scale-[0.975]',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground border-[1.5px] border-transparent shadow-[0_2px_8px_-2px_color-mix(in_srgb,var(--primary)_45%,transparent)] hover:bg-[var(--primary-hover)] disabled:bg-secondary disabled:text-muted-foreground disabled:border-border disabled:shadow-none',
        secondary:
          'bg-secondary text-secondary-foreground border-[1.5px] border-[var(--border-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-50',
        outline:
          'border-[1.5px] border-[var(--ink-border)] bg-card text-foreground hover:bg-[var(--surface-hover)] disabled:opacity-45',
        ghost:
          'border-[1.5px] border-transparent text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground disabled:opacity-50',
        warning:
          'border-[1.5px] border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] text-[var(--shelf-butter-ink)] hover:brightness-95 dark:hover:brightness-110 disabled:opacity-50',
        dangerOutline:
          'border-[1.5px] border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)]/75 text-[var(--shelf-blush-ink)] hover:bg-[var(--shelf-blush)] disabled:opacity-50',
        destructive:
          'bg-destructive text-destructive-foreground border-[1.5px] border-transparent hover:opacity-92 disabled:bg-secondary disabled:text-muted-foreground disabled:border-border',
        success:
          'bg-emerald-600 text-white border-[1.5px] border-transparent hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#121424] dark:hover:bg-emerald-400 disabled:bg-secondary disabled:text-muted-foreground disabled:border-border',
      },
      size: {
        default: 'h-9 sm:h-[36px] px-4 py-1.5',
        sm: 'min-h-8 sm:min-h-[32px] rounded-lg px-3 py-1 text-xs',
        lg: 'h-11 rounded-xl px-5 text-sm',
        icon: 'h-9 w-9 sm:h-8 sm:w-8 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  ),
)
Button.displayName = 'Button'
