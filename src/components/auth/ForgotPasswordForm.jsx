import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Loader2, Mail, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { validateForgotPasswordEmail } from '../../utils/authValidation'

/**
 * Password reset request form using Supabase `resetPasswordForEmail()`.
 */
export function ForgotPasswordForm({
  initialEmail = '',
  disabled = false,
  onRequestReset,
}) {
  const { t } = useLanguage()
  const [email, setEmail] = useState(initialEmail)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverErrorKey, setServerErrorKey] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || disabled) return
    setServerErrorKey('')

    const nextErrors = validateForgotPasswordEmail(email)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const res = await onRequestReset(email.trim())
      if (!res?.ok) {
        setServerErrorKey(res?.errorKey || 'auth_err_generic')
        return
      }
      setSent(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <div data-auth-forgot-sent className="space-y-4">
        <div className="rounded-2xl border border-primary/30 bg-primary-container/50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-primary font-title font-semibold text-lg">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2>{t('auth_forgot_sent_title')}</h2>
          </div>
          <p className="text-sm text-on-primary-container leading-relaxed">
            {t('auth_forgot_sent_desc')}
          </p>
        </div>

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('auth_back_to_login')}</span>
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
      <div className="space-y-1">
        <h2 className="font-headline font-bold text-2xl text-on-surface">
          {t('auth_forgot_title')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">{t('auth_forgot_sub')}</p>
      </div>

      {serverErrorKey ? (
        <div
          role="alert"
          className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error"
        >
          {t(serverErrorKey)}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-forgot-email" className="font-label text-label-sm text-on-surface">
          {t('auth_field_email')} <span className="text-secondary">*</span>
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth_ph_email')}
            className={`w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
              errors.email ? 'border-error' : 'border-outline-variant focus:border-primary'
            }`}
          />
        </div>
        {errors.email ? (
          <span role="alert" className="text-xs font-medium text-error">
            {t(errors.email)}
          </span>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={submitting || disabled}
        data-auth-submit-forgot
        className="w-full min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        <span>{submitting ? t('auth_forgot_sending') : t('auth_forgot_submit')}</span>
      </button>

      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary hover:underline w-fit"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t('auth_back_to_login')}</span>
      </Link>
    </form>
  )
}
