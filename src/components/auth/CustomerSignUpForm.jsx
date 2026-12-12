import { ArrowRight, Loader2, Mail, Phone, User } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { PasswordField } from './PasswordField'

/**
 * Customer registration form creating an authenticated Supabase account whose server
 * trigger assigns the `customer` role cleanly.
 */
export function CustomerSignUpForm({
  values,
  onChangeField,
  errors = {},
  submitting = false,
  disabled = false,
  onOpenLegal,
  onSubmit,
  onSwitchToLogin,
}) {
  const { t } = useLanguage()

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <div className="space-y-1">
        <h2 className="font-headline font-bold text-2xl text-on-surface">
          {t('auth_signup_title_customer')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {t('auth_signup_sub_customer')}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-cust-name" className="font-label text-label-sm text-on-surface">
          {t('auth_field_full_name')} <span className="text-secondary">*</span>
        </label>
        <div className="relative">
          <User className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="auth-cust-name"
            type="text"
            required
            autoComplete="name"
            value={values.fullName}
            aria-invalid={Boolean(errors.fullName)}
            onChange={(e) => onChangeField('fullName', e.target.value)}
            placeholder={t('auth_ph_full_name')}
            className={`w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
              errors.fullName ? 'border-error' : 'border-outline-variant focus:border-primary'
            }`}
          />
        </div>
        {errors.fullName ? (
          <span role="alert" className="text-xs font-medium text-error">
            {t(errors.fullName)}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-cust-email" className="font-label text-label-sm text-on-surface">
            {t('auth_field_email')} <span className="text-secondary">*</span>
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-cust-email"
              type="email"
              required
              autoComplete="email"
              value={values.email}
              aria-invalid={Boolean(errors.email)}
              onChange={(e) => onChangeField('email', e.target.value)}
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

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-cust-mobile" className="font-label text-label-sm text-on-surface">
            {t('auth_field_mobile')} <span className="text-secondary">*</span>
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-cust-mobile"
              type="tel"
              required
              autoComplete="tel"
              value={values.mobile}
              aria-invalid={Boolean(errors.mobile)}
              onChange={(e) => onChangeField('mobile', e.target.value)}
              placeholder={t('auth_ph_mobile')}
              className={`w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
                errors.mobile ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            />
          </div>
          {errors.mobile ? (
            <span role="alert" className="text-xs font-medium text-error">
              {t(errors.mobile)}
            </span>
          ) : null}
        </div>
      </div>

      <PasswordField
        id="auth-cust-password"
        label={t('auth_field_password')}
        value={values.password}
        onChange={(v) => onChangeField('password', v)}
        errorKey={errors.password}
        showStrength
        autoComplete="new-password"
      />

      <PasswordField
        id="auth-cust-confirm"
        label={t('auth_field_confirm_password')}
        value={values.confirmPassword}
        onChange={(v) => onChangeField('confirmPassword', v)}
        errorKey={errors.confirmPassword}
        autoComplete="new-password"
      />

      <div className="space-y-2.5 rounded-xl border border-outline-variant bg-surface-container-low/70 p-3.5 text-xs">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(values.acceptTerms)}
            onChange={(e) => onChangeField('acceptTerms', e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-outline accent-primary cursor-pointer"
          />
          <span className="text-on-surface">
            {t('auth_accept_terms')}{' '}
            <button
              type="button"
              onClick={onOpenLegal}
              className="text-primary font-semibold underline cursor-pointer"
            >
              {t('auth_terms_link')}
            </button>
          </span>
        </label>
        {errors.acceptTerms ? (
          <p role="alert" className="text-xs font-medium text-error pl-6">
            {t(errors.acceptTerms)}
          </p>
        ) : null}

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(values.acceptPrivacy)}
            onChange={(e) => onChangeField('acceptPrivacy', e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-outline accent-primary cursor-pointer"
          />
          <span className="text-on-surface">
            {t('auth_accept_privacy')}{' '}
            <button
              type="button"
              onClick={onOpenLegal}
              className="text-primary font-semibold underline cursor-pointer"
            >
              {t('auth_privacy_link')}
            </button>
          </span>
        </label>
        {errors.acceptPrivacy ? (
          <p role="alert" className="text-xs font-medium text-error pl-6">
            {t(errors.acceptPrivacy)}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={submitting || disabled}
        data-auth-submit-customer-signup
        className="w-full min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
        <span>{submitting ? t('auth_btn_creating') : t('auth_btn_create_customer')}</span>
        {!submitting ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : null}
      </button>

      <p className="text-center text-xs sm:text-sm text-on-surface-variant">
        {t('auth_switch_to_login_prefix')}{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-semibold text-primary hover:underline cursor-pointer"
        >
          {t('auth_switch_to_login_link')}
        </button>
      </p>
    </form>
  )
}
