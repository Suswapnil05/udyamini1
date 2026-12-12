import { ORDER_STATUS, readOrdersForApplication } from './sellerOrdersData'

export const SELLER_PAYMENTS_STORAGE_KEY = 'udyamini_seller_payments'
export const SELLER_COMMISSION_CONFIG_KEY = 'udyamini_seller_commission_config'

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  PAID: 'paid',
  FAILED: 'failed',
}

/**
 * Reads explicit platform commission configuration for an SHG application if configured.
 * Returns null when no real commission policy exists (renders "Not Configured").
 */
export function readSellerCommissionConfig(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return null
  try {
    const raw = window.localStorage.getItem(SELLER_COMMISSION_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null

    // Supports either a direct config with matching applicationId/global or map keyed by applicationId
    const entry = parsed[applicationId] || (parsed.applicationId === applicationId ? parsed : null)
    if (!entry || typeof entry.ratePercent !== 'number' || Number.isNaN(entry.ratePercent)) {
      return null
    }
    return {
      applicationId,
      ratePercent: Math.max(0, Math.min(100, entry.ratePercent)),
      policyLabel: entry.policyLabel || '',
    }
  } catch {
    return null
  }
}

/**
 * Reads legitimate seller payment / payout records strictly scoped to `applicationId`.
 * Never fabricates UTRs, transaction IDs, or bank references.
 */
export function readSellerPaymentRecords(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return []
  try {
    const raw = window.localStorage.getItem(SELLER_PAYMENTS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item.applicationId === applicationId)
  } catch {
    return []
  }
}

/**
 * Computes actual item-level gross sales revenue for a single order.
 */
export function computeOrderItemsGross(order) {
  if (!order) return 0
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items.reduce((sum, item) => {
      const lineTotal =
        item.subtotal !== undefined && item.subtotal !== null
          ? Number(item.subtotal)
          : (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1)
      return sum + (Number.isFinite(lineTotal) ? lineTotal : 0)
    }, 0)
  }
  return Number(order.subtotal) || 0
}

/**
 * Returns only eligible completed sales orders (status === 'delivered' or legacy 'completed').
 * Excludes Cancelled, New, Processing, and Shipped orders.
 */
export function getEligibleDeliveredOrders(orders) {
  if (!Array.isArray(orders)) return []
  return orders.filter(
    (order) =>
      (order.status === ORDER_STATUS.DELIVERED || order.status === 'completed') &&
      order.shipping?.shipmentStatus !== 'delivery_failed' &&
      order.shipping?.shipmentStatus !== 'returned_to_seller'
  )
}

/**
 * Resolves payment status & matched transaction record for an order strictly from
 * legitimate `sellerPayments`. Delivered orders with no paid confirmation remain Pending.
 */
export function resolveOrderPaymentStatus(order, sellerPayments) {
  const records = Array.isArray(sellerPayments)
    ? sellerPayments.filter((p) => p.orderId === order.orderId || p.orderId === order.id)
    : []

  if (records.length === 0) {
    return { status: PAYMENT_STATUS.PENDING, paymentRecord: null }
  }

  const paidRecord = records.find((r) => r.status === PAYMENT_STATUS.PAID)
  if (paidRecord) return { status: PAYMENT_STATUS.PAID, paymentRecord: paidRecord }

  const procRecord = records.find((r) => r.status === PAYMENT_STATUS.PROCESSING)
  if (procRecord) return { status: PAYMENT_STATUS.PROCESSING, paymentRecord: procRecord }

  const pendingRecord = records.find((r) => r.status === PAYMENT_STATUS.PENDING)
  if (pendingRecord) return { status: PAYMENT_STATUS.PENDING, paymentRecord: pendingRecord }

  const failedRecord = records.find((r) => r.status === PAYMENT_STATUS.FAILED)
  if (failedRecord) return { status: PAYMENT_STATUS.FAILED, paymentRecord: failedRecord }

  return { status: PAYMENT_STATUS.PENDING, paymentRecord: records[0] }
}

/**
 * Calculates order-wise gross revenue, commission, deductions, net earnings, and payment status
 * for a single Delivered order. Leaves commission & netEarnings null when unconfigured.
 */
