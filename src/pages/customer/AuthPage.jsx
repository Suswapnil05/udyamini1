import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'

function sanitizeRedirectPath(raw) {
  if (!raw || typeof raw !== 'string') return '/account'
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/account'
  return raw
}

/**
 * Customer & SHG Seller authentication page (/auth) powered by Supabase Auth.
 */
export function AuthPage({ defaultMode = 'signin' }) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTo = sanitizeRedirectPath(searchParams.get('redirect'))

  const { isAuthenticated, isLoading, signInWithPassword, signUpCustomer } = useAuth()

  const [mode, setMode] = useState(searchParams.get('mode') === 'signup' ? 'signup' : defaultMode)
  const [fullName, setFullName] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(redirectTo, { replace: true })
    }
  }, [isLoading, isAuthenticated, navigate, redirectTo])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMsg('')
    setInfoMsg('')

    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg(isOr ? 'ଦୟାକରି ଏକ ବୈଧ ଇମେଲ୍ ଦିଅନ୍ତୁ।' : 'Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setErrorMsg(
        isOr ? 'ପାସୱାର୍ଡ ଅତିକମରେ ୬ ଅକ୍ଷରର ହେବା ଆବଶ୍ୟକ।' : 'Password must be at least 6 characters.'
      )
      return
    }

    if (mode === 'signup' && fullName.trim().length < 2) {
      setErrorMsg(isOr ? 'ଦୟାକରି ଆପଣଙ୍କ ସମ୍ପୂର୍ଣ୍ଣ ନାମ ଦିଅନ୍ତୁ।' : 'Please enter your full name.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'signin') {
        const res = await signInWithPassword({ email: cleanEmail, password })
        if (!res.ok) {
          setErrorMsg(res.error || 'Sign in failed.')
        } else {
          navigate(redirectTo, { replace: true })
        }
      } else {
        const res = await signUpCustomer({
          email: cleanEmail,
          password,
          fullName: fullName.trim(),
          mobile: mobile.trim(),
        })
        if (!res.ok) {
          setErrorMsg(res.error || 'Registration failed.')
        } else if (res.needsEmailConfirmation) {
          setInfoMsg(
            isOr
              ? 'ଆକାଉଣ୍ଟ ସୃଷ୍ଟି ହୋଇଛି! ସାଇନ୍ ଇନ୍ କରିବା ପୂର୍ବରୁ ଦୟାକରି ଆପଣଙ୍କ ଇମେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ।'
              : 'Account created! Please verify your email inbox, then sign in.'
          )
          setMode('signin')
        } else {
          navigate(redirectTo, { replace: true })
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="max-w-xl mx-auto px-gutter-md py-gutter-xl lg:py-section">
      <Card variant="tonal" padding="xl" className="flex flex-col gap-gutter-lg border border-outline-variant">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-primary">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isOr ? 'ଉଦ୍ୟମିନୀ ଆକାଉଣ୍ଟ' : 'UDYAMINI Account'}</span>
          </span>
          <h1 className="font-display text-headline-md text-on-surface">
            {mode === 'signin'
              ? isOr
                ? 'ସାଇନ୍ ଇନ୍ କରନ୍ତୁ'
                : 'Sign In to UDYAMINI'
              : isOr
                ? 'ନୂଆ ଆକାଉଣ୍ଟ ଖୋଲନ୍ତୁ'
                : 'Create Your Account'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {isOr
              ? 'ଅର୍ଡର, ଇଚ୍ଛା ତାଲିକା ଏବଂ SHG ବିକ୍ରେତା ପୋର୍ଟାଲ୍ ପରିଚାଳନା କରନ୍ତୁ।'
              : 'Access your orders, wishlist, saved addresses, and SHG Seller onboarding.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface border border-outline-variant">
          <button
            type="button"
            onClick={() => {
              setMode('signin')
              setErrorMsg('')
            }}
            className={`py-2 px-3 rounded-lg font-label text-label-md transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {isOr ? 'ସାଇନ୍ ଇନ୍' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup')
              setErrorMsg('')
            }}
            className={`py-2 px-3 rounded-lg font-label text-label-md transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {isOr ? 'ପଞ୍ଜୀକରଣ' : 'Create Account'}
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error">
            Supabase environment variables are not configured in this runtime.
          </div>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error"
          >
            {errorMsg}
          </div>
        ) : null}

        {infoMsg ? (
          <div className="rounded-xl border border-primary/40 bg-primary-container px-4 py-3 text-sm text-on-primary-container flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{infoMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {mode === 'signup' ? (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">
                  {isOr ? 'ସମ୍ପୂର୍ଣ୍ଣ ନାମ *' : 'Full Name *'}
                </span>
                <div className="relative">
                  <User className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Subhashree Mohanty"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-surface">
                  {isOr ? 'ମୋବାଇଲ୍ ନମ୍ବର' : 'Mobile Number (optional)'}
                </span>
                <div className="relative">
                  <Phone className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9437012345"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </label>
            </>
          ) : null}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface">
              {isOr ? 'ଇମେଲ୍ *' : 'Email Address *'}
            </span>
            <div className="relative">
              <Mail className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface">
              {isOr ? 'ପାସୱାର୍ଡ *' : 'Password *'}
            </span>
            <div className="relative">
              <Lock className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </label>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full justify-center gap-2 mt-1"
          >
            <span>
              {submitting
                ? isOr
                  ? 'ଅପେକ୍ଷା କରନ୍ତୁ...'
                  : 'Please wait...'
                : mode === 'signin'
                  ? isOr
                    ? 'ସାଇନ୍ ଇନ୍ କରନ୍ତୁ'
                    : 'Sign In'
                  : isOr
                    ? 'ଆକାଉଣ୍ଟ ସୃଷ୍ଟି କରନ୍ତୁ'
                    : 'Create Account'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="pt-2 border-t border-outline-variant/70 flex items-center justify-between text-xs text-on-surface-variant">
          <Link to="/" className="hover:text-primary transition-colors">
            ← {isOr ? 'ମୂଳ ପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ' : 'Back to Marketplace'}
          </Link>
          <Link to="/seller/onboarding" className="text-primary font-medium hover:underline">
            {isOr ? 'SHG ବିକ୍ରେତା ଆବେଦନ' : 'SHG Onboarding'}
          </Link>
        </div>
      </Card>
    </section>
  )
}
