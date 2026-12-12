import {
  readSellerPaymentRecords,
  summarizeSellerEarnings,
  readSellerCommissionConfig,
} from '../data/sellerEarningsData'
import { readOrdersForApplication } from '../data/sellerOrdersData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  buildIllustrativeDemoFinanceLedger,
  FINANCE_DATA_SOURCE,
  isEligibleDeliveredOrder,
} from './adminRevenueService'

export const SETTLEMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  PAID: 'paid',
  FAILED: 'failed',
  REVERSED: 'reversed',
}

function buildDemoSettlementRows(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()
  const demo = buildIllustrativeDemoFinanceLedger(referenceMs)
  const rows = []

  // Group settlement entries per SHG consignment from demo orders (respects multi-SHG splits!)
  demo.orders.forEach((ord) => {
    const eligible = isEligibleDeliveredOrder(ord)
    const allocs = Array.isArray(ord.shgAllocations) ? ord.shgAllocations : []
    const settles = Array.isArray(ord.paymentDetails?.settlementRecords)
      ? ord.paymentDetails.settlementRecords
      : []

    allocs.forEach((alloc) => {
      const matchedSettle = settles.find(
        (sr) => sr.shgId === alloc.shgId || sr.shgName === alloc.shgName
      )
      const comm =
        alloc.commissionDeduction !== undefined
          ? Number(alloc.commissionDeduction)
          : ord.financials?.platformCommission !== null && allocs.length === 1
            ? Number(ord.financials?.platformCommission) || 0
            : null
      const otherDed = Number(alloc.otherDeductions) || 0
      const grossItemVal = Number(alloc.itemsSubtotal) || 0
      const netSettle = Math.max(0, grossItemVal - (comm || 0) - otherDed)

      // Include records that either have an explicit settlement transfer OR represent
      // eligible delivered earnings awaiting settlement.
      if (!matchedSettle && !eligible) return

      const stRaw = matchedSettle?.status || alloc.settlementStatus || SETTLEMENT_STATUS.PENDING
      const st = Object.values(SETTLEMENT_STATUS).includes(stRaw)
        ? stRaw
        : SETTLEMENT_STATUS.PENDING

      rows.push({
        settlementRef: matchedSettle?.id || `PEND-${ord.orderId}-${alloc.shgId}`,
        shgId: alloc.shgId,
        applicationId: alloc.applicationId || alloc.shgId,
        shgName: alloc.shgName,
        district: alloc.district || ord.primaryDistrict || 'Odisha',
        eligibleEarnings: eligible ? grossItemVal : 0,
        commissionDeduction: comm,
        otherDeductions: otherDed,
        netSettlementAmount: matchedSettle ? Number(matchedSettle.amount) || netSettle : netSettle,
        status: st,
        paymentMethod: matchedSettle?.method || (st === SETTLEMENT_STATUS.PAID ? 'NEFT' : ''),
        settlementDate: matchedSettle?.settledAt || '',
        transactionRef: matchedSettle ? matchedSettle.id : '',
        relatedOrders: [
          {
            orderId: ord.orderId,
            orderDate: ord.orderDate,
            orderStatus: ord.orderStatus,
            paymentStatus: ord.paymentStatus,
            shgSubtotal: grossItemVal,
          },
        ],
        history: matchedSettle
          ? [
              {
                id: `sh-${matchedSettle.id}`,
                status: st,
                timestamp: matchedSettle.settledAt,
                noteKey: 'admfin_stl_hist_paid_demo',
              },
            ]
          : [],
        isDemoData: true,
      })
    })
  })

  // Also add one Processing & one Reversed demo row to allow full status filtering preview
  rows.push({
    settlementRef: 'STL-DEMO-PROC-01',
    shgId: 'SHG-OD-004',
    applicationId: 'UDY-DEMO-2026-103',
    shgName: 'Chilika Coastal Pickle Makers',
    district: 'Khordha',
    eligibleEarnings: 640,
    commissionDeduction: 32,
    otherDeductions: 0,
    netSettlementAmount: 608,
    status: SETTLEMENT_STATUS.PROCESSING,
    paymentMethod: 'IMPS',
    settlementDate: daysAgo(1),
    transactionRef: '',
    relatedOrders: [],
    history: [
      {
        id: 'sh-proc-1',
        status: SETTLEMENT_STATUS.PROCESSING,
        timestamp: daysAgo(1),
        noteKey: 'admfin_stl_hist_proc_demo',
      },
    ],
    isDemoData: true,
  })

  return rows
}

