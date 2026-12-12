import { ONBOARDING_SUBMISSIONS_STORAGE_KEY } from '../data/sellerOnboardingData'
import { SELLER_PRODUCTS_STORAGE_KEY, SELLER_ORDERS_STORAGE_KEY } from '../data/sellerDashboardData'
import { SELLER_SUPPORT_TICKETS_KEY } from '../data/sellerSupportData'
import { resolveAnalyticsDateBounds } from '../data/sellerAnalyticsData'
import { isSupabaseConfigured } from '../lib/supabase'

export const ADMIN_DATA_SCOPE = {
  UNAVAILABLE: 'unavailable',
  ILLUSTRATIVE_PREVIEW: 'illustrative_preview',
}

export const ADMIN_DATE_PRESETS = [
  { id: '7d', key: 'sa_range_7d' },
  { id: '30d', key: 'sa_range_30d' },
  { id: '90d', key: 'sa_range_90d' },
  { id: 'this_year', key: 'sa_range_year' },
  { id: 'all_time', key: 'sa_range_all' },
  { id: 'custom', key: 'sa_range_custom' },
]

/**
 * Generates curated, strictly isolated ILLUSTRATIVE PREVIEW records stamped relative to
 * `referenceMs` so Super Admin charts and filters remain visually testable without claiming
 * genuine platform-wide transactions or mutating any seller localStorage stores.
 */
