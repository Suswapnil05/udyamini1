import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, Loader2, MailCheck, RefreshCw, ShieldCheck, Store } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AccountTypeSelector } from '../../components/auth/AccountTypeSelector'
import { AuthLegalModal } from '../../components/auth/AuthLegalModal'
import { AuthLoginForm } from '../../components/auth/AuthLoginForm'
import { AuthShowcasePanel } from '../../components/auth/AuthShowcasePanel'
import { CustomerSignUpForm } from '../../components/auth/CustomerSignUpForm'
import { ForgotPasswordForm } from '../../components/auth/ForgotPasswordForm'
import { ResetPasswordForm } from '../../components/auth/ResetPasswordForm'
import { SellerSignUpForm } from '../../components/auth/SellerSignUpForm'
import { SellerStatusCard } from '../../components/auth/SellerStatusCard'
import { ThemeSwitcher } from '../../components/navigation/ThemeSwitcher'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured, supabaseConfigStatus } from '../../lib/supabase'
import {
  validateCustomerSignUpForm,
  validateLoginForm,
  validateSellerSignUpForm,
} from '../../utils/authValidation'

function sanitizeRedirectPath(raw) {
  if (!raw || typeof raw !== 'string') return ''
  if (!raw.startsWith('/') || raw.startsWith('//')) return ''
  if (raw.startsWith('/auth') || raw.startsWith('/login') || raw.startsWith('/register')) return ''
  return raw
}

const INITIAL_VALUES = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
  acceptPrivacy: false,
  shgName: '',
  district: 'Puri',
  block: '',
  village: '',
  memberCount: '12',
  primaryCategory: '',
  authorizedRep: false,
}

/**
 * Unified Customer & SHG Seller Authentication, Registration, Email Verification,
 * Forgot Password, and Reset Password experience (/auth, /login, /register,
 * /forgot-password, /reset-password).
 */
