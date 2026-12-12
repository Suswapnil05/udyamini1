import { CheckCircle2, Home, Info, PlusCircle } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'
import { SmartImage } from '../../ui/SmartImage'

/**
 * Prototype SHG Onboarding Registration Success View clearly marked as a local demonstration.
 * Omits View Seller Dashboard CTA until /seller/dashboard is implemented.
 */
export function OnboardingSuccessView({ submission, onStartAnother }) {
  const { t } = useLanguage()

  if (!submission) return null

  return (
    <div
      data-onboarding-success
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-xl text-center flex flex-col items-center gap-gutter-md shadow-tactile"
    >
      <div className="w-80 h-52 rounded-2xl overflow-hidden border border-outline-variant bg-surface-container">
        <SmartImage
          src="/images/hero-women-entrepreneurs.jpg"
          fallbackSrc="/images/shg-pratima-devi.jpg"
          alt="Odisha women entrepreneurs SHG application received celebration"
          loading="eager"
          className="w-full h-full object-cover"
        />
      </div>

      <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard font-label text-label-sm font-semibold">
        <CheckCircle2 className="w-4 h-4 text-primary" />
        {t('onb_succ_badge')}
      </span>

      <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface max-w-2xl">
        {t('onb_succ_title')}
      </h2>

      <p className="font-body text-base text-on-surface-variant max-w-xl leading-relaxed">
        {t('onb_succ_subtitle')}
      </p>

      {/* Submitted Snapshot Grid */}
      <dl className="w-full max-w-3xl bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left mt-1">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-on-surface-variant">{t('onb_succ_app_id')}</dt>
          <dd data-demo-app-id className="font-title font-bold text-base text-primary tabular-nums">
            {submission.applicationId}
          </dd>
        </div>

        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-on-surface-variant">{t('onb_succ_shg')}</dt>
          <dd className="font-title font-semibold text-base text-on-surface">
            {submission.shgName}
          </dd>
        </div>

        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-on-surface-variant">{t('onb_succ_district')}</dt>
          <dd className="font-title font-semibold text-base text-on-surface">
            {submission.district}, Odisha
          </dd>
        </div>

        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-on-surface-variant">{t('onb_succ_contact')}</dt>
          <dd className="font-title font-semibold text-sm text-on-surface tabular-nums">
            {submission.contactName} (+91 {submission.mobile})
          </dd>
        </div>
      </dl>

      {/* Prototype Disclaimer */}
      <div className="w-full max-w-3xl rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 flex items-start gap-2.5 text-left text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
        <p className="leading-relaxed font-medium">{t('onb_succ_disclaimer')}</p>
      </div>

      {/* Return Home CTA (omitting Seller Dashboard CTA until /seller/dashboard is implemented) */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button to="/" variant="primary" size="lg" className="gap-2">
          <Home className="w-4 h-4" />
          <span>{t('onb_succ_home_cta')}</span>
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onStartAnother} className="gap-2">
          <PlusCircle className="w-4 h-4" />
          <span>{t('onb_succ_new_cta')}</span>
        </Button>
      </div>
    </div>
  )
}