function createIllustrativePreviewDataset(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()

  const shgs = [
    {
      id: 'PREV-SHG-01',
      shgName: 'Maa Tarini Mahila SHG',
      district: 'Puri',
      totalProducts: 18,
      ordersCount: 64,
      marketplaceSales: 48200,
      actualPaidSettlements: 41600,
      applicationStatus: 'approved',
      submittedAt: daysAgo(120),
    },
    {
      id: 'PREV-SHG-02',
      shgName: 'Subhadra Ikat Weavers',
      district: 'Sambalpur',
      totalProducts: 24,
      ordersCount: 51,
      marketplaceSales: 62400,
      actualPaidSettlements: 55000,
      applicationStatus: 'approved',
      submittedAt: daysAgo(110),
    },
    {
      id: 'PREV-SHG-03',
      shgName: 'Kalinga Bamboo Craft Guild',
      district: 'Koraput',
      totalProducts: 14,
      ordersCount: 29,
      marketplaceSales: 21500,
      actualPaidSettlements: 17900,
      applicationStatus: 'approved',
      submittedAt: daysAgo(75),
    },
    {
      id: 'PREV-SHG-04',
      shgName: 'Chilika Coastal Pickle Makers',
      district: 'Khordha',
      totalProducts: 11,
      ordersCount: 38,
      marketplaceSales: 27400,
      actualPaidSettlements: 23100,
      applicationStatus: 'approved',
      submittedAt: daysAgo(62),
    },
    {
      id: 'PREV-SHG-05',
      shgName: 'Ganjam Golden Rice Collective',
      district: 'Ganjam',
      totalProducts: 9,
      ordersCount: 22,
      marketplaceSales: 16800,
      actualPaidSettlements: 12200,
      applicationStatus: 'under_review',
      submittedAt: daysAgo(16),
    },
    {
      id: 'PREV-SHG-06',
      shgName: 'Balasore Millet Foods SHG',
      district: 'Balasore',
      totalProducts: 6,
      ordersCount: 15,
      marketplaceSales: 9600,
      actualPaidSettlements: null,
      applicationStatus: 'pending',
      submittedAt: daysAgo(4),
    },
    {
      id: 'PREV-SHG-07',
      shgName: 'Cuttack Silver Filigree Women',
      district: 'Cuttack',
      totalProducts: 8,
      ordersCount: 12,
      marketplaceSales: 19400,
      actualPaidSettlements: 14000,
      applicationStatus: 'approved',
      submittedAt: daysAgo(45),
    },
    {
      id: 'PREV-SHG-08',
      shgName: 'Sundargarh Forest Honey SHG',
      district: 'Sundargarh',
      totalProducts: 5,
      ordersCount: 7,
      marketplaceSales: 5800,
      actualPaidSettlements: 4200,
      applicationStatus: 'rejected',
      submittedAt: daysAgo(21),
    },
  ]

  // Note: Actual Platform Revenue comes ONLY from settled platform fee ledger entries,
  // never full product sales and never an invented fixed percentage across all orders.
  const ledgerBuckets = [
    { id: 'LED-1', date: daysAgo(2), marketplaceSales: 28400, platformFeeCollected: 1120, orderCount: 31 },
    { id: 'LED-2', date: daysAgo(6), marketplaceSales: 34200, platformFeeCollected: 1490, orderCount: 38 },
    { id: 'LED-3', date: daysAgo(12), marketplaceSales: 39600, platformFeeCollected: 1680, orderCount: 44 },
    { id: 'LED-4', date: daysAgo(20), marketplaceSales: 41800, platformFeeCollected: 1750, orderCount: 48 },
    { id: 'LED-5', date: daysAgo(27), marketplaceSales: 33900, platformFeeCollected: 1420, orderCount: 39 },
    { id: 'LED-6', date: daysAgo(48), marketplaceSales: 33200, platformFeeCollected: 1310, orderCount: 38 },
  ]

  const applications = [
    { id: 'APP-2026-881', shgName: 'Balasore Millet Foods SHG', district: 'Balasore', status: 'pending', date: daysAgo(2) },
    { id: 'APP-2026-879', shgName: 'Puri Coir Artisans Collective', district: 'Puri', status: 'pending', date: daysAgo(4) },
    { id: 'APP-2026-874', shgName: 'Ganjam Golden Rice Collective', district: 'Ganjam', status: 'under_review', date: daysAgo(9) },
    { id: 'APP-2026-862', shgName: 'Mayurbhanj Sabai Weavers', district: 'Mayurbhanj', status: 'under_review', date: daysAgo(14) },
    { id: 'APP-2026-851', shgName: 'Cuttack Silver Filigree Women', district: 'Cuttack', status: 'approved', date: daysAgo(24) },
    { id: 'APP-2026-840', shgName: 'Sundargarh Forest Honey SHG', district: 'Sundargarh', status: 'rejected', date: daysAgo(28) },
  ]

  const recentOrders = [
    { id: 'ORD-PREV-901', customer: 'Swati Mohanty', shgName: 'Maa Tarini Mahila SHG', amount: 860, status: 'new', paid: false, date: daysAgo(1) },
    { id: 'ORD-PREV-898', customer: 'Ananya Pattnaik', shgName: 'Subhadra Ikat Weavers', amount: 2450, status: 'processing', paid: true, date: daysAgo(2) },
    { id: 'ORD-PREV-892', customer: 'Rakesh Nayak', shgName: 'Chilika Coastal Pickle Makers', amount: 640, status: 'shipped', paid: false, date: daysAgo(3) },
    { id: 'ORD-PREV-887', customer: 'Madhumita Das', shgName: 'Kalinga Bamboo Craft Guild', amount: 1180, status: 'delivered', paid: true, date: daysAgo(5) },
  ]

  const recentProducts = [
    { id: 'PRD-PREV-401', nameEn: 'Handcrafted Pipili Applique Wall Hanging', shgName: 'Maa Tarini Mahila SHG', price: 780, stock: 14, date: daysAgo(2) },
    { id: 'PRD-PREV-399', nameEn: 'Sambalpuri Pasapalli Cotton Saree', shgName: 'Subhadra Ikat Weavers', price: 3200, stock: 3, date: daysAgo(4) },
    { id: 'PRD-PREV-395', nameEn: 'Koraput Araku Roast Millet Mix', shgName: 'Kalinga Bamboo Craft Guild', price: 290, stock: 0, date: daysAgo(6) },
    { id: 'PRD-PREV-391', nameEn: 'Sun-Cured Ambula & Mango Pickle Trio', shgName: 'Chilika Coastal Pickle Makers', price: 420, stock: 19, date: daysAgo(8) },
  ]

  const recentTickets = [
    { id: 'TKT-PREV-108', shgName: 'Ganjam Golden Rice Collective', subject: 'District logistics pickup slot verification', priority: 'high', status: 'open', date: daysAgo(1) },
    { id: 'TKT-PREV-104', shgName: 'Balasore Millet Foods SHG', subject: 'Packaging barcode specification query', priority: 'medium', status: 'in-progress', date: daysAgo(3) },
    { id: 'TKT-PREV-098', shgName: 'Cuttack Silver Filigree Women', subject: 'Settlement statement download format', priority: 'low', status: 'open', date: daysAgo(5) },
  ]

  const ordersBreakdown = {
    new: 28,
    processing: 42,
    shipped: 36,
    delivered: 118,
    cancelled: 9,
    returned: 5,
  }

  const applicationBreakdown = {
    pending: 12,
    under_review: 7,
    approved: 46,
    rejected: 4,
  }

  const districtDistribution = [
    { district: 'Puri', count: 14 },
    { district: 'Khordha', count: 12 },
    { district: 'Cuttack', count: 9 },
    { district: 'Sambalpur', count: 8 },
    { district: 'Balasore', count: 6 },
    { district: 'Koraput', count: 5 },
    { district: 'Ganjam', count: 4 },
    { district: 'Sundargarh', count: 3 },
  ]

  const healthCounts = {
    pendingApplications: applicationBreakdown.pending + applicationBreakdown.under_review,
    ordersNeedingAttention: ordersBreakdown.new + 6,
    deliveryExceptions: 4,
    openSupportTickets: 5,
    lowStockListings: 9,
    awaitingSettlement: 14,
  }

  return {
    shgs,
    ledgerBuckets,
    applications,
    recentOrders,
    recentProducts,
    recentTickets,
    ordersBreakdown,
    applicationBreakdown,
    districtDistribution,
    healthCounts,
    totalCustomers: 412,
  }
}

