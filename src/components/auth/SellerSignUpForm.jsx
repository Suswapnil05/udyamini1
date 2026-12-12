import { ArrowRight, Building2, Info, Loader2, Mail, MapPin, Phone, User, Users } from 'lucide-react'
import { MAIN_PRODUCT_CATEGORIES } from '../../data/sellerOnboardingData'
import { useLanguage } from '../../hooks/useLanguage'
import { ODISHA_30_DISTRICTS } from '../../services/adminShgsService'
import { PasswordField } from './PasswordField'

/**
 * Step 1 SHG Seller account creation form capturing personal credentials plus initial
 * Odisha SHG details, handing off to Step 2 (/seller/onboarding) for document verification.
 */
export function SellerSignUpForm({
  values,
  onChangeField,
  errors = {},
  submitting = false,
  disabled = false,
  onOpenLegal,
  onSubmit,
  onSwitchToLogin,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <div className="space-y-1">
        <h2 className="font-headline font-bold text-2xl text-on-surface">
          {t('auth_signup_title_seller')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {t('auth_signup_sub_seller')}
        </p>
      </div>

      {/* Two-step workflow notice */}
      <div className="rounded-xl border border-mustard/60 bg-tertiary-container/45 p-3.5 space-y-2 text-xs">
        <p className="font-title font-semibold text-on-tertiary-container">
          {t('auth_seller_steps_banner')}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-primary text-on-primary">
            {t('auth_seller_step1_title')}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-tertiary" aria-hidden="true" />
          <span className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant text-on-surface-variant">
            {t('auth_seller_step2_title')}
          </span>
        </div>
        <p className="text-on-tertiary-container/90 flex items-start gap-1.5 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('auth_seller_approval_note')}</span>
        </p>
      </div>

      {/* Personal Information */}
      <fieldset className="space-y-3 rounded-xl border border-outline-variant p-4 bg-surface/70">
        <legend className="px-2 font-label text-label-sm uppercase tracking-wide text-primary">
          {t('auth_sec_personal')}
        </legend>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-sel-name" className="font-label text-label-sm text-on-surface">
            {t('auth_field_full_name')} <span className="text-secondary">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-sel-name"
              type="text"
              required
              autoComplete="name"
              value={values.fullName}
              aria-invalid={Boolean(errors.fullName)}
              onChange={(e) => onChangeField('fullName', e.target.value)}
              placeholder={t('auth_ph_full_name')}
              className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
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
            <label htmlFor="auth-sel-email" className="font-label text-label-sm text-on-surface">
              {t('auth_field_email')} <span className="text-secondary">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-sel-email"
                type="email"
                required
                autoComplete="email"
                value={values.email}
                aria-invalid={Boolean(errors.email)}
                onChange={(e) => onChangeField('email', e.target.value)}
                placeholder={t('auth_ph_email')}
                className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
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
            <label htmlFor="auth-sel-mobile" className="font-label text-label-sm text-on-surface">
              {t('auth_field_mobile')} <span className="text-secondary">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-sel-mobile"
                type="tel"
                required
                autoComplete="tel"
                value={values.mobile}
                aria-invalid={Boolean(errors.mobile)}
                onChange={(e) => onChangeField('mobile', e.target.value)}
                placeholder={t('auth_ph_mobile')}
                className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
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
          id="auth-sel-password"
          label={t('auth_field_password')}
          value={values.password}
          onChange={(v) => onChangeField('password', v)}
          errorKey={errors.password}
          showStrength
          autoComplete="new-password"
        />

        <PasswordField
          id="auth-sel-confirm"
          label={t('auth_field_confirm_password')}
          value={values.confirmPassword}
          onChange={(v) => onChangeField('confirmPassword', v)}
          errorKey={errors.confirmPassword}
          autoComplete="new-password"
        />
      </fieldset>

      {/* SHG Information */}
      <fieldset className="space-y-3 rounded-xl border border-outline-variant p-4 bg-surface/70">
        <legend className="px-2 font-label text-label-sm uppercase tracking-wide text-[#8E4D30]">
          {t('auth_sec_shg')}
        </legend>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-sel-shg" className="font-label text-label-sm text-on-surface">
            {t('auth_field_shg_name')} <span className="text-secondary">*</span>
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-sel-shg"
              type="text"
              required
              value={values.shgName}
              aria-invalid={Boolean(errors.shgName)}
              onChange={(e) => onChangeField('shgName', e.target.value)}
              placeholder={t('auth_ph_shg_name')}
              className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
                errors.shgName ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            />
          </div>
          {errors.shgName ? (
            <span role="alert" className="text-xs font-medium text-error">
              {t(errors.shgName)}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-sel-district" className="font-label text-label-sm text-on-surface">
              {t('auth_field_district')} <span className="text-secondary">*</span>
            </label>
            <select
              id="auth-sel-district"
              required
              value={values.district}
              aria-invalid={Boolean(errors.district)}
              onChange={(e) => onChangeField('district', e.target.value)}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
                errors.district ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            >
              <option value="">{t('auth_select_district')}</option>
              {ODISHA_30_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
            {errors.district ? (
              <span role="alert" className="text-xs font-medium text-error">
                {t(errors.district)}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-sel-block" className="font-label text-label-sm text-on-surface">
              {t('auth_field_block')} <span className="text-secondary">*</span>
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-sel-block"
                type="text"
                required
                value={values.block}
                aria-invalid={Boolean(errors.block)}
                onChange={(e) => onChangeField('block', e.target.value)}
                placeholder={t('auth_ph_block')}
                className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
                  errors.block ? 'border-error' : 'border-outline-variant focus:border-primary'
                }`}
              />
            </div>
            {errors.block ? (
              <span role="alert" className="text-xs font-medium text-error">
                {t(errors.block)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-sel-village" className="font-label text-label-sm text-on-surface">
              {t('auth_field_village')} <span className="text-secondary">*</span>
            </label>
            <input
              id="auth-sel-village"
              type="text"
              required
              value={values.village}
              aria-invalid={Boolean(errors.village)}
              onChange={(e) => onChangeField('village', e.target.value)}
              placeholder={t('auth_ph_village')}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
                errors.village ? 'border-error' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.village ? (
              <span role="alert" className="text-xs font-medium text-error">
                {t(errors.village)}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-sel-members" className="font-label text-label-sm text-on-surface">
              {t('auth_field_members')} <span className="text-secondary">*</span>
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-sel-members"
                type="number"
                required
                min={2}
                max={100}
                value={values.memberCount}
                aria-invalid={Boolean(errors.memberCount)}
                onChange={(e) => onChangeField('memberCount', e.target.value)}
                placeholder={t('auth_ph_members')}
                className={`w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border bg-surface text-sm text-on-surface tabular-nums focus:outline-none ${
                  errors.memberCount ? 'border-error' : 'border-outline-variant focus:border-primary'
                }`}
              />
            </div>
            {errors.memberCount ? (
              <span role="alert" className="text-xs font-medium text-error">
                {t(errors.memberCount)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-sel-category" className="font-label text-label-sm text-on-surface">
            {t('auth_field_category')} <span className="text-secondary">*</span>
          </label>
          <select
            id="auth-sel-category"
            required
            value={values.primaryCategory}
            aria-invalid={Boolean(errors.primaryCategory)}
            onChange={(e) => onChangeField('primaryCategory', e.target.value)}
            className={`w-full min-h-[42px] px-3 py-2 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
              errors.primaryCategory
                ? 'border-error'
                : 'border-outline-variant focus:border-primary'
            }`}
          >
            <option value="">{t('auth_select_category')}</option>
            {MAIN_PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {isOr && cat.labelOr ? cat.labelOr : cat.label}
              </option>
            ))}
          </select>
          {errors.primaryCategory ? (
            <span role="alert" className="text-xs font-medium text-error">
              {t(errors.primaryCategory)}
            </span>
          ) : null}
        </div>
      </fieldset>

      {/* Consent & SHG Authorization */}
      <div className="space-y-2.5 rounded-xl border border-outline-variant bg-surface-container-low/70 p-3.5 text-xs">
        <p className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">
          {t('auth_sec_consent')}
        </p>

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

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(values.authorizedRep)}
            onChange={(e) => onChangeField('authorizedRep', e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-outline accent-[#8E4D30] cursor-pointer"
          />
          <span className="text-on-surface font-medium">{t('auth_accept_authorized')}</span>
        </label>
        {errors.authorizedRep ? (
          <p role="alert" className="text-xs font-medium text-error pl-6">
            {t(errors.authorizedRep)}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={submitting || disabled}
        data-auth-submit-seller-signup
        className="w-full min-h-[46px] px-5 rounded-xl bg-[#8E4D30] text-white hover:opacity-90 disabled:opacity-60 font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
        <span>{submitting ? t('auth_btn_creating') : t('auth_btn_create_seller')}</span>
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
