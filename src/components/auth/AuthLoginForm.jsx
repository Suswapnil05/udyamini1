import { ArrowRight, Loader2, Mail, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { PasswordField } from './PasswordField'

/**
 * Shared Login form for both Customer and SHG Seller authentication tabs.
 */
export function AuthLoginForm({
  accountType = 'customer',
  email,
  password,
  onEmailChange,
  onPasswordChange,
  errors = {},
  submitting = false,
  disabled = false,
  onSubmit,
  onSwitchToSignUp,
}) {
  const { t } = useLanguage()

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <div className="space-y-1">
        <h2 className="font-headline font-bold text-2xl text-on-surface">
          {accountType === 'seller'
            ? t('auth_login_title_seller')
            : t('auth_login_title_customer')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {accountType === 'seller'
            ? t('auth_login_sub_seller')
            : t('auth_login_sub_customer')}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-login-email" className="font-label text-label-sm text-on-surface">
          {t('auth_field_email')} <span className="text-secondary">*</span>
        </label>
        <div className="relative">
          <Mail
            className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="auth-login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => onEmailChange?.(e.target.value)}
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

      <PasswordField
        id="auth-login-password"
        label={t('auth_field_password')}
        value={password}
        onChange={onPasswordChange}
        errorKey={errors.password}
        autoComplete="current-password"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t('auth_remember_note')}</span>
        </span>
        <Link
          to="/forgot-password"
          data-auth-forgot-link
          className="font-semibold text-primary hover:underline whitespace-nowrap"
        >
          {t('auth_forgot_link')}
        </Link>
      </div>

      <button
        type="submit"
        disabled={submitting || disabled}
        data-auth-submit-login
        className="w-full min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : null}
        <span>{submitting ? t('auth_btn_logging_in') : t('auth_btn_login')}</span>
        {!submitting ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : null}
      </button>

      <p className="text-center text-xs sm:text-sm text-on-surface-variant">
        {t('auth_switch_to_signup_prefix')}{' '}
        <button
          type="button"
          onClick={onSwitchToSignUp}
          className="font-semibold text-primary hover:underline cursor-pointer"
        >
          {t('auth_switch_to_signup_link')}
        </button>
      </p>
    </form>
  )
}
