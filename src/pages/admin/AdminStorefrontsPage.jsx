import {
  CheckCircle2,
  Clock,
  Database,
  Eye,
  EyeOff,
  Laptop,
  PackageCheck,
  PackageX,
  Search,
  Store,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminStorefrontsTable } from '../../components/admin/storefronts/AdminStorefrontsTable'
import { useAdminDemoStorefronts } from '../../hooks/useAdminDemoStorefronts'
import { useLanguage } from '../../hooks/useLanguage'
import { ODISHA_30_DISTRICTS } from '../../services/adminShgsService'
import {
  fetchAdminStorefrontsDirectory,
  STOREFRONT_DATA_SOURCE,
  STOREFRONT_VISIBILITY,
} from '../../services/adminStorefrontsService'

/**
 * Super Admin — SHG Storefronts Directory (/admin/storefronts).
 * Links 1:1 with canonical SHGs, isolates Live/Local/Demo sources, and surfaces
 * 6 KPIs, search, district/verification/visibility/product filters, sorting, and pagination.
 */
export function AdminStorefrontsPage() {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const demoCtx = useAdminDemoStorefronts()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : STOREFRONT_DATA_SOURCE.LIVE_BACKEND
  )

  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [verificationFilter, setVerificationFilter] = useState('all')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    setPage(1)
    const next = new URLSearchParams(searchParams)
    if (nextSource === STOREFRONT_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminStorefrontsDirectory({
        dataSource,
        demoOverrides: demoCtx?.demoOverrides,
        referenceMs: renderedAtMs,
      }),
    [dataSource, demoCtx?.demoOverrides, renderedAtMs]
  )

  const filteredStorefronts = useMemo(() => {
    const q = search.trim().toLowerCase()

    const matched = bundle.storefronts.filter((sf) => {
      if (districtFilter !== 'all' && sf.district !== districtFilter) return false
      if (verificationFilter !== 'all' && sf.verificationStatus !== verificationFilter) return false
      if (visibilityFilter !== 'all' && sf.visibilityStatus !== visibilityFilter) return false
      if (availabilityFilter === 'has_published' && (sf.publishedProductCount || 0) <= 0) {
        return false
      }
      if (availabilityFilter === 'no_published' && (sf.publishedProductCount || 0) > 0) {
        return false
      }

      if (!q) return true
      return (
        String(sf.shgName || '').toLowerCase().includes(q) ||
        String(sf.shgNameOr || '').toLowerCase().includes(q) ||
        String(sf.storefrontName || '').toLowerCase().includes(q) ||
        String(sf.storefrontNameOr || '').toLowerCase().includes(q) ||
        String(sf.applicationId || '').toLowerCase().includes(q) ||
        String(sf.shgId || '').toLowerCase().includes(q) ||
        String(sf.district || '').toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      }
      if (sortBy === 'name_asc') return a.storefrontName.localeCompare(b.storefrontName)
      if (sortBy === 'products_desc') {
        return (b.publishedProductCount || 0) - (a.publishedProductCount || 0)
      }
      if (sortBy === 'district_asc') return a.district.localeCompare(b.district)
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    })
  }, [
    bundle.storefronts,
    search,
    districtFilter,
    verificationFilter,
    visibilityFilter,
    availabilityFilter,
    sortBy,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredStorefronts.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedStorefronts = filteredStorefronts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  const handleResetFilters = () => {
    setSearch('')
    setDistrictFilter('all')
    setVerificationFilter('all')
    setVisibilityFilter('all')
    setAvailabilityFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    districtFilter !== 'all' ||
    verificationFilter !== 'all' ||
    visibilityFilter !== 'all' ||
    availabilityFilter !== 'all' ||
    sortBy !== 'newest'

  const unavail = t('sa_unavailable')
  const s = bundle.summary

  const kpiCards = [
    {
      id: 'total',
      label: t('admsf_kpi_total'),
      value: s.total,
      icon: Store,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'active',
      label: t('admsf_kpi_active'),
      value: s.active,
      icon: CheckCircle2,
      tone: 'bg-primary-container/40 border-primary/30',
    },
    {
      id: 'inactive',
      label: t('admsf_kpi_inactive'),
      value: s.inactive,
      icon: EyeOff,
      tone: 'bg-surface-container-low border-outline-variant',
    },
    {
      id: 'pending_review',
      label: t('admsf_kpi_pending'),
      value: s.pendingReview,
      icon: Clock,
      tone: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'without_published',
      label: t('admsf_kpi_no_prods'),
      value: s.withoutPublished,
      icon: PackageX,
      tone: 'bg-secondary-container/35 border-secondary/30',
    },
    {
      id: 'published_products',
      label: t('admsf_kpi_pub_prods'),
      value: s.totalPublishedProducts,
      icon: PackageCheck,
      tone: 'bg-surface border-outline-variant',
    },
  ]

  return (
    <div className="space-y-gutter-lg" data-admsf-directory-page>
      {/* Header & Data-Source Switcher */}
      <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-on-surface">
            {t('adm_nav_storefronts')}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl">
            {t('admsf_page_sub')}
          </p>
        </div>

        <div
          role="group"
          aria-label={t('adma_source_aria')}
          className="inline-flex flex-wrap items-center rounded-xl border border-outline-variant bg-surface p-1 gap-1 text-xs self-start xl:self-auto"
        >
          <button
            type="button"
            data-admsf-source-btn="live_backend"
            onClick={() => handleSourceChange(STOREFRONT_DATA_SOURCE.LIVE_BACKEND)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === STOREFRONT_DATA_SOURCE.LIVE_BACKEND
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_live_btn')}</span>
          </button>

          <button
            type="button"
            data-admsf-source-btn="local_prototype"
            onClick={() => handleSourceChange(STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_local_btn')}</span>
          </button>

          <button
            type="button"
            data-admsf-source-btn="illustrative_demo"
            onClick={() => handleSourceChange(STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO
                ? 'bg-tertiary-container text-on-tertiary-container shadow-sm border border-mustard/70'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_demo_btn')}</span>
          </button>
        </div>
      </section>

      {/* Source Notice Banner */}
      <div
        data-admsf-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`admsf_banner_title_${dataSource}`)}: </strong>
        <span>{t(`admsf_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 6 Overview KPI Cards */}
      <section
        aria-label={t('admsf_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
      >
        {kpiCards.map((c) => {
          const Icon = c.icon
          const displayVal = c.value !== null && c.value !== undefined ? String(c.value) : unavail
          return (
            <article
              key={c.id}
              data-admsf-kpi={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-admsf-kpi-val={c.id}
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

      {/* Search & Filter Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-2.5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative lg:col-span-4 flex items-center">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-admsf-search
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('admsf_search_ph')}
              aria-label={t('admsf_search_ph')}
              className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            data-admsf-filter-district
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('adma_filter_district_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('adms_all_30_dists')}</option>
            {ODISHA_30_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            data-admsf-filter-verif
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admsf_col_verification')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('adms_filter_all_verif')}</option>
            <option value="approved">{t('adma_st_approved')}</option>
            <option value="pending">{t('adma_st_pending')}</option>
            <option value="correction_requested">{t('adma_st_correction_requested')}</option>
            <option value="rejected">{t('adma_st_rejected')}</option>
          </select>

          <select
            data-admsf-filter-vis
            value={visibilityFilter}
            onChange={(e) => {
              setVisibilityFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admsf_col_visibility')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admsf_filter_all_vis')}</option>
            <option value={STOREFRONT_VISIBILITY.ACTIVE}>{t('admsf_vis_active')}</option>
            <option value={STOREFRONT_VISIBILITY.INACTIVE}>{t('admsf_vis_inactive')}</option>
            <option value={STOREFRONT_VISIBILITY.TEMPORARILY_HIDDEN}>
              {t('admsf_vis_temporarily_hidden')}
            </option>
            <option value={STOREFRONT_VISIBILITY.PENDING_REVIEW}>
              {t('admsf_vis_pending_review')}
            </option>
          </select>

          <select
            data-admsf-filter-avail
            value={availabilityFilter}
            onChange={(e) => {
              setAvailabilityFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admsf_filter_avail_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admsf_avail_all')}</option>
            <option value="has_published">{t('admsf_avail_with_pub')}</option>
            <option value="no_published">{t('admsf_avail_without_pub')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-on-surface-variant font-medium">{t('admsf_sort_label')}:</span>
            <select
              data-admsf-sort
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label={t('admsf_sort_label')}
              className="rounded-lg border border-outline bg-surface px-2.5 py-1.5 text-xs text-on-surface"
            >
              <option value="newest">{t('adma_sort_newest')}</option>
              <option value="oldest">{t('adma_sort_oldest')}</option>
              <option value="name_asc">{t('admc_sort_name')}</option>
              <option value="products_desc">{t('admc_sort_prod_desc')}</option>
              <option value="district_asc">{t('admsf_sort_district')}</option>
            </select>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              data-admsf-clear-filters
              onClick={handleResetFilters}
              className="inline-flex items-center px-3 py-1 rounded-lg border border-outline-variant bg-surface-container-low text-[11px] font-semibold text-primary hover:border-primary cursor-pointer"
            >
              {t('adma_clear_filters')}
            </button>
          ) : null}
        </div>
      </section>

      {/* Storefront Directory Table */}
      <AdminStorefrontsTable
        status={bundle.status}
        dataSource={dataSource}
        rows={pagedStorefronts}
        totalFiltered={filteredStorefronts.length}
        page={safePage}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n)
          setPage(1)
        }}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => handleSourceChange(STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO)}
      />
    </div>
  )
}
