import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ChevronDown,
  Download,
  Globe,
  HelpCircle,
  Moon,
  ShieldCheck,
  Sun,
  Trees,
} from 'lucide-react'
import { api, formatError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { setLanguage } from '@/i18n'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, SecretInput } from '@/components/ui/input'
import { CollapsibleContent } from '@/components/ui/collapsible'
import { DSTClockHeroDial } from '@/components/StatusBadge'
import { WalrusLogo } from '@/components/WalrusLogo'
import { RibbonFlag } from '@/components/RibbonFlag'

export function SetupPage() {
  const { t, i18n } = useTranslation()
  const { refresh } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [token, setToken] = useState('')
  const [showTokenGuide, setShowTokenGuide] = useState(false)
  const [submitError, setSubmitError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const passwordMismatch = confirmPwd.length > 0 && password !== confirmPwd

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    if (password !== confirmPwd) {
      setSubmitError({ kind: 'passwordMismatch' })
      return
    }
    setBusy(true)
    try {
      await api.setup({
        username: username.trim(),
        password,
        default_cluster_token: token.trim(),
        locale: i18n.language,
      })
      await refresh()
      toast.success(t('auth.setupWelcome'))
      navigate('/', { replace: true })
    } catch (err) {
      setSubmitError(err)
      toast.error(formatError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center catalog-sprinkle-bg p-4 sm:p-6 relative">
      {/* Top-right pastel utility toggle */}
      <div className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-card px-1.5 py-1 shadow-xs">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          aria-label={t('common.switchLang')}
          title={t('common.switchLang')}
          onClick={() => void setLanguage(i18n.language === 'en-US' ? 'zh-CN' : 'en-US')}
        >
          <Globe className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          aria-label={t('common.toggleTheme')}
          title={t('common.toggleTheme')}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-10 sm:pt-0">
        {/* Left Collector Welcome Booklet */}
        <section className="hidden lg:flex lg:col-span-5 relative sticker-outer">
          <RibbonFlag rank="1" tone="blush" className="absolute -top-2 right-6 z-10" />

          <div className="flex flex-1 flex-col justify-between space-y-6 rounded-[18px] border-[1.5px] border-[var(--shelf-lilac-border)] bg-[var(--shelf-lilac)] p-6">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card border-[1.5px] border-[var(--ink-border)]/35 ring-2 ring-[var(--sticker-keyline)]">
                <WalrusLogo className="h-10 w-10" />
              </div>
              <div>
                <div className="font-display text-[20px] font-bold text-foreground leading-tight">
                  {t('common.appName')}
                </div>
                <div className="text-xs font-medium text-[var(--shelf-lilac-ink)]/85">{t('auth.campfireTagline')}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border-[1.5px] border-[var(--shelf-lilac-border)] bg-card/90 p-3.5">
              <DSTClockHeroDial day={1} phase="day" season="autumn" className="h-16 w-16 shrink-0" />
              <div className="space-y-1 min-w-0">
                <div className="font-display text-[14.5px] font-semibold text-foreground text-pretty">
                  {t('auth.setupStepsTitle')}
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{t('common.appSubtitle')}</p>
              </div>
            </div>

            <ol className="space-y-3 pt-1">
              <li className="flex items-start gap-3 text-xs">
                <span className="font-display flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[12px] font-bold">
                  1
                </span>
                <span className="pt-0.5 font-semibold text-foreground leading-relaxed text-pretty">
                  {t('auth.setupStep1')}
                </span>
              </li>
              <li className="flex items-start gap-3 text-xs">
                <span className="font-display flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card border border-[var(--shelf-mint-border)] text-[var(--shelf-mint-ink)] text-[12px] font-bold">
                  2
                </span>
                <span className="pt-0.5 text-foreground/85 leading-relaxed text-pretty">
                  <Download className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                  {t('auth.setupStep2')}
                </span>
              </li>
              <li className="flex items-start gap-3 text-xs">
                <span className="font-display flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card border border-[var(--shelf-sky-border)] text-[var(--shelf-sky-ink)] text-[12px] font-bold">
                  3
                </span>
                <span className="pt-0.5 text-foreground/85 leading-relaxed text-pretty">
                  <Trees className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                  {t('auth.setupStep3')}
                </span>
              </li>
            </ol>
          </div>

          <div className="pt-4 border-t border-dashed border-[var(--shelf-lilac-border)] text-xs font-medium text-[var(--shelf-lilac-ink)]/85 leading-relaxed text-pretty">
            {t('auth.loginFeature1')}
          </div>
          </div>
        </section>

        {/* Initial Setup Form Card */}
        <Card sticker className="lg:col-span-7 w-full max-w-md lg:max-w-none mx-auto rounded-[24px]">
          <CardHeader className="space-y-3 pb-3">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--shelf-lilac)] border border-[var(--ink-border)]/35">
                <WalrusLogo className="h-8 w-8" />
              </div>
              <div>
                <div className="font-display text-base font-bold text-foreground">{t('common.appName')}</div>
                <div className="text-[11.5px] text-muted-foreground">{t('auth.setupStepsTitle')}</div>
              </div>
            </div>
            <div>
              <CardTitle as="h1" className="text-[22px] font-bold">
                {t('auth.setupTitle')}
              </CardTitle>
              <CardDescription className="mt-1 text-pretty">{t('auth.setupSubtitle')}</CardDescription>
            </div>
            {/* Compact Mobile Step Progress Strip */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 lg:hidden">
              <div className="rounded-full border border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] px-2.5 py-1 text-[11px] font-semibold text-[var(--shelf-blush-ink)] truncate text-center">
                1 · {t('auth.username')}
              </div>
              <div className="rounded-full border border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)] px-2.5 py-1 text-[11px] font-medium text-[var(--shelf-mint-ink)] truncate text-center">
                2 · SteamCMD
              </div>
              <div className="rounded-full border border-[var(--shelf-sky-border)] bg-[var(--shelf-sky)] px-2.5 py-1 text-[11px] font-medium text-[var(--shelf-sky-ink)] truncate text-center">
                3 · DST
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <form onSubmit={handleSubmit} className="space-y-4">
              {Boolean(submitError) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border-[1.5px] border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] px-3.5 py-2.5 text-xs font-medium text-[var(--shelf-blush-ink)]"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="break-words">
                    {typeof submitError === 'object' && submitError !== null && 'kind' in submitError
                      ? t('auth.passwordMismatch')
                      : formatError(submitError)}
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="setup-user">{t('auth.username')}</Label>
                <Input
                  id="setup-user"
                  required
                  minLength={3}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="setup-pwd">{t('auth.password')}</Label>
                    <span className="text-[11px] text-muted-foreground">{t('auth.passwordMinHint')}</span>
                  </div>
                  <SecretInput
                    id="setup-pwd"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="setup-pwd2">{t('auth.confirmPassword')}</Label>
                  <SecretInput
                    id="setup-pwd2"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    aria-invalid={passwordMismatch}
                    className={cn(passwordMismatch && 'border-destructive focus-visible:ring-destructive')}
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                  />
                </div>
              </div>
              {passwordMismatch && (
                <p role="alert" className="text-xs font-semibold text-destructive -mt-2">
                  {t('auth.passwordMismatch')}
                </p>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="setup-tok">{t('auth.defaultToken')}</Label>
                <SecretInput
                  id="setup-tok"
                  autoComplete="off"
                  placeholder="pds-g^KU_..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
                <p className="text-xs text-muted-foreground leading-relaxed text-pretty">
                  {t('auth.defaultTokenHint')}
                </p>
                <div>
                  <button
                    type="button"
                    aria-expanded={showTokenGuide}
                    onClick={() => setShowTokenGuide((v) => !v)}
                    className="inline-flex items-center gap-1 rounded text-xs font-semibold text-foreground hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{t('auth.tokenGuideToggle')}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ease-out',
                        showTokenGuide && 'rotate-180',
                      )}
                    />
                  </button>
                  <CollapsibleContent open={showTokenGuide}>
                    <div className="pt-1.5">
                      <div className="rounded-xl border border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)]/55 px-3.5 py-2.5 text-xs text-foreground/90 leading-relaxed text-pretty">
                        {t('auth.tokenGuideSteps')}
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full rounded-full" disabled={busy || passwordMismatch}>
                <ShieldCheck className="h-4 w-4" />
                {busy ? t('common.saving') : t('auth.initBtn')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
