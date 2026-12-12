import { LineChart } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

/**
 * Interactive SVG Line & Area chart rendering actual Revenue, Expenses (when recorded),
 * and Profit (when both Revenue and Expenses exist) across date buckets.
 */
export function SellerAnalyticsTrendChart({ series, hasExpenseData }) {
  const { t } = useLanguage()
  const [hoverIdx, setHoverIdx] = useState(null)

  const activeIndex = hoverIdx !== null && series[hoverIdx] ? hoverIdx : series.length - 1
  const activePoint = series[activeIndex] || null

  const maxY = Math.max(
    1,
    ...series.map((p) =>
      Math.max(p.revenue || 0, p.expenses || 0, p.profit !== null ? Math.abs(p.profit) : 0)
    )
  )

  const svgW = 760
  const svgH = 230
  const padX = 46
  const padTop = 20
  const padBottom = 34
  const plotW = svgW - padX * 2
  const plotH = svgH - padTop - padBottom

  const getX = (idx) => {
    if (series.length <= 1) return padX + plotW / 2
    return padX + (idx / (series.length - 1)) * plotW
  }
  const getY = (val) => padTop + plotH - (Math.max(0, val || 0) / maxY) * plotH

  const revenueCoords = series.map((p, idx) => `${getX(idx)},${getY(p.revenue)}`)
  const revenueLinePath = series.length > 0 ? `M ${revenueCoords.join(' L ')}` : ''
  const revenueAreaPath =
    series.length > 1
      ? `${revenueLinePath} L ${getX(series.length - 1)},${padTop + plotH} L ${getX(0)},${padTop + plotH} Z`
      : ''

  const expenseCoords = hasExpenseData
    ? series.map((p, idx) => `${getX(idx)},${getY(p.expenses || 0)}`)
    : []
  const expenseLinePath =
    hasExpenseData && expenseCoords.length > 0 ? `M ${expenseCoords.join(' L ')}` : ''

  const profitCoords = hasExpenseData
    ? series.map((p, idx) => `${getX(idx)},${getY(Math.max(0, p.profit || 0))}`)
    : []
  const profitLinePath =
    hasExpenseData && profitCoords.length > 0 ? `M ${profitCoords.join(' L ')}` : ''

  return (
    <section
      data-sa-trend-chart
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('sa_chart_title')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('sa_chart_subtitle')}</p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
            <span className="w-3 h-3 rounded-full bg-primary inline-block" />
            <span>{t('sa_kpi_revenue')}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              hasExpenseData ? 'text-on-surface' : 'text-on-surface-variant opacity-60'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-terracotta inline-block" />
            <span>
              {t('sa_kpi_expenses')} {!hasExpenseData ? `(${t('sa_unavailable')})` : ''}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              hasExpenseData ? 'text-on-surface' : 'text-on-surface-variant opacity-60'
            }`}
          >
            <span className="w-3 h-3 rounded-full bg-mustard inline-block" />
            <span>
              {t('sa_kpi_net_profit')} {!hasExpenseData ? `(${t('sa_unavailable')})` : ''}
            </span>
          </span>
        </div>
      </div>

      {series.length === 0 ? (
        <div
          data-sa-trend-empty
          className="bg-surface-container-low border border-dashed border-outline rounded-xl p-gutter-xl text-center flex flex-col items-center gap-2.5"
        >
          <span className="w-11 h-11 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <LineChart className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="font-title font-semibold text-base text-on-surface">
            {t('sa_trend_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-lg">
            {t('sa_trend_empty_desc')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Interactive Hover / Focus Summary Strip */}
          {activePoint ? (
            <div
              data-sa-chart-tooltip
              className="rounded-xl bg-surface-container-low border border-outline-variant px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <span className="font-title font-semibold text-on-surface">
                {t('sa_chart_period_label')}: <span className="text-primary">{activePoint.label}</span>
              </span>
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span>
                  {t('sa_kpi_revenue')}:{' '}
                  <strong className="text-primary">{formatInr(activePoint.revenue)}</strong>
                </span>
                <span>
                  {t('sa_kpi_expenses')}:{' '}
                  <strong>
                    {activePoint.expenses !== null ? formatInr(activePoint.expenses) : t('sa_unavailable')}
                  </strong>
                </span>
                <span>
                  {t('sa_kpi_net_profit')}:{' '}
                  <strong>
                    {activePoint.profit !== null ? formatInr(activePoint.profit) : t('sa_unavailable')}
                  </strong>
                </span>
                <span className="text-on-surface-variant">
                  ({activePoint.deliveredOrders} {t('sa_chart_delivered_orders')})
                </span>
              </div>
            </div>
          ) : null}

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              role="img"
              aria-label={t('sa_chart_title')}
              className="w-full h-56 overflow-visible"
            >
              <defs>
                <linearGradient id="sa-rev-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#234B38" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#234B38" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padTop + plotH * (1 - ratio)
                const labelVal = Math.round(maxY * ratio)
                return (
                  <g key={ratio}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={svgW - padX}
                      y2={y}
                      stroke="#C1C8C2"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#464743"
                      fontSize="10"
                      fontFamily="Recursive, sans-serif"
                    >
                      ₹{labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
                    </text>
                  </g>
                )
              })}

              {/* Revenue Area + Line */}
              {revenueAreaPath ? <path d={revenueAreaPath} fill="url(#sa-rev-grad)" /> : null}
              {revenueLinePath ? (
                <path
                  d={revenueLinePath}
                  fill="none"
                  stroke="#234B38"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Expense & Profit Lines only when genuine expenses exist */}
              {expenseLinePath ? (
                <path
                  d={expenseLinePath}
                  fill="none"
                  stroke="#B96F50"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              ) : null}
              {profitLinePath ? (
                <path
                  d={profitLinePath}
                  fill="none"
                  stroke="#D5AD61"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Interactive Data Points */}
              {series.map((p, idx) => {
                const cx = getX(idx)
                const cy = getY(p.revenue)
                const isSelected = idx === activeIndex
                return (
                  <g
                    key={p.key}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onFocus={() => setHoverIdx(idx)}
                    tabIndex={0}
                    className="cursor-pointer outline-none"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6 : 4.2}
                      fill={isSelected ? '#234B38' : '#FFFFFF'}
                      stroke="#234B38"
                      strokeWidth="2.5"
                    />
                    <text
                      x={cx}
                      y={svgH - 8}
                      textAnchor="middle"
                      fill={isSelected ? '#234B38' : '#464743'}
                      fontWeight={isSelected ? '700' : '500'}
                      fontSize="11"
                      fontFamily="Recursive, sans-serif"
                    >
                      {p.label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  )
}
