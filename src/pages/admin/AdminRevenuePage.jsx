import {
  AlertCircle,
  Banknote,
  Calendar,
  Clock,
  IndianRupee,
  Landmark,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminFinanceSourceBar } from '../../components/admin/finance/AdminFinanceSourceBar'
import { AdminRevenueAnalyticsCharts } from '../../components/admin/finance/AdminRevenueAnalyticsCharts'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchAdminRevenueOverview,
  FINANCE_DATA_SOURCE,
  FINANCE_DATE_PRESETS,
} from '../../services/adminRevenueService'
import { formatInr } from '../../utils/sellerEarningsHelpers'

/**
 * Super Admin — Platform Revenue & Finance Control Centre Overview (/admin/revenue).
 * Strictly separates Gross Marketplace Sales, Actual Payment Collections, Actual Platform Revenue,
 * Confirmed SHG Settlements, Refunds, Net Platform Revenue After Refunds, and Platform Profit (Unavailable).
 */
export function AdminRevenuePage() {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : FINANCE_DATA_SOURCE.LIVE_BACKEND
  )
  const [preset, setPreset] = useState('30d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    const next = new URLSearchParams(searchParams)
    if (nextSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminRevenueOverview({
        dataSource,
        preset,
        customFrom,
        customTo,
        language,
        referenceMs: renderedAtMs,
      }),
    [dataSource, preset, customFrom, customTo, language, renderedAtMs]
  )

  const k = bundle.kpis
  const unavail = t('sa_unavailable')

  const kpiCards = [
    {
      id: 'gross',
      label: t('admfin_kpi_gross'),
      desc: t('admfin_def_gross'),
      val: k.grossMarketplaceSales,
      icon: TrendingUp,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'collections',
      label: t('admfin_kpi_collections'),
      desc: t('admfin_def_collections'),
      val: k.actualPaymentCollections,
      icon: Banknote,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'plat_rev',
      label: t('admfin_kpi_plat_rev'),
      desc: t('admfin_def_plat_rev'),
      val: k.actualPlatformRevenue,
      icon: IndianRupee,
      tone: 'bg-primary-container/40 border-primary/30',
    },
    {
      id: 'settled',
      label: t('admfin_kpi_settled'),
      desc: t('admfin_def_settled'),
      val: k.totalShgSettlements,
      icon: Landmark,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'pending_settled',
      label: t('admfin_kpi_pend_settled'),
      desc: t('admfin_def_pend_settled'),
      val: k.pendingShgSettlements,
      icon: Clock,
      tone: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'refunds',
      label: t('admfin_kpi_refunds'),
      desc: t('admfin_def_refunds'),
      val: k.totalRefunds,
      icon: RotateCcw,
      tone: 'bg-secondary-container/35 border-secondary/35',
    },
    {
      id: 'net_rev',
      label: t('admfin_kpi_net_rev'),
      desc: t('admfin_def_net_rev'),
      val: k.netPlatformRevenueAfterRefunds,
      icon: Wallet,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'unsettled_elig',
      label: t('admfin_kpi_unsettled_elig'),
      desc: t('admfin_def_unsettled_elig'),
      val: k.unsettledEligibleShgEarnings,
      icon: AlertCircle,
      tone: 'bg-surface-container-low border-outline-variant',
    },
  ]

  return (
    <div className="space-y-gutter-lg" data-admfin-revenue-page>
      <AdminFinanceSourceBar
        title={t('adm_nav_platform_revenue')}
        subtitle={t('admfin_rev_sub')}
        dataSource={dataSource}
        onSourceChange={handleSourceChange}
      />

      {/* Date Range Filter Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="w-4 h-4 text-primary mr-1" aria-hidden="true" />
          {FINANCE_DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              data-admfin-preset={p.id}
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                preset === p.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {t(p.key)}
            </button>
          ))}
        </div>

        {preset === 'custom' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              data-admfin-custom-from
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              aria-label={t('admfin_date_from')}
              className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-xs"
            />
            <span>—</span>
            <input
              type="date"
              data-admfin-custom-to
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              aria-label={t('admfin_date_to')}
              className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-xs"
            />
          </div>
        ) : null}
      </section>

      {/* 8 Strictly Separated Financial KPI Cards */}
      <section
        aria-label={t('admfin_kpi_aria')}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"
      >
        {kpiCards.map((c) => {
          const Icon = c.icon
          const displayVal = c.val !== null && c.val !== undefined ? formatInr(c.val) : unavail
          return (
            <article
              key={c.id}
              data-admfin-kpi={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-label text-xs font-semibold text-on-surface leading-snug">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              </div>
              <p
                data-admfin-kpi-val={c.id}
                className={`font-headline font-bold tabular-nums ${
                  c.val === null ? 'text-lg text-tertiary' : 'text-2xl sm:text-3xl text-on-surface'
                }`}
              >
                {displayVal}
              </p>
              <p className="text-[11px] text-on-surface-variant leading-relaxed">{c.desc}</p>
            </article>
          )
        })}
      </section>

      {/* Platform Profit Integrity Guard Notice (Always Unavailable without recorded expenses) */}
      <div
        data-admfin-profit-guard
        className="rounded-2xl border border-mustard/70 bg-tertiary-container/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-on-tertiary-container"
      >
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">
              {t('admfin_plat_profit')}: <span data-admfin-profit-val>{unavail}</span>
            </p>
            <p className="text-[11px] leading-relaxed">{t('admfin_profit_unavail_desc')}</p>
          </div>
        </div>
      </div>

      {/* Revenue Analytics Charts */}
      <AdminRevenueAnalyticsCharts
        status={bundle.status}
        isDemo={dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO}
        trend={bundle.trend}
        monthlyComparison={bundle.monthlyComparison}
      />
    </div>
  )
}
