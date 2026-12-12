import { PAYMENT_STATUS, SELLER_PAYMENTS_STORAGE_KEY } from '../data/sellerEarningsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchAdminOrdersDirectory, ORDER_DATA_SOURCE } from './adminOrdersService'
import {
  buildIllustrativeDemoFinanceLedger,
  FINANCE_DATA_SOURCE,
  REFUND_STATUS,
} from './adminRevenueService'

function buildDemoPaymentsAndRefunds(referenceMs = Date.now()) {
  const demo = buildIllustrativeDemoFinanceLedger(referenceMs)
  const refundsByOrder = new Map()
  demo.refunds.forEach((r) => {
    refundsByOrder.set(r.orderId, r)
  })

  const payments = demo.orders.map((ord) => {
    const matchedRef = refundsByOrder.get(ord.orderId) || null
    const rawTx = ord.paymentDetails?.transactionReference || ''
    // Never treat delivery status as payment status; only use genuine payment statuses
    const payStatus = ord.paymentStatus || PAYMENT_STATUS.PENDING
    const maskedCust = ord.customer?.fullName || `Customer (${ord.primaryDistrict || 'Odisha'})`
    const shgSummary = (ord.shgAllocations || []).map((a) => a.shgName).join(' | ') || ord.primaryShgName

    return {
      paymentId: rawTx || `PAY-ORD-${ord.orderId}`,
      transactionRef: rawTx,
      orderId: ord.orderId,
      customerRef: maskedCust,
      paymentMethod: ord.paymentMethod || '',
      amount: Number(ord.financials?.totalAmount) || 0,
      collectedAmount: Number(ord.financials?.actualPaymentCollected) || 0,
      paymentStatus: payStatus,
      paymentTimestamp: ord.paymentDetails?.paidAt || ord.orderDate || '',
      refundStatus: matchedRef ? matchedRef.status : null,
      refundAmount: matchedRef ? Number(matchedRef.amount) || 0 : 0,
      shgSummary,
      district: ord.primaryDistrict || 'Odisha',
      statusHistory: [
        {
          id: `ph-${ord.orderId}-1`,
          status: payStatus,
          timestamp: ord.paymentDetails?.paidAt || ord.orderDate,
          note: rawTx ? `Payment ref ${rawTx}` : 'Awaiting verified payment settlement',
        },
      ],
      refundDetails: matchedRef,
      isDemoData: true,
    }
  })

  // Also include 1 explicit Failed payment transaction for clear Failed filter demonstration
  const failedAt = new Date(referenceMs - 3 * 86400000).toISOString()
  payments.push({
    paymentId: 'DEMO-PG-FAIL-772',
    transactionRef: 'DEMO-PG-FAIL-772',
    orderId: 'ORD-ADM-2026-905',
    customerRef: 'Biswajit Mishra',
    paymentMethod: 'card',
    amount: 410,
    collectedAmount: 0,
    paymentStatus: PAYMENT_STATUS.FAILED,
    paymentTimestamp: failedAt,
    refundStatus: null,
    refundAmount: 0,
    shgSummary: 'Cuttack Silver & Spices SHG',
    district: 'Cuttack',
    statusHistory: [
      {
        id: 'ph-fail-1',
        status: PAYMENT_STATUS.FAILED,
        timestamp: failedAt,
        note: 'Gateway authorization timed out (demo record; no card data stored).',
      },
    ],
    refundDetails: null,
    isDemoData: true,
  })

  return { payments, refunds: demo.refunds }
}

