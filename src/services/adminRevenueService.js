import { resolveAnalyticsDateBounds } from '../data/sellerAnalyticsData'
import {
  PAYMENT_STATUS,
  readSellerCommissionConfig,
  readSellerPaymentRecords,
  SELLER_PAYMENTS_STORAGE_KEY,
} from '../data/sellerEarningsData'
import { SHIPMENT_STATUS } from '../data/sellerDeliveryData'
import { ORDER_STATUS } from '../data/sellerOrdersData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchAdminOrdersDirectory, ORDER_DATA_SOURCE } from './adminOrdersService'

export const FINANCE_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const FINANCE_DATE_PRESETS = [
  { id: '7d', key: 'sa_range_7d' },
  { id: '30d', key: 'sa_range_30d' },
  { id: '90d', key: 'sa_range_90d' },
  { id: 'this_year', key: 'sa_range_year' },
  { id: 'previous_year', key: 'admfin_range_prev_year' },
  { id: 'all_time', key: 'sa_range_all' },
  { id: 'custom', key: 'sa_range_custom' },
]

export const REFUND_STATUS = {
  REQUESTED: 'requested',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
}

/**
 * Resolves active & comparison bounds including `previous_year`.
 */
export function resolveFinanceDateBounds(preset, customFrom = '', customTo = '', referenceMs = Date.now()) {
  if (preset === 'previous_year') {
    const ref = new Date(referenceMs)
    const prevYr = ref.getFullYear() - 1
    const startMs = new Date(prevYr, 0, 1, 0, 0, 0, 0).getTime()
    const endMs = new Date(prevYr, 11, 31, 23, 59, 59, 999).getTime()
    const twoAgoStart = new Date(prevYr - 1, 0, 1, 0, 0, 0, 0).getTime()
    const twoAgoEnd = new Date(prevYr - 1, 11, 31, 23, 59, 59, 999).getTime()
    return {
      preset,
      startMs,
      endMs,
      prevStartMs: twoAgoStart,
      prevEndMs: twoAgoEnd,
      granularity: 'month',
      hasComparisonWindow: true,
    }
  }
  return resolveAnalyticsDateBounds(preset, customFrom, customTo, referenceMs)
}

function inDateRange(isoStr, startMs, endMs) {
  if (!startMs && !endMs) return true
  if (!isoStr) return false
  const ms = new Date(isoStr).getTime()
  if (!Number.isFinite(ms)) return false
  if (startMs && ms < startMs) return false
  if (endMs && ms > endMs) return false
  return true
}

/**
 * Returns true strictly for eligible delivered orders:
 * Excludes Cancelled, New, Processing, Shipped, Delivery Failed, and Returned orders.
 */
export function isEligibleDeliveredOrder(ord) {
  if (!ord) return false
  const st = (ord.orderStatus || ord.status || '').toLowerCase()
  const dlv = (ord.deliveryStatus || ord.shipping?.shipmentStatus || '').toLowerCase()
  if (st !== ORDER_STATUS.DELIVERED && st !== 'completed') return false
  if (dlv === SHIPMENT_STATUS.DELIVERY_FAILED || dlv === SHIPMENT_STATUS.RETURNED_TO_SELLER) {
    return false
  }
  return true
}

/**
 * Builds the canonical shared Illustrative Demo financial dataset (Orders + Multi-SHG Splits
 * + Payment Transactions + Explicit SHG Settlements + Refund Records + Commission Fees).
 * Reconciles cleanly across Revenue, Settlements, Payments, Refunds, and Financial Reports.
 */
