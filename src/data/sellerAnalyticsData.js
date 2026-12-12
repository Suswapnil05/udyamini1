import {
  computeOrderItemsGross,
  getEligibleDeliveredOrders,
  PAYMENT_STATUS,
  readSellerCommissionConfig,
  readSellerPaymentRecords,
  summarizeSellerEarnings,
} from './sellerEarningsData'
import { ORDER_STATUS, readOrdersForApplication } from './sellerOrdersData'
import { LOW_STOCK_THRESHOLD, readAllSellerProducts } from './sellerProductsData'

export const SELLER_EXPENSES_STORAGE_KEY = 'udyamini_seller_expenses'

export const EXPENSE_CATEGORIES = [
  { id: 'raw_materials', labelKey: 'sa_exp_raw' },
  { id: 'packaging', labelKey: 'sa_exp_packaging' },
  { id: 'labour', labelKey: 'sa_exp_labour' },
  { id: 'transportation', labelKey: 'sa_exp_transport' },
  { id: 'marketing', labelKey: 'sa_exp_marketing' },
  { id: 'utilities', labelKey: 'sa_exp_utilities' },
  { id: 'other', labelKey: 'sa_exp_other' },
]

export const DATE_PRESETS = [
  { id: '7d', key: 'sa_range_7d' },
  { id: '30d', key: 'sa_range_30d' },
  { id: '90d', key: 'sa_range_90d' },
  { id: 'this_year', key: 'sa_range_year' },
  { id: 'all_time', key: 'sa_range_all' },
  { id: 'custom', key: 'sa_range_custom' },
]

/**
 * Reads only genuine recorded expenses strictly scoped to `applicationId`.
 * Returns empty array if no expense records have been saved yet.
 */
export function readSellerExpensesForApplication(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return []
  try {
    const raw = window.localStorage.getItem(SELLER_EXPENSES_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && item.applicationId === applicationId)
  } catch {
    return []
  }
}

/**
 * Computes active date bounds `[startMs, endMs]` and equivalent previous comparison
 * window `[prevStartMs, prevEndMs]` for any date preset or custom date inputs.
 */
export function resolveAnalyticsDateBounds(preset, customFrom = '', customTo = '', referenceMs = Date.now()) {
  const dayMs = 24 * 60 * 60 * 1000
  const endOfToday = new Date(referenceMs)
  endOfToday.setHours(23, 59, 59, 999)
  const refEnd = endOfToday.getTime()

  if (preset === 'all_time') {
    return {
      preset,
      startMs: null,
      endMs: null,
      prevStartMs: null,
      prevEndMs: null,
      granularity: 'month',
      hasComparisonWindow: false,
    }
  }

  if (preset === '7d' || preset === '30d' || preset === '90d') {
    const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90
    const startObj = new Date(refEnd - (days - 1) * dayMs)
    startObj.setHours(0, 0, 0, 0)
    const startMs = startObj.getTime()
    const duration = refEnd - startMs
    const prevEndMs = startMs - 1
    const prevStartMs = prevEndMs - duration
    return {
      preset,
      startMs,
      endMs: refEnd,
      prevStartMs,
      prevEndMs,
      granularity: days <= 31 ? 'day' : 'week',
      hasComparisonWindow: true,
    }
  }

  if (preset === 'this_year') {
    const nowD = new Date(referenceMs)
    const startObj = new Date(nowD.getFullYear(), 0, 1, 0, 0, 0, 0)
    const startMs = startObj.getTime()
    const duration = Math.max(dayMs, refEnd - startMs)
    const prevEndMs = startMs - 1
    const prevStartMs = prevEndMs - duration
    return {
      preset,
      startMs,
      endMs: refEnd,
      prevStartMs,
      prevEndMs,
      granularity: 'month',
      hasComparisonWindow: true,
    }
  }

  // Custom date range
  const startMs = customFrom ? new Date(`${customFrom}T00:00:00`).getTime() : null
  const endMs = customTo ? new Date(`${customTo}T23:59:59.999`).getTime() : null
  if (startMs !== null && endMs !== null && endMs >= startMs) {
    const duration = Math.max(dayMs, endMs - startMs)
    const prevEndMs = startMs - 1
    const prevStartMs = prevEndMs - duration
    const spanDays = duration / dayMs
    return {
      preset: 'custom',
      startMs,
      endMs,
      prevStartMs,
      prevEndMs,
      granularity: spanDays <= 35 ? 'day' : spanDays <= 120 ? 'week' : 'month',
      hasComparisonWindow: true,
    }
  }

  return {
    preset: 'custom',
    startMs: Number.isFinite(startMs) ? startMs : null,
    endMs: Number.isFinite(endMs) ? endMs : null,
    prevStartMs: null,
    prevEndMs: null,
    granularity: 'day',
    hasComparisonWindow: false,
  }
}

