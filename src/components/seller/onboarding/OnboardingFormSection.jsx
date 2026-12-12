import { useState } from 'react'
import { AlertCircle, ArrowRight, RotateCcw, Sparkles } from 'lucide-react'
import {
  BUSINESS_EXPERIENCE_OPTIONS,
  MAIN_PRODUCT_CATEGORIES,
  ODISHA_ONBOARDING_DISTRICTS,
  SHG_TYPE_OPTIONS,
} from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'
import { normalizeIndianMobile } from '../../../utils/checkoutValidation'
import {
  CURRENT_YEAR,
  validateOnboardingDraft,
  validateUploadedFile,
} from '../../../utils/sellerOnboardingValidation'
import { Button } from '../../ui/Button'
import { OnboardingDocumentField } from './OnboardingDocumentField'
import { OnboardingReviewPanel } from './OnboardingReviewPanel'

/**
 * Multi-section SHG Registration Form with real-time draft persistence,
 * local file validation, inline error alerts, and review-before-submit confirmation.
 */
export function OnboardingFormSection({
  draft,
  isReviewMode,
  isSubmitting,
  onUpdateDraft,
  onResetDraft,
  onFillSample,
  onEnterReview,
  onExitReview,
  onConfirmSubmit,
}) {
  const { language, t } = useLanguage()
  const [errors, setErrors] = useState({})
  const [fileErrors, setFileErrors] = useState({ photo: '', cert: '' })
  const [previews, setPreviews] = useState({ photo: '', cert: '' })
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const isOr = language === 'or'

  const handleField = (field, value) => {
    const nextDraft = { ...draft, [field]: value }
    onUpdateDraft(nextDraft)
    if (submitAttempted) {
      setErrors(validateOnboardingDraft(nextDraft))
    }
  }

  const handleFileChange = (kind, event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const check = validateUploadedFile(file, kind)
    if (!check.valid) {
      setFileErrors((prev) => ({ ...prev, [kind]: check.errorKey }))
      event.target.value = ''
      return
    }

    setFileErrors((prev) => ({ ...prev, [kind]: '' }))
    const docMeta = {
      name: file.name,
      size: file.size,
      type: file.type,
      isLocalPrototypePreview: true,
      _rawFile: file,
    }

    onUpdateDraft({
      ...draft,
      [kind === 'photo' ? 'photoDocument' : 'certificateDocument']: docMeta,
    })

    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = () => {
        setPreviews((prev) => ({ ...prev, [kind]: String(reader.result || '') }))
      }
      reader.readAsDataURL(file)
    } else {
      setPreviews((prev) => ({ ...prev, [kind]: '' }))
    }
  }

  const handleRemoveFile = (kind) => {
    setFileErrors((prev) => ({ ...prev, [kind]: '' }))
    setPreviews((prev) => ({ ...prev, [kind]: '' }))
    onUpdateDraft({
      ...draft,
      [kind === 'photo' ? 'photoDocument' : 'certificateDocument']: null,
    })
  }

  const handleReviewSubmit = (event) => {
    event.preventDefault()
    setSubmitAttempted(true)
    const validationErrors = validateOnboardingDraft(draft)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      document.getElementById('onboarding-form-section')?.scrollIntoView({ behavior: 'smooth' })
      return
    }

    onUpdateDraft({
      ...draft,
      shgName: draft.shgName.trim(),
      contactName: draft.contactName.trim(),
      mobile: normalizeIndianMobile(draft.mobile),
      email: draft.email.trim(),
      block: draft.block.trim(),
      gramPanchayat: draft.gramPanchayat.trim(),
      villageTown: draft.villageTown.trim(),
      fullAddress: draft.fullAddress.trim(),
      pinCode: draft.pinCode.trim(),
      productsToSell: draft.productsToSell.trim(),
      shortDescription: draft.shortDescription.trim(),
    })
    onEnterReview()
  }

  if (isReviewMode) {
    return (
      <OnboardingReviewPanel
        draft={draft}
        isSubmitting={isSubmitting}
        onEdit={onExitReview}
        onConfirmSubmit={onConfirmSubmit}
      />
    )
  }

  const hasErrors = submitAttempted && Object.keys(errors).length > 0

  return (
    <div id="onboarding-form-section" className="space-y-gutter-lg">
      {/* Section Header + Draft Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-surface border border-outline-variant text-xs font-semibold text-primary">
            {t('onb_draft_saved_pill')}
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('onb_form_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('onb_form_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onFillSample()
              setErrors({})
              setFileErrors({ photo: '', cert: '' })
              setSubmitAttempted(false)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('onb_fill_sample')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDraft()
              setErrors({})
              setFileErrors({ photo: '', cert: '' })
              setPreviews({ photo: '', cert: '' })
              setSubmitAttempted(false)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 font-label text-label-sm cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t('onb_clear_draft')}</span>
          </button>
        </div>
      </div>

      {hasErrors ? (
        <div
          role="alert"
          data-onboarding-error-banner
          className="rounded-xl border border-secondary bg-secondary-container/60 px-4 py-3 flex items-center gap-3 text-sm font-medium text-on-secondary-container"
        >
          <AlertCircle className="w-5 h-5 text-secondary shrink-0" />
          <span>{t('onb_err_banner')}</span>
        </div>
      ) : null}

      <form onSubmit={handleReviewSubmit} noValidate className="space-y-gutter-lg">
        {/* SECTION 1: SHG INFORMATION */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3 space-y-1">
            <h3 className="font-headline font-semibold text-2xl text-on-surface">
              {t('onb_sec1_title')}
            </h3>
            <p className="text-sm text-on-surface-variant">{t('onb_sec1_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="onb-shg-name" className="font-label text-label-lg text-on-surface">
                {t('onb_shg_name')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-shg-name"
                type="text"
                value={draft.shgName}
                onChange={(e) => handleField('shgName', e.target.value)}
                placeholder={t('onb_shg_name_ph')}
                aria-invalid={Boolean(errors.shgName)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.shgName ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.shgName ? (
                <span className="text-xs font-medium text-secondary">{t(errors.shgName)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-reg-no" className="font-label text-label-lg text-on-surface">
                {t('onb_reg_no')}
              </label>
              <input
                id="onb-reg-no"
                type="text"
                value={draft.registrationNumber}
                onChange={(e) => handleField('registrationNumber', e.target.value)}
                placeholder={t('onb_reg_no_ph')}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-shg-type" className="font-label text-label-lg text-on-surface">
                {t('onb_shg_type')} <span className="text-secondary">*</span>
              </label>
              <select
                id="onb-shg-type"
                value={draft.shgCategory}
                onChange={(e) => handleField('shgCategory', e.target.value)}
                aria-invalid={Boolean(errors.shgCategory)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.shgCategory
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              >
                <option value="">{t('onb_select_type')}</option>
                {SHG_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isOr ? opt.labelOr : opt.label}
                  </option>
                ))}
              </select>
              {errors.shgCategory ? (
                <span className="text-xs font-medium text-secondary">{t(errors.shgCategory)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-est-year" className="font-label text-label-lg text-on-surface">
                {t('onb_est_year')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-est-year"
                type="number"
                min={1980}
                max={CURRENT_YEAR}
                value={draft.establishedYear}
                onChange={(e) => handleField('establishedYear', e.target.value)}
                placeholder={t('onb_est_year_ph')}
                aria-invalid={Boolean(errors.establishedYear)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                  errors.establishedYear
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.establishedYear ? (
                <span className="text-xs font-medium text-secondary">{t(errors.establishedYear)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-members" className="font-label text-label-lg text-on-surface">
                {t('onb_members')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-members"
                type="number"
                min={2}
                max={100}
                value={draft.memberCount}
                onChange={(e) => handleField('memberCount', e.target.value)}
                placeholder={t('onb_members_ph')}
                aria-invalid={Boolean(errors.memberCount)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                  errors.memberCount
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.memberCount ? (
                <span className="text-xs font-medium text-secondary">{t(errors.memberCount)}</span>
              ) : null}
            </div>
          </div>
        </div>

        {/* SECTION 2: PRIMARY CONTACT INFORMATION */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3 space-y-1">
            <h3 className="font-headline font-semibold text-2xl text-on-surface">
              {t('onb_sec2_title')}
            </h3>
            <p className="text-sm text-on-surface-variant">{t('onb_sec2_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="onb-contact-name" className="font-label text-label-lg text-on-surface">
                {t('onb_contact_name')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-contact-name"
                type="text"
                value={draft.contactName}
                onChange={(e) => handleField('contactName', e.target.value)}
                placeholder={t('onb_contact_name_ph')}
                aria-invalid={Boolean(errors.contactName)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.contactName
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.contactName ? (
                <span className="text-xs font-medium text-secondary">{t(errors.contactName)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-mobile" className="font-label text-label-lg text-on-surface">
                {t('onb_mobile')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-mobile"
                type="tel"
                value={draft.mobile}
                onChange={(e) => handleField('mobile', e.target.value)}
                placeholder={t('onb_mobile_ph')}
                aria-invalid={Boolean(errors.mobile)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                  errors.mobile ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.mobile ? (
                <span className="text-xs font-medium text-secondary">{t(errors.mobile)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-email" className="font-label text-label-lg text-on-surface">
                {t('onb_email')}
              </label>
              <input
                id="onb-email"
                type="email"
                value={draft.email}
                onChange={(e) => handleField('email', e.target.value)}
                placeholder={t('onb_email_ph')}
                aria-invalid={Boolean(errors.email)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.email ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.email ? (
                <span className="text-xs font-medium text-secondary">{t(errors.email)}</span>
              ) : null}
            </div>
          </div>
        </div>

        {/* SECTION 3: LOCATION DETAILS */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3 space-y-1">
            <h3 className="font-headline font-semibold text-2xl text-on-surface">
              {t('onb_sec3_title')}
            </h3>
            <p className="text-sm text-on-surface-variant">{t('onb_sec3_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-district" className="font-label text-label-lg text-on-surface">
                {t('onb_district')} <span className="text-secondary">*</span>
              </label>
              <select
                id="onb-district"
                value={draft.district}
                onChange={(e) => handleField('district', e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {ODISHA_ONBOARDING_DISTRICTS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-block" className="font-label text-label-lg text-on-surface">
                {t('onb_block')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-block"
                type="text"
                value={draft.block}
                onChange={(e) => handleField('block', e.target.value)}
                placeholder={t('onb_block_ph')}
                aria-invalid={Boolean(errors.block)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.block ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.block ? (
                <span className="text-xs font-medium text-secondary">{t(errors.block)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-gp" className="font-label text-label-lg text-on-surface">
                {t('onb_gp')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-gp"
                type="text"
                value={draft.gramPanchayat}
                onChange={(e) => handleField('gramPanchayat', e.target.value)}
                placeholder={t('onb_gp_ph')}
                aria-invalid={Boolean(errors.gramPanchayat)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.gramPanchayat
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.gramPanchayat ? (
                <span className="text-xs font-medium text-secondary">{t(errors.gramPanchayat)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-village" className="font-label text-label-lg text-on-surface">
                {t('onb_village')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-village"
                type="text"
                value={draft.villageTown}
                onChange={(e) => handleField('villageTown', e.target.value)}
                placeholder={t('onb_village_ph')}
                aria-invalid={Boolean(errors.villageTown)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.villageTown
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.villageTown ? (
                <span className="text-xs font-medium text-secondary">{t(errors.villageTown)}</span>
              ) : null}
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="onb-full-address" className="font-label text-label-lg text-on-surface">
                {t('onb_full_address')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-full-address"
                type="text"
                value={draft.fullAddress}
                onChange={(e) => handleField('fullAddress', e.target.value)}
                placeholder={t('onb_full_address_ph')}
                aria-invalid={Boolean(errors.fullAddress)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.fullAddress
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.fullAddress ? (
                <span className="text-xs font-medium text-secondary">{t(errors.fullAddress)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-pin" className="font-label text-label-lg text-on-surface">
                {t('onb_pin')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-pin"
                type="text"
                maxLength={6}
                value={draft.pinCode}
                onChange={(e) => handleField('pinCode', e.target.value)}
                placeholder={t('onb_pin_ph')}
                aria-invalid={Boolean(errors.pinCode)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                  errors.pinCode ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.pinCode ? (
                <span className="text-xs font-medium text-secondary">{t(errors.pinCode)}</span>
              ) : null}
            </div>
          </div>
        </div>

        {/* SECTION 4: BUSINESS INFORMATION */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3 space-y-1">
            <h3 className="font-headline font-semibold text-2xl text-on-surface">
              {t('onb_sec4_title')}
            </h3>
            <p className="text-sm text-on-surface-variant">{t('onb_sec4_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-main-cat" className="font-label text-label-lg text-on-surface">
                {t('onb_main_cat')} <span className="text-secondary">*</span>
              </label>
              <select
                id="onb-main-cat"
                value={draft.mainCategory}
                onChange={(e) => handleField('mainCategory', e.target.value)}
                aria-invalid={Boolean(errors.mainCategory)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.mainCategory
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              >
                <option value="">{t('onb_select_cat')}</option>
                {MAIN_PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {isOr ? cat.labelOr : cat.label}
                  </option>
                ))}
              </select>
              {errors.mainCategory ? (
                <span className="text-xs font-medium text-secondary">{t(errors.mainCategory)}</span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="onb-exp" className="font-label text-label-lg text-on-surface">
                {t('onb_exp')}
              </label>
              <select
                id="onb-exp"
                value={draft.businessExperience}
                onChange={(e) => handleField('businessExperience', e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {BUSINESS_EXPERIENCE_OPTIONS.map((exp) => (
                  <option key={exp.value || 'none'} value={exp.value}>
                    {isOr ? exp.labelOr : exp.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="onb-products" className="font-label text-label-lg text-on-surface">
                {t('onb_products_sell')} <span className="text-secondary">*</span>
              </label>
              <input
                id="onb-products"
                type="text"
                value={draft.productsToSell}
                onChange={(e) => handleField('productsToSell', e.target.value)}
                placeholder={t('onb_products_sell_ph')}
                aria-invalid={Boolean(errors.productsToSell)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.productsToSell
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.productsToSell ? (
                <span className="text-xs font-medium text-secondary">{t(errors.productsToSell)}</span>
              ) : null}
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="onb-desc" className="font-label text-label-lg text-on-surface">
                {t('onb_short_desc')} <span className="text-secondary">*</span>
              </label>
              <textarea
                id="onb-desc"
                rows={3}
                value={draft.shortDescription}
                onChange={(e) => handleField('shortDescription', e.target.value)}
                placeholder={t('onb_short_desc_ph')}
                aria-invalid={Boolean(errors.shortDescription)}
                className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                  errors.shortDescription
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.shortDescription ? (
                <span className="text-xs font-medium text-secondary">{t(errors.shortDescription)}</span>
              ) : null}
            </div>
          </div>
        </div>

        {/* SECTION 5: DOCUMENTS (PROTOTYPE) */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3 space-y-1">
            <h3 className="font-headline font-semibold text-2xl text-on-surface">
              {t('onb_sec5_title')}
            </h3>
            <p className="text-sm text-on-surface-variant">{t('onb_sec5_desc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <OnboardingDocumentField
              id="onb-photo-upload"
              label={t('onb_photo_label')}
              rulesText={t('onb_photo_rules')}
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              value={draft.photoDocument}
              previewUrl={previews.photo}
              errorKey={fileErrors.photo}
              onFileSelect={(e) => handleFileChange('photo', e)}
              onRemove={() => handleRemoveFile('photo')}
            />

            <OnboardingDocumentField
              id="onb-cert-upload"
              label={t('onb_cert_label')}
              rulesText={t('onb_cert_rules')}
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              value={draft.certificateDocument}
              previewUrl={previews.cert}
              errorKey={fileErrors.cert}
              onFileSelect={(e) => handleFileChange('cert', e)}
              onRemove={() => handleRemoveFile('cert')}
            />
          </div>

          <div className="pt-2 space-y-1.5">
            <label className="inline-flex items-start gap-3 cursor-pointer">
              <input
                id="onb-declaration"
                type="checkbox"
                checked={Boolean(draft.declarationAccepted)}
                onChange={(e) => handleField('declarationAccepted', e.target.checked)}
                className="mt-1 rounded border-outline text-primary focus:ring-primary"
              />
              <span className="text-sm text-on-surface leading-relaxed">
                {t('onb_declaration_label')} <span className="text-secondary">*</span>
              </span>
            </label>
            {errors.declarationAccepted ? (
              <p className="text-xs font-medium text-secondary pl-7">
                {t(errors.declarationAccepted)}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end pt-3 border-t border-outline-variant">
            <Button type="submit" variant="primary" size="lg" className="gap-2">
              <span>{t('onb_review_btn')}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
