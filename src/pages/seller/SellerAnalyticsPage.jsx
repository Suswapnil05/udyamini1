import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Building2,
  CalendarRange,
  Clock,
  Download,
  Info,
  Loader2,
  Package,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerAnalyticsBreakdownSection } from '../../components/seller/analytics/SellerAnalyticsBreakdownSection'
import { SellerAnalyticsKpiGrid } from '../../components/seller/analytics/SellerAnalyticsKpiGrid'
import { SellerAnalyticsTopProductsAndHealth } from '../../components/seller/analytics/SellerAnalyticsTopProductsAndHealth'
import { SellerAnalyticsTrendChart } from '../../components/seller/analytics/SellerAnalyticsTrendChart'
import {
  buildAnalyticsCsvExport,
  buildSellerAnalyticsBundle,
  DATE_PRESETS,
} from '../../data/sellerAnalyticsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchSellerAnalyticsFromSupabase } from '../../services/sellerFinanceService'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'

/**
 * Understand Your Business (/seller/analytics).
 * Strictly isolated per active SHG, never fabricates profit or expenses,
 * and remains completely separate from Business Saathi AI (/seller/business-saathi)
 * and Seller Earnings (/seller/earnings).
 */
export function SellerAnalyticsPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const {
    useBackend,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [preset, setPreset] = useState('30d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [exportNotice, setExportNotice] = useState(null)
  const [backendBundle, setBackendBundle] = useState(null)
  const [loading, setLoading] = useState(Boolean(useBackend && activeShgId))

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId) {
      queueMicrotask(() => {
        if (!ignore) {
          setBackendBundle(null)
          setLoading(false)
        }
      })
      return () => {
        ignore = true
      }
    }

    queueMicrotask(() => {
      if (!ignore) setLoading(true)
    })

    fetchSellerAnalyticsFromSupabase({
      shgId: activeShgId,
      preset,
      customFrom,
      customTo,
      language,
    })
      .then((res) => {
        if (!ignore) setBackendBundle(res)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId, preset, customFrom, customTo, language])

  const localBundle = useMemo(
    () =>
      !useBackend
        ? buildSellerAnalyticsBundle({
            applicationId: activeAppId,
            preset,
            customFrom,
            customTo,
            language,
          })
        : null,
    [useBackend, activeAppId, preset, customFrom, customTo, language]
  )

  const emptyBackendFallback = useMemo(
    () =>
      buildSellerAnalyticsBundle({
        applicationId: '',
        preset,
        customFrom,
        customTo,
        language,
        sourceData: { orders: [], payments: [], expenses: [], catalogProducts: [], commissionConfig: null },
      }),
    [preset, customFrom, customTo, language]
  )

  const bundle = useBackend ? backendBundle || emptyBackendFallback : localBundle

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setExportNotice(null)
  }

  const handleExportCsv = () => {
    if (!activeApp) return
    const activePresetMeta = DATE_PRESETS.find((p) => p.id === preset)
    const rangeLabel =
      preset === 'custom' && (customFrom || customTo)
        ? `${customFrom || 'Start'} to ${customTo || 'Today'}`
        : activePresetMeta
          ? t(activePresetMeta.key)
          : preset

    const csv = buildAnalyticsCsvExport(bundle, activeApp, rangeLabel)
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `udyamini-analytics-${activeApp.applicationId}-${preset}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      // Ignore download blockers in restricted environments
    }

    setExportNotice({
      type: bundle.hasData ? 'success' : 'info',
      text: bundle.hasData ? t('sa_export_success') : t('sa_export_empty_warn'),
    })
  }

  const lastUpdatedText = bundle.lastUpdatedAt
    ? formatOrderDate(bundle.lastUpdatedAt, language)
    : t('sa_no_activity_yet')

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* SECTION 1 — PAGE HEADER */}
      <section
        data-sa-header
        className="flex flex-col gap-gutter-md pb-gutter-md border-b border-outline-variant"
      >
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="space-y-1 max-w-2xl">
            <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
              {t('sa_page_title')}
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant">{t('sa_page_subtitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant">
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>
                {t('sa_last_updated')}:{' '}
                <strong className="text-on-surface font-medium">{lastUpdatedText}</strong>
              </span>
            </span>

            {activeApp ? (
              <button
                type="button"
                data-sa-export-btn
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-dim font-label text-label-md transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t('sa_export_btn')}</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Date Range Selector + Custom Dates */}
        {activeApp ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label={t('sa_range_aria')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <CalendarRange className="w-4 h-4 text-primary mr-1" aria-hidden="true" />
              {DATE_PRESETS.map((item) => {
                const isActive = preset === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-sa-range={item.id}
                    onClick={() => {
                      setPreset(item.id)
                      setExportNotice(null)
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface text-on-surface-variant border-outline-variant hover:border-primary/40 hover:text-primary'
                    }`}
                  >
                    {t(item.key)}
                  </button>
                )
              })}
            </div>

            {preset === 'custom' ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span>{t('sa_custom_from')}</span>
                  <input
                    type="date"
                    data-sa-custom-from
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span>{t('sa_custom_to')}</span>
                  <input
                    type="date"
                    data-sa-custom-to
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {exportNotice ? (
        <div
          role="status"
          data-sa-export-status
          className="rounded-xl border border-primary/30 bg-primary-container/50 px-4 py-2.5 text-xs sm:text-sm text-on-primary-container flex items-center justify-between gap-3"
        >
          <span>{exportNotice.text}</span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      {/* Active SHG Context & Switcher */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('sa_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {bundle.hasDemoData ? (
              <span
                data-sa-demo-badge
                className="px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-bold uppercase tracking-wide border border-mustard/60"
              >
                {t('so_demo_badge')}
              </span>
            ) : null}

            {applications.length > 1 ? (
              <label className="flex items-center gap-2 text-xs text-on-surface-variant">
                <span className="font-medium">{t('so_switch_shg_label')}</span>
                <select
                  data-sa-shg-select
                  value={activeApp.applicationId}
                  onChange={(e) => handleSelectApp(e.target.value)}
                  className="rounded-lg border border-outline bg-surface px-3 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
                >
                  {applications.map((item) => (
                    <option key={item.applicationId} value={item.applicationId}>
                      {item.shgName} ({item.district})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
        </section>
      ) : null}

      {!activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4">
          <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <UserPlus className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-headline font-semibold text-2xl text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('sa_no_app_desc')}</p>
          </div>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-dim font-label text-label-md"
          >
            <span>{t('so_no_app_cta')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          {/* Honest Financial Rules Notice */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 flex items-start gap-2.5 text-xs text-on-surface-variant">
            <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-on-surface">{t('sa_honest_notice_title')}: </strong>
              <span>{t('sa_honest_notice_desc')}</span>
            </div>
          </div>

          {!bundle.hasData ? (
            <div
              data-sa-overall-empty
              className="bg-surface-container-low border border-dashed border-outline rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 max-w-2xl">
                <span className="w-10 h-10 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-title font-semibold text-base text-on-surface">
                    {t('sa_overall_empty_title')}
                  </p>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    {t('sa_overall_empty_desc')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/seller/products"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-medium text-on-surface hover:border-primary hover:text-primary"
                >
                  <Package className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('sa_goto_products')}</span>
                </Link>
                <Link
                  to="/seller/orders"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-dim text-xs font-medium"
                >
                  <span>{t('sa_goto_orders')}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : null}

          {loading ? (
            <div className="rounded-2xl border border-outline-variant bg-surface p-6 flex items-center justify-center gap-2 text-sm text-on-surface-variant">
              <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden="true" />
              <span>{isOr ? 'ବ୍ୟବସାୟ ବିଶ୍ଳେଷଣ ଲୋଡ୍ ହେଉଛି...' : 'Loading business analytics...'}</span>
            </div>
          ) : null}

          {/* SECTION 2 — 8 FINANCIAL KPI CARDS */}
          <SellerAnalyticsKpiGrid kpis={bundle.kpis} comparisons={bundle.comparisons} />

          {/* ANONYMIZED CUSTOMER SUMMARY (FROM SUPABASE RPC) */}
          {useBackend && bundle.customerAnalytics ? (
            <section
              data-sa-customer-analytics
              className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                    {isOr ? 'ମୋଟ ଗ୍ରାହକ (ଆନୋନିମାଇଜ୍ଡ)' : 'Unique Customers'}
                  </p>
                  <p className="font-headline font-bold text-2xl text-on-surface tabular-nums">
                    {bundle.customerAnalytics.uniqueCustomers ?? 0}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                  {isOr ? 'ପୁନରାବୃତ୍ତି ଗ୍ରାହକ' : 'Repeat Customers'}
                </p>
                <p className="font-headline font-bold text-2xl text-primary tabular-nums mt-0.5">
                  {bundle.customerAnalytics.repeatCustomers ?? 0}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                  {isOr ? 'ନୂଆ ଗ୍ରାହକ' : 'New Customers (In Period)'}
                </p>
                <p className="font-headline font-bold text-2xl text-on-surface tabular-nums mt-0.5">
                  {bundle.customerAnalytics.newCustomers ?? 0}
                </p>
              </div>
            </section>
          ) : null}

          {/* SECTION 3 — REVENUE, EXPENSES & PROFIT TREND */}
          <SellerAnalyticsTrendChart
            series={bundle.trendSeries}
            hasExpenseData={bundle.kpis.hasExpenseData}
          />

          {/* SECTIONS 4 & 5 — EXPENSE BREAKDOWN PREVIEW + SALES PERFORMANCE */}
          <SellerAnalyticsBreakdownSection
            expenseBreakdown={bundle.expenseBreakdown}
            salesPerformance={bundle.salesPerformance}
          />

          {/* SECTIONS 6 & 7 — TOP PRODUCTS TABLE + RULE-BASED BUSINESS HEALTH */}
          <SellerAnalyticsTopProductsAndHealth
            topProducts={bundle.topProducts}
            healthIndicators={bundle.healthIndicators}
          />
        </>
      )}
    </div>
  )
}