export function buildIllustrativeDemoFinanceLedger(referenceMs = Date.now()) {
  const daysAgo = (d, hrs = 0) => new Date(referenceMs - d * 86400000 - hrs * 3600000).toISOString()

  const baseDir = fetchAdminOrdersDirectory({
    dataSource: ORDER_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    referenceMs,
  })

  // Additional illustrative historical & multi-SHG delivered entries so 90d / this_year / previous_year
  // comparisons, multi-SHG splits, and all 4 refund states work meaningfully without gaps.
  const extraOrders = [
    {
      orderId: 'ORD-ADM-2026-910',
      orderDate: daysAgo(18),
      updatedAt: daysAgo(15),
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      primaryShgId: 'SHG-OD-001',
      primaryShgName: 'Subhadra Ikat Handloom Collective',
      primaryDistrict: 'Sambalpur',
      isMultiShg: true,
      items: [
        {
          productId: 'PRD-DEMO-101',
          nameEn: 'Sambalpuri Pasapalli Cotton Saree',
          category: 'handloom',
          quantity: 1,
          unitPrice: 3200,
          lineTotal: 3200,
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          shgDistrict: 'Sambalpur',
        },
        {
          productId: 'PRD-DEMO-105',
          nameEn: 'Caramelized Salted Chhena Poda 500g',
          category: 'sweets',
          quantity: 2,
          unitPrice: 360,
          lineTotal: 720,
          shgId: 'SHG-OD-005',
          applicationId: 'UDY-DEMO-2026-108',
          shgName: 'Ganjam Chhena & Sweets Collective',
          shgDistrict: 'Ganjam',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          district: 'Sambalpur',
          itemsSubtotal: 3200,
          commissionDeduction: 160,
          otherDeductions: 0,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          settlementStatus: PAYMENT_STATUS.PAID,
          settledAmount: 3040,
        },
        {
          shgId: 'SHG-OD-005',
          applicationId: 'UDY-DEMO-2026-108',
          shgName: 'Ganjam Chhena & Sweets Collective',
          district: 'Ganjam',
          itemsSubtotal: 720,
          commissionDeduction: 36,
          otherDeductions: 0,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          settlementStatus: PAYMENT_STATUS.PENDING,
          settledAmount: 0,
        },
      ],
      financials: {
        itemSubtotal: 3920,
        deliveryCharge: 90,
        discount: 0,
        couponDiscount: 0,
        totalAmount: 4010,
        actualPaymentCollected: 4010,
        refundAmount: 0,
        platformCommission: 196,
        actualPlatformRevenue: 196,
        shgSettlementAmount: 3040,
        pendingSettlementAmount: 684,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-910001',
        paidAt: daysAgo(18),
        settlementRecords: [
          {
            id: 'STL-DEMO-910A',
            shgId: 'SHG-OD-001',
            applicationId: 'UDY-DEMO-2026-102',
            shgName: 'Subhadra Ikat Handloom Collective',
            district: 'Sambalpur',
            amount: 3040,
            status: PAYMENT_STATUS.PAID,
            settledAt: daysAgo(14),
            method: 'NEFT',
          },
        ],
      },
      isDemoData: true,
    },
    {
      orderId: 'ORD-ADM-2026-911',
      orderDate: daysAgo(48),
      updatedAt: daysAgo(44),
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'card',
      paymentStatus: PAYMENT_STATUS.PAID,
      primaryShgId: 'SHG-OD-002',
      primaryShgName: 'Raghurajpur Pattachitra Sakhi',
      primaryDistrict: 'Puri',
      isMultiShg: false,
      items: [
        {
          productId: 'PRD-DEMO-102',
          nameEn: 'Palm-Leaf Dasavatar Pattachitra Scroll',
          category: 'pattachitra',
          quantity: 2,
          unitPrice: 1850,
          lineTotal: 3700,
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          shgDistrict: 'Puri',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-002',
          applicationId: 'UDY-DEMO-2026-105',
          shgName: 'Raghurajpur Pattachitra Sakhi',
          district: 'Puri',
          itemsSubtotal: 3700,
          commissionDeduction: 185,
          otherDeductions: 0,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          settlementStatus: PAYMENT_STATUS.PAID,
          settledAmount: 3515,
        },
      ],
      financials: {
        itemSubtotal: 3700,
        deliveryCharge: 0,
        discount: 0,
        couponDiscount: 0,
        totalAmount: 3700,
        actualPaymentCollected: 3700,
        refundAmount: 0,
        platformCommission: 185,
        actualPlatformRevenue: 185,
        shgSettlementAmount: 3515,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-CARD-911002',
        paidAt: daysAgo(48),
        settlementRecords: [
          {
            id: 'STL-DEMO-911',
            shgId: 'SHG-OD-002',
            applicationId: 'UDY-DEMO-2026-105',
            shgName: 'Raghurajpur Pattachitra Sakhi',
            district: 'Puri',
            amount: 3515,
            status: PAYMENT_STATUS.PAID,
            settledAt: daysAgo(42),
            method: 'IMPS',
          },
        ],
      },
      isDemoData: true,
    },
    {
      orderId: 'ORD-ADM-2026-912',
      orderDate: daysAgo(72),
      updatedAt: daysAgo(68),
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.RETURNED_TO_SELLER,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      primaryShgId: 'SHG-OD-004',
      primaryShgName: 'Chilika Coastal Pickle Makers',
      primaryDistrict: 'Khordha',
      isMultiShg: false,
      items: [
        {
          productId: 'PRD-DEMO-104',
          nameEn: 'Homemade Raw Mango Kasundi Jar',
          category: 'pickles',
          quantity: 2,
          unitPrice: 320,
          lineTotal: 640,
          shgId: 'SHG-OD-004',
          applicationId: 'UDY-DEMO-2026-103',
          shgName: 'Chilika Coastal Pickle Makers',
          shgDistrict: 'Khordha',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-004',
          applicationId: 'UDY-DEMO-2026-103',
          shgName: 'Chilika Coastal Pickle Makers',
          district: 'Khordha',
          itemsSubtotal: 640,
          commissionDeduction: 0,
          otherDeductions: 0,
          shipmentStatus: SHIPMENT_STATUS.RETURNED_TO_SELLER,
          settlementStatus: PAYMENT_STATUS.FAILED,
          settledAmount: 0,
        },
      ],
      financials: {
        itemSubtotal: 640,
        deliveryCharge: 40,
        discount: 0,
        couponDiscount: 0,
        totalAmount: 680,
        actualPaymentCollected: 680,
        refundAmount: 0,
        platformCommission: 0,
        actualPlatformRevenue: 0,
        shgSettlementAmount: 0,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-912003',
        paidAt: daysAgo(72),
        settlementRecords: [],
      },
      isDemoData: true,
    },
    {
      orderId: 'ORD-ADM-2025-801',
      orderDate: daysAgo(395),
      updatedAt: daysAgo(390),
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryStatus: SHIPMENT_STATUS.DELIVERED,
      paymentMethod: 'upi',
      paymentStatus: PAYMENT_STATUS.PAID,
      primaryShgId: 'SHG-OD-001',
      primaryShgName: 'Subhadra Ikat Handloom Collective',
      primaryDistrict: 'Sambalpur',
      isMultiShg: false,
      items: [
        {
          productId: 'PRD-DEMO-101',
          nameEn: 'Sambalpuri Pasapalli Cotton Saree',
          category: 'handloom',
          quantity: 1,
          unitPrice: 3200,
          lineTotal: 3200,
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          shgDistrict: 'Sambalpur',
        },
      ],
      shgAllocations: [
        {
          shgId: 'SHG-OD-001',
          applicationId: 'UDY-DEMO-2026-102',
          shgName: 'Subhadra Ikat Handloom Collective',
          district: 'Sambalpur',
          itemsSubtotal: 3200,
          commissionDeduction: 160,
          otherDeductions: 0,
          shipmentStatus: SHIPMENT_STATUS.DELIVERED,
          settlementStatus: PAYMENT_STATUS.PAID,
          settledAmount: 3040,
        },
      ],
      financials: {
        itemSubtotal: 3200,
        deliveryCharge: 0,
        discount: 0,
        couponDiscount: 0,
        totalAmount: 3200,
        actualPaymentCollected: 3200,
        refundAmount: 0,
        platformCommission: 160,
        actualPlatformRevenue: 160,
        shgSettlementAmount: 3040,
        pendingSettlementAmount: 0,
      },
      paymentDetails: {
        transactionReference: 'DEMO-UPI-2025801',
        paidAt: daysAgo(395),
        settlementRecords: [
          {
            id: 'STL-DEMO-2025-801',
            shgId: 'SHG-OD-001',
            applicationId: 'UDY-DEMO-2026-102',
            shgName: 'Subhadra Ikat Handloom Collective',
            district: 'Sambalpur',
            amount: 3040,
            status: PAYMENT_STATUS.PAID,
            settledAt: daysAgo(388),
            method: 'NEFT',
          },
        ],
      },
      isDemoData: true,
    },
  ]

  const orders = [...baseDir.orders, ...extraOrders]

  const refunds = [
    {
      refundId: 'REF-DEMO-906',
      orderId: 'ORD-ADM-2026-906',
      originalPaymentRef: 'DEMO-UPI-441002',
      shgId: 'SHG-OD-004',
      shgName: 'Chilika Coastal Pickle Makers',
      district: 'Khordha',
      amount: 370,
      status: REFUND_STATUS.COMPLETED,
      reason: 'Glass bottle cracked during courier transit.',
      requestedAt: daysAgo(10),
      completedAt: daysAgo(9),
      isDemoData: true,
    },
    {
      refundId: 'REF-DEMO-912',
      orderId: 'ORD-ADM-2026-912',
      originalPaymentRef: 'DEMO-UPI-912003',
      shgId: 'SHG-OD-004',
      shgName: 'Chilika Coastal Pickle Makers',
      district: 'Khordha',
      amount: 680,
      status: REFUND_STATUS.PROCESSING,
      reason: 'Customer returned unopened parcel within return window.',
      requestedAt: daysAgo(3),
      completedAt: null,
      isDemoData: true,
    },
    {
      refundId: 'REF-DEMO-905',
      orderId: 'ORD-ADM-2026-905',
      originalPaymentRef: 'DEMO-PG-330219',
      shgId: 'SHG-OD-006',
      shgName: 'Cuttack Silver & Spices SHG',
      district: 'Cuttack',
      amount: 410,
      status: REFUND_STATUS.REQUESTED,
      reason: 'Buyer requested pre-dispatch cancellation review.',
      requestedAt: daysAgo(2),
      completedAt: null,
      isDemoData: true,
    },
    {
      refundId: 'REF-DEMO-2025-88',
      orderId: 'ORD-ADM-2025-801',
      originalPaymentRef: 'DEMO-UPI-2025801',
      shgId: 'SHG-OD-001',
      shgName: 'Subhadra Ikat Handloom Collective',
      district: 'Sambalpur',
      amount: 150,
      status: REFUND_STATUS.FAILED,
      reason: 'Partial promo adjustment failed bank reversal retry.',
      requestedAt: daysAgo(385),
      completedAt: null,
      isDemoData: true,
    },
  ]

  return { orders, refunds }
}

