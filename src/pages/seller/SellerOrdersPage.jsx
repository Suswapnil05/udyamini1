import { useEffect, useMemo, useState } from 'react'
import { Building2, FlaskConical, Info, PackageOpen, SearchX, Trash2, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerOrdersStats } from '../../components/seller/orders/SellerOrdersStats'
import { SellerOrdersTable } from '../../components/seller/orders/SellerOrdersTable'
import { SellerOrdersToolbar } from '../../components/seller/orders/SellerOrdersToolbar'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import {
  clearDemoSellerOrdersForApplication,
  readOrdersForApplication,
  seedDemoSellerOrdersForApplication,
} from '../../data/sellerOrdersData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchSellerOrdersFromSupabase } from '../../services/sellerBackendService'
import { filterAndSortSellerOrders } from '../../utils/sellerOrderHelpers'

const ACTIVE_APP_SESSION_KEY = 'udyamini_active_seller_app'

function resolveInitialAppId(applications) {
  if (!Array.isArray(applications) || applications.length === 0) return ''
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY)
    if (saved && applications.some((app) => app.applicationId === saved)) {
      return saved
    }
  } catch {
    // Ignore storage read issues
  }
  return applications[0].applicationId
}

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sortBy: 'newest',
}

/**
 * Seller Order Management overview (/seller/orders) scoped strictly to the active SHG application.
 */
export function SellerOrdersPage() {
  const { t } = useLanguage()
  const { isAuthenticated, applications: dbApps, shgs: dbShgs } = useAuth()
  const applications = useMemo(() => {
    if (isSupabaseConfigured && isAuthenticated) {
      return (dbApps || []).map((a) => ({
        id: a.id,
        applicationId: a.application_code,
        shgId: dbShgs.find((s) => s.application_id === a.id)?.id || null,
        shgName: a.shg_name,
        district: a.district,
        status: a.status,
      }))
    }
    return readSavedShgApplications()
  }, [isAuthenticated, dbApps, dbShgs])

  const [selectedAppId, setSelectedAppId] = useState(() => resolveInitialAppId(applications))

  const activeApp = useMemo(() => {
    if (applications.length === 0) return null
    return applications.find((item) => item.applicationId === selectedAppId) || applications[0]
  }, [applications, selectedAppId])

  const activeAppId = activeApp?.applicationId || ''
  const activeShgId = activeApp?.shgId || dbShgs?.[0]?.id || null

  const [orders, setOrders] = useState(() =>
    isSupabaseConfigured && isAuthenticated ? [] : readOrdersForApplication(activeAppId)
  )
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [bannerMessage, setBannerMessage] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || !activeShgId) {
      return undefined
    }
    let active = true
    fetchSellerOrdersFromSupabase(activeShgId).then((list) => {
      if (active) setOrders(list)
    })
    return () => {
      active = false
    }
  }, [isAuthenticated, activeShgId])

  const handleSelectApp = (nextAppId) => {
    setSelectedAppId(nextAppId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextAppId)
    } catch {
      // Ignore storage write issues
    }
    setOrders(readOrdersForApplication(nextAppId))
    setFilters(DEFAULT_FILTERS)
    setBannerMessage('')
  }

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS)
  }

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.status !== 'all' || filters.dateFrom || filters.dateTo
  )

  const filteredOrders = useMemo(
    () => filterAndSortSellerOrders(orders, filters),
    [orders, filters]
  )

  const hasDemoOrders = orders.some((order) => order.isDemoData)

  const handleLoadDemoOrders = () => {
    if (!activeAppId) return
    seedDemoSellerOrdersForApplication(activeAppId)
    setOrders(readOrdersForApplication(activeAppId))
    setBannerMessage(t('so_demo_loaded_msg'))
  }

  const handleClearDemoOrders = () => {
    if (!activeAppId) return
    clearDemoSellerOrdersForApplication(activeAppId)
    setOrders(readOrdersForApplication(activeAppId))
    setBannerMessage(t('so_demo_cleared_msg'))
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('so_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('so_page_subtitle')}</p>
        </div>

        {activeApp ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {orders.length === 0 ? (
              <button
                type="button"
                onClick={handleLoadDemoOrders}
                data-so-load-demo
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-md cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
                <span>{t('so_load_demo_btn')}</span>
              </button>
            ) : hasDemoOrders ? (
              <button
                type="button"
                onClick={handleClearDemoOrders}
                data-so-clear-demo
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/30 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('so_clear_demo_btn')}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Active SHG Context & Multi-SHG Isolation Selector */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('so_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          {applications.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="so-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="so-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-so-shg-switcher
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
          data-so-no-app-notice
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-xl">
            <h2 className="font-title font-semibold text-lg text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('so_no_app_desc')}</p>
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

      {/* Prototype & Local Storage Notice */}
      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('so_proto_notice')}</span>
      </div>

      {bannerMessage ? (
        <div
          role="status"
          className="rounded-xl border border-primary/30 bg-primary-container px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-on-primary-container"
        >
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            className="text-xs font-semibold underline cursor-pointer"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      {/* 5 Summary Cards */}
      <SellerOrdersStats orders={orders} />

      {/* Search & Filters */}
      <SellerOrdersToolbar
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Empty States or Order Table */}
      {orders.length === 0 ? (
        <section
          data-so-empty-state
          className="bg-surface border border-dashed border-outline rounded-2xl p-section text-center flex flex-col items-center gap-3"
        >
          <span className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <PackageOpen className="w-7 h-7" aria-hidden="true" />
          </span>
          <h2 className="font-headline font-bold text-2xl text-on-surface">{t('so_empty_title')}</h2>
          <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
            {t('so_empty_desc')}
          </p>
          {activeApp ? (
            <button
              type="button"
              onClick={handleLoadDemoOrders}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
              <span>{t('so_load_demo_btn')}</span>
            </button>
          ) : null}
        </section>
      ) : filteredOrders.length === 0 ? (
        <section
          data-so-empty-search
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </span>
          <h2 className="font-title font-semibold text-lg text-on-surface">
            {t('so_no_match_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-md">{t('so_no_match_desc')}</p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-sm font-semibold cursor-pointer"
          >
            {t('so_clear_filters')}
          </button>
        </section>
      ) : (
        <SellerOrdersTable orders={filteredOrders} applicationId={activeAppId} />
      )}
    </div>
  )
}