function isTimestampInRange(isoString, startMs, endMs) {
  if (startMs === null && endMs === null) return true
  if (!isoString) return false
  const t = new Date(isoString).getTime()
  if (Number.isNaN(t)) return false
  if (startMs !== null && t < startMs) return false
  if (endMs !== null && t > endMs) return false
  return true
}

/**
 * Computes percentage change strictly when previous baseline > 0 and both periods are numeric.
 */
function computeComparisonDelta(currentVal, prevVal, hasWindow) {
  if (!hasWindow) {
    return { deltaPercent: null, direction: 'none', status: 'no_window' }
  }
  if (currentVal === null || prevVal === null) {
    return { deltaPercent: null, direction: 'none', status: 'no_prior' }
  }
  if (prevVal === 0 && currentVal === 0) {
    return { deltaPercent: null, direction: 'none', status: 'no_prior' }
  }
  if (prevVal === 0) {
    return { deltaPercent: null, direction: 'none', status: 'no_prior' }
  }
  const rawPct = ((currentVal - prevVal) / Math.abs(prevVal)) * 100
  const rounded = Number(rawPct.toFixed(1))
  return {
    deltaPercent: rounded,
    direction: rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat',
    status: 'ok',
  }
}

function getBucketMeta(isoString, granularity, locale) {
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return null

  if (granularity === 'day') {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const label = d.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    const sortMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    return { key, label, sortMs }
  }

  if (granularity === 'week') {
    const startOfWeek = new Date(d)
    const day = startOfWeek.getDay()
    const diff = (day === 0 ? -6 : 1) - day
    startOfWeek.setDate(startOfWeek.getDate() + diff)
    startOfWeek.setHours(0, 0, 0, 0)
    const key = `${startOfWeek.getFullYear()}-W${String(startOfWeek.getMonth() + 1).padStart(2, '0')}-${String(startOfWeek.getDate()).padStart(2, '0')}`
    const label = startOfWeek.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    return { key, label, sortMs: startOfWeek.getTime() }
  }

  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const label = d.toLocaleDateString(locale, { month: 'short', year: '2-digit' })
  const sortMs = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  return { key, label, sortMs }
}

/**
 * Computes complete financial metrics, comparison deltas, trend series, 7-category expense
 * breakdown, sales performance, Top Products table, and rule-based Business Health indicators
 * strictly from active SHG local records. Never fabricates financial metrics or payments.
 */