function summarizeFinanceWindow(orders, refunds, hasConfiguredSettlementLedger = true) {
  const eligibleDelivered = orders.filter(isEligibleDeliveredOrder)
  const grossMarketplaceSales = eligibleDelivered.reduce(
    (s, o) => s + (Number(o.financials?.itemSubtotal) || 0),
    0
  )
  const actualPaymentCollections = orders.reduce(
    (s, o) => s + (Number(o.financials?.actualPaymentCollected) || 0),
    0
  )

  const hasExplicitPlatformRevenue = orders.some(
    (o) => o.financials?.actualPlatformRevenue !== null && o.financials?.actualPlatformRevenue !== undefined
  )
  const actualPlatformRevenue = hasExplicitPlatformRevenue
    ? orders.reduce((s, o) => s + (Number(o.financials?.actualPlatformRevenue) || 0), 0)
    : null

  const totalShgSettlements = orders.reduce(
    (s, o) => s + (Number(o.financials?.shgSettlementAmount) || 0),
    0
  )

  const pendingShgSettlements = hasConfiguredSettlementLedger
    ? orders.reduce((s, o) => s + (Number(o.financials?.pendingSettlementAmount) || 0), 0)
    : null

  const completedRefunds = (refunds || [])
    .filter((r) => r.status === REFUND_STATUS.COMPLETED)
    .reduce((s, r) => s + (Number(r.amount) || 0), 0)

  const netPlatformRevenueAfterRefunds =
    actualPlatformRevenue !== null ? actualPlatformRevenue - completedRefunds : null

  const unsettledEligibleShgEarnings = hasConfiguredSettlementLedger
    ? eligibleDelivered.reduce((s, o) => s + (Number(o.financials?.pendingSettlementAmount) || 0), 0)
    : null

  return {
    grossMarketplaceSales,
    actualPaymentCollections,
    actualPlatformRevenue,
    totalShgSettlements,
    pendingShgSettlements,
    totalRefunds: completedRefunds,
    netPlatformRevenueAfterRefunds,
    unsettledEligibleShgEarnings,
    // Operating expenses are not recorded -> Platform Profit must remain Unavailable
    platformProfit: null,
    eligibleOrdersCount: eligibleDelivered.length,
  }
}

