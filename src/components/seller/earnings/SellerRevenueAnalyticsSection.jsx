import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { buildRevenueAnalyticsSeries, formatInr } from '../../../utils/sellerEarningsHelpers'

const PERIOD_OPTIONS = [
  { id: 'weekly', key: 'se_period_weekly' },
  { id: 'monthly', key: 'se_period_monthly' },
  { id: 'yearly', key: 'se_period_yearly' },
]

/**
 * Revenue & order-volume trend chart computed strictly from actual Delivered orders
 * for the active SHG. Shows an honest empty chart state when no delivered history exists.
 */
export function SellerRevenueAnalyticsSection({ deliveredRows }) {
  const { language, t } = useLanguage()
  const [period, setPeriod] = useState('monthly')

  const series = useMemo(
    () => buildRevenueAnalyticsSeries(deliveredRows, period, language),
    [deliveredRows, period, language]
  )

  const maxGross = Math.max(1, ...series.map((b) => b.grossRevenue))
  const totalPeriodGross = series.reduce((s, b) => s + b.grossRevenue, 0)
  const totalPeriodOrders = series.reduce((s, b) => s + b.orderCount, 0)

  let comparisonSummary = t('se_chart_single_period_note')
  if (series.length >= 2) {
    const prev = series[series.length - 2]
    const curr = series[series.length - 1]
    const diff = curr.grossRevenue - prev.grossRevenue
    const sign = diff >= 0 ? '+' : '−'
    comparisonSummary = `${curr.label} vs ${prev.label}: ${sign}${formatInr(Math.abs(diff))}`
  }

  return (
    <section
      data-se-analytics
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('se_chart_title')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('se_chart_subtitle')}</p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-outline-variant bg-surface-container-low p-1 gap-1">
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                data-se-period={opt.id}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(opt.key)}
              </button>
            )
          })}
        </div>
      </div>

      {series.length === 0 ? (
        <div
          data-se-chart-empty
          className="bg-surface-container-low border border-dashed border-outline rounded-xl p-gutter-xl text-center flex flex-col items-center gap-2.5"
        >
          <span className="w-11 h-11 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="font-title font-semibold text-base text-on-surface">
            {t('se_chart_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-lg">
            {t('se_chart_empty_desc')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-medium text-on-surface tabular-nums">
              {t('se_chart_period_total')}: <strong>{formatInr(totalPeriodGross)}</strong> •{' '}
              {totalPeriodOrders} {t('se_chart_delivered_orders_lbl')}
            </span>
            <span className="px-3 py-1 rounded-full bg-surface-container text-primary font-semibold text-xs tabular-nums">
              {comparisonSummary}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-end min-h-[190px] pt-4 border-t border-outline-variant">
            {series.map((bucket) => {
              const heightPct = Math.max(12, Math.round((bucket.grossRevenue / maxGross) * 100))
              return (
                <div
                  key={bucket.key}
                  data-se-chart-bar={bucket.key}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[11px] font-semibold text-on-surface tabular-nums">
                    {formatInr(bucket.grossRevenue)}
                  </span>
                  <div className="w-full max-w-[44px] h-28 flex items-end justify-center bg-surface-container-low rounded-t-lg overflow-hidden border border-outline-variant/60">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-primary rounded-t-md transition-all"
                      title={`${bucket.label}: ${formatInr(bucket.grossRevenue)}`}
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <p className="text-xs font-semibold text-on-surface">{bucket.label}</p>
                    <p className="text-[10px] text-on-surface-variant tabular-nums">
                      {bucket.orderCount} {t('se_chart_ord_short')}
                    </p>
                    <p className="text-[10px] text-tertiary tabular-nums">
                      {bucket.netEarnings !== null
                        ? `${t('se_net_short')}: ${formatInr(bucket.netEarnings)}`
                        : t('se_net_na_short')}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
