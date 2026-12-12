import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchAdminCommissionsData } from './adminCommissionsService'
import { fetchAdminPaymentsAndRefunds } from './adminPaymentsService'
import {
  buildIllustrativeDemoFinanceLedger,
  FINANCE_DATA_SOURCE,
  isEligibleDeliveredOrder,
  resolveFinanceDateBounds,
} from './adminRevenueService'
import { fetchAdminSettlementsDirectory } from './adminSettlementsService'

export const REPORT_TYPES = [
  { id: 'marketplace_sales', labelKey: 'admfin_rep_sales' },
  { id: 'platform_revenue', labelKey: 'admfin_rep_revenue' },
  { id: 'payment_collection', labelKey: 'admfin_rep_collections' },
  { id: 'shg_settlement', labelKey: 'admfin_rep_settlements' },
  { id: 'commission', labelKey: 'admfin_rep_commissions' },
  { id: 'refund', labelKey: 'admfin_rep_refunds' },
  { id: 'district_sales', labelKey: 'admfin_rep_district' },
  { id: 'monthly_summary', labelKey: 'admfin_rep_monthly' },
]

function inBounds(isoStr, startMs, endMs) {
  if (!startMs && !endMs) return true
  if (!isoStr) return false
  const ms = new Date(isoStr).getTime()
  if (!Number.isFinite(ms)) return false
  if (startMs && ms < startMs) return false
  if (endMs && ms > endMs) return false
  return true
}

/**
 * Generates clean non-PII financial report rows for the selected reportType & filters.
 * Live Backend returns Unavailable rather than exporting zeros or browser data.
 */