function buildFinanceTrendBuckets(orders, refunds, granularity, language) {
  const locale = language === 'or' ? 'or-IN' : 'en-IN'
  const buckets = new Map()

  const touchBucket = (isoStr) => {
    const d = new Date(isoStr)
    if (Number.isNaN(d.getTime())) return null
    let key = ''
    let label = ''
    let sortKey = 0

    if (granularity === 'day') {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      key = `${y}-${m}-${day}`
      label = d.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
      sortKey = new Date(y, d.getMonth(), d.getDate()).getTime()
    } else if (granularity === 'week') {
      const startOfWeek = new Date(d)
      startOfWeek.setDate(d.getDate() - d.getDay())
      const y = startOfWeek.getFullYear()
      const m = String(startOfWeek.getMonth() + 1).padStart(2, '0')
      const day = String(startOfWeek.getDate()).padStart(2, '0')
      key = `W-${y}-${m}-${day}`
      label = startOfWeek.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
      sortKey = startOfWeek.getTime()
    } else {
      const y = d.getFullYear()
      const m = d.getMonth()
      key = `${y}-${String(m + 1).padStart(2, '0')}`
      label = d.toLocaleDateString(locale, { month: 'short', year: 'numeric' })
      sortKey = new Date(y, m, 1).getTime()
    }

    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        label,
        sortKey,
        marketplaceSales: 0,
        actualPlatformRevenue: 0,
        paymentCollections: 0,
        shgSettlements: 0,
        refunds: 0,
      })
    }
    return buckets.get(key)
  }

  orders.forEach((o) => {
    const b = touchBucket(o.orderDate)
    if (!b) return
    if (isEligibleDeliveredOrder(o)) {
      b.marketplaceSales += Number(o.financials?.itemSubtotal) || 0
    }
    b.actualPlatformRevenue += Number(o.financials?.actualPlatformRevenue) || 0
    b.paymentCollections += Number(o.financials?.actualPaymentCollected) || 0
    b.shgSettlements += Number(o.financials?.shgSettlementAmount) || 0
  })

  refunds.forEach((r) => {
    if (r.status !== REFUND_STATUS.COMPLETED) return
    const b = touchBucket(r.completedAt || r.requestedAt)
    if (!b) return
    b.refunds += Number(r.amount) || 0
  })

  return Array.from(buckets.values()).sort((a, b) => a.sortKey - b.sortKey)
}

