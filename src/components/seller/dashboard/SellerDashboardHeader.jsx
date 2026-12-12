import { ArrowRight, FileCheck2, MapPin, Store, Users } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { LanguageSwitcher } from '../../navigation/LanguageSwitcher'
import { Button } from '../../ui/Button'
import { SmartImage } from '../../ui/SmartImage'

/**
 * Welcoming SHG Seller Dashboard Header supporting 0, 1, or multiple saved prototype onboarding applications.
 */
export function SellerDashboardHeader({ applications, activeApp, onSelectAppId }) {
  const { t } = useLanguage()

  if (!activeApp) {
    return (
      <section
        data-seller-no-app
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg shadow-tactile"
      >
        <div className="flex items-start gap-gutter-md max-w-2xl">
          <div className="w-16 h-16 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
            <Store className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard text-xs font-semibold">
                {t('sd_no_app_badge')}
              </span>
              <LanguageSwitcher />
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface leading-tight">
              {t('sd_no_app_title')}
            </h1>
            <p className="font-body text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {t('sd_no_app_desc')}
            </p>
          </div>
        </div>

        <Button to="/seller/onboarding" variant="primary" size="lg" className="shrink-0 gap-2">
          <span>{t('sd_no_app_cta')}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </section>
    )
  }

  return (
    <section
      data-seller-app-header
      className="bg-surface-container border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-gutter-md">
        <div className="flex items-start gap-gutter-md min-w-0">
          <div className="w-20 h-20 rounded-xl overflow-hidden border border-outline-variant bg-surface shrink-0">
            <SmartImage
              src={activeApp.profileImage?.previewUrl || '/images/hero-women-entrepreneurs.jpg'}
              fallbackSrc="/images/shg-pratima-devi.jpg"
              alt={activeApp.shgName}
              loading="eager"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-proto-status-badge
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard text-xs font-semibold"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-tertiary" />
                {t('sd_proto_status')}
              </span>

              <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant">
                <MapPin className="w-3.5 h-3.5 text-secondary" />
                {activeApp.district}
                {activeApp.block ? ` • ${activeApp.block}` : ''}, Odisha
              </span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface leading-tight">
              {t('sd_greeting')}, {activeApp.contactName}!
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span data-header-shg-name className="font-title font-bold text-primary">
                {activeApp.shgName}
              </span>
              <span
                data-header-app-id
                className="font-label text-xs font-semibold px-2.5 py-0.5 rounded-md bg-surface border border-outline-variant text-on-surface tabular-nums"
              >
                {t('sd_app_id_label')}: {activeApp.applicationId}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant tabular-nums">
                <Users className="w-3.5 h-3.5 text-primary" />
                {activeApp.memberCount} {t('sd_members_suffix')}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_welcome_sub')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <LanguageSwitcher />
          <Button to="/seller/settings" variant="outline" size="md">
            {t('sb_settings')}
          </Button>
          <Button to="/seller/onboarding" variant="outline" size="md">
            {t('sd_edit_onboarding_cta')}
          </Button>
        </div>
      </div>

      {/* Multi-Application Switcher when 2+ prototype applications exist */}
      {applications.length > 1 ? (
        <div className="pt-3 border-t border-outline-variant/70 flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="seller-app-selector"
            className="text-xs font-semibold uppercase tracking-wide text-secondary"
          >
            {t('sd_switch_app_label')} ({applications.length})
          </label>
          <select
            id="seller-app-selector"
            value={activeApp.applicationId}
            onChange={(e) => onSelectAppId(e.target.value)}
            className="rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
          >
            {applications.map((app) => (
              <option key={app.applicationId} value={app.applicationId}>
                {app.shgName} • {app.district} ({app.applicationId})
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </section>
  )
}