export function buildAdminFinancialReport({
  dataSource = FINANCE_DATA_SOURCE.LIVE_BACKEND,
  reportType = 'marketplace_sales',
  preset = 'all_time',
  customFrom = '',
  customTo = '',
  shgFilter = 'all',
  districtFilter = 'all',
  categoryFilter = 'all',
  paymentStatusFilter = 'all',
  settlementStatusFilter = 'all',
  language = 'en',
  referenceMs = Date.now(),
} = {}) {
  const bounds = resolveFinanceDateBounds(preset, customFrom, customTo, referenceMs)

  if (dataSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) {
    return {
      status: 'unavailable',
      dataSource,
      bounds,
      headers: [],
      rows: [],
      shgOptions: [],
      districtOptions: [],
      categoryOptions: [],
    }
  }

  const ordersSource =
    dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO
      ? buildIllustrativeDemoFinanceLedger(referenceMs).orders
      : []

  const payBundle = fetchAdminPaymentsAndRefunds({ dataSource, referenceMs })
  const settleBundle = fetchAdminSettlementsDirectory({ dataSource, referenceMs })
  const commBundle = fetchAdminCommissionsData({ dataSource, referenceMs })

  // Filter orders cleanly
  const shgNames = new Set()
  const districts = new Set()
  const categories = new Set()

  ordersSource.forEach((o) => {
    ;(o.shgAllocations || []).forEach((a) => {
      if (a.shgName) shgNames.add(a.shgName)
      if (a.district) districts.add(a.district)
    })
    ;(o.items || []).forEach((it) => {
      if (it.category) categories.add(it.category)
    })
  })
  settleBundle.settlements.forEach((s) => {
    if (s.shgName) shgNames.add(s.shgName)
    if (s.district) districts.add(s.district)
  })

  const filteredOrders = ordersSource.filter((o) => {
    if (!inBounds(o.orderDate, bounds.startMs, bounds.endMs)) return false
    if (
      shgFilter !== 'all' &&
      !(o.shgAllocations || []).some((a) => a.shgName === shgFilter)
    ) {
      return false
    }
    if (
      districtFilter !== 'all' &&
      o.primaryDistrict !== districtFilter &&
      !(o.shgAllocations || []).some((a) => a.district === districtFilter)
    ) {
      return false
    }
    if (
      categoryFilter !== 'all' &&
      !(o.items || []).some((it) => it.category === categoryFilter)
    ) {
      return false
    }
    if (paymentStatusFilter !== 'all' && o.paymentStatus !== paymentStatusFilter) return false
    if (
      settlementStatusFilter !== 'all' &&
      !(o.shgAllocations || []).some((a) => a.settlementStatus === settlementStatusFilter)
    ) {
      return false
    }
    return true
  })

  let headers = []
  let rows = []

  if (reportType === 'marketplace_sales') {
    headers = ['Order ID', 'Date', 'SHG Allocation', 'District', 'Order Status', 'Eligible Delivered Sales (INR)', 'Payment Status']
    rows = filteredOrders.filter(isEligibleDeliveredOrder).map((o) => [
      o.orderId,
      String(o.orderDate || '').slice(0, 10),
      (o.shgAllocations || []).map((a) => a.shgName).join(' | '),
      o.primaryDistrict,
      o.orderStatus,
      o.financials?.itemSubtotal || 0,
      o.paymentStatus,
    ])
  } else if (reportType === 'platform_revenue') {
    headers = ['Order ID', 'Date', 'SHG', 'Item Subtotal (INR)', 'Recorded Platform Commission (INR)', 'Order Status']
    rows = filteredOrders
      .filter((o) => o.financials?.actualPlatformRevenue !== null && o.financials?.actualPlatformRevenue !== undefined)
      .map((o) => [
        o.orderId,
        String(o.orderDate || '').slice(0, 10),
        o.primaryShgName,
        o.financials?.itemSubtotal || 0,
        o.financials?.actualPlatformRevenue || 0,
        o.orderStatus,
      ])
  } else if (reportType === 'payment_collection') {
    headers = ['Payment Ref', 'Order ID', 'Method', 'Payment Status', 'Collected Amount (INR)', 'SHG Association', 'Timestamp']
    rows = payBundle.payments
      .filter((p) => {
        if (!inBounds(p.paymentTimestamp, bounds.startMs, bounds.endMs)) return false
        if (paymentStatusFilter !== 'all' && p.paymentStatus !== paymentStatusFilter) return false
        if (districtFilter !== 'all' && p.district !== districtFilter) return false
        if (shgFilter !== 'all' && !p.shgSummary.includes(shgFilter)) return false
        return true
      })
      .map((p) => [
        p.transactionRef || 'Unavailable',
        p.orderId,
        p.paymentMethod || '—',
        p.paymentStatus || '—',
        p.collectedAmount,
        p.shgSummary,
        String(p.paymentTimestamp || '').slice(0, 10),
      ])
  } else if (reportType === 'shg_settlement') {
    headers = ['Settlement Ref', 'SHG Name', 'Application ID', 'District', 'Eligible Earnings (INR)', 'Commission (INR)', 'Net Settlement (INR)', 'Status']
    rows = settleBundle.settlements
      .filter((s) => {
        if (s.settlementDate && !inBounds(s.settlementDate, bounds.startMs, bounds.endMs)) return false
        if (shgFilter !== 'all' && s.shgName !== shgFilter) return false
        if (districtFilter !== 'all' && s.district !== districtFilter) return false
        if (settlementStatusFilter !== 'all' && s.status !== settlementStatusFilter) return false
        return true
      })
      .map((s) => [
        s.settlementRef,
        s.shgName,
        s.applicationId,
        s.district,
        s.eligibleEarnings,
        s.commissionDeduction !== null ? s.commissionDeduction : 'Not Configured',
        s.netSettlementAmount,
        s.status,
      ])
  } else if (reportType === 'commission') {
    headers = ['Policy ID', 'Policy Name', 'Type', 'Rate / Amount', 'Scope', 'Status', 'Effective Date']
    rows = commBundle.policies.map((pol) => [
      pol.id,
      pol.name,
      pol.type,
      pol.unit === 'percent' ? `${pol.rateOrAmount}%` : `₹${pol.rateOrAmount}`,
      pol.scopeLabel,
      pol.status,
      pol.effectiveDate || '—',
    ])
  } else if (reportType === 'refund') {
    headers = ['Refund Ref', 'Order ID', 'Original Payment Ref', 'SHG Name', 'Refund Amount (INR)', 'Status', 'Requested Date']
    rows = payBundle.refunds
      .filter((r) => {
        if (!inBounds(r.requestedAt, bounds.startMs, bounds.endMs)) return false
        if (shgFilter !== 'all' && r.shgName !== shgFilter) return false
        if (districtFilter !== 'all' && r.district !== districtFilter) return false
        return true
      })
      .map((r) => [
        r.refundId,
        r.orderId,
        r.originalPaymentRef,
        r.shgName,
        r.amount,
        r.status,
        String(r.requestedAt || '').slice(0, 10),
      ])
  } else if (reportType === 'district_sales') {
    // Attributes Multi-SHG items strictly to each SHG allocation's district without double counting
    const distMap = new Map()
    filteredOrders.filter(isEligibleDeliveredOrder).forEach((o) => {
      ;(o.shgAllocations || []).forEach((a) => {
        const d = a.district || o.primaryDistrict || 'Odisha'
        if (!distMap.has(d)) distMap.set(d, { orders: 0, sales: 0, settled: 0 })
        const cur = distMap.get(d)
        cur.orders += 1
        cur.sales += Number(a.itemsSubtotal) || 0
        cur.settled += Number(a.settledAmount) || 0
      })
    })
    headers = ['District', 'SHG Consignments', 'Eligible Delivered Sales (INR)', 'Paid SHG Settlements (INR)']
    rows = Array.from(distMap.entries()).map(([dist, v]) => [dist, v.orders, v.sales, v.settled])
  } else {
    // monthly_summary
    const locale = language === 'or' ? 'or-IN' : 'en-IN'
    const mMap = new Map()
    filteredOrders.forEach((o) => {
      const d = new Date(o.orderDate)
      if (Number.isNaN(d.getTime())) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString(locale, { month: 'short', year: 'numeric' })
      if (!mMap.has(key)) {
        mMap.set(key, { label, sales: 0, collected: 0, revenue: 0, settled: 0 })
      }
      const cur = mMap.get(key)
      if (isEligibleDeliveredOrder(o)) cur.sales += Number(o.financials?.itemSubtotal) || 0
      cur.collected += Number(o.financials?.actualPaymentCollected) || 0
      cur.revenue += Number(o.financials?.actualPlatformRevenue) || 0
      cur.settled += Number(o.financials?.shgSettlementAmount) || 0
    })
    headers = ['Month', 'Eligible Delivered Sales (INR)', 'Actual Collections (INR)', 'Recorded Platform Revenue (INR)', 'SHG Settlements (INR)']
    rows = Array.from(mMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => [v.label, v.sales, v.collected, v.revenue, v.settled])
  }

  return {
    status: 'ok',
    dataSource,
    bounds,
    headers,
    rows,
    shgOptions: Array.from(shgNames).sort(),
    districtOptions: Array.from(districts).sort(),
    categoryOptions: Array.from(categories).sort(),
  }
}

/**
 * Generates UTF-8 BOM + RFC-4180 compliant CSV export with explicit source designation
 * (`LIVE`, `BROWSER PROTOTYPE`, or `DEMO`) and zero customer PII.
 */
export function buildFinancialReportCsv({
  reportTitle,
  dataSource,
  dateRangeLabel,
  headers,
  rows,
}) {
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const sourceBadge =
    dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO
      ? 'DEMO (ILLUSTRATIVE SAMPLE LEDGER - NOT REAL TRANSACTIONS)'
      : dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
        ? 'BROWSER PROTOTYPE (CURRENT BROWSER ONLY)'
        : 'LIVE'

  const lines = [
    ['UDYAMINI SUPER ADMIN FINANCIAL REPORT'],
    ['Report Type', reportTitle],
    ['Data Source', sourceBadge],
    ['Date Range', dateRangeLabel],
    [],
    headers,
    ...rows,
  ]

  return '\uFEFF' + lines.map((r) => r.map(esc).join(',')).join('\n')
}

export async function generateServerFinancialReport() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Centralized Supabase reporting backend is not configured.' }
  }
  return { ok: false, error: 'Supabase financial report RPCs are not provisioned yet.' }
}