function readLocalBrowserPrototypeFinance() {
  const dir = fetchAdminOrdersDirectory({ dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE })
  const apps = readResolvedSellerApplications()

  let allPayments = []
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SELLER_PAYMENTS_STORAGE_KEY) : ''
    const parsed = raw ? JSON.parse(raw) : []
    allPayments = Array.isArray(parsed) ? parsed : []
  } catch {
    allPayments = []
  }

  // Build strict per-application commission checks so missing policies never invent platform revenue
  const appIds = new Set(dir.orders.map((o) => o.primaryShgId).filter(Boolean))
  const hasAnyCommissionCfg = Array.from(appIds).some((id) => Boolean(readSellerCommissionConfig(id)))
  const hasSettlementLedger = allPayments.length > 0 || apps.some((a) => readSellerPaymentRecords(a.applicationId).length > 0)

  const ordersWithFeeFlags = dir.orders.map((o) => {
    const cfg = o.primaryShgId ? readSellerCommissionConfig(o.primaryShgId) : null
    const eligible = isEligibleDeliveredOrder(o)
    const fee =
      eligible && cfg && typeof cfg.ratePercent === 'number'
        ? Math.round(((o.financials?.itemSubtotal || 0) * cfg.ratePercent) / 100)
        : null
    return {
      ...o,
      financials: {
        ...o.financials,
        actualPlatformRevenue: fee,
      },
    }
  })

  return {
    orders: ordersWithFeeFlags,
    refunds: [],
    hasSettlementLedger,
    hasAnyCommissionCfg,
  }
}

