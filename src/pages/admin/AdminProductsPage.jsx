import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardClock,
  Database,
  Eye,
  EyeOff,
  Flag,
  Laptop,
  Package,
  Search,
} from 'lucide-react'
import { AdminProductsDirectoryTable } from '../../components/admin/products/AdminProductsDirectoryTable'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchLiveAdminProductsDirectory } from '../../services/adminLiveBackendService'
import {
  ADMIN_PRODUCT_CATEGORIES,
  fetchAdminProductsDirectory,
  getProductCategoryLabel,
  MODERATION_STATUS,
  PRODUCT_DATA_SOURCE,
  STOCK_STATUS,
} from '../../services/adminProductsService'
import { ODISHA_30_DISTRICTS } from '../../services/adminShgsService'

/**
 * Super Admin — All Products Directory & Moderation Oversight (/admin/products).
 * Strictly keeps Live Backend (Unavailable) as default, isolates Browser Prototype
 * seller catalogs per `applicationId`, and separates Publishing, Moderation, and Stock.
 */
export function AdminProductsPage() {
  const { language, t } = useLanguage()
  const [dataSource, setDataSource] = useState(PRODUCT_DATA_SOURCE.LIVE_BACKEND)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [pubFilter, setPubFilter] = useState('all')
  const [modFilter, setModFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [priceFilter, setPriceFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const { isSuperAdmin } = useAuth()
  const [renderedAtMs] = useState(() => Date.now())
  const [liveBundle, setLiveBundle] = useState(null)

  useEffect(() => {
    if (dataSource !== PRODUCT_DATA_SOURCE.LIVE_BACKEND || !isSupabaseConfigured || !isSuperAdmin) {
      return undefined
    }
    let active = true
    fetchLiveAdminProductsDirectory().then((res) => {
      if (active && res) setLiveBundle(res)
    })
    return () => {
      active = false
    }
  }, [dataSource, isSuperAdmin])

  const syncBundle = useMemo(
    () => fetchAdminProductsDirectory({ dataSource, referenceMs: renderedAtMs }),
    [dataSource, renderedAtMs]
  )
  const bundle =
    dataSource === PRODUCT_DATA_SOURCE.LIVE_BACKEND &&
    isSupabaseConfigured &&
    isSuperAdmin &&
    liveBundle
      ? liveBundle
      : syncBundle

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const cutoffDays =
      dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : dateFilter === '90d' ? 90 : null
    const cutoffMs = cutoffDays ? renderedAtMs - cutoffDays * 86400000 : null

    const matched = bundle.products.filter((prod) => {
      if (categoryFilter !== 'all' && prod.category !== categoryFilter) return false
      if (districtFilter !== 'all' && prod.district !== districtFilter) return false
      if (pubFilter !== 'all' && prod.publishingStatus !== pubFilter) return false
      if (modFilter !== 'all' && prod.moderationStatus !== modFilter) return false
      if (stockFilter !== 'all' && prod.stockStatus !== stockFilter) return false
      if (priceFilter === 'under_500' && prod.price >= 500) return false
      if (priceFilter === '500_1500' && (prod.price < 500 || prod.price > 1500)) return false
      if (priceFilter === 'above_1500' && prod.price <= 1500) return false
      if (cutoffMs && prod.createdAt) {
        const cMs = new Date(prod.createdAt).getTime()
        if (Number.isFinite(cMs) && cMs < cutoffMs) return false
      }
      if (!q) return true
      const catLabel = getProductCategoryLabel(prod.category, language).toLowerCase()
      return (
        prod.nameEn.toLowerCase().includes(q) ||
        String(prod.nameOr || '').toLowerCase().includes(q) ||
        prod.id.toLowerCase().includes(q) ||
        String(prod.sku || '').toLowerCase().includes(q) ||
        prod.shgName.toLowerCase().includes(q) ||
        String(prod.applicationId || '').toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        prod.district.toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      }
      if (sortBy === 'name') {
        return a.nameEn.localeCompare(b.nameEn)
      }
      if (sortBy === 'price_asc') return a.price - b.price
      if (sortBy === 'price_desc') return b.price - a.price
      if (sortBy === 'stock_asc') return a.stockQuantity - b.stockQuantity
      if (sortBy === 'stock_desc') return b.stockQuantity - a.stockQuantity
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    })
  }, [
    bundle.products,
    search,
    categoryFilter,
    districtFilter,
    pubFilter,
    modFilter,
    stockFilter,
    dateFilter,
    priceFilter,
    sortBy,
    language,
    renderedAtMs,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handleResetFilters = () => {
    setSearch('')
    setCategoryFilter('all')
    setDistrictFilter('all')
    setPubFilter('all')
    setModFilter('all')
    setStockFilter('all')
    setDateFilter('all')
    setPriceFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const unavail = t('sa_unavailable')
  const overviewCards = [
    { id: 'total', label: t('admp_sum_total'), value: bundle.summary.total, icon: Package, tone: 'bg-surface border-outline-variant' },
    { id: 'published', label: t('admp_sum_published'), value: bundle.summary.published, icon: CheckCircle2, tone: 'bg-primary-container/35 border-primary/25' },
    { id: 'unpublished', label: t('admp_sum_unpublished'), value: bundle.summary.unpublished, icon: EyeOff, tone: 'bg-surface-container-low border-outline-variant' },
    { id: 'pending', label: t('admp_sum_pending'), value: bundle.summary.pendingReview, icon: ClipboardClock, tone: 'bg-tertiary-container/45 border-mustard/60' },
    { id: 'oos', label: t('admp_sum_oos'), value: bundle.summary.outOfStock, icon: AlertTriangle, tone: 'bg-secondary-container/45 border-error/35' },
    { id: 'flagged', label: t('admp_sum_flagged'), value: bundle.summary.flagged, icon: Flag, tone: 'bg-secondary-container/35 border-mustard/70' },
  ]

  return (
    <div className="flex flex-col gap-gutter-lg" data-admp-directory-page>
      {/* Header & Data Source Switcher */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('adm_nav_products')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('admp_page_subtitle')}</p>
        </div>

        <div
          role="group"
          aria-label={t('admp_source_aria')}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-low p-1 text-xs"
        >
          <button
            type="button"
            data-admp-source-btn="live_backend"
            onClick={() => {
              setDataSource(PRODUCT_DATA_SOURCE.LIVE_BACKEND)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === PRODUCT_DATA_SOURCE.LIVE_BACKEND
                ? 'bg-surface text-on-surface shadow-sm border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t('adma_src_live_btn')}</span>
          </button>

          <button
            type="button"
            data-admp-source-btn="local_prototype"
            onClick={() => {
              setDataSource(PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE
                ? 'bg-surface-container text-primary shadow-sm border border-primary/35'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adma_src_local_btn')}</span>
          </button>

          <button
            type="button"
            data-admp-source-btn="illustrative_demo"
            onClick={() => {
              setDataSource(PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO)
              setPage(1)
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              dataSource === PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO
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
        data-admp-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`admp_banner_title_${dataSource}`)}: </strong>
        <span>{t(`admp_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 6 Overview KPI Cards */}
      <section
        aria-label={t('admp_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
      >
        {overviewCards.map((c) => {
          const Icon = c.icon
          const displayVal = c.value !== null && c.value !== undefined ? String(c.value) : unavail
          return (
            <article
              key={c.id}
              data-admp-sum={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-admp-sum-val={c.id}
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

      {/* Search & Multi-Filter Controls */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-3 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative lg:col-span-4 flex items-center">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-admp-search
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('admp_search_ph')}
              aria-label={t('admp_search_ph')}
              className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            data-admp-filter-category
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_cat_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('admp_filter_all_cats')}</option>
            {ADMIN_PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {language === 'or' && cat.labelOr ? cat.labelOr : cat.label}
              </option>
            ))}
          </select>

          <select
            data-admp-filter-district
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
            data-admp-filter-pub
            value={pubFilter}
            onChange={(e) => {
              setPubFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_pub_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('admp_filter_all_pub')}</option>
            <option value="published">{t('admp_pub_published')}</option>
            <option value="unpublished">{t('admp_pub_unpublished')}</option>
          </select>

          <select
            data-admp-filter-mod
            value={modFilter}
            onChange={(e) => {
              setModFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_mod_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('admp_filter_all_mod')}</option>
            <option value={MODERATION_STATUS.PENDING_REVIEW}>{t('admp_mod_pending_review')}</option>
            <option value={MODERATION_STATUS.APPROVED}>{t('admp_mod_approved')}</option>
            <option value={MODERATION_STATUS.FLAGGED}>{t('admp_mod_flagged')}</option>
            <option value={MODERATION_STATUS.CORRECTION_REQUESTED}>
              {t('admp_mod_correction_requested')}
            </option>
            <option value={MODERATION_STATUS.REJECTED}>{t('admp_mod_rejected')}</option>
            <option value={MODERATION_STATUS.REMOVED}>{t('admp_mod_removed')}</option>
            <option value={MODERATION_STATUS.NOT_RECORDED}>{t('admp_mod_not_recorded')}</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <select
            data-admp-filter-stock
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_stock_aria')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('admp_filter_all_stock')}</option>
            <option value={STOCK_STATUS.IN_STOCK}>{t('admp_stk_in_stock')}</option>
            <option value={STOCK_STATUS.LOW_STOCK}>{t('admp_stk_low_stock')}</option>
            <option value={STOCK_STATUS.OUT_OF_STOCK}>{t('admp_stk_out_of_stock')}</option>
          </select>

          <select
            data-admp-filter-price
            value={priceFilter}
            onChange={(e) => {
              setPriceFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_price_aria')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('admp_price_all')}</option>
            <option value="under_500">{t('admp_price_u500')}</option>
            <option value="500_1500">{t('admp_price_500_1500')}</option>
            <option value="above_1500">{t('admp_price_a1500')}</option>
          </select>

          <select
            data-admp-filter-date
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_date_aria')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">{t('adma_date_all')}</option>
            <option value="7d">{t('sa_range_7d')}</option>
            <option value="30d">{t('sa_range_30d')}</option>
            <option value="90d">{t('sa_range_90d')}</option>
          </select>

          <select
            data-admp-sort
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_sort_aria')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="newest">{t('adma_sort_newest')}</option>
            <option value="oldest">{t('adma_sort_oldest')}</option>
            <option value="name">{t('admp_sort_name')}</option>
            <option value="price_asc">{t('admp_sort_price_asc')}</option>
            <option value="price_desc">{t('admp_sort_price_desc')}</option>
            <option value="stock_asc">{t('admp_sort_stock_asc')}</option>
            <option value="stock_desc">{t('admp_sort_stock_desc')}</option>
          </select>
        </div>
      </section>

      {/* Product Directory Table */}
      <AdminProductsDirectoryTable
        status={bundle.status}
        dataSource={dataSource}
        rows={pagedProducts}
        totalFiltered={filteredProducts.length}
        page={safePage}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize)
          setPage(1)
        }}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => {
          setDataSource(PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO)
          setPage(1)
        }}
      />
    </div>
  )
}
