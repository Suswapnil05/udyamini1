import { MAIN_PRODUCT_CATEGORIES } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Editable SHG Business Information section prepopulated from onboarding submission
 * and seller overrides.
 */
export function SellerBusinessInfoSection({ form, errors, isEditing, onFieldChange, onToggleCategory }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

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
      data-ss-business-section
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
    >
      <div className="border-b border-outline-variant pb-3 space-y-0.5">
        <h2 className="font-headline font-semibold text-xl text-on-surface">
          {t('ss_sec_business_title')}
        </h2>
        <p className="text-xs text-on-surface-variant">{t('ss_sec_business_sub')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-shg-name-en" className="text-xs font-semibold text-on-surface">
            {t('ss_field_shg_name_en')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-shg-name-en"
            type="text"
            value={form.shgName}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.shgName)}
            onChange={(e) => onFieldChange('shgName', e.target.value)}
            className={inputClass(Boolean(errors.shgName))}
          />
          {errors.shgName ? (
            <span className="text-xs text-error font-medium">{t(errors.shgName)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-shg-name-or" className="text-xs font-semibold text-on-surface">
            {t('ss_field_shg_name_or')}
          </label>
          <input
            id="ss-shg-name-or"
            type="text"
            lang="or"
            value={form.shgNameOr}
            disabled={!isEditing}
            onChange={(e) => onFieldChange('shgNameOr', e.target.value)}
            placeholder={t('ss_field_shg_name_or_ph')}
            className={inputClass(false)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-desc-en" className="text-xs font-semibold text-on-surface">
            {t('ss_field_desc_en')} <span className="text-secondary">*</span>
          </label>
          <textarea
            id="ss-desc-en"
            rows={3}
            value={form.descriptionEn}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.descriptionEn)}
            onChange={(e) => onFieldChange('descriptionEn', e.target.value)}
            className={`p-3 rounded-lg border text-sm text-on-surface focus:outline-none ${
              !isEditing
                ? 'bg-surface-container-low/70 border-outline-variant text-on-surface-variant cursor-default'
                : errors.descriptionEn
                  ? 'bg-surface border-error focus:border-error'
                  : 'bg-surface border-outline focus:border-primary'
            }`}
          />
          {errors.descriptionEn ? (
            <span className="text-xs text-error font-medium">{t(errors.descriptionEn)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-desc-or" className="text-xs font-semibold text-on-surface">
            {t('ss_field_desc_or')}
          </label>
          <textarea
            id="ss-desc-or"
            rows={3}
            lang="or"
            value={form.descriptionOr}
            disabled={!isEditing}
            onChange={(e) => onFieldChange('descriptionOr', e.target.value)}
            placeholder={t('ss_field_desc_or_ph')}
            className={`p-3 rounded-lg border text-sm text-on-surface focus:outline-none ${
              !isEditing
                ? 'bg-surface-container-low/70 border-outline-variant text-on-surface-variant cursor-default'
                : 'bg-surface border-outline focus:border-primary'
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-est-year" className="text-xs font-semibold text-on-surface">
            {t('ss_field_year')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-est-year"
            type="number"
            value={form.establishedYear}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.establishedYear)}
            onChange={(e) => onFieldChange('establishedYear', e.target.value)}
            className={inputClass(Boolean(errors.establishedYear))}
          />
          {errors.establishedYear ? (
            <span className="text-xs text-error font-medium">{t(errors.establishedYear)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-members" className="text-xs font-semibold text-on-surface">
            {t('ss_field_members')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-members"
            type="number"
            value={form.memberCount}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.memberCount)}
            onChange={(e) => onFieldChange('memberCount', e.target.value)}
            className={inputClass(Boolean(errors.memberCount))}
          />
          {errors.memberCount ? (
            <span className="text-xs text-error font-medium">{t(errors.memberCount)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-biz-mobile" className="text-xs font-semibold text-on-surface">
            {t('ss_field_biz_mobile')} <span className="text-secondary">*</span>
          </label>
          <input
            id="ss-biz-mobile"
            type="tel"
            value={form.businessMobile}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.businessMobile)}
            onChange={(e) => onFieldChange('businessMobile', e.target.value)}
            className={inputClass(Boolean(errors.businessMobile))}
          />
          {errors.businessMobile ? (
            <span className="text-xs text-error font-medium">{t(errors.businessMobile)}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ss-biz-email" className="text-xs font-semibold text-on-surface">
            {t('ss_field_biz_email')}
          </label>
          <input
            id="ss-biz-email"
            type="email"
            value={form.businessEmail}
            disabled={!isEditing}
            aria-invalid={Boolean(errors.businessEmail)}
            onChange={(e) => onFieldChange('businessEmail', e.target.value)}
            className={inputClass(Boolean(errors.businessEmail))}
          />
          {errors.businessEmail ? (
            <span className="text-xs text-error font-medium">{t(errors.businessEmail)}</span>
          ) : null}
        </div>
      </div>

      {/* Main Product Categories */}
      <div className="space-y-2 pt-1">
        <span className="block text-xs font-semibold text-on-surface">
          {t('ss_field_categories')} <span className="text-secondary">*</span>
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {MAIN_PRODUCT_CATEGORIES.map((cat) => {
            const checked = Array.isArray(form.categories) && form.categories.includes(cat.value)
            return (
              <label
                key={cat.value}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
                  checked
                    ? 'bg-primary-container/60 border-primary text-on-surface'
                    : 'bg-surface-container-low border-outline-variant text-on-surface-variant'
                } ${isEditing ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!isEditing}
                  onChange={() => onToggleCategory(cat.value)}
                  className="accent-primary"
                />
                <span>{isOr ? cat.labelOr : cat.label}</span>
              </label>
            )
          })}
        </div>
        {errors.categories ? (
          <span className="text-xs text-error font-medium">{t(errors.categories)}</span>
        ) : null}
      </div>
    </section>
  )
}