/**
 * Fetches Finance Overview KPIs and Trend Series strictly separated by `dataSource`.
 * Live Backend fails closed with Unavailable metrics until centralized Supabase tables exist.
 */
export function fetchAdminRevenueOverview({
  dataSource = FINANCE_DATA_SOURCE.LIVE_BACKEND,
  preset = '30d',
  customFrom = '',
  customTo = '',
  language = 'en',
  referenceMs = Date.now(),
} = {}) {
  const bounds = resolveFinanceDateBounds(preset, customFrom, customTo, referenceMs)

  if (dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const local = readLocalBrowserPrototypeFinance()
    const filteredOrders = local.orders.filter((o) =>
      inDateRange(o.orderDate, bounds.startMs, bounds.endMs)
    )
    const summary = summarizeFinanceWindow(filteredOrders, [], local.hasSettlementLedger)
    const trend = buildFinanceTrendBuckets(filteredOrders, [], bounds.granularity, language)

    return {
      dataSource: FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      bounds,
      kpis: summary,
      trend,
      monthlyComparison: buildFinanceTrendBuckets(local.orders, [], 'month', language),
      ordersCountInWindow: filteredOrders.length,
    }
  }

  if (dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const demo = buildIllustrativeDemoFinanceLedger(referenceMs)
    const filteredOrders = demo.orders.filter((o) =>
      inDateRange(o.orderDate, bounds.startMs, bounds.endMs)
    )
    const filteredRefunds = demo.refunds.filter((r) =>
      inDateRange(r.requestedAt, bounds.startMs, bounds.endMs)
    )

    const summary = summarizeFinanceWindow(filteredOrders, filteredRefunds, true)
    const trend = buildFinanceTrendBuckets(
      filteredOrders,
      filteredRefunds,
      bounds.granularity,
      language
    )

    const prevSummary = bounds.hasComparisonWindow
      ? summarizeFinanceWindow(
          demo.orders.filter((o) => inDateRange(o.orderDate, bounds.prevStartMs, bounds.prevEndMs)),
          demo.refunds.filter((r) => inDateRange(r.requestedAt, bounds.prevStartMs, bounds.prevEndMs)),
          true
        )
      : null

    return {
      dataSource: FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      bounds,
      kpis: summary,
      prevKpis: prevSummary,
      trend,
      monthlyComparison: buildFinanceTrendBuckets(demo.orders, demo.refunds, 'month', language),
      ordersCountInWindow: filteredOrders.length,
    }
  }

  return {
    dataSource: FINANCE_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    bounds,
    kpis: {
      grossMarketplaceSales: null,
      actualPaymentCollections: null,
      actualPlatformRevenue: null,
      totalShgSettlements: null,
      pendingShgSettlements: null,
      totalRefunds: null,
      netPlatformRevenueAfterRefunds: null,
      unsettledEligibleShgEarnings: null,
      platformProfit: null,
    },
    prevKpis: null,
    trend: [],
    monthlyComparison: [],
    ordersCountInWindow: 0,
  }
}

export async function fetchServerRevenueAggregation() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase revenue backend and super_admin RPCs are not configured.',
    }
  }
  return { ok: false, error: 'Supabase revenue RPCs are not provisioned yet.' }
}
