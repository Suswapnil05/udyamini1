import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  IndianRupee,
  Laptop,
  PackageCheck,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  Wallet,
  XCircle,
} from 'lucide-react'
import { AdminOrdersDirectoryTable } from '../../components/admin/orders/AdminOrdersDirectoryTable'
import { SHIPMENT_STATUS } from '../../data/sellerDeliveryData'
import { PAYMENT_STATUS } from '../../data/sellerEarningsData'
import { ORDER_STATUS } from '../../data/sellerOrdersData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchLiveAdminOrdersDirectory } from '../../services/adminLiveBackendService'
import {
  buildAdminOrdersCsv,
  fetchAdminOrdersDirectory,
  ORDER_DATA_SOURCE,
} from '../../services/adminOrdersService'
import { ODISHA_30_DISTRICTS } from '../../services/adminShgsService'
import { formatInr } from '../../utils/sellerEarningsHelpers'

/**
 * Super Admin — Platform Orders Directory & Financial Settlement Summary (/admin/orders).
 * Strictly keeps Live Backend (Unavailable) as default, separates Gross Order Value from
 * Collections, Refunds, Settlements, and Platform Revenue, and supports Multi-SHG splits.
 */
export function AdminOrdersPage() {
  const { t } = useLanguage()
  const [dataSource, setDataSource] = useState(ORDER_DATA_SOURCE.LIVE_BACKEND)
  const [search, setSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all')
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('all')
  const [shgFilter, setShgFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [payMethodFilter, setPayMethodFilter] = useState('all')
  const [amountFilter, setAmountFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [exportStatus, setExportStatus] = useState('')
  const { isSuperAdmin } = useAuth()
  const [renderedAtMs] = useState(() => Date.now())
  const [liveBundle, setLiveBundle] = useState(null)

  useEffect(() => {
    if (dataSource !== ORDER_DATA_SOURCE.LIVE_BACKEND || !isSupabaseConfigured || !isSuperAdmin) {
      return undefined
    }
    let active = true
    fetchLiveAdminOrdersDirectory().then((res) => {
      if (active && res) setLiveBundle(res)
    })
    return () => {
      active = false
    }
  }, [dataSource, isSuperAdmin])

  const syncBundle = useMemo(
    () => fetchAdminOrdersDirectory({ dataSource, referenceMs: renderedAtMs }),
    [dataSource, renderedAtMs]
  )
  const bundle =
    dataSource === ORDER_DATA_SOURCE.LIVE_BACKEND && isSupabaseConfigured && isSuperAdmin && liveBundle
      ? liveBundle
      : syncBundle

  const sellerOptions = useMemo(() => {
    const names = new Set()
    bundle.orders.forEach((o) => {
      o.shgAllocations.forEach((a) => {
        if (a.shgName && a.shgName !== '—') names.add(a.shgName)
      })
    })
    return Array.from(names).sort()
  }, [bundle.orders])

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    const cutoffDays =
      dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : dateFilter === '90d' ? 90 : null
    const cutoffMs = cutoffDays ? renderedAtMs - cutoffDays * 86400000 : null

    const matched = bundle.orders.filter((ord) => {
      if (orderStatusFilter !== 'all' && ord.orderStatus !== orderStatusFilter) return false
      if (paymentStatusFilter !== 'all' && ord.paymentStatus !== paymentStatusFilter) return false
      if (deliveryStatusFilter !== 'all' && ord.deliveryStatus !== deliveryStatusFilter) return false
      if (
        payMethodFilter !== 'all' &&
        (ord.paymentMethod || '').toLowerCase() !== payMethodFilter
      ) {
        return false
      }
      if (
        shgFilter !== 'all' &&
        !ord.shgAllocations.some((a) => a.shgName === shgFilter)
      ) {
        return false
      }
      if (
        districtFilter !== 'all' &&
        ord.primaryDistrict !== districtFilter &&
        !ord.shgAllocations.some((a) => a.district === districtFilter)
      ) {
        return false
      }
      const amt = ord.financials.totalAmount || 0
      if (amountFilter === 'under_500' && amt >= 500) return false
      if (amountFilter === '500_1500' && (amt < 500 || amt > 1500)) return false
      if (amountFilter === 'above_1500' && amt <= 1500) return false
      if (cutoffMs && ord.orderDate) {
        const oMs = new Date(ord.orderDate).getTime()
        if (Number.isFinite(oMs) && oMs < cutoffMs) return false
      }
      if (!q) return true
      return (
        ord.orderId.toLowerCase().includes(q) ||
        ord.customer.fullName.toLowerCase().includes(q) ||
        String(ord.customer.email || '').toLowerCase().includes(q) ||
        ord.items.some(
          (it) =>
            (it.nameEn || '').toLowerCase().includes(q) ||
            (it.nameOr || '').toLowerCase().includes(q)
        ) ||
        ord.shgAllocations.some(
          (a) =>
            a.shgName.toLowerCase().includes(q) ||
            String(a.applicationId || '').toLowerCase().includes(q) ||
            String(a.district || '').toLowerCase().includes(q) ||
            String(a.trackingId || '').toLowerCase().includes(q)
        ) ||
        String(ord.shipping.trackingId || '').toLowerCase().includes(q)
      )
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.orderDate || 0).getTime() - new Date(b.orderDate || 0).getTime()
      }
      if (sortBy === 'amount_desc') {
        return (b.financials.totalAmount || 0) - (a.financials.totalAmount || 0)
      }
      if (sortBy === 'amount_asc') {
        return (a.financials.totalAmount || 0) - (b.financials.totalAmount || 0)
      }
      if (sortBy === 'order_id') return a.orderId.localeCompare(b.orderId)
      if (sortBy === 'customer') return a.customer.fullName.localeCompare(b.customer.fullName)
      if (sortBy === 'status') return a.orderStatus.localeCompare(b.orderStatus)
      return new Date(b.orderDate || 0).getTime() - new Date(a.orderDate || 0).getTime()
    })
  }, [
    bundle.orders,
    search,
    orderStatusFilter,
    paymentStatusFilter,
    deliveryStatusFilter,
    shgFilter,
    districtFilter,
    dateFilter,
    payMethodFilter,
    amountFilter,
    sortBy,
    renderedAtMs,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedOrders = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handleResetFilters = () => {
    setSearch('')
    setOrderStatusFilter('all')
    setPaymentStatusFilter('all')
    setDeliveryStatusFilter('all')
    setShgFilter('all')
    setDistrictFilter('all')
    setDateFilter('all')
    setPayMethodFilter('all')
    setAmountFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    orderStatusFilter !== 'all' ||
    paymentStatusFilter !== 'all' ||
    deliveryStatusFilter !== 'all' ||
    shgFilter !== 'all' ||
    districtFilter !== 'all' ||
    dateFilter !== 'all' ||
    payMethodFilter !== 'all' ||
    amountFilter !== 'all' ||
    sortBy !== 'newest'

  const handleExportCsv = () => {
    if (bundle.status !== 'ok' || filteredOrders.length === 0) return
    const csv = buildAdminOrdersCsv(filteredOrders, dataSource, `${filteredOrders.length} rows`)
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `udyamini-admin-orders-${dataSource}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      // Ignore blocked browser download in headless environment
    }
    setExportStatus(t('admo_export_success').replace('{count}', String(filteredOrders.length)))
  }

  const unavail = t('sa_unavailable')
  const k = bundle.kpis
  const f = bundle.financialSummary

  const kpiCards = [
    { id: 'total', label: t('admo_kpi_total'), value: k.total, isCurr: false, icon: ShoppingBag, tone: 'bg-surface border-outline-variant' },
    { id: 'new', label: t('admo_kpi_new'), value: k.newCount, isCurr: false, icon: Sparkles, tone: 'bg-secondary-container/35 border-secondary/30' },
    { id: 'processing', label: t('admo_kpi_processing'), value: k.processingCount, isCurr: false, icon: PackageCheck, tone: 'bg-tertiary-container/45 border-mustard/60' },
    { id: 'shipped', label: t('admo_kpi_shipped'), value: k.shippedCount, isCurr: false, icon: Truck, tone: 'bg-surface-container border-primary/25' },
    { id: 'delivered', label: t('admo_kpi_delivered'), value: k.deliveredCount, isCurr: false, icon: CheckCircle2, tone: 'bg-primary-container/40 border-primary/30' },
    { id: 'cancelled', label: t('admo_kpi_cancelled'), value: k.cancelledCount, isCurr: false, icon: XCircle, tone: 'bg-secondary-container/45 border-error/35' },
    { id: 'paid_settle', label: t('admo_kpi_paid_settle'), value: k.actualPaidSettlements, isCurr: true, icon: Wallet, tone: 'bg-primary-container/35 border-primary/25' },
    { id: 'pend_settle', label: t('admo_kpi_pend_settle'), value: k.pendingSettlements, isCurr: true, icon: Clock, tone: 'bg-tertiary-container/45 border-mustard/60' },
  ]

  const finCards = [
    { id: 'gross', label: t('admo_fin_ov_gross'), val: f.grossOrderValue },
    { id: 'collected', label: t('admo_fin_ov_collected'), val: f.actualCollections },
    { id: 'refunds', label: t('admo_fin_ov_refunds'), val: f.refunds },
    { id: 'settled', label: t('admo_fin_ov_settled'), val: f.actualShgSettlements },
    { id: 'plat_rev', label: t('admo_fin_ov_plat_rev'), val: f.actualPlatformRevenue },
  ]

  const canExport = bundle.status === 'ok' && filteredOrders.length > 0

  return (
    <div className="flex flex-col gap-gutter-lg" data-admo-directory-page>
      {/* Header, CSV Export & Data Source Selector */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('adm_nav_orders')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('admo_page_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t('admo_source_aria')}
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-low p-1 text-xs"
          >
            <button
              type="button"
              data-admo-source-btn="live_backend"
              onClick={() => {
                setDataSource(ORDER_DATA_SOURCE.LIVE_BACKEND)
                setExportStatus('')
                setPage(1)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === ORDER_DATA_SOURCE.LIVE_BACKEND
                  ? 'bg-surface text-on-surface shadow-sm border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('adma_src_live_btn')}</span>
            </button>

            <button
              type="button"
              data-admo-source-btn="local_prototype"
              onClick={() => {
                setDataSource(ORDER_DATA_SOURCE.LOCAL_PROTOTYPE)
                setExportStatus('')
                setPage(1)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === ORDER_DATA_SOURCE.LOCAL_PROTOTYPE
                  ? 'bg-surface-container text-primary shadow-sm border border-primary/35'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_local_btn')}</span>
            </button>

            <button
              type="button"
              data-admo-source-btn="illustrative_demo"
              onClick={() => {
                setDataSource(ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO)
                setExportStatus('')
                setPage(1)
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                dataSource === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO
                  ? 'bg-tertiary-container text-on-tertiary-container shadow-sm border border-mustard/70'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_src_demo_btn')}</span>
            </button>
          </div>

          <button
            type="button"
            data-admo-export-btn
            disabled={!canExport}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admo_export_btn')}</span>
          </button>
        </div>
      </section>

      {exportStatus ? (
        <div
          role="status"
          data-admo-export-status
          className="rounded-xl border border-primary/30 bg-primary-container/50 px-4 py-2 text-xs text-on-primary-container flex items-center justify-between gap-3"
        >
          <span>{exportStatus}</span>
          <button
            type="button"
            onClick={() => setExportStatus('')}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      {/* Data-Source Notice Banner */}
      <div
        data-admo-source-banner={dataSource}
        className={`rounded-xl border px-4 py-2.5 text-xs ${
          dataSource === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO
            ? 'border-mustard/70 bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <strong className="text-on-surface">{t(`admo_banner_title_${dataSource}`)}: </strong>
        <span>{t(`admo_banner_desc_${dataSource}`)}</span>
      </div>

      {/* 8 Overview KPI Cards */}
      <section
        aria-label={t('admo_summary_aria')}
        className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm"
      >
        {kpiCards.map((c) => {
          const Icon = c.icon
          const displayVal =
            c.value !== null && c.value !== undefined
              ? c.isCurr
                ? formatInr(c.value)
                : String(c.value)
              : unavail
          return (
            <article
              key={c.id}
              data-admo-kpi={c.id}
              className={`rounded-2xl border p-gutter-md flex flex-col justify-between gap-2 ${c.tone}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-admo-kpi-val={c.id}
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

      {/* Section 7: Separate Financial Summary Strip */}
      <section
        data-admo-fin-summary
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-2.5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-base text-on-surface flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admo_fin_summary_title')}</span>
            {dataSource === ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO ? (
              <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <span className="text-[11px] text-on-surface-variant">{t('admo_fin_honest_note')}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {finCards.map((fc) => (
            <div
              key={fc.id}
              data-admo-fin-box={fc.id}
              className="rounded-xl border border-outline-variant bg-surface-container-low/60 px-3 py-2 space-y-0.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
                {fc.label}
              </p>
              <p
                data-admo-fin-val={fc.id}
                className={`font-headline font-bold tabular-nums ${
                  fc.val === null ? 'text-sm text-tertiary' : 'text-lg text-on-surface'
                }`}
              >
                {fc.val !== null ? formatInr(fc.val) : unavail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Search & 8 Filters Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-2.5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative lg:col-span-4 flex items-center">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-admo-search
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('admo_search_ph')}
              aria-label={t('admo_search_ph')}
              className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            data-admo-filter-order-status
            value={orderStatusFilter}
            onChange={(e) => {
              setOrderStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_col_order_st')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_order_st')}</option>
            <option value={ORDER_STATUS.NEW}>{t('so_status_new')}</option>
            <option value={ORDER_STATUS.PROCESSING}>{t('so_status_processing')}</option>
            <option value={ORDER_STATUS.SHIPPED}>{t('so_status_shipped')}</option>
            <option value={ORDER_STATUS.DELIVERED}>{t('so_status_delivered')}</option>
            <option value={ORDER_STATUS.CANCELLED}>{t('so_status_cancelled')}</option>
          </select>

          <select
            data-admo-filter-payment-status
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_col_payment')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_pay_st')}</option>
            <option value={PAYMENT_STATUS.PAID}>{t('admo_pay_paid')}</option>
            <option value={PAYMENT_STATUS.PENDING}>{t('admo_pay_pending')}</option>
            <option value={PAYMENT_STATUS.PROCESSING}>{t('admo_pay_processing')}</option>
            <option value={PAYMENT_STATUS.FAILED}>{t('admo_pay_failed')}</option>
          </select>

          <select
            data-admo-filter-delivery-status
            value={deliveryStatusFilter}
            onChange={(e) => {
              setDeliveryStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_col_deliv_st')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_deliv_st')}</option>
            <option value={SHIPMENT_STATUS.NEW_ORDER}>{t('admo_deliv_new_order')}</option>
            <option value={SHIPMENT_STATUS.PACKED}>{t('admo_deliv_packed')}</option>
            <option value={SHIPMENT_STATUS.DISPATCHED}>{t('admo_deliv_dispatched')}</option>
            <option value={SHIPMENT_STATUS.IN_TRANSIT}>{t('admo_deliv_in_transit')}</option>
            <option value={SHIPMENT_STATUS.DELIVERED}>{t('admo_deliv_delivered')}</option>
            <option value={SHIPMENT_STATUS.DELIVERY_FAILED}>
              {t('admo_deliv_delivery_failed')}
            </option>
            <option value="cancelled">{t('admo_deliv_cancelled')}</option>
          </select>

          <select
            data-admo-filter-district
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          <select
            data-admo-filter-shg
            value={shgFilter}
            onChange={(e) => {
              setShgFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_fld_shg')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_shgs')}</option>
            {sellerOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            data-admo-filter-method
            value={payMethodFilter}
            onChange={(e) => {
              setPayMethodFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_fld_pay_method')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_methods')}</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="cod">COD</option>
          </select>

          <select
            data-admo-filter-amount
            value={amountFilter}
            onChange={(e) => {
              setAmountFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('admp_filter_price_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('admo_all_amounts')}</option>
            <option value="under_500">{t('admp_price_u500')}</option>
            <option value="500_1500">{t('admp_price_500_1500')}</option>
            <option value="above_1500">{t('admp_price_a1500')}</option>
          </select>

          <select
            data-admo-filter-date
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value)
              setPage(1)
            }}
            aria-label={t('adma_filter_date_aria')}
            className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="all">{t('adma_date_all')}</option>
            <option value="7d">{t('sa_range_7d')}</option>
            <option value="30d">{t('sa_range_30d')}</option>
            <option value="90d">{t('sa_range_90d')}</option>
          </select>

          <select
            data-admo-sort
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value)
              setPage(1)
            }}
            aria-label={t('admo_sort_aria')}
            className="lg:col-span-3 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
          >
            <option value="newest">{t('adma_sort_newest')}</option>
            <option value="oldest">{t('adma_sort_oldest')}</option>
            <option value="amount_desc">{t('admo_sort_amt_desc')}</option>
            <option value="amount_asc">{t('admo_sort_amt_asc')}</option>
            <option value="order_id">{t('admo_sort_order_id')}</option>
            <option value="customer">{t('admo_sort_customer')}</option>
            <option value="status">{t('adma_sort_status')}</option>
          </select>
        </div>

        {hasActiveFilters ? (
          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              data-admo-clear-filters
              onClick={handleResetFilters}
              className="inline-flex items-center px-3 py-1 rounded-lg border border-outline-variant bg-surface-container-low text-[11px] font-semibold text-primary hover:border-primary cursor-pointer"
            >
              {t('adma_clear_filters')}
            </button>
          </div>
        ) : null}
      </section>

      {/* Orders Directory Table */}
      <AdminOrdersDirectoryTable
        status={bundle.status}
        dataSource={dataSource}
        rows={pagedOrders}
        totalFiltered={filteredOrders.length}
        page={safePage}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n)
          setPage(1)
        }}
        onClearFilters={handleResetFilters}
        onSwitchToDemo={() => {
          setDataSource(ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO)
          setExportStatus('')
          setPage(1)
        }}
      />
    </div>
  )
}
