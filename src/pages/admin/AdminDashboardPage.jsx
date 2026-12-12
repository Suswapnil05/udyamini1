import { useMemo, useState } from 'react'
import {
  CalendarRange,
  Database,
  Download,
  Eye,
  Info,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { AdminActivityAndHealth } from '../../components/admin/dashboard/AdminActivityAndHealth'
import { AdminAnalyticsCharts } from '../../components/admin/dashboard/AdminAnalyticsCharts'
import { AdminKpiGrid } from '../../components/admin/dashboard/AdminKpiGrid'
import { AdminTopShgsTable } from '../../components/admin/dashboard/AdminTopShgsTable'
import { useLanguage } from '../../hooks/useLanguage'
import {
  ADMIN_DATA_SCOPE,
  ADMIN_DATE_PRESETS,
  buildAdminDashboardCsv,
  fetchAdminDashboardData,
} from '../../services/adminDashboardService'

/**
 * PHASE 1 — SUPER ADMIN DASHBOARD (/admin).
 * Preserves server-verified super_admin route guard via ProtectedAdminRoute,
 * keeps Marketplace Sales strictly separate from Actual Platform Revenue,
 * never aggregates single-browser seller localStorage into Odisha totals,
 * and visually separates unavailable live backend fields from Illustrative Preview mode.
 */
export function AdminDashboardPage() {
  const { language, t } = useLanguage()
  const [scope, setScope] = useState(ADMIN_DATA_SCOPE.UNAVAILABLE)
  const [preset, setPreset] = useState('30d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [renderedAtMs, setRenderedAtMs] = useState(() => Date.now())
  const [statusNotice, setStatusNotice] = useState(null)

  const currentDateLabel = useMemo(() => {
    return new Date(renderedAtMs).toLocaleDateString(language === 'or' ? 'or-IN' : 'en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }, [language, renderedAtMs])

  const bundle = useMemo(() => {
    void refreshTick
    return fetchAdminDashboardData({
      scope,
      preset,
      customFrom,
      customTo,
      language,
      referenceMs: renderedAtMs,
    })
  }, [scope, preset, customFrom, customTo, language, refreshTick, renderedAtMs])

  const handleRefresh = () => {
    setRenderedAtMs(Date.now())
    setRefreshTick((c) => c + 1)
    setStatusNotice(t('adm_refreshed_notice'))
  }

  const handleExportCsv = () => {
    const presetMeta = ADMIN_DATE_PRESETS.find((p) => p.id === preset)
    const rangeLabel =
      preset === 'custom' && (customFrom || customTo)
        ? `${customFrom || 'Start'} to ${customTo || 'Today'}`
        : presetMeta
          ? t(presetMeta.key)
          : preset

    const csv = buildAdminDashboardCsv(bundle, rangeLabel)
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `udyamini-super-admin-report-${bundle.scope}-${preset}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      // Ignore blocked browser download in headless tests
    }

    setStatusNotice(t('adm_export_success'))
  }

  return (
    <div className="flex flex-col gap-gutter-lg" data-admin-dashboard>
      {/* STEP 3 — DASHBOARD HEADER */}
      <section
        data-adm-header
        className="flex flex-col gap-gutter-md pb-gutter-md border-b border-outline-variant"
      >
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="space-y-1 max-w-2xl">
            <p className="font-label text-label-sm text-primary uppercase tracking-wider">
              {currentDateLabel}
            </p>
            <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
              {t('adm_welcome_title')}
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant">
              {t('adm_welcome_subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-adm-refresh-btn
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary font-label text-xs transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adm_refresh_btn')}</span>
            </button>

            <button
              type="button"
              data-adm-export-btn
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-95 font-label text-label-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t('adm_export_btn')}</span>
            </button>
          </div>
        </div>

        {/* Date Range Selector + Data Scope Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t('sa_range_aria')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <CalendarRange className="w-4 h-4 text-primary mr-0.5" aria-hidden="true" />
              {ADMIN_DATE_PRESETS.map((item) => {
                const isActive = preset === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-adm-range={item.id}
                    onClick={() => {
                      setPreset(item.id)
                      setStatusNotice(null)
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
                    data-adm-custom-from
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span>{t('sa_custom_to')}</span>
                  <input
                    type="date"
                    data-adm-custom-to
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>
            ) : null}
          </div>

          {/* Transparent Backend Scope Toggle (Default = Unavailable Live Backend) */}
          <div
            role="group"
            aria-label={t('adm_scope_aria')}
            className="inline-flex items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-low p-1 text-xs"
          >
            <button
              type="button"
              data-adm-scope-btn="unavailable"
              onClick={() => {
                setScope(ADMIN_DATA_SCOPE.UNAVAILABLE)
                setStatusNotice(null)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                scope === ADMIN_DATA_SCOPE.UNAVAILABLE
                  ? 'bg-surface text-on-surface shadow-sm border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('adm_scope_live_btn')}</span>
            </button>

            <button
              type="button"
              data-adm-scope-btn="illustrative_preview"
              onClick={() => {
                setScope(ADMIN_DATA_SCOPE.ILLUSTRATIVE_PREVIEW)
                setStatusNotice(null)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                scope === ADMIN_DATA_SCOPE.ILLUSTRATIVE_PREVIEW
                  ? 'bg-tertiary-container text-on-tertiary-container border border-mustard/60 shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adm_scope_demo_btn')}</span>
            </button>
          </div>
        </div>
      </section>

      {statusNotice ? (
        <div
          role="status"
          data-adm-status-banner
          className="rounded-xl border border-primary/30 bg-primary-container/50 px-4 py-2.5 text-xs text-on-primary-container flex items-center justify-between gap-3"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      {/* Data Integrity & Backend Scope Notice */}
      {bundle.isIllustrativeDemo ? (
        <div
          data-adm-demo-banner
          className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 flex items-start gap-2.5 text-xs text-on-tertiary-container"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-bold uppercase tracking-wide">{t('adm_demo_banner_title')}</p>
            <p>{t('adm_demo_banner_desc')}</p>
          </div>
        </div>
      ) : (
        <div
          data-adm-unavailable-banner
          className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 flex flex-wrap items-start justify-between gap-3 text-xs text-on-surface-variant"
        >
          <div className="flex items-start gap-2.5 max-w-3xl">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold text-on-surface">{t('adm_backend_unavail_title')}</p>
              <p>{t('adm_backend_unavail_desc')}</p>
              <p className="text-[11px] text-on-surface-variant">
                {t('adm_local_sandbox_note')
                  .replace('{shgs}', String(bundle.localFootprint.shgApps))
                  .replace('{products}', String(bundle.localFootprint.products))
                  .replace('{orders}', String(bundle.localFootprint.orders))
                  .replace('{tickets}', String(bundle.localFootprint.tickets))}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setScope(ADMIN_DATA_SCOPE.ILLUSTRATIVE_PREVIEW)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-mustard/70 bg-tertiary-container text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adm_try_preview_cta')}</span>
          </button>
        </div>
      )}

      {/* STEP 4 — EIGHT KPI CARDS */}
      <AdminKpiGrid
        kpis={bundle.kpis}
        comparisons={bundle.comparisons}
        isIllustrativeDemo={bundle.isIllustrativeDemo}
      />

      {/* Financial Accounting Separation Note */}
      <div className="bg-surface border border-outline-variant rounded-xl px-4 py-2.5 flex items-start gap-2.5 text-xs text-on-surface-variant">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-on-surface">{t('adm_fin_rule_title')}: </strong>
          <span>{t('adm_fin_rule_desc')}</span>
        </p>
      </div>

      {/* STEP 5 — FOUR ANALYTICS CHARTS */}
      <AdminAnalyticsCharts
        salesTrend={bundle.salesTrend}
        ordersBreakdown={bundle.ordersBreakdown}
        applicationBreakdown={bundle.applicationBreakdown}
        districtDistribution={bundle.districtDistribution}
        isIllustrativeDemo={bundle.isIllustrativeDemo}
      />

      {/* STEP 6 — TOP PERFORMING SHGS TABLE */}
      <AdminTopShgsTable
        rows={bundle.topShgs}
        isIllustrativeDemo={bundle.isIllustrativeDemo}
      />

      {/* STEPS 7 & 8 — RECENT PLATFORM ACTIVITY + PLATFORM HEALTH */}
      <AdminActivityAndHealth
        recentActivity={bundle.recentActivity}
        healthIndicators={bundle.healthIndicators}
        isIllustrativeDemo={bundle.isIllustrativeDemo}
      />
    </div>
  )
}
