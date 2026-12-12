import { Database, Eye, Laptop } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { FINANCE_DATA_SOURCE } from '../../../services/adminRevenueService'

const FINANCE_TABS = [
  { to: '/admin/revenue', key: 'adm_nav_platform_revenue' },
  { to: '/admin/settlements', key: 'adm_nav_shg_earnings' },
  { to: '/admin/payments', key: 'adm_nav_payments' },
  { to: '/admin/commissions', key: 'adm_nav_commissions' },
  { to: '/admin/financial-reports', key: 'adm_nav_fin_reports' },
]

/**
 * Shared Finance Control Centre header bar with 3-way Data Source Switcher,
 * explicit live/prototype/demo banner, and sub-navigation across all 5 finance modules.
 */
export function AdminFinanceSourceBar({
  title,
  subtitle,
  dataSource,
  onSourceChange,
  rightExtra = null,
}) {
  const { t } = useLanguage()

  return (
    <div className="space-y-4">
      <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-on-surface">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={t('adma_source_aria')}
            className="inline-flex flex-wrap items-center rounded-xl border border-outline-variant bg-surface p-1 gap-1 text-xs"
          >
            <button
              type="button"
              data-admfin-source-btn="live_backend"
              onClick={() => onSourceChange(FINANCE_DATA_SOURCE.LIVE_BACKEND)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === FINANCE_DATA_SOURCE.LIVE_BACKEND
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_live_btn')}</span>
            </button>

            <button
              type="button"
              data-admfin-source-btn="local_prototype"
              onClick={() => onSourceChange(FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_local_btn')}</span>
            </button>

            <button
              type="button"
              data-admfin-source-btn="illustrative_demo"
              onClick={() => onSourceChange(FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO
                  ? 'bg-tertiary-container text-on-tertiary-container shadow-sm border border-mustard/70'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_demo_btn')}</span>
            </button>
          </div>
          {rightExtra}
        </div>
      </section>

      {/* Finance Sub-navigation Strip */}
      <nav
        aria-label={t('adm_grp_finance')}
        className="flex flex-wrap items-center gap-1.5 pb-1 border-b border-outline-variant"
      >
        {FINANCE_TABS.map((tab) => {
          const toUrl =
            dataSource === FINANCE_DATA_SOURCE.LIVE_BACKEND
              ? tab.to
              : `${tab.to}?source=${encodeURIComponent(dataSource)}`
          return (
            <NavLink
              key={tab.to}
              to={toUrl}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface border border-outline-variant text-on-surface hover:border-primary hover:text-primary'
                }`
              }
            >
              {t(tab.key)}
            </NavLink>
          )
        })}
      </nav>

      {/* Data Source Notice Banner */}
      <div
        data-admfin-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`admfin_banner_title_${dataSource}`)}: </strong>
        <span>{t(`admfin_banner_desc_${dataSource}`)}</span>
      </div>
    </div>
  )
}
