import { useState } from 'react'
import { BarChart3, Info } from 'lucide-react'
import { ILLUSTRATIVE_DEMO_ANALYTICS } from '../../../data/sellerDashboardData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Sales Analytics visual section explicitly flagged as illustrative demonstration metrics only.
 */
export function SellerSalesAnalyticsSection() {
  const { t } = useLanguage()
  const [period, setPeriod] = useState('monthly')

  const chartData = ILLUSTRATIVE_DEMO_ANALYTICS[period] || ILLUSTRATIVE_DEMO_ANALYTICS.monthly

  const barToneClass = {
    subtle: 'bg-surface-container border border-primary/30',
    warm: 'bg-tertiary-container border border-mustard',
    primary: 'bg-primary border border-primary',
  }

  return (
    <section
      data-seller-analytics-demo
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-gutter-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              {t('sd_analytics_title')}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard text-xs font-semibold">
              {t('sd_analytics_demo_badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{chartData.growthLabel}</p>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low p-1">
          <button
            type="button"
            onClick={() => setPeriod('weekly')}
            aria-pressed={period === 'weekly'}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              period === 'weekly'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface hover:bg-surface-container'
            }`}
          >
            {t('sd_analytics_weekly')}
          </button>
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            aria-pressed={period === 'monthly'}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              period === 'monthly'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface hover:bg-surface-container'
            }`}
          >
            {t('sd_analytics_monthly')}
          </button>
        </div>
      </div>

      {/* Explicit Demo Notice Banner */}
      <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-2.5 flex items-start gap-2 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
        <p className="font-medium leading-relaxed">{t('sd_analytics_disclaimer')}</p>
      </div>

      {/* Sub-metrics Row (Revenue, Orders, Product Trend) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-0.5">
          <span className="text-xs text-on-surface-variant">{t('sd_analytics_rev_label')}</span>
          <p className="font-title font-bold text-base text-primary tabular-nums">
            {chartData.revenueLabel}
          </p>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-0.5">
          <span className="text-xs text-on-surface-variant">{t('sd_analytics_orders_label')}</span>
          <p className="font-title font-bold text-base text-on-surface tabular-nums">
            {chartData.ordersCompleted}
          </p>
        </div>
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-0.5">
          <span className="text-xs text-on-surface-variant">{t('sd_analytics_top_cat_label')}</span>
          <p className="font-title font-semibold text-sm text-secondary">{chartData.topCategory}</p>
        </div>
      </div>

      {/* Illustrative Bar Chart */}
      <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
        {chartData.bars.map((bar) => (
          <div key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="font-label text-xs text-on-surface-variant tabular-nums">
              {bar.value}
            </span>
            <div
              className={`w-full max-w-12 rounded-t-lg transition-all ${bar.heightClass} ${
                barToneClass[bar.tone] || barToneClass.subtle
              }`}
            />
            <span className="font-label text-xs font-semibold text-on-surface">{bar.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
