import { BarChart3, LineChart, MapPin, PieChart } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

function EmptyChartBox({ icon: IconComp, title, desc, testId }) {
  return (
    <div
      data-adm-chart-empty={testId}
      className="flex-1 rounded-xl border border-dashed border-outline bg-surface-container-low p-6 text-center flex flex-col items-center justify-center gap-2"
    >
      <span className="w-10 h-10 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center">
        <IconComp className="w-5 h-5" aria-hidden="true" />
      </span>
      <p className="font-title font-semibold text-sm text-on-surface">{title}</p>
      <p className="text-xs text-on-surface-variant max-w-md">{desc}</p>
    </div>
  )
}

/**
 * Step 5 — Four Super Admin Analytics visualizations:
 * A. Marketplace Sales vs Actual Platform Revenue
 * B. Orders Analytics (New, Processing, Shipped, Delivered, Cancelled, Returned)
 * C. SHG Application Analytics (Pending, Under review, Approved, Rejected)
 * D. District-wise SHG Distribution across Odisha
 */
export function AdminAnalyticsCharts({
  salesTrend,
  ordersBreakdown,
  applicationBreakdown,
  districtDistribution,
  isIllustrativeDemo,
}) {
  const { t } = useLanguage()
  const [hoverIdx, setHoverIdx] = useState(null)

  const activeIdx = hoverIdx !== null && salesTrend[hoverIdx] ? hoverIdx : salesTrend.length - 1
  const activePt = salesTrend[activeIdx] || null

  const maxTrendY = Math.max(
    1,
    ...salesTrend.map((p) => Math.max(p.marketplaceSales || 0, p.actualPlatformRevenue || 0))
  )

  const svgW = 680
  const svgH = 220
  const padX = 48
  const padTop = 18
  const padBottom = 32
  const plotW = svgW - padX * 2
  const plotH = svgH - padTop - padBottom

  const getX = (i) =>
    salesTrend.length <= 1 ? padX + plotW / 2 : padX + (i / (salesTrend.length - 1)) * plotW
  const getY = (val) => padTop + plotH - (Math.max(0, val || 0) / maxTrendY) * plotH

  const salesPath =
    salesTrend.length > 0
      ? `M ${salesTrend.map((p, i) => `${getX(i)},${getY(p.marketplaceSales)}`).join(' L ')}`
      : ''
  const salesArea =
    salesTrend.length > 1
      ? `${salesPath} L ${getX(salesTrend.length - 1)},${padTop + plotH} L ${getX(0)},${padTop + plotH} Z`
      : ''
  const revPath =
    salesTrend.length > 0
      ? `M ${salesTrend.map((p, i) => `${getX(i)},${getY(p.actualPlatformRevenue)}`).join(' L ')}`
      : ''

  const orderItems = ordersBreakdown
    ? [
        { id: 'new', label: t('adm_ord_new'), count: ordersBreakdown.new, bar: 'bg-mustard' },
        { id: 'processing', label: t('adm_ord_processing'), count: ordersBreakdown.processing, bar: 'bg-tertiary' },
        { id: 'shipped', label: t('adm_ord_shipped'), count: ordersBreakdown.shipped, bar: 'bg-primary/70' },
        { id: 'delivered', label: t('adm_ord_delivered'), count: ordersBreakdown.delivered, bar: 'bg-primary' },
        { id: 'cancelled', label: t('adm_ord_cancelled'), count: ordersBreakdown.cancelled, bar: 'bg-error' },
        { id: 'returned', label: t('adm_ord_returned'), count: ordersBreakdown.returned, bar: 'bg-terracotta' },
      ]
    : []
  const totalOrdersSum = Math.max(
    1,
    orderItems.reduce((s, i) => s + i.count, 0)
  )

  const appItems = applicationBreakdown
    ? [
        { id: 'pending', label: t('adm_app_pending'), count: applicationBreakdown.pending, tone: 'bg-tertiary-container border-mustard/60 text-on-tertiary-container', bar: 'bg-mustard' },
        { id: 'under_review', label: t('adm_app_under_review'), count: applicationBreakdown.under_review, tone: 'bg-surface-container border-primary/25 text-primary', bar: 'bg-terracotta' },
        { id: 'approved', label: t('adm_app_approved'), count: applicationBreakdown.approved, tone: 'bg-primary-container/60 border-primary/35 text-primary', bar: 'bg-primary' },
        { id: 'rejected', label: t('adm_app_rejected'), count: applicationBreakdown.rejected, tone: 'bg-secondary-container/60 border-error/35 text-error', bar: 'bg-error' },
      ]
    : []
  const totalAppsSum = Math.max(
    1,
    appItems.reduce((s, i) => s + i.count, 0)
  )

  const maxDistCount = Math.max(1, ...districtDistribution.map((d) => d.count))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
      {/* CHART A — MARKETPLACE SALES & ACTUAL PLATFORM REVENUE */}
      <section
        data-adm-chart="sales-revenue"
        className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="space-y-0.5">
            <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
              <span>{t('adm_chart_sales_title')}</span>
              {isIllustrativeDemo ? (
                <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                  {t('adm_demo_short')}
                </span>
              ) : null}
            </h2>
            <p className="text-xs text-on-surface-variant">{t('adm_chart_sales_sub')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
              <span className="w-3 h-3 rounded-full bg-primary inline-block" />
              <span>{t('adm_kpi_mkt_sales')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
              <span className="w-3 h-3 rounded-full bg-terracotta inline-block" />
              <span>{t('adm_kpi_platform_rev')}</span>
            </span>
          </div>
        </div>

        {salesTrend.length === 0 ? (
          <EmptyChartBox
            icon={LineChart}
            title={t('adm_chart_empty_title')}
            desc={t('adm_chart_empty_desc')}
            testId="sales-revenue"
          />
        ) : (
          <div className="space-y-3">
            {activePt ? (
              <div
                data-adm-sales-tooltip
                className="rounded-xl bg-surface-container-low border border-outline-variant px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
              >
                <span className="font-semibold text-on-surface">{activePt.label}</span>
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    {t('adm_kpi_mkt_sales')}:{' '}
                    <strong className="text-primary">{formatInr(activePt.marketplaceSales)}</strong>
                  </span>
                  <span>
                    {t('adm_kpi_platform_rev')}:{' '}
                    <strong className="text-secondary">{formatInr(activePt.actualPlatformRevenue)}</strong>
                  </span>
                  <span className="text-on-surface-variant">
                    ({activePt.orderCount} {t('adm_orders_unit')})
                  </span>
                </div>
              </div>
            ) : null}

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              role="img"
              aria-label={t('adm_chart_sales_title')}
              className="w-full h-56 overflow-visible"
            >
              <defs>
                <linearGradient id="adm-sales-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#234B38" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#234B38" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((r) => {
                const y = padTop + plotH * (1 - r)
                const v = Math.round(maxTrendY * r)
                return (
                  <g key={r}>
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
                      ₹{v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                    </text>
                  </g>
                )
              })}

              {salesArea ? <path d={salesArea} fill="url(#adm-sales-grad)" /> : null}
              {salesPath ? (
                <path
                  d={salesPath}
                  fill="none"
                  stroke="#234B38"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
              {revPath ? (
                <path
                  d={revPath}
                  fill="none"
                  stroke="#B96F50"
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                  strokeLinecap="round"
                />
              ) : null}

              {salesTrend.map((pt, idx) => {
                const cx = getX(idx)
                const cy = getY(pt.marketplaceSales)
                const isSel = idx === activeIdx
                return (
                  <g
                    key={pt.id}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onFocus={() => setHoverIdx(idx)}
                    tabIndex={0}
                    className="cursor-pointer outline-none"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSel ? 5.8 : 4}
                      fill={isSel ? '#234B38' : '#FFFFFF'}
                      stroke="#234B38"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={cx}
                      cy={getY(pt.actualPlatformRevenue)}
                      r={isSel ? 4.8 : 3.4}
                      fill={isSel ? '#B96F50' : '#FFFFFF'}
                      stroke="#B96F50"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={svgH - 8}
                      textAnchor="middle"
                      fill="#464743"
                      fontSize="10"
                      fontFamily="Recursive, sans-serif"
                    >
                      {pt.label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </section>

      {/* CHART B — ORDERS ANALYTICS (6 LIFECYCLE STATES) */}
      <section
        data-adm-chart="orders-analytics"
        className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
      >
        <div className="pb-3 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <span>{t('adm_chart_orders_title')}</span>
            {isIllustrativeDemo ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adm_chart_orders_sub')}</p>
        </div>

        {!ordersBreakdown ? (
          <EmptyChartBox
            icon={BarChart3}
            title={t('adm_chart_empty_title')}
            desc={t('adm_chart_empty_desc')}
            testId="orders-analytics"
          />
        ) : (
          <div className="space-y-3 my-auto">
            {orderItems.map((item) => {
              const pct = Math.round((item.count / totalOrdersSum) * 100)
              return (
                <div key={item.id} data-adm-order-state={item.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-on-surface">{item.label}</span>
                    <span className="tabular-nums text-on-surface-variant font-semibold">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.bar}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* CHART C — SHG APPLICATION ANALYTICS */}
      <section
        data-adm-chart="applications-analytics"
        className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
      >
        <div className="pb-3 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <span>{t('adm_chart_apps_title')}</span>
            {isIllustrativeDemo ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adm_chart_apps_sub')}</p>
        </div>

        {!applicationBreakdown ? (
          <EmptyChartBox
            icon={PieChart}
            title={t('adm_chart_empty_title')}
            desc={t('adm_chart_empty_desc')}
            testId="applications-analytics"
          />
        ) : (
          <div className="space-y-3 my-auto">
            <div className="grid grid-cols-2 gap-2.5">
              {appItems.map((item) => (
                <div
                  key={item.id}
                  data-adm-app-state={item.id}
                  className={`rounded-xl border p-3 flex flex-col gap-0.5 ${item.tone}`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide opacity-85">
                    {item.label}
                  </span>
                  <span className="font-headline font-bold text-2xl tabular-nums">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
            {/* Stacked proportion bar */}
            <div className="h-3 w-full rounded-full bg-surface-container-low overflow-hidden flex">
              {appItems.map((item) => (
                <div
                  key={item.id}
                  className={item.bar}
                  style={{ width: `${(item.count / totalAppsSum) * 100}%` }}
                  title={`${item.label}: ${item.count}`}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* CHART D — DISTRICT-WISE SHG DISTRIBUTION ACROSS ODISHA */}
      <section
        data-adm-chart="district-distribution"
        className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
      >
        <div className="pb-3 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <span>{t('adm_chart_dist_title')}</span>
            {isIllustrativeDemo ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adm_chart_dist_sub')}</p>
        </div>

        {districtDistribution.length === 0 ? (
          <EmptyChartBox
            icon={MapPin}
            title={t('adm_chart_empty_title')}
            desc={t('adm_chart_empty_desc')}
            testId="district-distribution"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 my-auto">
            {districtDistribution.map((row) => {
              const pct = Math.round((row.count / maxDistCount) * 100)
              return (
                <div key={row.district} data-adm-district-row={row.district} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-on-surface">{row.district}</span>
                    <span className="tabular-nums font-semibold text-primary">
                      {row.count} {t('adm_shg_unit')}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