export function AuthPage({ initialView = 'auth', defaultMode = 'signin' }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const redirectParam = sanitizeRedirectPath(searchParams.get('redirect'))
  const urlMode = searchParams.get('mode') === 'signup' ? 'signup' : searchParams.get('mode') === 'signin' ? 'signin' : defaultMode
  const urlType = searchParams.get('type') === 'seller' ? 'seller' : 'customer'
  const verifiedNotice = searchParams.get('verified') === '1'

  const {
    isAuthenticated,
    isLoading,
    isSuperAdmin,
    sellerStatusInfo,
    hasPasswordRecovery,
    signInWithPassword,
    signUpCustomer,
    signUpSeller,
    resendVerificationEmail,
    requestPasswordReset,
    updatePassword,
    signOut,
  } = useAuth()

  const [accountTypeState, setAccountTypeState] = useState({ synced: urlType, value: urlType })
  const [modeState, setModeState] = useState({ synced: urlMode, value: urlMode })
  const accountType = accountTypeState.synced === urlType ? accountTypeState.value : urlType
  const mode = modeState.synced === urlMode ? modeState.value : urlMode
  const setAccountType = (nextType) => setAccountTypeState({ synced: urlType, value: nextType })
  const setMode = (nextMode) => setModeState({ synced: urlMode, value: nextMode })

  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [serverErrorKey, setServerErrorKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [legalModalOpen, setLegalModalOpen] = useState(false)

  // Post-action screens: null | { kind: 'verify_customer' | 'verify_seller' | 'customer_success' | 'seller_step2' | 'seller_status', email?: string, sellerStatus?: object }
  const [postAuthScreen, setPostAuthScreen] = useState(null)
  const [resendingEmail, setResendingEmail] = useState(false)
  const [resendState, setResendState] = useState({ status: '', errorKey: '' })
  const submitLockRef = useRef(false)
  const postSignupFlowRef = useRef(false)

  // Redirect already-authenticated sessions away from auth forms appropriately
  useEffect(() => {
    if (
      initialView !== 'auth' ||
      isLoading ||
      !isAuthenticated ||
      postAuthScreen ||
      postSignupFlowRef.current
    ) {
      return
    }

    const sellerApproved = isSuperAdmin || sellerStatusInfo?.state === 'approved'

    if (accountType === 'seller') {
      if (sellerApproved) {
        const dest = redirectParam && redirectParam.startsWith('/seller') ? redirectParam : '/seller/dashboard'
        navigate(dest, { replace: true })
        return
      }
      if (redirectParam === '/seller/onboarding' && sellerStatusInfo?.state === 'none') {
        navigate('/seller/onboarding', { replace: true })
        return
      }
      queueMicrotask(() => {
        setPostAuthScreen({ kind: 'seller_status', sellerStatus: sellerStatusInfo })
      })
      return
    }

    // Authenticated customer visiting /login, /register, or /auth
    const customerDest = redirectParam && !redirectParam.startsWith('/seller') ? redirectParam : '/'
    navigate(customerDest, { replace: true })
  }, [
    initialView,
    isLoading,
    isAuthenticated,
    isSuperAdmin,
    sellerStatusInfo,
    accountType,
    redirectParam,
    postAuthScreen,
    navigate,
  ])

  const handleFieldChange = (field, nextVal) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (submitLockRef.current || submitting || !isSupabaseConfigured) return
    setServerErrorKey('')

    const nextErrors = validateLoginForm({ email: values.email, password: values.password })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    submitLockRef.current = true
    setSubmitting(true)
    try {
      const res = await signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      })
      if (!res.ok) {
        setServerErrorKey(res.errorKey || 'auth_err_generic')
        return
      }

      if (accountType === 'seller') {
        const sellerState = res.sellerStatus?.state || 'none'
        if (res.isSuperAdmin || sellerState === 'approved') {
          const dest = redirectParam && redirectParam.startsWith('/seller') ? redirectParam : '/seller/dashboard'
          navigate(dest, { replace: true })
          return
        }
        if (sellerState === 'none' && redirectParam === '/seller/onboarding') {
          navigate('/seller/onboarding', { replace: true })
          return
        }
        setPostAuthScreen({ kind: 'seller_status', sellerStatus: res.sellerStatus })
        return
      }

      const dest = redirectParam && !redirectParam.startsWith('/seller') ? redirectParam : '/'
      navigate(dest, { replace: true })
    } finally {
      setSubmitting(false)
      window.setTimeout(() => {
        submitLockRef.current = false
      }, 450)
    }
  }

  const handleCustomerSignUpSubmit = async (e) => {
    e.preventDefault()
    if (submitLockRef.current || submitting || !isSupabaseConfigured) return
    setServerErrorKey('')

    const { errors: nextErrors, normalizedMobile } = validateCustomerSignUpForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    submitLockRef.current = true
    postSignupFlowRef.current = true
    setSubmitting(true)
    setResendState({ status: '', errorKey: '' })
    try {
      const cleanEmail = values.email.trim().toLowerCase()
      const res = await signUpCustomer({
        email: cleanEmail,
        password: values.password,
        fullName: values.fullName.trim(),
        mobile: normalizedMobile,
      })
      if (!res.ok) {
        setServerErrorKey(res.errorKey || 'auth_err_generic')
        return
      }
      if (res.needsEmailConfirmation) {
        setPostAuthScreen({ kind: 'verify_customer', email: res.email || cleanEmail })
        return
      }
      setPostAuthScreen({ kind: 'customer_success', email: res.email || cleanEmail })
    } finally {
      postSignupFlowRef.current = false
      setSubmitting(false)
      window.setTimeout(() => {
        submitLockRef.current = false
      }, 450)
    }
  }

  const handleSellerSignUpSubmit = async (e) => {
    e.preventDefault()
    if (submitLockRef.current || submitting || !isSupabaseConfigured) return
    setServerErrorKey('')

    const { errors: nextErrors, normalizedMobile } = validateSellerSignUpForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    submitLockRef.current = true
    postSignupFlowRef.current = true
    setSubmitting(true)
    setResendState({ status: '', errorKey: '' })
    try {
      const cleanEmail = values.email.trim().toLowerCase()
      const res = await signUpSeller({
        email: cleanEmail,
        password: values.password,
        fullName: values.fullName.trim(),
        mobile: normalizedMobile,
        shgName: values.shgName.trim(),
        district: values.district,
        block: values.block.trim(),
        village: values.village.trim(),
        memberCount: values.memberCount,
        primaryCategory: values.primaryCategory,
      })
      if (!res.ok) {
        setServerErrorKey(res.errorKey || 'auth_err_generic')
        return
      }
      if (res.needsEmailConfirmation) {
        setPostAuthScreen({ kind: 'verify_seller', email: res.email || cleanEmail })
        return
      }
      setPostAuthScreen({ kind: 'seller_step2', email: res.email || cleanEmail })
    } finally {
      postSignupFlowRef.current = false
      setSubmitting(false)
      window.setTimeout(() => {
        submitLockRef.current = false
      }, 450)
    }
  }

  const handleResendVerification = async (targetEmail, targetType = accountType) => {
    if (resendingEmail || !targetEmail) return
    setResendingEmail(true)
    setResendState({ status: '', errorKey: '' })
    try {
      const res = await resendVerificationEmail({
        email: targetEmail,
        accountType: targetType,
      })
      if (!res.ok) {
        setResendState({ status: 'error', errorKey: res.errorKey || 'auth_err_generic' })
        return
      }
      setResendState({ status: 'sent', errorKey: '' })
    } finally {
      setResendingEmail(false)
    }
  }

  const resetFormAlerts = () => {
    setErrors({})
    setServerErrorKey('')
    setResendState({ status: '', errorKey: '' })
  }

  const renderRightCardBody = () => {
    if (initialView === 'forgot') {
      return (
        <ForgotPasswordForm
          initialEmail={values.email}
          disabled={!isSupabaseConfigured}
          onRequestReset={requestPasswordReset}
        />
      )
    }

    if (initialView === 'reset') {
      return (
        <ResetPasswordForm
          hasSession={Boolean(hasPasswordRecovery || isAuthenticated)}
          isLoadingSession={isLoading}
          disabled={!isSupabaseConfigured}
          onUpdatePassword={updatePassword}
        />
      )
    }

    if (postAuthScreen?.kind === 'seller_status') {
      return (
        <SellerStatusCard
          compact
          sellerStatusInfo={postAuthScreen.sellerStatus || sellerStatusInfo}
          onSignOut={async () => {
            await signOut()
            setPostAuthScreen(null)
          }}
        />
      )
    }

    if (postAuthScreen?.kind === 'verify_customer' || postAuthScreen?.kind === 'verify_seller') {
      const isSellerVerify = postAuthScreen.kind === 'verify_seller'
      const targetEmail = postAuthScreen.email || values.email.trim().toLowerCase()
      return (
        <div data-auth-verify-email className="space-y-4 py-2">
          <div className="rounded-2xl border border-primary/30 bg-primary-container/45 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-primary font-title font-semibold text-lg">
              <MailCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2>{t('auth_reg_verify_title')}</h2>
            </div>
            <p className="text-sm text-on-primary-container leading-relaxed">
              {isSellerVerify
                ? t('auth_reg_verify_desc_seller')
                : t('auth_reg_verify_desc_customer')}
            </p>
            {targetEmail ? (
              <p className="text-xs font-semibold text-primary">
                {t('auth_verify_sent_to')} <span className="underline">{targetEmail}</span>
              </p>
            ) : null}
          </div>

          {resendState.status === 'sent' ? (
            <div
              role="status"
              data-auth-resend-success
              className="rounded-xl border border-primary/35 bg-primary-container px-4 py-3 text-xs sm:text-sm text-on-primary-container"
            >
              {t('auth_resend_success')}
            </div>
          ) : null}

          {resendState.status === 'error' && resendState.errorKey ? (
            <div
              role="alert"
              className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-xs sm:text-sm text-error"
            >
              {t(resendState.errorKey)}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setPostAuthScreen(null)
                setMode('signin')
                resetFormAlerts()
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dim cursor-pointer"
            >
              <span>{t('auth_back_to_login')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {targetEmail ? (
              <button
                type="button"
                disabled={resendingEmail}
                data-auth-resend-btn
                onClick={() =>
                  handleResendVerification(targetEmail, isSellerVerify ? 'seller' : 'customer')
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-60 cursor-pointer"
              >
                {resendingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{resendingEmail ? t('auth_resending') : t('auth_resend_btn')}</span>
              </button>
            ) : null}
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <span>{t('auth_btn_explore')}</span>
            </Link>
          </div>
        </div>
      )
    }

    if (postAuthScreen?.kind === 'customer_success') {
      return (
        <div data-auth-customer-success className="space-y-4 py-2">
          <div className="rounded-2xl border border-primary/30 bg-primary-container/45 p-5 space-y-2">
            <div className="flex items-center gap-2 text-primary font-title font-semibold text-lg">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2>{t('auth_reg_success_title')}</h2>
            </div>
            <p className="text-sm text-on-primary-container leading-relaxed">
              {t('auth_signup_sub_customer')}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={redirectParam && !redirectParam.startsWith('/seller') ? redirectParam : '/account'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dim"
            >
              <span>{t('auth_btn_go_account')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <span>{t('auth_btn_explore')}</span>
            </Link>
          </div>
        </div>
      )
    }

    if (postAuthScreen?.kind === 'seller_step2') {
      return (
        <div data-auth-seller-step2 className="space-y-4 py-2">
          <div className="rounded-2xl border border-[#8E4D30]/35 bg-secondary-container/45 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#8E4D30] font-title font-semibold text-lg">
              <Store className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2>{t('auth_reg_seller_next_title')}</h2>
            </div>
            <p className="text-sm text-on-secondary-container leading-relaxed">
              {t('auth_reg_seller_next_desc')}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/seller/onboarding"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8E4D30] text-white text-sm font-semibold hover:opacity-90"
            >
              <span>{t('auth_btn_continue_onboarding')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <span>{t('auth_btn_explore')}</span>
            </Link>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-5">
        <AccountTypeSelector
          value={accountType}
          onChange={(nextType) => {
            setAccountType(nextType)
            resetFormAlerts()
          }}
        />

        {/* Login / Create Account Tabs + Dark/Light Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="flex-1 min-w-[200px] grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface-container-low border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              data-auth-tab="signin"
              onClick={() => {
                setMode('signin')
                resetFormAlerts()
              }}
              className={`py-2.5 px-3 rounded-xl font-label text-label-md transition-all cursor-pointer ${
                mode === 'signin'
                  ? 'bg-primary text-on-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('auth_tab_login')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              data-auth-tab="signup"
              onClick={() => {
                setMode('signup')
                resetFormAlerts()
              }}
              className={`py-2.5 px-3 rounded-xl font-label text-label-md transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-primary text-on-primary font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('auth_tab_signup')}
            </button>
          </div>

          <ThemeSwitcher showLabels />
        </div>

        {verifiedNotice && !serverErrorKey ? (
          <div className="rounded-xl border border-primary/35 bg-primary-container px-4 py-3 text-xs sm:text-sm text-on-primary-container flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>{t('auth_reg_success_title')}</span>
          </div>
        ) : null}

        {serverErrorKey ? (
          <div
            role="alert"
            data-auth-server-error
            className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error space-y-2"
          >
            <p>{t(serverErrorKey)}</p>
            {serverErrorKey === 'auth_err_email_unconfirmed' && values.email.trim() ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={resendingEmail}
                  data-auth-resend-inline
                  onClick={() => handleResendVerification(values.email.trim().toLowerCase(), accountType)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-error/40 bg-surface text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-60 cursor-pointer"
                >
                  {resendingEmail ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{resendingEmail ? t('auth_resending') : t('auth_resend_btn')}</span>
                </button>
                {resendState.status === 'sent' ? (
                  <span className="text-xs font-semibold text-primary">{t('auth_resend_success')}</span>
                ) : null}
                {resendState.status === 'error' && resendState.errorKey ? (
                  <span className="text-xs font-semibold text-error">{t(resendState.errorKey)}</span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {mode === 'signin' ? (
          <AuthLoginForm
            accountType={accountType}
            email={values.email}
            password={values.password}
            onEmailChange={(v) => handleFieldChange('email', v)}
            onPasswordChange={(v) => handleFieldChange('password', v)}
            errors={errors}
            submitting={submitting}
            disabled={!isSupabaseConfigured}
            onSubmit={handleLoginSubmit}
            onSwitchToSignUp={() => {
              setMode('signup')
              resetFormAlerts()
            }}
          />
        ) : accountType === 'seller' ? (
          <SellerSignUpForm
            values={values}
            onChangeField={handleFieldChange}
            errors={errors}
            submitting={submitting}
            disabled={!isSupabaseConfigured}
            onOpenLegal={() => setLegalModalOpen(true)}
            onSubmit={handleSellerSignUpSubmit}
            onSwitchToLogin={() => {
              setMode('signin')
              resetFormAlerts()
            }}
          />
        ) : (
          <CustomerSignUpForm
            values={values}
            onChangeField={handleFieldChange}
            errors={errors}
            submitting={submitting}
            disabled={!isSupabaseConfigured}
            onOpenLegal={() => setLegalModalOpen(true)}
            onSubmit={handleCustomerSignUpSubmit}
            onSwitchToLogin={() => {
              setMode('signin')
              resetFormAlerts()
            }}
          />
        )}
      </div>
    )
  }

  return (
    <section className="relative bg-surface py-gutter-xl lg:py-section overflow-hidden">
      {/* Subtle decorative warm Odisha gradient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 18%, rgba(185,111,80,0.12), transparent 45%), radial-gradient(circle at 88% 82%, rgba(35,75,56,0.12), transparent 48%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          {/* Left Editorial Showcase Column */}
          <div className="lg:col-span-6 flex">
            <AuthShowcasePanel accountType={accountType} />
          </div>

          {/* Right Authentication Card Column */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-3xl border border-outline-variant bg-surface p-6 sm:p-8 lg:p-10 shadow-md flex flex-col justify-between gap-6">
              <div className="space-y-4">
                {!isSupabaseConfigured ? (
                  <div
                    role="alert"
                    data-auth-unconfigured-alert
                    className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error space-y-1"
                  >
                    <p className="font-semibold">{t('auth_unconfigured_banner')}</p>
                    <p className="text-xs text-on-secondary-container">
                      {t('auth_unconfigured_action')} ({supabaseConfigStatus.missingVariables.join(', ')})
                    </p>
                  </div>
                ) : null}

                {renderRightCardBody()}
              </div>

              <div className="pt-4 border-t border-outline-variant/70 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
                <Link to="/" className="hover:text-primary transition-colors">
                  ← {t('admin_back_home')}
                </Link>
                <div className="flex items-center gap-4">
                  <Link
                    to="/seller/onboarding"
                    className="inline-flex items-center gap-1 text-[#8E4D30] font-semibold hover:underline"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('footer_become_seller')}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AuthLegalModal isOpen={legalModalOpen} onClose={() => setLegalModalOpen(false)} />
    </section>
  )
}
