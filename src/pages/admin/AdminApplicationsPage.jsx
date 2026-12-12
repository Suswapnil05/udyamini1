import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  FileWarning,
  Laptop,
  Search,
  XCircle,
} from 'lucide-react'
import { AdminApplicationsTable } from '../../components/admin/applications/AdminApplicationsTable'
import { ODISHA_ONBOARDING_DISTRICTS } from '../../data/sellerOnboardingData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchLiveAdminApplications } from '../../services/adminLiveBackendService'
import {
  APPLICATION_DATA_SOURCE,
  APPLICATION_STATUS,
  fetchAdminApplications,
} from '../../services/adminApplicationsService'

const PAGE_SIZE = 5

const STATUS_SORT_ORDER = {
  [APPLICATION_STATUS.PENDING]: 1,
  [APPLICATION_STATUS.UNDER_REVIEW]: 2,
  [APPLICATION_STATUS.CORRECTION_REQUESTED]: 3,
  [APPLICATION_STATUS.APPROVED]: 4,
  [APPLICATION_STATUS.REJECTED]: 5,
}

/**
 * Super Admin — SHG Applications & Verification List (/admin/applications).
 * Strictly separates Live Backend (Unavailable), Current Browser Prototype (Read-Only),
 * and Illustrative Demo records without merging localStorage into Odisha totals.
 */