function readLocalBrowserPayments() {
  const orderDir = fetchAdminOrdersDirectory({ dataSource: ORDER_DATA_SOURCE.LOCAL_PROTOTYPE })
  let rawPayRecords = []
  try {
    const raw =
      typeof window !== 'undefined' ? window.localStorage.getItem(SELLER_PAYMENTS_STORAGE_KEY) : ''
    const parsed = raw ? JSON.parse(raw) : []
    rawPayRecords = Array.isArray(parsed) ? parsed : []
  } catch {
    rawPayRecords = []
  }

  // Only surface records genuinely present in seller payments or local order receipts
  // without converting missing data into fake Pending/Failed transaction records.
  const payments = rawPayRecords.map((pr, idx) => ({
    paymentId: pr.id || `LOC-PAY-${idx + 1}`,
    transactionRef: pr.transactionRef || '',
    orderId: pr.orderId || '—',
    customerRef: pr.applicationId ? `SHG App ${pr.applicationId}` : '—',
    paymentMethod: pr.paymentMethod || '',
    amount: Number(pr.amount) || 0,
    collectedAmount: pr.status === PAYMENT_STATUS.PAID ? Number(pr.amount) || 0 : 0,
    paymentStatus: pr.status || '',
    paymentTimestamp: pr.paymentDate || '',
    refundStatus: null,
    refundAmount: 0,
    shgSummary: pr.applicationId || '—',
    district: 'Odisha',
    statusHistory: [],
    refundDetails: null,
    isDemoData: false,
  }))

  // Also append explicitly recorded order payment references when present without duplicating
  const existingPayOrders = new Set(payments.map((p) => p.orderId))
  orderDir.orders
    .filter((o) => o.paymentDetails?.transactionReference && !existingPayOrders.has(o.orderId))
    .forEach((o) => {
      payments.push({
        paymentId: o.paymentDetails.transactionReference,
        transactionRef: o.paymentDetails.transactionReference,
        orderId: o.orderId,
        customerRef: o.customer?.fullName || '—',
        paymentMethod: o.paymentMethod || '',
        amount: o.financials?.totalAmount || 0,
        collectedAmount: o.financials?.actualPaymentCollected || 0,
        paymentStatus: o.paymentStatus || '',
        paymentTimestamp: o.paymentDetails.paidAt || o.orderDate || '',
        refundStatus: null,
        refundAmount: 0,
        shgSummary: o.primaryShgName,
        district: o.primaryDistrict || 'Odisha',
        statusHistory: [],
        refundDetails: null,
        isDemoData: false,
      })
    })

  return { payments, refunds: [] }
}

function summarizePayments(payments, refunds) {
  const successful = payments.filter((p) => p.paymentStatus === PAYMENT_STATUS.PAID)
  const pending = payments.filter(
    (p) =>
      p.paymentStatus === PAYMENT_STATUS.PENDING || p.paymentStatus === PAYMENT_STATUS.PROCESSING
  )
  const failed = payments.filter((p) => p.paymentStatus === PAYMENT_STATUS.FAILED)
  const totalCollected = successful.reduce((s, p) => s + (Number(p.collectedAmount) || 0), 0)
  const totalRefundAmount = refunds
    .filter((r) => r.status === REFUND_STATUS.COMPLETED)
    .reduce((s, r) => s + (Number(r.amount) || 0), 0)

  return {
    totalRecords: payments.length,
    successfulCount: successful.length,
    pendingCount: pending.length,
    failedCount: failed.length,
    totalCollected,
    totalRefundAmount,
  }
}

export function fetchAdminPaymentsAndRefunds({
  dataSource = FINANCE_DATA_SOURCE.LIVE_BACKEND,
  demoRefundNotes = null,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const local = readLocalBrowserPayments()
    return {
      dataSource: FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      payments: local.payments,
      refunds: local.refunds,
      summary: summarizePayments(local.payments, local.refunds),
    }
  }

  if (dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const demo = buildDemoPaymentsAndRefunds(referenceMs)
    const refunds = demoRefundNotes
      ? demo.refunds.map((r) => {
          const note = demoRefundNotes[r.refundId]
          return note ? { ...r, adminInvestigationNote: note } : r
        })
      : demo.refunds

    return {
      dataSource: FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true,
      payments: demo.payments,
      refunds,
      summary: summarizePayments(demo.payments, refunds),
    }
  }

  return {
    dataSource: FINANCE_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    payments: [],
    refunds: [],
    summary: {
      totalRecords: null,
      successfulCount: null,
      pendingCount: null,
      failedCount: null,
      totalCollected: null,
      totalRefundAmount: null,
    },
  }
}

export async function fetchServerPayments() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Centralized Supabase payment backend is not configured.' }
  }
  return { ok: false, error: 'Supabase payment RPCs are not provisioned yet.' }
}

export async function fetchServerRefunds() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Centralized Supabase refund backend is not configured.' }
  }
  return { ok: false, error: 'Supabase refund RPCs are not provisioned yet.' }
}
