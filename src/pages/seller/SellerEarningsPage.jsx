import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Building2, Info, Loader2, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerEarningsOverview } from '../../components/seller/earnings/SellerEarningsOverview'
import { SellerEarningsStatementCard } from '../../components/seller/earnings/SellerEarningsStatementCard'
import { SellerOrderWiseEarningsTable } from '../../components/seller/earnings/SellerOrderWiseEarningsTable'
import { SellerPaymentHistorySection } from '../../components/seller/earnings/SellerPaymentHistorySection'
import { SellerRevenueAnalyticsSection } from '../../components/seller/earnings/SellerRevenueAnalyticsSection'
import { SellerExpensesPanel } from '../../components/seller/finance/SellerExpensesPanel'
import { readSellerExpensesForApplication } from '../../data/sellerAnalyticsData'
import { loadSellerEarningsBundle, summarizeSellerEarnings } from '../../data/sellerEarningsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchSellerFinanceBundleFromSupabase } from '../../services/sellerFinanceService'

const EMPTY_SUMMARY = summarizeSellerEarnings([], [], null)

/**
 * Seller Earnings, Settlements & Expenses module (/seller/earnings) strictly isolated per active SHG.
 * Never fabricates commission rates, historical figures, or payout confirmations.
 */
export function SellerEarningsPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const {
    useBackend,
    user,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [exportStatus, setExportStatus] = useState(null)
  const [backendBundle, setBackendBundle] = useState(null)
  const [loading, setLoading] = useState(Boolean(useBackend && activeShgId))
  const [localExpenses, setLocalExpenses] = useState(() =>
    !useBackend ? readSellerExpensesForApplication(activeAppId) : []
  )

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId) {
      queueMicrotask(() => {
        if (!ignore) {
          setBackendBundle(null)
          setLocalExpenses(readSellerExpensesForApplication(activeAppId))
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

    fetchSellerFinanceBundleFromSupabase(activeShgId)
      .then((res) => {
        if (!ignore) setBackendBundle(res)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId, activeAppId])

  const localBundle = useMemo(
    () => (!useBackend ? loadSellerEarningsBundle(activeAppId) : null),
    [useBackend, activeAppId]
  )

  const bundle = useMemo(() => {
    if (useBackend) {
      return (
        backendBundle || {
          summary: EMPTY_SUMMARY,
          commissionConfig: null,
          payments: [],
          expenses: [],
        }
      )
    }
    return localBundle
  }, [useBackend, backendBundle, localBundle])

  const activeExpenses = useBackend ? backendBundle?.expenses || [] : localExpenses

  const handleExpensesChange = (nextExpenses) => {
    if (useBackend) {
      setBackendBundle((prev) => (prev ? { ...prev, expenses: nextExpenses } : prev))
    } else {
      setLocalExpenses(nextExpenses)
    }
  }

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setExportStatus(null)
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('se_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('se_page_subtitle')}</p>
        </div>

        <Link
          to="/seller/orders"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-md shrink-0"
        >
          <span>{t('sd_qa_manage_orders')}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Active SHG Context / Switcher */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('se_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          {applications.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="se-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="se-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-se-shg-switcher
                className="min-h-[36px] px-3 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                {applications.map((app) => (
                  <option key={app.applicationId} value={app.applicationId}>
                    {app.shgName} ({app.applicationId})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          data-se-no-app-notice
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-xl">
            <h2 className="font-title font-semibold text-lg text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('se_no_app_desc')}</p>
          </div>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      )}

      {/* Prototype & Backend Calculation Rules Notice */}
      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {useBackend
            ? isOr
              ? 'ଏହି ଆୟ ଓ ସେଟେଲମେଣ୍ଟ୍ ତଥ୍ୟ ଆପଣଙ୍କ Supabase SHG ଅର୍ଡର୍, କମିଶନ୍ ନୀତି ଓ ରେକର୍ଡ୍ ଖର୍ଚ୍ଚ ଉପରେ ଆଧାରିତ।'
              : 'Live earnings, commission policies, settlements, and business expenses are loaded from Supabase for your verified SHG account. Unconfigured commission or settlements remain clearly separated.'
            : t('se_proto_notice')}
        </span>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-outline-variant bg-surface p-8 flex items-center justify-center gap-3 text-sm text-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden="true" />
          <span>{isOr ? 'ଆୟ ଓ ଖର୍ଚ୍ଚ ତଥ୍ୟ ଲୋଡ୍ ହେଉଛି...' : 'Loading earnings & expenses...'}</span>
        </div>
      ) : null}

      {exportStatus ? (
        <div
          role="status"
          data-se-export-status
          className="rounded-xl border border-primary/30 bg-primary-container px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-on-primary-container"
        >
          <span>
            {t('se_stmt_exported_msg')} {exportStatus.filename} ({exportStatus.rowCount}{' '}
            {t('se_ow_rows_count')})
          </span>
          <button
            type="button"
            onClick={() => setExportStatus(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      <SellerEarningsOverview summary={bundle.summary} commissionConfig={bundle.commissionConfig} />

      <SellerRevenueAnalyticsSection deliveredRows={bundle.summary.rows} />

      <SellerOrderWiseEarningsTable rows={bundle.summary.rows} />

      <SellerPaymentHistorySection payments={bundle.payments} />

      <SellerExpensesPanel
        expenses={activeExpenses}
        useBackend={useBackend}
        userId={user?.id || ''}
        shgId={activeShgId || ''}
        applicationId={activeAppId}
        onExpensesChange={handleExpensesChange}
      />

      <SellerEarningsStatementCard
        rows={bundle.summary.rows}
        activeApp={activeApp}
        commissionConfig={bundle.commissionConfig}
        onExported={(meta) => setExportStatus(meta)}
      />
    </div>
  )
}
