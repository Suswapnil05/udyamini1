import { ODISHA_ONBOARDING_DISTRICTS } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Editable Contact Person & Odisha Address section with PIN/mobile/email validation.
 */
export function SellerContactAddressSection({ form, errors, isEditing, onFieldChange }) {
  const { t } = useLanguage()

  const inputClass = (hasErr) =>
    `min-h-[42px] px-3 rounded-lg border text-sm text-on-surface focus:outline-none ${
      !isEditing
        ? 'bg-surface-container-low/70 border-outline-variant text-on-surface-variant cursor-default'
        : hasErr
          ? 'bg-surface border-error focus:border-error'
          : 'bg-surface border-outline focus:border-primary'
    }`

  return (
    <section
      data-ss-contact-section
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
    >
      <div className="border-b border-outline-variant pb-3 space-y-0.5">
        <h2 className="font-headline font-semibold text-xl text-on-surface">
          {t('ss_sec_contact_title')}
        </h2>
        <p className="text-xs text-on-surface-variant">{t('ss_sec_contact_sub')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-contact-name" className="text-xs font-semibold text-on-surface">
            {t('ss_field_contact_name')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-contact-name"
            type="text"
            value={form.contactName}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.contactName)}
            onChange={(e) => onFieldChange('contactName', e.target.value)}
            className={inputClass(Boolean(errors.contactName))}
          />
          {errors.contactName ? (
            <span className="text-xs text-error font-medium">{t(errors.contactName)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-contact-mobile" className="text-xs font-semibold text-on-surface">
            {t('ss_field_mobile')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-contact-mobile"
            type="tel"
            value={form.mobile}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.mobile)}
            onChange={(e) => onFieldChange('mobile', e.target.value)}
            className={inputClass(Boolean(errors.mobile))}
          />
          {errors.mobile ? (
            <span className="text-xs text-error font-medium">{t(errors.mobile)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-contact-email" className="text-xs font-semibold text-on-surface">
            {t('ss_field_email')}
          </label>
          <input
            id="ss-contact-email"
            type="email"
            value={form.email}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) => onFieldChange('email', e.target.value)}
            className={inputClass(Boolean(errors.email))}
          />
          {errors.email ? (
            <span className="text-xs text-error font-medium">{t(errors.email)}</span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-state" className="text-xs font-semibold text-on-surface">
            {t('ss_field_state')}
          </label>
          <input
            id="ss-state"
            type="text"
            value={form.state || 'Odisha'}
            disabled
            className="min-h-[42px] px-3 rounded-lg border bg-surface-container-low border-outline-variant text-sm text-on-surface-variant cursor-not-allowed"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-district" className="text-xs font-semibold text-on-surface">
            {t('ss_field_district')} <span className="text-secondary">*</span>
          </label>
          <select
            id="ss-district"
            value={form.district}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.district)}
            onChange={(e) => onFieldChange('district', e.target.value)}
            className={inputClass(Boolean(errors.district))}
          >
            <option value="">{t('ss_select_district')}</option>
            {ODISHA_ONBOARDING_DISTRICTS.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
          {errors.district ? (
            <span className="text-xs text-error font-medium">{t(errors.district)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-block" className="text-xs font-semibold text-on-surface">
            {t('ss_field_block')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-block"
            type="text"
            value={form.block}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.block)}
            onChange={(e) => onFieldChange('block', e.target.value)}
            className={inputClass(Boolean(errors.block))}
          />
          {errors.block ? (
            <span className="text-xs text-error font-medium">{t(errors.block)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-village" className="text-xs font-semibold text-on-surface">
            {t('ss_field_village')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-village"
            type="text"
            value={form.villageTown}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.villageTown)}
            onChange={(e) => onFieldChange('villageTown', e.target.value)}
            className={inputClass(Boolean(errors.villageTown))}
          />
          {errors.villageTown ? (
            <span className="text-xs text-error font-medium">{t(errors.villageTown)}</span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
        <div className="sm:col-span-3 flex flex-col gap-1.5">
          <label htmlFor="ss-address" className="text-xs font-semibold text-on-surface">
            {t('ss_field_address')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-address"
            type="text"
            value={form.fullAddress}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.fullAddress)}
            onChange={(e) => onFieldChange('fullAddress', e.target.value)}
            className={inputClass(Boolean(errors.fullAddress))}
          />
          {errors.fullAddress ? (
            <span className="text-xs text-error font-medium">{t(errors.fullAddress)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-pin" className="text-xs font-semibold text-on-surface">
            {t('ss_field_pin')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-pin"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={form.pinCode}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.pinCode)}
            onChange={(e) => onFieldChange('pinCode', e.target.value)}
            className={inputClass(Boolean(errors.pinCode))}
          />
          {errors.pinCode ? (
            <span className="text-xs text-error font-medium">{t(errors.pinCode)}</span>
          ) : null}
        </div>
      </div>
    </section>
  )
}