/**
 * Safely reads read-only local browser counts strictly to display a transparent
 * footnote about this browser session (never presented as Odisha-wide platform totals).
 */
function inspectLocalBrowserSandboxFootprint() {
  if (typeof window === 'undefined') {
    return { shgApps: 0, products: 0, orders: 0, tickets: 0 }
  }
  const readCount = (key) => {
    try {
      const raw = window.localStorage.getItem(key)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return 0
    }
  }
  return {
    shgApps: readCount(ONBOARDING_SUBMISSIONS_STORAGE_KEY),
    products: readCount(SELLER_PRODUCTS_STORAGE_KEY),
    orders: readCount(SELLER_ORDERS_STORAGE_KEY),
    tickets: readCount(SELLER_SUPPORT_TICKETS_KEY),
  }
}

function inBounds(isoStr, startMs, endMs) {
  if (!startMs && !endMs) return true
  const ms = new Date(isoStr).getTime()
  if (!Number.isFinite(ms)) return false
  if (startMs && ms < startMs) return false
  if (endMs && ms > endMs) return false
  return true
}

function calcComparison(cur, prev, hasWindow) {
  if (!hasWindow) return { status: 'no_window', deltaPercent: null, direction: 'none' }
  if (cur === null || prev === null || prev === 0) {
    return { status: 'no_prior', deltaPercent: null, direction: 'none' }
  }
  const pct = Number((((cur - prev) / Math.abs(prev)) * 100).toFixed(1))
  return {
    status: 'ok',
    deltaPercent: pct,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
  }
}

/**
 * Centralized Super Admin Dashboard Data Service.
 * Ready for Supabase Postgres/RPC integration; never combines single-browser seller
 * localStorage into platform totals and never invents financial figures.
 */
