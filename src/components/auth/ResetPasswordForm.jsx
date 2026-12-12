import { useState } from 'react'
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { validateResetPasswordForm } from '../../utils/authValidation'
import { PasswordField } from './PasswordField'

/**
 * Recovery-session password update form (/reset-password). Never exposes recovery tokens.
 */
export function ResetPasswordForm({
  hasSession = false,
  isLoadingSession = false,
  disabled = false,
  onUpdatePassword,
}) {
  const { t } = useLanguage()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverErrorKey, setServerErrorKey] = useState('')
  const [updated, setUpdated] = useState(false)

  if (isLoadingSession) {
    return (
      <div className="py-6 flex items-center gap-2.5 text-sm text-on-surface-variant">
        <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
        <span>{t('admin_guard_checking')}</span>
      </div>
    )
  }

  if (updated) {
    return (
      <div data-auth-reset-success className="space-y-4">
        <div className="rounded-2xl border border-primary/30 bg-primary-container/50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-primary font-title font-semibold text-lg">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2>{t('auth_reset_success_title')}</h2>
          </div>
          <p className="text-sm text-on-primary-container leading-relaxed">
            {t('auth_reset_success_desc')}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/account"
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

  if (!hasSession) {
    return (
      <div data-auth-reset-expired className="space-y-4">
        <div className="rounded-2xl border border-error/40 bg-secondary-container/55 p-5 space-y-2">
          <div className="flex items-center gap-2 text-error font-title font-semibold text-lg">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2>{t('auth_reset_expired_title')}</h2>
          </div>
          <p className="text-sm text-on-secondary-container leading-relaxed">
            {t('auth_reset_expired_desc')}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/forgot-password"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dim"
          >
            <span>{t('auth_request_new_reset')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface"
          >
            <span>{t('auth_back_to_login')}</span>
          </Link>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || disabled) return
    setServerErrorKey('')

    const nextErrors = validateResetPasswordForm({ password, confirmPassword })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const res = await onUpdatePassword(password)
      if (!res?.ok) {
        setServerErrorKey(res?.errorKey || 'auth_err_generic')
        return
      }
      setUpdated(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>UDYAMINI</span>
        </span>
        <h2 className="font-headline font-bold text-2xl text-on-surface">
          {t('auth_reset_title')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">{t('auth_reset_sub')}</p>
      </div>

      {serverErrorKey ? (
        <div
          role="alert"
          className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error"
        >
          {t(serverErrorKey)}
        </div>
      ) : null}

      <PasswordField
        id="auth-reset-new"
        label={t('auth_field_new_password')}
        value={password}
        onChange={setPassword}
        errorKey={errors.password}
        showStrength
        autoComplete="new-password"
      />

      <PasswordField
        id="auth-reset-confirm"
        label={t('auth_field_confirm_password')}
        value={confirmPassword}
        onChange={setConfirmPassword}
        errorKey={errors.confirmPassword}
        autoComplete="new-password"
      />

      <button
        type="submit"
        disabled={submitting || disabled}
        data-auth-submit-reset
        className="w-full min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        <span>{submitting ? t('auth_reset_updating') : t('auth_reset_submit')}</span>
        {!submitting ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : null}
      </button>
    </form>
  )
}