export function buildSellerAnalyticsBundle({
  applicationId,
  preset = '30d',
  customFrom = '',
  customTo = '',
  language = 'en',
  sourceData = null,
}) {
  const bounds = resolveAnalyticsDateBounds(preset, customFrom, customTo)
  const locale = language === 'or' ? 'or-IN' : 'en-IN'

  if (!applicationId) {
    return {
      bounds,
      hasData: false,
      hasDemoData: false,
      lastUpdatedAt: null,
      kpis: {
        revenue: null,
        expenses: null,
        netProfit: null,
        profitMargin: null,
        totalOrders: 0,
        aov: null,
        pendingPayments: null,
        unitsSold: 0,
        hasRevenueData: false,
        hasExpenseData: false,
      },
      comparisons: {},
      trendSeries: [],
      expenseBreakdown: { hasExpenses: false, totalExpenses: 0, categories: [] },
      salesPerformance: {
        completedOrders: 0,
        processingOrders: 0,
        shippedOrders: 0,
        cancelledOrders: 0,
        exceptionOrders: 0,
        unitsSold: 0,
        aov: null,
        collectedPayments: 0,
        paidRecordsCount: 0,
      },
      topProducts: [],
      healthIndicators: [],
    }
  }

  const allOrders = Array.isArray(sourceData?.orders)
    ? sourceData.orders
    : readOrdersForApplication(applicationId)
  const allPayments = Array.isArray(sourceData?.payments)
    ? sourceData.payments
    : readSellerPaymentRecords(applicationId)
  const allExpenses = Array.isArray(sourceData?.expenses)
    ? sourceData.expenses
    : readSellerExpensesForApplication(applicationId)
  const catalogProducts = Array.isArray(sourceData?.catalogProducts)
    ? sourceData.catalogProducts
    : readAllSellerProducts().filter((p) => p.applicationId === applicationId)
  const commissionConfig =
    sourceData && 'commissionConfig' in sourceData
      ? sourceData.commissionConfig
      : readSellerCommissionConfig(applicationId)

  // Latest real activity timestamp across active SHG stores
  const timestamps = [
    ...allOrders.map((o) => o.updatedAt || o.orderDate),
    ...allPayments.map((p) => p.paymentDate),
    ...allExpenses.map((e) => e.expenseDate),
    ...catalogProducts.map((p) => p.updatedAt || p.createdAt),
  ]
    .filter(Boolean)
    .map((ts) => new Date(ts).getTime())
    .filter((ms) => Number.isFinite(ms))

  const lastUpdatedAt = timestamps.length > 0 ? new Date(Math.max(...timestamps)).toISOString() : null

  const rangeOrders = allOrders.filter((o) =>
    isTimestampInRange(o.orderDate, bounds.startMs, bounds.endMs)
  )
  const rangePayments = allPayments.filter((p) =>
    isTimestampInRange(p.paymentDate, bounds.startMs, bounds.endMs)
  )
  const rangeExpenses = allExpenses.filter((e) =>
    isTimestampInRange(e.expenseDate, bounds.startMs, bounds.endMs)
  )

  const prevOrders = bounds.hasComparisonWindow
    ? allOrders.filter((o) => isTimestampInRange(o.orderDate, bounds.prevStartMs, bounds.prevEndMs))
    : []
  const prevExpenses = bounds.hasComparisonWindow
    ? allExpenses.filter((e) => isTimestampInRange(e.expenseDate, bounds.prevStartMs, bounds.prevEndMs))
    : []

  // Revenue & Earnings calculations via existing eligibility rules (Delivered only, never Paid assumed)
  const earningsSummary = summarizeSellerEarnings(rangeOrders, rangePayments, commissionConfig)
  const deliveredOrders = getEligibleDeliveredOrders(rangeOrders)
  const prevDeliveredOrders = getEligibleDeliveredOrders(prevOrders)

  const unitsSold = deliveredOrders.reduce((sum, order) => {
    const items = Array.isArray(order.items) ? order.items : []
    return sum + items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)
  }, 0)

  const prevUnitsSold = prevDeliveredOrders.reduce((sum, order) => {
    const items = Array.isArray(order.items) ? order.items : []
    return sum + items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)
  }, 0)

  const hasOrdersInRange = rangeOrders.length > 0
  const hasDeliveredInRange = deliveredOrders.length > 0
  const hasExpenseData = rangeExpenses.length > 0

  const revenueVal = hasDeliveredInRange
    ? earningsSummary.grossSalesRevenue
    : hasOrdersInRange
      ? 0
      : null

  const prevRevenueVal =
    prevDeliveredOrders.length > 0
      ? prevDeliveredOrders.reduce((sum, o) => sum + computeOrderItemsGross(o), 0)
      : prevOrders.length > 0
        ? 0
        : null

  const totalExpensesVal = hasExpenseData
    ? rangeExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
    : null
  const prevExpensesVal =
    prevExpenses.length > 0
      ? prevExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
      : null

  // Strict Section 8 guard: NEVER calculate Net Profit or Margin without recorded expense data
  const commissionDeduction =
    commissionConfig && earningsSummary.totalCommission !== null
      ? earningsSummary.totalCommission
      : 0

  const netProfitVal =
    hasExpenseData && revenueVal !== null
      ? revenueVal - totalExpensesVal - commissionDeduction
      : null

  const prevCommissionDeduction =
    commissionConfig && prevRevenueVal !== null
      ? Math.round((prevRevenueVal * commissionConfig.ratePercent) / 100)
      : 0
  const prevNetProfitVal =
    prevExpensesVal !== null && prevRevenueVal !== null
      ? prevRevenueVal - prevExpensesVal - prevCommissionDeduction
      : null

  const profitMarginVal =
    netProfitVal !== null && revenueVal > 0
      ? Number(((netProfitVal / revenueVal) * 100).toFixed(1))
      : null

  const aovVal =
    deliveredOrders.length > 0
      ? Math.round(earningsSummary.grossSalesRevenue / deliveredOrders.length)
      : null
  const prevAovVal =
    prevDeliveredOrders.length > 0 && prevRevenueVal !== null
      ? Math.round(prevRevenueVal / prevDeliveredOrders.length)
      : null

  const pendingPaymentsVal =
    hasDeliveredInRange || rangePayments.length > 0 ? earningsSummary.pendingPayments : null

  const hasDemoData =
    rangeOrders.some((o) => o.isDemoData) ||
    rangePayments.some((p) => p.isDemoData) ||
    rangeExpenses.some((e) => e.isDemoData)

  // Trend series grouped by granularity (strictly actual buckets, no fabricated series)
  const buckets = new Map()
  const ensureBucket = (meta) => {
    if (!meta) return null
    if (!buckets.has(meta.key)) {
      buckets.set(meta.key, {
        key: meta.key,
        label: meta.label,
        sortMs: meta.sortMs,
        revenue: 0,
        expenses: hasExpenseData ? 0 : null,
        profit: null,
        deliveredOrders: 0,
      })
    }
    return buckets.get(meta.key)
  }

  deliveredOrders.forEach((order) => {
    const meta = getBucketMeta(order.orderDate, bounds.granularity, locale)
    const b = ensureBucket(meta)
    if (b) {
      b.revenue += computeOrderItemsGross(order)
      b.deliveredOrders += 1
    }
  })

  rangeExpenses.forEach((exp) => {
    const meta = getBucketMeta(exp.expenseDate, bounds.granularity, locale)
    const b = ensureBucket(meta)
    if (b) {
      b.expenses = (b.expenses || 0) + (Number(exp.amount) || 0)
    }
  })

  const trendSeries = Array.from(buckets.values())
    .sort((a, b) => a.sortMs - b.sortMs)
    .map((b) => ({
      ...b,
      profit: hasExpenseData ? b.revenue - (b.expenses || 0) : null,
    }))

  // Expense Breakdown across exact 7 categories
  const categoryTotals = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, 0]))
  rangeExpenses.forEach((exp) => {
    const cat = categoryTotals[exp.category] !== undefined ? exp.category : 'other'
    categoryTotals[cat] += Number(exp.amount) || 0
  })

  const expenseCategories = EXPENSE_CATEGORIES.map((c) => {
    const amount = categoryTotals[c.id] || 0
    const sharePercent =
      totalExpensesVal && totalExpensesVal > 0
        ? Number(((amount / totalExpensesVal) * 100).toFixed(1))
        : 0
    return { ...c, amount, sharePercent }
  })

  // Sales Performance Order Counts vs Paid Transactions
  const completedOrders = deliveredOrders.length
  const processingOrders = rangeOrders.filter(
    (o) => o.status === ORDER_STATUS.NEW || o.status === ORDER_STATUS.PROCESSING
  ).length
  const shippedOrders = rangeOrders.filter(
    (o) =>
      o.status === ORDER_STATUS.SHIPPED &&
      o.shipping?.shipmentStatus !== 'delivery_failed' &&
      o.shipping?.shipmentStatus !== 'returned_to_seller'
  ).length
  const exceptionOrders = rangeOrders.filter(
    (o) =>
      o.shipping?.shipmentStatus === 'delivery_failed' ||
      o.shipping?.shipmentStatus === 'returned_to_seller'
  ).length
  const cancelledOrders = rangeOrders.filter((o) => o.status === ORDER_STATUS.CANCELLED).length
  const paidRecordsCount = rangePayments.filter((p) => p.status === PAYMENT_STATUS.PAID).length

  // Top Products aggregated strictly from eligible Delivered orders in range + live catalog stock
  const productAgg = new Map()
  deliveredOrders.forEach((order) => {
    const items = Array.isArray(order.items) ? order.items : []
    items.forEach((item) => {
      const matchedCatalog = item.sellerProductId
        ? catalogProducts.find((p) => p.id === item.sellerProductId)
        : catalogProducts.find(
            (p) => (p.nameEn || '').toLowerCase() === (item.nameEn || '').toLowerCase()
          )
      const aggKey = matchedCatalog?.id || item.nameEn || 'unknown'
      const qty = Number(item.quantity) || 1
      const itemRev =
        item.subtotal !== undefined && item.subtotal !== null
          ? Number(item.subtotal) || 0
          : (Number(item.unitPrice) || 0) * qty

      if (!productAgg.has(aggKey)) {
        productAgg.set(aggKey, {
          id: aggKey,
          nameEn: matchedCatalog?.nameEn || item.nameEn || '—',
          nameOr: matchedCatalog?.nameOr || item.nameOr || '',
          unitsSold: 0,
          revenue: 0,
          currentStock: matchedCatalog ? Number(matchedCatalog.stockQuantity) : null,
          hasCatalogLink: Boolean(matchedCatalog),
          isDemoData: Boolean(order.isDemoData),
        })
      }
      const row = productAgg.get(aggKey)
      row.unitsSold += qty
      row.revenue += itemRev
    })
  })

  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
    .map((p, idx) => {
      let perfStatus = 'active'
      if (p.currentStock !== null && p.currentStock === 0) perfStatus = 'out_of_stock'
      else if (p.currentStock !== null && p.currentStock <= LOW_STOCK_THRESHOLD) perfStatus = 'low_stock'
      else if (idx === 0) perfStatus = 'top_seller'
      return { ...p, perfStatus }
    })

  // Rule-Based Business Health Summary (never AI claims)
  const lowOrOutStockCount = catalogProducts.filter(
    (p) => Number.isFinite(Number(p.stockQuantity)) && Number(p.stockQuantity) <= LOW_STOCK_THRESHOLD
  ).length

  const healthIndicators = [
    {
      id: 'revenue_status',
      labelKey: 'sa_health_rev',
      tone: hasDeliveredInRange ? 'good' : hasOrdersInRange ? 'warn' : 'muted',
      statusKey: hasDeliveredInRange
        ? 'sa_h_rev_active'
        : hasOrdersInRange
          ? 'sa_h_rev_pending_deliv'
          : 'sa_h_rev_none',
    },
    {
      id: 'profitability_status',
      labelKey: 'sa_health_profit',
      tone:
        netProfitVal === null
          ? 'muted'
          : netProfitVal > 0
            ? 'good'
            : netProfitVal < 0
              ? 'danger'
              : 'warn',
      statusKey:
        netProfitVal === null
          ? 'sa_h_profit_unavail'
          : netProfitVal > 0
            ? 'sa_h_profit_pos'
            : netProfitVal < 0
              ? 'sa_h_profit_neg'
              : 'sa_h_profit_break',
    },
    {
      id: 'expense_completeness',
      labelKey: 'sa_health_expense',
      tone: hasExpenseData ? 'good' : 'muted',
      statusKey: hasExpenseData ? 'sa_h_exp_recorded' : 'sa_h_exp_missing',
      countParam: rangeExpenses.length,
    },
    {
      id: 'payment_collection',
      labelKey: 'sa_health_payment',
      tone:
        earningsSummary.completedPayments > 0 && (pendingPaymentsVal || 0) === 0
          ? 'good'
          : hasDeliveredInRange && earningsSummary.completedPayments === 0
            ? 'warn'
            : 'muted',
      statusKey:
        earningsSummary.completedPayments > 0 && (pendingPaymentsVal || 0) === 0
          ? 'sa_h_pay_settled'
          : hasDeliveredInRange && earningsSummary.completedPayments === 0
            ? 'sa_h_pay_pending'
            : paidRecordsCount > 0
              ? 'sa_h_pay_partial'
              : 'sa_h_pay_none',
    },
    {
      id: 'inventory_status',
      labelKey: 'sa_health_inventory',
      tone:
        catalogProducts.length === 0
          ? 'muted'
          : lowOrOutStockCount > 0
            ? 'warn'
            : 'good',
      statusKey:
        catalogProducts.length === 0
          ? 'sa_h_inv_empty'
          : lowOrOutStockCount > 0
            ? 'sa_h_inv_low'
            : 'sa_h_inv_healthy',
      countParam: lowOrOutStockCount,
    },
  ]

  return {
    bounds,
    hasData: rangeOrders.length > 0 || rangeExpenses.length > 0 || catalogProducts.length > 0,
    hasDemoData,
    lastUpdatedAt,
    kpis: {
      revenue: revenueVal,
      expenses: totalExpensesVal,
      netProfit: netProfitVal,
      profitMargin: profitMarginVal,
      totalOrders: rangeOrders.length,
      aov: aovVal,
      pendingPayments: pendingPaymentsVal,
      unitsSold,
      hasRevenueData: hasDeliveredInRange,
      hasExpenseData,
    },
    comparisons: {
      revenue: computeComparisonDelta(revenueVal, prevRevenueVal, bounds.hasComparisonWindow),
      expenses: computeComparisonDelta(totalExpensesVal, prevExpensesVal, bounds.hasComparisonWindow),
      netProfit: computeComparisonDelta(netProfitVal, prevNetProfitVal, bounds.hasComparisonWindow),
      totalOrders: computeComparisonDelta(
        rangeOrders.length,
        prevOrders.length,
        bounds.hasComparisonWindow
      ),
      aov: computeComparisonDelta(aovVal, prevAovVal, bounds.hasComparisonWindow),
      unitsSold: computeComparisonDelta(unitsSold, prevUnitsSold, bounds.hasComparisonWindow),
    },
    trendSeries,
    expenseBreakdown: {
      hasExpenses: hasExpenseData,
      totalExpenses: totalExpensesVal || 0,
      categories: expenseCategories,
    },
    salesPerformance: {
      completedOrders,
      processingOrders,
      shippedOrders,
      cancelledOrders,
      exceptionOrders,
      unitsSold,
      aov: aovVal,
      collectedPayments: earningsSummary.completedPayments,
      paidRecordsCount,
    },
    topProducts,
    healthIndicators,
  }
}

