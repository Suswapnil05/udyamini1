import { Activity, Award, Package } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

const PERF_STYLE = {
  top_seller: 'bg-primary-container text-on-primary-container border border-primary/30',
  active: 'bg-surface-container text-primary border border-primary/25',
  low_stock: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  out_of_stock: 'bg-secondary-container text-error border border-error/35',
}

const HEALTH_STYLE = {
  good: 'bg-primary-container/45 border-primary/30 text-primary',
  warn: 'bg-tertiary-container/45 border-mustard/60 text-on-tertiary-container',
  danger: 'bg-secondary-container/50 border-error/40 text-error',
  muted: 'bg-surface-container-low border-outline-variant text-on-surface-variant',
}

/**
 * Section 6 (Top Performing Products strictly from active SHG Delivered orders)
 * and Section 7 (Rule-Based Business Health Summary).
 */
export function SellerAnalyticsTopProductsAndHealth({ topProducts, healthIndicators }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
      {/* SECTION 6 — TOP PRODUCTS TABLE */}
      <section
        data-sa-top-products
        className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm flex flex-col"
      >
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('sa_tp_title')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {topProducts.length} {t('sa_tp_count_label')}
          </span>
        </div>

        {topProducts.length === 0 ? (
          <div
            data-sa-top-products-empty
            className="flex-1 p-gutter-xl text-center flex flex-col items-center justify-center gap-2.5"
          >
            <span className="w-11 h-11 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
              <Package className="w-5 h-5" aria-hidden="true" />
            </span>
            <p className="font-title font-semibold text-base text-on-surface">
              {t('sa_tp_empty_title')}
            </p>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-md">
              {t('sa_tp_empty_desc')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[11px] uppercase tracking-wide text-on-surface-variant">
                  <th className="py-2.5 pl-4 pr-2 font-semibold">{t('sa_tp_col_product')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('sa_tp_col_units')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('sa_tp_col_revenue')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('sa_tp_col_stock')}</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">{t('sa_tp_col_perf')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {topProducts.map((prod) => (
                  <tr key={prod.id} data-sa-top-row={prod.id} className="hover:bg-surface-container-low/40">
                    <td className="py-2.5 pl-4 pr-2 max-w-[180px]">
                      <p className="font-medium text-on-surface truncate">
                        {isOr && prod.nameOr ? prod.nameOr : prod.nameEn}
                      </p>
                      {prod.isDemoData ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-tertiary">
                          {t('so_demo_badge')}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-on-surface tabular-nums">
                      {prod.unitsSold}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-primary tabular-nums">
                      {formatInr(prod.revenue)}
                    </td>
                    <td className="py-2.5 px-2 text-on-surface-variant tabular-nums">
                      {prod.currentStock !== null ? prod.currentStock : t('sa_tp_not_in_catalog')}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          PERF_STYLE[prod.perfStatus] || PERF_STYLE.active
                        }`}
                      >
                        {t(`sa_perf_${prod.perfStatus}`)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 7 — RULE-BASED BUSINESS HEALTH SUMMARY */}
      <section
        data-sa-health-summary
        className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="pb-2 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('sa_health_title')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('sa_health_subtitle')}</p>
        </div>

        <ul className="space-y-2.5">
          {healthIndicators.map((ind) => {
            const rawStatusText = t(ind.statusKey).replace('{count}', String(ind.countParam ?? 0))
            return (
              <li
                key={ind.id}
                data-sa-health-item={ind.id}
                className={`rounded-xl border px-3.5 py-2.5 space-y-0.5 ${
                  HEALTH_STYLE[ind.tone] || HEALTH_STYLE.muted
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                  {t(ind.labelKey)}
                </p>
                <p className="text-xs font-medium text-on-surface leading-snug">{rawStatusText}</p>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
