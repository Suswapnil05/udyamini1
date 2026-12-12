import { ArrowLeft, CheckCircle2, Info } from 'lucide-react'
import { MAIN_PRODUCT_CATEGORIES, SHG_TYPE_OPTIONS } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'

/**
 * Final Review & Confirmation step allowing SHGs to verify/edit details before submitting.
 */
export function OnboardingReviewPanel({ draft, isSubmitting, onEdit, onConfirmSubmit }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const shgTypeObj = SHG_TYPE_OPTIONS.find((opt) => opt.value === draft.shgCategory)
  const shgTypeLabel = shgTypeObj ? (isOr ? shgTypeObj.labelOr : shgTypeObj.label) : draft.shgCategory

  const catObj = MAIN_PRODUCT_CATEGORIES.find((cat) => cat.value === draft.mainCategory)
  const catLabel = catObj ? (isOr ? catObj.labelOr : catObj.label) : draft.mainCategory

  return (
    <div
      data-onboarding-review
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-xl space-y-gutter-lg shadow-tactile"
    >
      <div className="border-b border-outline-variant pb-gutter-sm space-y-1">
        <h2 className="font-display font-bold text-3xl text-on-surface">
          {t('onb_review_heading')}
        </h2>
        <p className="text-sm sm:text-base text-on-surface-variant">{t('onb_review_sub')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md space-y-2">
          <h3 className="font-title font-bold text-sm uppercase tracking-wide text-primary">
            {t('onb_sec1_title')}
          </h3>
          <dl className="space-y-1.5 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_shg_name')}</dt>
              <dd className="font-semibold text-on-surface">{draft.shgName}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_shg_type')}</dt>
              <dd className="text-on-surface">{shgTypeLabel}</dd>
            </div>
            <div className="flex gap-6">
              <div>
                <dt className="text-xs text-on-surface-variant">{t('onb_est_year')}</dt>
                <dd className="font-semibold tabular-nums">{draft.establishedYear}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">{t('onb_members')}</dt>
                <dd className="font-semibold tabular-nums">{draft.memberCount}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md space-y-2">
          <h3 className="font-title font-bold text-sm uppercase tracking-wide text-primary">
            {t('onb_sec2_title')}
          </h3>
          <dl className="space-y-1.5 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_contact_name')}</dt>
              <dd className="font-semibold text-on-surface">{draft.contactName}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_mobile')}</dt>
              <dd className="font-semibold tabular-nums">+91 {draft.mobile}</dd>
            </div>
            {draft.email ? (
              <div>
                <dt className="text-xs text-on-surface-variant">{t('onb_email')}</dt>
                <dd className="text-on-surface">{draft.email}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md space-y-2">
          <h3 className="font-title font-bold text-sm uppercase tracking-wide text-primary">
            {t('onb_sec3_title')}
          </h3>
          <p className="text-sm text-on-surface leading-relaxed">
            {draft.fullAddress}
            <br />
            {draft.villageTown}, GP/ULB: {draft.gramPanchayat}, Block: {draft.block}
            <br />
            {draft.district}, Odisha — <strong className="tabular-nums">{draft.pinCode}</strong>
          </p>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md space-y-2">
          <h3 className="font-title font-bold text-sm uppercase tracking-wide text-primary">
            {t('onb_sec4_title')}
          </h3>
          <dl className="space-y-1.5 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_main_cat')}</dt>
              <dd className="font-semibold text-on-surface">{catLabel}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_products_sell')}</dt>
              <dd className="text-on-surface">{draft.productsToSell}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">{t('onb_short_desc')}</dt>
              <dd className="text-on-surface-variant">{draft.shortDescription}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Document Prototype Preview Summary */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md text-sm space-y-1">
        <p className="font-semibold text-on-surface">{t('onb_sec5_title')}</p>
        <p className="text-xs text-on-surface-variant">
          {t('onb_photo_label')}:{' '}
          <strong>{draft.photoDocument ? `${draft.photoDocument.name} (${t('onb_local_preview_tag')})` : '—'}</strong>
          {' • '}
          {t('onb_cert_label')}:{' '}
          <strong>{draft.certificateDocument ? `${draft.certificateDocument.name} (${t('onb_local_preview_tag')})` : '—'}</strong>
        </p>
      </div>

      <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 flex items-start gap-2.5 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
        <p className="font-medium leading-relaxed">{t('onb_succ_disclaimer')}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
        <Button type="button" variant="outline" size="lg" onClick={onEdit} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          <span>{t('onb_edit_btn')}</span>
        </Button>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          onClick={onConfirmSubmit}
          className="gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isSubmitting ? t('onb_submitting_btn') : t('onb_confirm_submit_btn')}</span>
        </Button>
      </div>
    </div>
  )
}
