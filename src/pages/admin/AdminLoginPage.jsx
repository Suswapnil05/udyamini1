import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { LanguageSwitcher } from '../../components/navigation/LanguageSwitcher'
import { ThemeSwitcher } from '../../components/navigation/ThemeSwitcher'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured, supabaseConfigStatus } from '../../lib/supabase'
import { signInSuperAdminWithIdentifier } from '../../services/adminOperationsService'

/**
 * Dedicated Super Admin Login Screen for the standalone UDYAMINI Admin Application (admin.udyamini.in).
 * Never exposes public admin registration, never hardcodes credentials, and enforces server-side role checks.
 */
export function AdminLoginPage() {
  const { language, t } = useLanguage()
  const { isAuthenticated, isSuperAdmin, isLoading, refreshAuth, signOut } = useAuth()
  const navigate = useNavigate()
  const isOr = language === 'or'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!isLoading && isAuthenticated && isSuperAdmin) {
      navigate('/admin', { replace: true })
    }
  }, [isLoading, isAuthenticated, isSuperAdmin, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !isSupabaseConfigured) return
    setErrorMsg('')

    const cleanId = identifier.trim()
    if (!cleanId || !password) {
      setErrorMsg(
        isOr
          ? 'ଦୟାକରି ପ୍ରଶାସକ ଲଗଇନ୍ ID ଏବଂ ପାସୱାର୍ଡ ଦିଅନ୍ତୁ।'
          : 'Please enter your administrator login ID and password.'
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await signInSuperAdminWithIdentifier({
        identifier: cleanId,
        password,
      })
      if (!res.ok) {
        setErrorMsg(res.error || 'Invalid administrator credentials.')
        return
      }

      const authRes = await refreshAuth()
      if (!authRes?.isSuperAdmin || !authRes?.verifiedByServer) {
        await signOut()
        setErrorMsg(
          isOr
            ? 'ଏହି ଆକାଉଣ୍ଟରେ ସର୍ଭର-ଯାଞ୍ଚିତ Super Admin ଅନୁମତି ନାହିଁ।'
            : 'Access denied. This account does not hold a server-verified super_admin role.'
        )
        return
      }

      navigate('/admin', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between">
      <header className="border-b border-outline-variant bg-surface/95 backdrop-blur-xs">
        <div className="max-w-5xl mx-auto px-gutter-md py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/udyamini-logo.png"
              alt="UDYAMINI"
              className="h-9 w-auto object-contain dark:bg-[#FAF8F2] dark:px-2 dark:py-0.5 dark:rounded-lg"
            />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('adm_portal_badge')}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="w-full max-w-md rounded-3xl border border-outline-variant bg-surface p-7 sm:p-9 shadow-lg space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-container text-primary flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-on-surface">
              {isOr ? 'ସୁପର ଆଡମିନ୍ ସାଇନ୍ ଇନ୍' : 'Super Admin Console'}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              {isOr
                ? 'କେବଳ ଅଧିକୃତ UDYAMINI ପ୍ରଶାସକଙ୍କ ପାଇଁ। ସମସ୍ତ ପ୍ରବେଶ ସର୍ଭରରେ ଯାଞ୍ଚ ଓ ଅଡିଟ୍ ହୁଏ।'
                : 'Restricted administrative console for UDYAMINI marketplace governance. All access is verified server-side and logged.'}
            </p>
          </div>

          {!isSupabaseConfigured ? (
            <div
              role="alert"
              data-admin-unconfigured
              className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-xs text-error space-y-1"
            >
              <p className="font-semibold">{t('auth_unconfigured_banner')}</p>
              <p>
                {t('auth_unconfigured_action')} ({supabaseConfigStatus.missingVariables.join(', ')})
              </p>
            </div>
          ) : null}

          {errorMsg ? (
            <div
              role="alert"
              data-admin-login-error
              className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-xs sm:text-sm text-error flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {isAuthenticated && !isSuperAdmin ? (
            <div
              role="alert"
              className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 text-xs text-on-tertiary-container space-y-2"
            >
              <p>
                {isOr
                  ? 'ଆପଣ ବର୍ତ୍ତମାନ ଏକ ସାଧାରଣ ଆକାଉଣ୍ଟରେ ଲଗଇନ୍ ଅଛନ୍ତି, ଯାହାର Super Admin ଅନୁମତି ନାହିଁ।'
                  : 'Current session does not have super_admin privileges. Sign out before authenticating as an administrator.'}
              </p>
              <button
                type="button"
                onClick={() => signOut()}
                className="font-semibold text-error underline cursor-pointer"
              >
                {t('adm_sign_out')}
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-login-id" className="block font-label text-label-sm text-on-surface">
                {isOr ? 'ପ୍ରଶାସକ ଲଗଇନ୍ ID କିମ୍ବା ଇମେଲ୍' : 'Admin Login ID or Email'}{' '}
                <span className="text-secondary">*</span>
              </label>
              <div className="relative">
                <UserCheck
                  className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="udyamini@123"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-login-pw" className="block font-label text-label-sm text-on-surface">
                {t('auth_field_password')} <span className="text-secondary">*</span>
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-login-pw"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full min-h-[44px] pl-9 pr-11 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t('auth_hide_password') : t('auth_show_password')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              data-admin-login-submit
              className="w-full min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
              <span>
                {submitting
                  ? isOr
                    ? 'ଯାଞ୍ଚ ହେଉଛି...'
                    : 'Verifying credentials...'
                  : isOr
                    ? 'ଆଡମିନ୍ ପୋର୍ଟାଲ୍ ଖୋଲନ୍ତୁ'
                    : 'Sign In to Admin Console'}
              </span>
              {!submitting ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : null}
            </button>
          </form>

          <p className="text-[11px] text-center text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/60">
            {isOr
              ? 'ସୁପର ଆଡମିନ୍ ଆକାଉଣ୍ଟ କେବଳ ସୁରକ୍ଷିତ ସର୍ଭର ପ୍ରୋଭିଜନିଂ ଦ୍ୱାରା ସୃଷ୍ଟି ହୁଏ। ସର୍ବସାଧାରଣ ପଞ୍ଜୀକରଣ ବନ୍ଦ ଅଛି।'
              : 'Privileged accounts are provisioned server-side only. Public self-registration is disabled for security.'}
          </p>
        </div>
      </main>

      <footer className="py-4 px-gutter-md text-center text-xs text-on-surface-variant border-t border-outline-variant/60">
        UDYAMINI Super Admin Portal • Protected by Supabase Auth, RLS &amp; Audit Logging
      </footer>
    </div>
  )
}