function readLocalBrowserSettlements() {
  const apps = readResolvedSellerApplications()
  const rows = []

  apps.forEach((app) => {
    const appOrders = readOrdersForApplication(app.applicationId)
    const appPayments = readSellerPaymentRecords(app.applicationId)
    const commCfg = readSellerCommissionConfig(app.applicationId)
    const summary = summarizeSellerEarnings(appOrders, appPayments, commCfg)

    // Explicit saved payment records
    appPayments.forEach((p, idx) => {
      rows.push({
        settlementRef: p.id || `LOC-STL-${app.applicationId}-${idx + 1}`,
        shgId: app.applicationId,
        applicationId: app.applicationId,
        shgName: app.shgName || '—',
        district: app.district || 'Odisha',
        eligibleEarnings: summary.grossSalesRevenue,
        commissionDeduction: commCfg ? summary.totalCommission : null,
        otherDeductions: summary.totalOtherDeductions || 0,
        netSettlementAmount: Number(p.amount) || 0,
        status: p.status || SETTLEMENT_STATUS.PENDING,
        paymentMethod: p.paymentMethod || '',
        settlementDate: p.paymentDate || '',
        transactionRef: p.transactionRef || '',
        relatedOrders: p.orderId ? [{ orderId: p.orderId, shgSubtotal: Number(p.amount) || 0 }] : [],
        history: [],
        isDemoData: false,
      })
    })

    // Eligible delivered orders without a matching paid record stay strictly Pending
    summary.rows
      .filter((r) => !r.paymentRecord)
      .forEach((r) => {
        rows.push({
          settlementRef: `PEND-${r.orderId}`,
          shgId: app.applicationId,
          applicationId: app.applicationId,
          shgName: app.shgName || '—',
          district: app.district || 'Odisha',
          eligibleEarnings: r.grossAmount,
          commissionDeduction: r.platformCommission,
          otherDeductions: r.otherDeductions,
          netSettlementAmount:
            r.netEarnings !== null ? r.netEarnings : Math.max(0, r.grossAmount - r.otherDeductions),
          status: SETTLEMENT_STATUS.PENDING,
          paymentMethod: '',
          settlementDate: '',
          transactionRef: '',
          relatedOrders: [
            {
              orderId: r.orderId,
              orderDate: r.orderDate,
              shgSubtotal: r.grossAmount,
            },
          ],
          history: [],
          isDemoData: false,
        })
      })
  })

  return rows
}

function summarizeSettlements(rows) {
  return {
    totalCount: rows.length,
    paidAmount: rows
      .filter((r) => r.status === SETTLEMENT_STATUS.PAID)
      .reduce((s, r) => s + (Number(r.netSettlementAmount) || 0), 0),
    pendingAmount: rows
      .filter(
        (r) =>
          r.status === SETTLEMENT_STATUS.PENDING || r.status === SETTLEMENT_STATUS.PROCESSING
      )
      .reduce((s, r) => s + (Number(r.netSettlementAmount) || 0), 0),
    failedCount: rows.filter(
      (r) => r.status === SETTLEMENT_STATUS.FAILED || r.status === SETTLEMENT_STATUS.REVERSED
    ).length,
  }
}

export function fetchAdminSettlementsDirectory({
  dataSource = FINANCE_DATA_SOURCE.LIVE_BACKEND,
  demoNotes = null,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const settlements = readLocalBrowserSettlements()
    return {
      dataSource: FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canReviewDemo: false,
      settlements,
      summary: summarizeSettlements(settlements),
    }
  }

  if (dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const base = buildDemoSettlementRows(referenceMs)
    const settlements = demoNotes
      ? base.map((s) => {
          const extra = demoNotes[s.settlementRef]
          if (!extra) return s
          return {
            ...s,
            flagged: Boolean(extra.flagged),
            history: [...s.history, ...(extra.events || [])],
          }
        })
      : base
    return {
      dataSource: FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canReviewDemo: true,
      settlements,
      summary: summarizeSettlements(settlements),
    }
  }

  return {
    dataSource: FINANCE_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canReviewDemo: false,
    settlements: [],
    summary: {
      totalCount: null,
      paidAmount: null,
      pendingAmount: null,
      failedCount: null,
    },
  }
}

export async function fetchServerSettlements() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Centralized Supabase settlement backend is not configured.' }
  }
  return { ok: false, error: 'Supabase settlement RPCs are not provisioned yet.' }
}
