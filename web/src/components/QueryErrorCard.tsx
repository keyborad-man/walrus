import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatError } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface QueryErrorCardProps {
  error: unknown
  onRetry: () => void
  compact?: boolean
}

export function QueryErrorCard({ error, onRetry, compact = false }: QueryErrorCardProps) {
  const { t } = useTranslation()
  const message = error ? formatError(error) : t('common.loadFailed')

  if (compact) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] px-4 py-3 text-xs text-[var(--shelf-blush-ink)]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="h-4 w-4 text-[var(--shelf-blush-ribbon)] shrink-0" />
          <span className="break-words font-medium">{message}</span>
        </div>
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  return (
    <Card className="border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)]/70">
      <CardContent
        role="alert"
        className="py-10 px-6 sm:py-10 sm:px-6 flex flex-col items-center justify-center text-center gap-3"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-[1.5px] border-[var(--shelf-blush-border)] bg-card text-[var(--shelf-blush-ribbon)]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1 max-w-md">
          <div className="font-display text-[15px] font-semibold text-[var(--shelf-blush-ink)]">{t('common.loadFailed')}</div>
          <p className="text-xs text-[var(--shelf-blush-ink)]/80 break-words">{message}</p>
        </div>
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          {t('common.retry')}
        </Button>
      </CardContent>
    </Card>
  )
}
