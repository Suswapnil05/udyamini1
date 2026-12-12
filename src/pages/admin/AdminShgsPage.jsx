import { useEffect, useMemo, useState } from 'react'
import {
  Ban,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardClock,
  Database,
  Eye,
  Laptop,
  Search,
  XCircle,
} from 'lucide-react'
import { AdminShgsDirectoryTable } from '../../components/admin/shgs/AdminShgsDirectoryTable'
import { AdminShgsDistrictSection } from '../../components/admin/shgs/AdminShgsDistrictSection'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchLiveAdminShgsDirectory } from '../../services/adminLiveBackendService'
import {
  fetchAdminShgsDirectory,
  ODISHA_30_DISTRICTS,
  SHG_ACCOUNT_STATUS,
  SHG_DATA_SOURCE,
} from '../../services/adminShgsService'

const PAGE_SIZE = 15

/**
 * Super Admin — All SHGs Directory & District Distribution (/admin/shgs).
 * Keeps Live Backend (Unavailable) as default, isolates Current Browser Prototype
 * (read-only), and renders clearly labelled Illustrative Demo records.
 */
export function AdminShgsPage() {
  const { t } = useLanguage()
  const [dataSource, setDataSource] = useState(SHG_DATA_SOURCE.LIVE_BACKEND)
  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [verifFilter, setVerifFilter] = useState('all')
  const [accountFilter, setAccountFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const { isSuperAdmin } = useAuth()
  const [renderedAtMs] = useState(() => Date.now())
  const [liveBundle, setLiveBundle] = useState(null)

  useEffect(() => {
    if (dataSource !== SHG_DATA_SOURCE.LIVE_BACKEND || !isSupabaseConfigured || !isSuperAdmin) {
      return undefined
    }
    let active = true
    fetchLiveAdminShgsDirectory().then((res) => {
      if (active && res) setLiveBundle(res)
    })
    return () => {
      active = false
    }
  }, [dataSource, isSuperAdmin])

  const syncBundle = useMemo(
    () => fetchAdminShgsDirectory({ dataSource, referenceMs: renderedAtMs }),
    [dataSource, renderedAtMs]
  )
  const bundle =
    dataSource === SHG_DATA_SOURCE.LIVE_BACKEND && isSupabaseConfigured && isSuperAdmin && liveBundle
      ? liveBundle
      : syncBundle

  const filteredShgs = useMemo(() => {
    const q = search.trim().toLowerCase()
    const cutoffDays =
      dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : dateFilter === '90d' ? 90 : null
    const cutoffMs = cutoffDays ? renderedAtMs - cutoffDays * 86400000 : null

    const matched = bundle.shgs.filter((shg) => {
      if (districtFilter !== 'all' && shg.district !== districtFilter) return false
      if (verifFilter !== 'all' && shg.verificationStatus !== verifFilter) return false
      if (accountFilter !== 'all' && shg.accountStatus !== accountFilter) return false
      if (cutoffMs && shg.registeredAt) {
        const regMs = new Date(shg.registeredAt).getTime()
        if (Number.isFinite(regMs) && regMs < cutoffMs) return false
      }
      if (!q) return true
      return (
        shg.shgName.toLowerCase().includes(q) ||
        shg.shgId.toLowerCase().includes(q) ||
        shg.applicationId.toLowerCase().includes(q) ||
        shg.district.toLowerCase().includes(q) ||
        shg.contactName.toLowerCase().includes(q) ||
        String(shg.mobile || '').toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.registeredAt || 0).getTime() - new Date(b.registeredAt || 0).getTime()
      }
      if (sortBy === 'name') {
        return a.shgName.localeCompare(b.shgName)
      }
      if (sortBy === 'district') {
        return a.district.localeCompare(b.district) || a.shgName.localeCompare(b.shgName)
      }
      if (sortBy === 'members') {
        return (Number(b.memberCount) || 0) - (Number(a.memberCount) || 0)
      }
      return new Date(b.registeredAt || 0).getTime() - new Date(a.registeredAt || 0).getTime()
    })
  }, [bundle.shgs, search, districtFilter, verifFilter, accountFilter, dateFilter, sortBy, renderedAtMs])

  const totalPages = Math.max(1, Math.ceil(filteredShgs.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedShgs = filteredShgs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleResetFilters = () => {
    setSearch('')
    setDistrictFilter('all')
    setVerifFilter('all')
    setAccountFilter('all')
    setDateFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const unavail = t('sa_unavailable')
  const overviewCards = [
    { id: 'total', label: t('adms_sum_total'), value: bundle.summary.total, icon: Building2, tone: 'bg-surface border-outline-variant' },
    { id: 'approved', label: t('adms_sum_approved'), value: bundle.summary.approved, icon: BadgeCheck, tone: 'bg-primary-container/35 border-primary/25' },
    { id: 'pending', label: t('adms_sum_pending_verif'), value: bundle.summary.pendingVerification, icon: ClipboardClock, tone: 'bg-tertiary-container/45 border-mustard/60' },
    { id: 'rejected', label: t('adms_sum_rejected'), value: bundle.summary.rejected, icon: XCircle, tone: 'bg-secondary-container/45 border-error/35' },
    { id: 'suspended', label: t('adms_sum_suspended'), value: bundle.summary.suspended, icon: Ban, tone: 'bg-secondary-container/35 border-error/30' },
    { id: 'active', label: t('adms_sum_active'), value: bundle.summary.active, icon: CheckCircle2, tone: 'bg-primary-container/45 border-primary/30' },
  ]

  return (
    <div className="flex flex-col gap-gutter-lg" data-adms-directory-page>
      {/* Header & Data Source Selector */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('adm_nav_all_shgs')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('adms_page_subtitle')}</p>
        </div>

        <div
          role="group"
          aria-label={t('adms_source_aria')}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-low p-1 text-xs"
        >
          <button
            type="button"
            data-adms-source-btn="live_backend"
            onClick={() => {
              setDataSource(SHG_DATA_SOURCE.LIVE_BACKEND)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === SHG_DATA_SOURCE.LIVE_BACKEND
                ? 'bg-surface text-on-surface shadow-sm border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t('adma_src_live_btn')}</span>
          </button>

          <button
            type="button"
            data-adms-source-btn="local_prototype"
            onClick={() => {
              setDataSource(SHG_DATA_SOURCE.LOCAL_PROTOTYPE)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === SHG_DATA_SOURCE.LOCAL_PROTOTYPE
                ? 'bg-surface-container text-primary shadow-sm border border-primary/35'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_local_btn')}</span>
          </button>

          <button
            type="button"
            data-adms-source-btn="illustrative_demo"
            onClick={() => {
              setDataSource(SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO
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
        data-adms-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`adms_banner_title_${dataSource}`)}: </strong>
        <span>{t(`adms_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 6 Overview Cards */}
      <section
        aria-label={t('adms_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
      >
        {overviewCards.map((c) => {
          const Icon = c.icon
          const displayVal = c.value !== null && c.value !== undefined ? String(c.value) : unavail
          return (
            <article
              key={c.id}
              data-adms-sum={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-adms-sum-val={c.id}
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

      {/* Search, Multi-Filter & Sort Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center shadow-sm">
        <div className="relative lg:col-span-4 flex items-center">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            data-adms-search
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder={t('adms_search_ph')}
            aria-label={t('adms_search_ph')}
            className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <select
          data-adms-filter-district
          value={districtFilter}
          onChange={(e) => {
            setDistrictFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adma_filter_district_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adms_all_30_dists')}</option>
          {ODISHA_30_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          data-adms-filter-verif
          value={verifFilter}
          onChange={(e) => {
            setVerifFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adms_filter_verif_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adms_filter_all_verif')}</option>
          <option value="approved">{t('adma_st_approved')}</option>
          <option value="pending">{t('adma_st_pending')}</option>
          <option value="under_review">{t('adma_st_under_review')}</option>
          <option value="correction_requested">{t('adma_st_correction_requested')}</option>
          <option value="rejected">{t('adma_st_rejected')}</option>
        </select>

        <select
          data-adms-filter-account
          value={accountFilter}
          onChange={(e) => {
            setAccountFilter(e.target.value)
            setPage(1)
          }}
          aria-label={t('adms_filter_acc_aria')}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
        >
          <option value="all">{t('adms_filter_all_acc')}</option>
          <option value={SHG_ACCOUNT_STATUS.ACTIVE}>{t('adms_acc_active')}</option>
          <option value={SHG_ACCOUNT_STATUS.SUSPENDED}>{t('adms_acc_suspended')}</option>
          <option value={SHG_ACCOUNT_STATUS.PENDING_ACTIVATION}>
            {t('adms_acc_pending_activation')}
          </option>
          <option value={SHG_ACCOUNT_STATUS.INACTIVE}>{t('adms_acc_inactive')}</option>
        </select>

        <div className="lg:col-span-2 flex items-center gap-2">
          <select
            data-adms-filter-date
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('adms_filter_date_aria')}
            className="w-1/2 rounded-lg border border-outline bg-surface px-2 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('adma_date_all')}</option>
            <option value="7d">{t('sa_range_7d')}</option>
            <option value="30d">{t('sa_range_30d')}</option>
            <option value="90d">{t('sa_range_90d')}</option>
          </select>

          <select
            data-adms-sort
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value)
              setPage(1)
            }}
            aria-label={t('adms_sort_aria')}
            className="w-1/2 rounded-lg border border-outline bg-surface px-2 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="newest">{t('adma_sort_newest')}</option>
            <option value="oldest">{t('adma_sort_oldest')}</option>
            <option value="name">{t('adma_sort_shg_name')}</option>
            <option value="district">{t('adms_sort_district')}</option>
            <option value="members">{t('adms_sort_members')}</option>
          </select>
        </div>
      </section>

      {/* SHG Directory Table */}
      <AdminShgsDirectoryTable
        status={bundle.status}
        dataSource={dataSource}
        rows={pagedShgs}
        totalFiltered={filteredShgs.length}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => {
          setDataSource(SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO)
          setPage(1)
        }}
      />

      {/* District-Wise 30-District SHG Breakdown */}
      <AdminShgsDistrictSection
        status={bundle.status}
        districtStats={bundle.districtStats}
        activeDistrict={districtFilter}
        isDemo={dataSource === SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO}
        onSelectDistrict={(nextDist) => {
          setDistrictFilter(nextDist)
          setPage(1)
        }}
      />
    </div>
  )
}