/**
 * Generates an active-SHG prototype analytics summary CSV excluding personal customer PII.
 */
export function buildAnalyticsCsvExport(bundle, activeApp, rangeLabel) {
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const lines = [
    ['UDYAMINI PROTOTYPE BUSINESS ANALYTICS REPORT (NOT AN OFFICIAL TAX OR AUDIT DOCUMENT)'],
    ['SHG Name', activeApp?.shgName || 'N/A'],
    ['Application ID', activeApp?.applicationId || 'N/A'],
    ['District', activeApp?.district || 'N/A'],
    ['Selected Range', rangeLabel],
    ['Includes Demo Records', bundle.hasDemoData ? 'Yes' : 'No'],
    [],
    ['Metric', 'Value', 'Notes'],
    ['Total Revenue (Delivered Only)', bundle.kpis.revenue !== null ? bundle.kpis.revenue : 'Unavailable', 'INR gross from eligible Delivered orders'],
    ['Total Expenses', bundle.kpis.expenses !== null ? bundle.kpis.expenses : 'Unavailable', 'Recorded SHG expenses only'],
    ['Net Profit / Loss', bundle.kpis.netProfit !== null ? bundle.kpis.netProfit : 'Unavailable', 'Requires recorded expenses'],
    ['Profit Margin (%)', bundle.kpis.profitMargin !== null ? `${bundle.kpis.profitMargin}%` : 'Unavailable', 'Requires profit and revenue'],
    ['Total Orders', bundle.kpis.totalOrders, 'All order states in range'],
    ['Completed Orders (Delivered)', bundle.salesPerformance.completedOrders, 'Delivered does not imply paid'],
    ['Confirmed Paid Amount', bundle.salesPerformance.collectedPayments, `${bundle.salesPerformance.paidRecordsCount} Paid settlement records`],
    ['Pending Payments', bundle.kpis.pendingPayments !== null ? bundle.kpis.pendingPayments : 'Unavailable', 'Pending settlement'],
    ['Units Sold', bundle.kpis.unitsSold, 'From Delivered orders'],
    [],
    ['Top Products', 'Units Sold', 'Revenue (INR)', 'Current Stock'],
    ...bundle.topProducts.map((p) => [
      p.nameEn,
      p.unitsSold,
      p.revenue,
      p.currentStock !== null ? p.currentStock : 'N/A',
    ]),
  ]

  return lines.map((row) => row.map(esc).join(',')).join('\n')
}