export function AdminApplicationsPage() {
  const { t } = useLanguage()
  const [dataSource, setDataSource] = useState(APPLICATION_DATA_SOURCE.LIVE_BACKEND)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const { isSuperAdmin } = useAuth()
  const [renderedAtMs] = useState(() => Date.now())
  const [liveBundle, setLiveBundle] = useState(null)

  useEffect(() => {
    if (dataSource !== APPLICATION_DATA_SOURCE.LIVE_BACKEND || !isSupabaseConfigured || !isSuperAdmin) {
      return undefined
    }
    let active = true
    fetchLiveAdminApplications().then((res) => {
      if (active && res) setLiveBundle(res)
    })
    return () => {
      active = false
    }
  }, [dataSource, isSuperAdmin])

  const syncBundle = useMemo(
    () => fetchAdminApplications({ dataSource, referenceMs: renderedAtMs }),
    [dataSource, renderedAtMs]
  )
  const bundle =
    dataSource === APPLICATION_DATA_SOURCE.LIVE_BACKEND &&
    isSupabaseConfigured &&
    isSuperAdmin &&
    liveBundle
      ? liveBundle
      : syncBundle

  const districtOptions = useMemo(() => {
    const extra = bundle.applications.map((a) => a.district).filter(Boolean)
    return Array.from(new Set([...ODISHA_ONBOARDING_DISTRICTS, ...extra])).sort()
  }, [bundle.applications])

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase()
    const cutoffDays =
      dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : dateFilter === '90d' ? 90 : null
    const cutoffMs = cutoffDays ? renderedAtMs - cutoffDays * 86400000 : null

    const matched = bundle.applications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false
      if (districtFilter !== 'all' && app.district !== districtFilter) return false
      if (cutoffMs && app.submittedAt) {
        const subMs = new Date(app.submittedAt).getTime()
        if (Number.isFinite(subMs) && subMs < cutoffMs) return false
      }
      if (!q) return true
      return (
        app.applicationId.toLowerCase().includes(q) ||
        app.shgName.toLowerCase().includes(q) ||
        app.contactName.toLowerCase().includes(q) ||
        String(app.mobile || '').toLowerCase().includes(q) ||
        app.district.toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.submittedAt || 0).getTime() - new Date(b.submittedAt || 0).getTime()
      }
      if (sortBy === 'shg_name') {
        return a.shgName.localeCompare(b.shgName)
      }
      if (sortBy === 'status') {
        return (STATUS_SORT_ORDER[a.status] || 9) - (STATUS_SORT_ORDER[b.status] || 9)
      }
      return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
    })
  }, [bundle.applications, search, statusFilter, districtFilter, dateFilter, sortBy, renderedAtMs])

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedApps = filteredApps.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setDistrictFilter('all')
    setDateFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const unavail = t('sa_unavailable')
  const summaryCards = [
    { id: 'total', label: t('adma_sum_total'), value: bundle.summary.total, icon: ClipboardCheck, tone: 'bg-surface border-outline-variant' },
    { id: 'pending', label: t('adma_sum_pending'), value: bundle.summary.pending, icon: FileWarning, tone: 'bg-tertiary-container/45 border-mustard/60' },
    { id: 'approved', label: t('adma_sum_approved'), value: bundle.summary.approved, icon: CheckCircle2, tone: 'bg-primary-container/40 border-primary/30' },
    { id: 'rejected', label: t('adma_sum_rejected'), value: bundle.summary.rejected, icon: XCircle, tone: 'bg-secondary-container/45 border-error/35' },
    { id: 'correction', label: t('adma_sum_correction'), value: bundle.summary.correction_requested, icon: FileWarning, tone: 'bg-surface-container border-outline-variant' },
  ]

  return (
    <div className="flex flex-col gap-gutter-lg" data-adma-list-page>
      {/* Header & Data Source Selector */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('adm_nav_applications')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('adma_page_subtitle')}</p>
        </div>

        <div
          role="group"
          aria-label={t('adma_source_aria')}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-low p-1 text-xs"
        >
          <button
            type="button"
            data-adma-source-btn="live_backend"
            onClick={() => {
              setDataSource(APPLICATION_DATA_SOURCE.LIVE_BACKEND)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === APPLICATION_DATA_SOURCE.LIVE_BACKEND
                ? 'bg-surface text-on-surface shadow-sm border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t('adma_src_live_btn')}</span>
          </button>

          <button
            type="button"
            data-adma-source-btn="local_prototype"
            onClick={() => {
              setDataSource(APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE
                ? 'bg-surface-container text-primary shadow-sm border border-primary/35'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_local_btn')}</span>
          </button>

          <button
            type="button"
            data-adma-source-btn="illustrative_demo"
            onClick={() => {
              setDataSource(APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO
                ? 'bg-tertiary-container text-on-tertiary-container shadow-sm border border-mustard/70'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_demo_btn')}</span>
          </button>
        </div>
      </section>

      {/* Honest Data-Source Banner */}
      <div
        data-adma-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`adma_banner_title_${dataSource}`)}: </strong>
        <span>{t(`adma_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 5 Summary Cards */}
      <section
        aria-label={t('adma_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm"
      >
        {summaryCards.map((c) => {
          const Icon = c.icon
          const displayVal =
            c.value !== null && c.value !== undefined ? String(c.value) : unavail
          return (
            <article
              key={c.id}
              data-adma-sum={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">{c.label}</span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-adma-sum-val={c.id}
                className={`font-headline font-bold tabular-nums ${
                  c.value === null ? 'text-lg text-tertiary' : 'text-3xl text-on-surface'
                }`}
              >
                {displayVal}
              </p>
            </article>
          )
        })}
      </section>

      {/* Search, Filters & Sort Controls */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center shadow-sm">
        <div className="relative lg:col-span-4 flex items-center">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            data-adma-search
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={t('adma_search_ph')}
            aria-label={t('adma_search_ph')}
            className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <select
          data-adma-filter-status
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adma_filter_status_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adma_filter_all_status')}</option>
          <option value={APPLICATION_STATUS.PENDING}>{t('adma_st_pending')}</option>
          <option value={APPLICATION_STATUS.UNDER_REVIEW}>{t('adma_st_under_review')}</option>
          <option value={APPLICATION_STATUS.CORRECTION_REQUESTED}>
            {t('adma_st_correction_requested')}
          </option>
          <option value={APPLICATION_STATUS.APPROVED}>{t('adma_st_approved')}</option>
          <option value={APPLICATION_STATUS.REJECTED}>{t('adma_st_rejected')}</option>
        </select>

        <select
          data-adma-filter-district
          value={districtFilter}
          onChange={(e) => {
            setDistrictFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adma_filter_district_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adma_filter_all_dist')}</option>
          {districtOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          data-adma-filter-date
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adma_filter_date_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adma_date_all')}</option>
          <option value="7d">{t('sa_range_7d')}</option>
          <option value="30d">{t('sa_range_30d')}</option>
          <option value="90d">{t('sa_range_90d')}</option>
        </select>

        <select
          data-adma-sort
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value)
            setPage(1)
          }}
          aria-label={t('adma_sort_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="newest">{t('adma_sort_newest')}</option>
          <option value="oldest">{t('adma_sort_oldest')}</option>
          <option value="shg_name">{t('adma_sort_shg_name')}</option>
          <option value="status">{t('adma_sort_status')}</option>
        </select>
      </section>

      {/* Applications Table */}
      <AdminApplicationsTable
        status={bundle.status}
        dataSource={dataSource}
        rows={pagedApps}
        totalFiltered={filteredApps.length}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => {
          setDataSource(APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO)
          setPage(1)
        }}
      />
    </div>
  )
}