export function fetchAdminDashboardData({
  scope = ADMIN_DATA_SCOPE.UNAVAILABLE,
  preset = '30d',
  customFrom = '',
  customTo = '',
  language = 'en',
  referenceMs = Date.now(),
} = {}) {
  const bounds = resolveAnalyticsDateBounds(preset, customFrom, customTo, referenceMs)
  const localFootprint = inspectLocalBrowserSandboxFootprint()
  const locale = language === 'or' ? 'or-IN' : 'en-IN'

  if (scope !== ADMIN_DATA_SCOPE.ILLUSTRATIVE_PREVIEW) {
    return {
      backendConfigured: isSupabaseConfigured,
      scope: ADMIN_DATA_SCOPE.UNAVAILABLE,
      isIllustrativeDemo: false,
      bounds,
      lastSyncedAt: null,
      localFootprint,
      kpis: {
        totalShgs: null,
        approvedShgs: null,
        pendingApplications: null,
        totalCustomers: null,
        totalProducts: null,
        totalOrders: null,
        marketplaceSales: null,
        actualPlatformRevenue: null,
        platformProfit: null,
      },
      comparisons: {},
      salesTrend: [],
      ordersBreakdown: null,
      applicationBreakdown: null,
      districtDistribution: [],
      topShgs: [],
      recentActivity: {
        applications: [],
        orders: [],
        products: [],
        tickets: [],
      },
      healthIndicators: [
        { id: 'pending_apps', value: null, tone: 'muted' },
        { id: 'orders_attention', value: null, tone: 'muted' },
        { id: 'delivery_exceptions', value: null, tone: 'muted' },
        { id: 'open_tickets', value: null, tone: 'muted' },
        { id: 'low_stock', value: null, tone: 'muted' },
        { id: 'awaiting_settlement', value: null, tone: 'muted' },
      ],
    }
  }

  const demo = createIllustrativePreviewDataset(referenceMs)
  const rangeBuckets = demo.ledgerBuckets.filter((b) =>
    inBounds(b.date, bounds.startMs, bounds.endMs)
  )
  const prevBuckets = bounds.hasComparisonWindow
    ? demo.ledgerBuckets.filter((b) => inBounds(b.date, bounds.prevStartMs, bounds.prevEndMs))
    : []

  const marketplaceSales = rangeBuckets.reduce((s, b) => s + b.marketplaceSales, 0)
  const prevMarketplaceSales =
    prevBuckets.length > 0 ? prevBuckets.reduce((s, b) => s + b.marketplaceSales, 0) : null
  const actualPlatformRevenue = rangeBuckets.reduce((s, b) => s + b.platformFeeCollected, 0)
  const prevPlatformRevenue =
    prevBuckets.length > 0 ? prevBuckets.reduce((s, b) => s + b.platformFeeCollected, 0) : null

  const totalProducts = demo.shgs.reduce((s, x) => s + x.totalProducts, 0)
  const totalOrders = Object.values(demo.ordersBreakdown).reduce((s, v) => s + v, 0)
  const approvedShgs = demo.applicationBreakdown.approved
  const pendingApps = demo.applicationBreakdown.pending + demo.applicationBreakdown.under_review
  const totalShgs = approvedShgs + demo.applicationBreakdown.under_review + demo.applicationBreakdown.pending + demo.applicationBreakdown.rejected

  const salesTrend = [...rangeBuckets]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((b) => ({
      id: b.id,
      label: new Date(b.date).toLocaleDateString(locale, { day: '2-digit', month: 'short' }),
      marketplaceSales: b.marketplaceSales,
      actualPlatformRevenue: b.platformFeeCollected,
      orderCount: b.orderCount,
    }))

  return {
    backendConfigured: isSupabaseConfigured,
    scope: ADMIN_DATA_SCOPE.ILLUSTRATIVE_PREVIEW,
    isIllustrativeDemo: true,
    bounds,
    lastSyncedAt: new Date(referenceMs).toISOString(),
    localFootprint,
    kpis: {
      totalShgs,
      approvedShgs,
      pendingApplications: pendingApps,
      totalCustomers: demo.totalCustomers,
      totalProducts,
      totalOrders,
      marketplaceSales,
      actualPlatformRevenue,
      // Platform operating expenses are not recorded in Phase 1 -> profit must remain Unavailable
      platformProfit: null,
    },
    comparisons: {
      marketplaceSales: calcComparison(
        marketplaceSales,
        prevMarketplaceSales,
        bounds.hasComparisonWindow
      ),
      actualPlatformRevenue: calcComparison(
        actualPlatformRevenue,
        prevPlatformRevenue,
        bounds.hasComparisonWindow
      ),
    },
    salesTrend,
    ordersBreakdown: demo.ordersBreakdown,
    applicationBreakdown: demo.applicationBreakdown,
    districtDistribution: demo.districtDistribution,
    topShgs: demo.shgs,
    recentActivity: {
      applications: demo.applications,
      orders: demo.recentOrders,
      products: demo.recentProducts,
      tickets: demo.recentTickets,
    },
    healthIndicators: [
      { id: 'pending_apps', value: demo.healthCounts.pendingApplications, tone: 'warn', to: '/admin/applications' },
      { id: 'orders_attention', value: demo.healthCounts.ordersNeedingAttention, tone: 'warn', to: '/admin/orders' },
      { id: 'delivery_exceptions', value: demo.healthCounts.deliveryExceptions, tone: 'danger', to: '/admin/delivery' },
      { id: 'open_tickets', value: demo.healthCounts.openSupportTickets, tone: 'warn', to: '/admin/support' },
      { id: 'low_stock', value: demo.healthCounts.lowStockListings, tone: 'warn', to: '/admin/products' },
      { id: 'awaiting_settlement', value: demo.healthCounts.awaitingSettlement, tone: 'muted', to: '/admin/settlements' },
    ],
  }
}