export function calculateOrderEarningsRow(order, commissionConfig, sellerPayments) {
  const grossAmount = computeOrderItemsGross(order)
  const otherDeductions = Math.max(0, Number(order.discount) || 0) + Math.max(0, Number(order.otherDeduction) || 0)

  const hasCommissionConfig = Boolean(commissionConfig && typeof commissionConfig.ratePercent === 'number')
  const platformCommission = hasCommissionConfig
    ? Math.round((grossAmount * commissionConfig.ratePercent) / 100)
    : null

  const netEarnings =
    platformCommission !== null ? Math.max(0, grossAmount - platformCommission - otherDeductions) : null

  const { status: paymentStatus, paymentRecord } = resolveOrderPaymentStatus(order, sellerPayments)

  return {
    orderId: order.orderId,
    orderDate: order.orderDate,
    isDemoData: Boolean(order.isDemoData),
    items: Array.isArray(order.items) ? order.items : [],
    grossAmount,
    platformCommission,
    otherDeductions,
    netEarnings,
    paymentStatus,
    paymentRecord,
  }
}

/**
 * Aggregates full earnings overview metrics for an SHG application from Delivered orders
 * and legitimate payment records only.
 */
export function summarizeSellerEarnings(orders, sellerPayments, commissionConfig) {
  const deliveredOrders = getEligibleDeliveredOrders(orders)
  const rows = deliveredOrders.map((order) =>
    calculateOrderEarningsRow(order, commissionConfig, sellerPayments)
  )

  const grossSalesRevenue = rows.reduce((sum, r) => sum + r.grossAmount, 0)
  const totalCommission =
    commissionConfig && rows.length > 0
      ? rows.reduce((sum, r) => sum + (r.platformCommission || 0), 0)
      : commissionConfig && rows.length === 0
        ? 0
        : null
  const totalOtherDeductions = rows.reduce((sum, r) => sum + r.otherDeductions, 0)

  const netSellerEarnings =
    commissionConfig !== null
      ? rows.reduce((sum, r) => sum + (r.netEarnings || 0), 0)
      : rows.length === 0
        ? 0
        : null

  const paymentsList = Array.isArray(sellerPayments) ? sellerPayments : []
  const completedPayments = paymentsList
    .filter((p) => p.status === PAYMENT_STATUS.PAID)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  const explicitPendingPayments = paymentsList
    .filter((p) => p.status === PAYMENT_STATUS.PENDING || p.status === PAYMENT_STATUS.PROCESSING)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  // Unsettled Delivered orders with no payment record remain pending rather than Paid.
  const unsettledDeliveredAmount = rows
    .filter((r) => !r.paymentRecord && r.paymentStatus === PAYMENT_STATUS.PENDING)
    .reduce((sum, r) => sum + (r.netEarnings !== null ? r.netEarnings : Math.max(0, r.grossAmount - r.otherDeductions)), 0)

  const pendingPayments = explicitPendingPayments + unsettledDeliveredAmount

  return {
    eligibleOrderCount: rows.length,
    rows,
    grossSalesRevenue,
    totalCommission,
    totalOtherDeductions,
    netSellerEarnings,
    completedPayments,
    pendingPayments,
    hasCommissionConfigured: Boolean(commissionConfig),
    hasDemoRecords: rows.some((r) => r.isDemoData) || paymentsList.some((p) => p.isDemoData),
  }
}

/**
 * Convenience reader combining strict SHG-isolated orders, payments, and commission config.
 */
export function loadSellerEarningsBundle(applicationId) {
  if (!applicationId) {
    return {
      orders: [],
      payments: [],
      commissionConfig: null,
      summary: summarizeSellerEarnings([], [], null),
    }
  }
  const orders = readOrdersForApplication(applicationId)
  const payments = readSellerPaymentRecords(applicationId)
  const commissionConfig = readSellerCommissionConfig(applicationId)
  const summary = summarizeSellerEarnings(orders, payments, commissionConfig)

  return {
    orders,
    payments,
    commissionConfig,
    summary,
  }
}
