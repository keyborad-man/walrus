import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertTriangle, ArrowRight, Globe, Loader2, Moon, Sun } from 'lucide-react'
import { api, formatError } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { setLanguage } from '@/i18n'
import { Button } from '@/components/ui/button'
import { Input, Label, SecretInput } from '@/components/ui/input'
import { WalrusLogo } from '@/components/WalrusLogo'
import { RibbonFlag, SparkleAccent } from '@/components/RibbonFlag'

export function LoginPage() {
  const { t, i18n } = useTranslation()
  const { refresh } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const navigate = useNavigate()

  const formRef = useRef<HTMLFormElement | null>(null)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitError, setSubmitError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const triggerShake = () => {
    const form = formRef.current
    if (!form) return
    form.classList.remove('auth-form-shake')
    void form.offsetWidth
    form.classList.add('auth-form-shake')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    setBusy(true)
    try {
      await api.login({ username: username.trim(), password })
      await refresh()
      toast.success(t('auth.welcomeBack'))
      navigate('/', { replace: true })
    } catch (err) {
      setSubmitError(err)
      triggerShake()
      toast.error(formatError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen flex flex-col catalog-sprinkle-bg text-foreground relative overflow-hidden">
      {/* Top-right pastel utility pill */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-5">
        <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-border bg-card/90 px-3 py-1 shadow-xs">
          <WalrusLogo className="h-6 w-6" />
          <span className="font-display text-[15px] font-bold text-foreground">{t('common.appName')}</span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-card px-1.5 py-1 shadow-xs">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-foreground/85 hover:text-foreground"
            aria-label={t('common.switchLang')}
            title={t('common.switchLang')}
            onClick={() => void setLanguage(i18n.language === 'en-US' ? 'zh-CN' : 'en-US')}
          >
            <Globe className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-foreground/85 hover:text-foreground"
            aria-label={t('common.toggleTheme')}
            title={t('common.toggleTheme')}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Centered Die-Cut Sticker Collector Card */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6 gap-5">
        <div className="relative w-full max-w-[424px] sticker-outer">
          <RibbonFlag icon="sparkle" tone="blush" className="absolute -top-2 left-7 z-10" />

          <div className="rounded-[18px] border-[1.5px] border-[var(--shelf-lilac-border)] bg-card overflow-hidden">
            {/* Soft pastel top header band */}
            <div className="bg-[var(--shelf-lilac)]/70 px-7 pt-7 pb-5 border-b border-dashed border-[var(--shelf-lilac-border)] flex flex-col items-center text-center gap-3">
              <div className="relative flex items-center justify-center">
                <SparkleAccent className="absolute -top-1 -right-6 h-5 w-5" />
                <div className="flex h-18 w-18 items-center justify-center rounded-full bg-card border-2 border-[var(--ink-border)]/40 ring-4 ring-[var(--sticker-keyline)] shadow-[0_6px_16px_-6px_rgba(42,47,90,0.22)]">
                  <WalrusLogo className="h-14 w-14" />
                </div>
              </div>
              <div className="space-y-1">
                <h1 className="font-display text-[26px] font-bold leading-tight text-foreground text-balance">
                  {t('auth.loginTitle')}
                </h1>
                <p className="text-[13px] font-medium text-[var(--shelf-lilac-ink)]/85 leading-relaxed text-pretty">
                  {t('auth.loginSubtitle')}
                </p>
              </div>
            </div>

            {/* Login form body */}
            <div className="p-7">
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                {Boolean(submitError) && (
                  <div
                    role="alert"
                    className="auth-alert-enter flex items-start gap-2 rounded-2xl border-[1.5px] border-[var(--shelf-blush-border)] bg-[var(--shelf-blush)] px-3.5 py-2.5 text-xs font-medium text-[var(--shelf-blush-ink)]"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="break-words">{formatError(submitError)}</span>
                  </div>
                )}

                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-user">{t('auth.username')}</Label>
                    <Input
                      id="login-user"
                      required
                      autoFocus
                      autoComplete="username"
                      className="h-10.5 text-[13.5px]"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value)
                        if (submitError) setSubmitError(null)
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="login-pwd">{t('auth.password')}</Label>
                    <SecretInput
                      id="login-pwd"
                      required
                      autoComplete="current-password"
                      className="h-10.5 text-[13.5px]"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (submitError) setSubmitError(null)
                      }}
                    />
                  </div>
                </div>

                <div className="pt-1.5">
                  <Button type="submit" size="lg" className="w-full text-[14px]" disabled={busy}>
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{t('common.loading')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('auth.loginBtn')}</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Grounded pastel capability pills beneath card */}
        <ul className="flex flex-wrap items-center justify-center gap-2 max-w-xl text-[12px] font-semibold">
          <li className="rounded-full border border-[var(--shelf-mint-border)] bg-[var(--shelf-mint)] px-3 py-1 text-[var(--shelf-mint-ink)]">
            {t('common.masterShort')} + {t('common.cavesShort')}
          </li>
          <li className="rounded-full border border-[var(--shelf-sky-border)] bg-[var(--shelf-sky)] px-3 py-1 text-[var(--shelf-sky-ink)]">
            {t('nav.mods')} & Lua
          </li>
          <li className="rounded-full border border-[var(--shelf-butter-border)] bg-[var(--shelf-butter)] px-3 py-1 text-[var(--shelf-butter-ink)]">
            {t('nav.backups')}
          </li>
        </ul>
      </section>

      {/* Quiet bottom colophon */}
      <footer className="relative z-10 pb-6 px-6 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 px-3.5 py-1 text-xs font-medium text-muted-foreground">
          <span className="font-display font-bold text-foreground">{t('common.appName')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('common.appSubtitle')}</span>
        </span>
      </footer>
    </main>
  )
}
