import {
  CheckCircle2,
  Database,
  Eye,
  FolderTree,
  Laptop,
  Layers,
  ListFilter,
  PackageX,
  Plus,
  Search,
  Sparkles,
  Tags,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminCategoriesTable } from '../../components/admin/categories/AdminCategoriesTable'
import { useAdminDemoCategories } from '../../hooks/useAdminDemoCategories'
import { useLanguage } from '../../hooks/useLanguage'
import {
  CATEGORY_DATA_SOURCE,
  CATEGORY_REVIEW_STATUS,
  CATEGORY_STATUS,
  fetchAdminCategoriesDirectory,
} from '../../services/adminCategoriesService'

/**
 * Super Admin — Marketplace Categories Directory & Hierarchy Management (/admin/categories).
 * Preserves canonical product category slugs, keeps Live Backend default (Unavailable),
 * isolates Browser Prototype vs Illustrative Demo, and avoids duplicate category definitions.
 */
export function AdminCategoriesPage() {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const demoCtx = useAdminDemoCategories()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : CATEGORY_DATA_SOURCE.LIVE_BACKEND
  )

  const [viewMode, setViewMode] = useState('table')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [levelFilter, setLevelFilter] = useState('all')
  const [sortBy, setSortBy] = useState('order_asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    setPage(1)
    const next = new URLSearchParams(searchParams)
    if (nextSource === CATEGORY_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminCategoriesDirectory({
        dataSource,
        demoCategories: demoCtx?.demoCategories,
        demoProductReassignments: demoCtx?.demoProductReassignments,
        referenceMs: renderedAtMs,
      }),
    [dataSource, demoCtx?.demoCategories, demoCtx?.demoProductReassignments, renderedAtMs]
  )

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase()

    const matched = bundle.categories.filter((cat) => {
      if (statusFilter === CATEGORY_STATUS.ACTIVE && cat.status !== CATEGORY_STATUS.ACTIVE) {
        return false
      }
      if (statusFilter === CATEGORY_STATUS.INACTIVE && cat.status !== CATEGORY_STATUS.INACTIVE) {
        return false
      }
      if (
        statusFilter === CATEGORY_REVIEW_STATUS.PENDING_REVIEW &&
        cat.reviewStatus !== CATEGORY_REVIEW_STATUS.PENDING_REVIEW
      ) {
        return false
      }
      if (levelFilter === 'root' && Boolean(cat.parentId)) return false
      if (levelFilter === 'child' && !cat.parentId) return false
      if (levelFilter === 'empty' && (cat.assignedProductCount || 0) > 0) return false

      if (!q) return true
      return (
        String(cat.nameEn || '').toLowerCase().includes(q) ||
        String(cat.nameOr || '').toLowerCase().includes(q) ||
        String(cat.id || '').toLowerCase().includes(q) ||
        String(cat.slug || '').toLowerCase().includes(q) ||
        String(cat.descriptionEn || '').toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'name_asc') return a.nameEn.localeCompare(b.nameEn)
      if (sortBy === 'products_desc') {
        return (b.assignedProductCount || 0) - (a.assignedProductCount || 0)
      }
      if (sortBy === 'products_asc') {
        return (a.assignedProductCount || 0) - (b.assignedProductCount || 0)
      }
      if (sortBy === 'updated_desc') {
        return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      }
      return (a.displayOrder || 999) - (b.displayOrder || 999)
    })
  }, [bundle.categories, search, statusFilter, levelFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedCategories = filteredCategories.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setLevelFilter('all')
    setSortBy('order_asc')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    levelFilter !== 'all' ||
    sortBy !== 'order_asc'

  const unavail = t('sa_unavailable')
  const s = bundle.summary

  const kpiCards = [
    {
      id: 'total',
      label: t('admc_kpi_total'),
      value: s.total,
      icon: Tags,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'active',
      label: t('admc_kpi_active'),
      value: s.active,
      icon: CheckCircle2,
      tone: 'bg-primary-container/40 border-primary/30',
    },
    {
      id: 'inactive',
      label: t('admc_kpi_inactive'),
      value: s.inactive,
      icon: XCircle,
      tone: 'bg-surface-container-low border-outline-variant',
    },
    {
      id: 'assigned',
      label: t('admc_kpi_assigned'),
      value: s.totalProductsAssigned,
      icon: Layers,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'without_products',
      label: t('admc_kpi_empty'),
      value: s.withoutProducts,
      icon: PackageX,
      tone: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'pending_review',
      label: t('admc_kpi_pending'),
      value: s.pendingReview,
      icon: Sparkles,
      tone: 'bg-secondary-container/35 border-secondary/30',
    },
  ]

  return (
    <div className="space-y-gutter-lg" data-admc-directory-page>
      {/* Header & Source Controls */}
      <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-on-surface">
            {t('adm_nav_categories')}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl">
            {t('admc_page_sub')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={t('adma_source_aria')}
            className="inline-flex flex-wrap items-center rounded-xl border border-outline-variant bg-surface p-1 gap-1 text-xs"
          >
            <button
              type="button"
              data-admc-source-btn="live_backend"
              onClick={() => handleSourceChange(CATEGORY_DATA_SOURCE.LIVE_BACKEND)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === CATEGORY_DATA_SOURCE.LIVE_BACKEND
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_live_btn')}</span>
            </button>

            <button
              type="button"
              data-admc-source-btn="local_prototype"
              onClick={() => handleSourceChange(CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_local_btn')}</span>
            </button>

            <button
              type="button"
              data-admc-source-btn="illustrative_demo"
              onClick={() => handleSourceChange(CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO
                  ? 'bg-tertiary-container text-on-tertiary-container shadow-sm border border-mustard/70'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_demo_btn')}</span>
            </button>
          </div>

          <Link
            to={`/admin/categories/new?source=${encodeURIComponent(dataSource)}`}
            data-admc-add-btn
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admc_add_btn')}</span>
          </Link>
        </div>
      </section>

      {/* Data-Source Notice Banner */}
      <div
        data-admc-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`admc_banner_title_${dataSource}`)}: </strong>
        <span>{t(`admc_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 6 Overview KPI Cards */}
      <section
        aria-label={t('admc_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
      >
        {kpiCards.map((c) => {
          const Icon = c.icon
          const displayVal = c.value !== null && c.value !== undefined ? String(c.value) : unavail
          return (
            <article
              key={c.id}
              data-admc-kpi={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-admc-kpi-val={c.id}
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

      {/* Search, Status & Hierarchy Filters, View Toggle */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-2.5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <div className="relative lg:col-span-4 flex items-center">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-admc-search
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('admc_search_ph')}
              aria-label={t('admc_search_ph')}
              className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            data-admc-filter-status
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admc_col_status')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admc_filter_all_st')}</option>
            <option value={CATEGORY_STATUS.ACTIVE}>{t('admc_st_active')}</option>
            <option value={CATEGORY_STATUS.INACTIVE}>{t('admc_st_inactive')}</option>
            <option value={CATEGORY_REVIEW_STATUS.PENDING_REVIEW}>
              {t('admc_st_pending_review')}
            </option>
          </select>

          <select
            data-admc-filter-level
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admc_filter_level_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admc_filter_all_levels')}</option>
            <option value="root">{t('admc_filter_root')}</option>
            <option value="child">{t('admc_filter_child')}</option>
            <option value="empty">{t('admc_filter_empty')}</option>
          </select>

          <select
            data-admc-sort
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value)
              setPage(1)
            }}
            aria-label={t('admc_sort_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="order_asc">{t('admc_sort_order')}</option>
            <option value="name_asc">{t('admc_sort_name')}</option>
            <option value="products_desc">{t('admc_sort_prod_desc')}</option>
            <option value="products_asc">{t('admc_sort_prod_asc')}</option>
            <option value="updated_desc">{t('admc_sort_updated')}</option>
          </select>

          <div
            role="group"
            aria-label={t('admc_view_mode_aria')}
            className="lg:col-span-2 inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5 text-[11px]"
          >
            <button
              type="button"
              data-admc-view-btn="table"
              onClick={() => setViewMode('table')}
              className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md font-medium cursor-pointer ${
                viewMode === 'table' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('admc_view_table')}</span>
            </button>
            <button
              type="button"
              data-admc-view-btn="tree"
              onClick={() => setViewMode('tree')}
              className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md font-medium cursor-pointer ${
                viewMode === 'tree' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <FolderTree className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('admc_view_tree')}</span>
            </button>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="flex justify-end">
            <button
              type="button"
              data-admc-clear-filters
              onClick={handleResetFilters}
              className="inline-flex items-center px-3 py-1 rounded-lg border border-outline-variant bg-surface-container-low text-[11px] font-semibold text-primary hover:border-primary cursor-pointer"
            >
              {t('adma_clear_filters')}
            </button>
          </div>
        ) : null}
      </section>

      {/* Categories Table or Expandable Hierarchy Tree */}
      <AdminCategoriesTable
        status={bundle.status}
        dataSource={dataSource}
        viewMode={viewMode}
        rows={pagedCategories}
        allCategories={bundle.categories}
        filteredCategories={filteredCategories}
        totalFiltered={filteredCategories.length}
        page={safePage}
        pageSize={pageSize}
        totalPages={totalPages}
        canMutate={bundle.canMutate}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n)
          setPage(1)
        }}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => handleSourceChange(CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO)}
        onToggleDemoStatus={(catId) => demoCtx?.toggleDemoCategoryStatus(catId)}
        onMoveDemoOrder={(catId, nextOrder) => demoCtx?.changeDemoDisplayOrder(catId, nextOrder)}
      />
    </div>
  )
}
