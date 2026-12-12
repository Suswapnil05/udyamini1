import { BarChart3, LineChart } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

const SERIES_OPTIONS = [
  { id: 'marketplaceSales', labelKey: 'admfin_kpi_gross', stroke: '#234B38', barClass: 'bg-primary' },
  { id: 'paymentCollections', labelKey: 'admfin_kpi_collections', stroke: '#D5AD61', barClass: 'bg-mustard' },
  { id: 'actualPlatformRevenue', labelKey: 'admfin_kpi_plat_rev', stroke: '#B96F50', barClass: 'bg-terracotta' },
  { id: 'shgSettlements', labelKey: 'admfin_kpi_settled', stroke: '#4A7C59', barClass: 'bg-primary/70' },
  { id: 'refunds', labelKey: 'admfin_kpi_refunds', stroke: '#B3261E', barClass: 'bg-error' },
]

/**
 * Interactive multi-series financial trend & monthly/yearly bar comparison module.
 * Shows visible DEMO tags for illustrative data and honest empty/unavailable states otherwise.
 */
export function AdminRevenueAnalyticsCharts({
  status,
  isDemo,
  trend,
  monthlyComparison,
}) {
  const { t } = useLanguage()
  const [activeMetric, setActiveMetric] = useState('marketplaceSales')
  const [hoverIdx, setHoverIdx] = useState(null)

  if (status === 'unavailable' || !Array.isArray(trend) || trend.length === 0) {
    return (
      <section
        data-admfin-charts-empty
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2 shadow-sm"
      >
        <span className="w-11 h-11 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <LineChart className="w-5 h-5" aria-hidden="true" />
        </span>
        <h2 className="font-headline font-semibold text-xl text-on-surface">
          {status === 'unavailable' ? t('admfin_charts_unavail_title') : t('admfin_charts_empty_title')}
        </h2>
        <p className="text-xs sm:text-sm text-on-surface-variant max-w-lg mx-auto">
          {status === 'unavailable' ? t('admfin_charts_unavail_desc') : t('admfin_charts_empty_desc')}
        </p>
      </section>
    )
  }

  const metricMeta = SERIES_OPTIONS.find((s) => s.id === activeMetric) || SERIES_OPTIONS[0]
  const activeIdx = hoverIdx !== null && trend[hoverIdx] ? hoverIdx : trend.length - 1
  const activePt = trend[activeIdx]

  const maxY = Math.max(
    1,
    ...trend.map((pt) =>
      Math.max(pt[activeMetric] || 0, pt.marketplaceSales || 0, pt.paymentCollections || 0)
    )
  )

  const svgW = 680
  const svgH = 210
  const padX = 48
  const padTop = 18
  const padBot = 30
  const plotW = svgW - padX * 2
  const plotH = svgH - padTop - padBot

  const getX = (i) =>
    trend.length <= 1 ? padX + plotW / 2 : padX + (i / (trend.length - 1)) * plotW
  const getY = (val) => padTop + plotH - (Math.max(0, val || 0) / maxY) * plotH

  const activeLine = `M ${trend.map((p, i) => `${getX(i)},${getY(p[activeMetric])}`).join(' L ')}`
  const activeArea =
    trend.length > 1
      ? `${activeLine} L ${getX(trend.length - 1)},${padTop + plotH} L ${getX(0)},${padTop + plotH} Z`
      : ''

  const maxMonthVal = Math.max(
    1,
    ...(monthlyComparison || []).map((m) =>
      Math.max(m.marketplaceSales || 0, m.paymentCollections || 0, m.shgSettlements || 0)
    )
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg" data-admfin-charts>
      {/* Interactive Trend Chart */}
      <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
              <LineChart className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{t('admfin_trend_title')}</span>
              {isDemo ? (
                <span className="px-2 py-0.5 rounded bg-tertiary-container border border-mustard/60 text-on-tertiary-container text-[10px] font-bold uppercase">
                  DEMO
                </span>
              ) : null}
            </h2>
            <p className="text-xs text-on-surface-variant">{t('admfin_trend_sub')}</p>
          </div>
        </div>

        {/* Interactive Metric Series Switcher */}
        <div className="flex flex-wrap gap-1.5">
          {SERIES_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-admfin-series-btn={opt.id}
              onClick={() => setActiveMetric(opt.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ${
                activeMetric === opt.id
                  ? 'border-primary bg-primary-container text-primary'
                  : 'border-outline-variant bg-surface text-on-surface-variant hover:border-primary'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${opt.barClass}`} aria-hidden="true" />
              <span>{t(opt.labelKey)}</span>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-low/50 p-3 space-y-2">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-52 overflow-visible"
            role="img"
            aria-label={t('admfin_trend_title')}
          >
            {[0, 0.5, 1].map((f) => {
              const y = padTop + plotH * (1 - f)
              return (
                <g key={f}>
                  <line x1={padX} y1={y} x2={svgW - padX} y2={y} stroke="#E4DDD0" strokeDasharray="3 3" />
                  <text x={padX - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#5D5950">
                    {formatInr(Math.round(maxY * f))}
                  </text>
                </g>
              )
            })}
            {activeArea ? <path d={activeArea} fill={metricMeta.stroke} fillOpacity="0.12" /> : null}
            <path d={activeLine} fill="none" stroke={metricMeta.stroke} strokeWidth="2.5" />
            {trend.map((pt, i) => (
              <g
                key={pt.key}
                onMouseEnter={() => setHoverIdx(i)}
                className="cursor-pointer"
              >
                <circle
                  cx={getX(i)}
                  cy={getY(pt[activeMetric])}
                  r={activeIdx === i ? 5 : 3.5}
                  fill={metricMeta.stroke}
                  stroke="#FAF8F2"
                  strokeWidth="1.5"
                />
                <text x={getX(i)} y={svgH - 8} textAnchor="middle" fontSize="10" fill="#5D5950">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>

          {activePt ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant text-xs">
              <span className="font-semibold text-on-surface">{activePt.label}</span>
              <span className="font-bold text-primary tabular-nums">
                {t(metricMeta.labelKey)}: {formatInr(activePt[activeMetric])}
              </span>
            </div>
          ) : null}
        </div>
      </section>

      {/* Monthly Comparison */}
      <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div>
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admfin_monthly_title')}</span>
            {isDemo ? (
              <span className="px-2 py-0.5 rounded bg-tertiary-container border border-mustard/60 text-on-tertiary-container text-[10px] font-bold uppercase">
                DEMO
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('admfin_monthly_sub')}</p>
        </div>

        <div className="space-y-3 text-xs">
          {(monthlyComparison || []).slice(-5).map((m) => (
            <div key={m.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 font-medium">
                <span className="text-on-surface">{m.label}</span>
                <span className="text-on-surface-variant tabular-nums">
                  {formatInr(m.marketplaceSales)} / {formatInr(m.shgSettlements)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round(((m.marketplaceSales || 0) / maxMonthVal) * 100))}%`,
                    }}
                  />
                </div>
                <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
                  <div
                    className="h-full bg-terracotta rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round(((m.shgSettlements || 0) / maxMonthVal) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-outline-variant text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary" aria-hidden="true" />
            <span>{t('admfin_kpi_gross')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-terracotta" aria-hidden="true" />
            <span>{t('admfin_kpi_settled')}</span>
          </span>
        </div>
      </section>
    </div>
  )
}