/**
 * Generates an honest Super Admin Dashboard CSV export marking data scope visibly.
 */
export function buildAdminDashboardCsv(bundle, rangeLabel) {
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const fmtVal = (v) => (v === null || v === undefined ? 'Unavailable' : v)
  const scopeLabel = bundle.isIllustrativeDemo
    ? 'ILLUSTRATIVE PREVIEW (DEMO DATA ONLY - NOT REAL TRANSACTIONS)'
    : 'LIVE CENTRALIZED BACKEND NOT CONFIGURED (UNAVAILABLE)'

  const lines = [
    ['UDYAMINI SUPER ADMIN PLATFORM REPORT'],
    ['Data Scope', scopeLabel],
    ['Selected Range', rangeLabel],
    [],
    ['KPI Metric', 'Value', 'Notes'],
    ['Total SHGs', fmtVal(bundle.kpis.totalShgs), 'Centralized SHG registry'],
    ['Approved SHGs', fmtVal(bundle.kpis.approvedShgs), 'Verified onboarding status'],
    ['Pending Applications', fmtVal(bundle.kpis.pendingApplications), 'Pending + Under Review'],
    ['Total Customers', fmtVal(bundle.kpis.totalCustomers), 'Registered buyer accounts'],
    ['Total Products', fmtVal(bundle.kpis.totalProducts), 'Catalog listings'],
    ['Total Orders', fmtVal(bundle.kpis.totalOrders), 'All marketplace order states'],
    ['Marketplace Sales (INR)', fmtVal(bundle.kpis.marketplaceSales), 'Gross merchandise value; NOT platform income'],
    ['Actual Platform Revenue (INR)', fmtVal(bundle.kpis.actualPlatformRevenue), 'Settled platform fee records only'],
    ['Platform Profit (INR)', fmtVal(bundle.kpis.platformProfit), 'Unavailable without recorded platform expenses'],
    [],
    ['Top SHGs', 'District', 'Products', 'Orders', 'Marketplace Sales', 'Actual Paid Settlements', 'Status'],
    ...bundle.topShgs.map((s) => [
      s.shgName,
      s.district,
      fmtVal(s.totalProducts),
      fmtVal(s.ordersCount),
      fmtVal(s.marketplaceSales),
      fmtVal(s.actualPaidSettlements),
      s.applicationStatus,
    ]),
  ]
  return lines.map((r) => r.map(esc).join(',')).join('\n')
}
