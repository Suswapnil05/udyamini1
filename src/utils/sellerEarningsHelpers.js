import { PAYMENT_STATUS } from '../data/sellerEarningsData'

/**
 * Formats INR currency consistently using en-IN grouping.
 */
export function formatInr(amount) {
  const num = Number(amount) || 0
  return `₹${num.toLocaleString('en-IN')}`
}

/**
 * Maps payment status to bilingual label and design-system styling.
 */
export function getPaymentStatusMeta(status, t) {
  switch ((status || '').toLowerCase()) {
    case PAYMENT_STATUS.PAID:
      return {
        label: t('se_pay_status_paid'),
        badgeClass: 'bg-primary-container text-on-primary-container border border-primary/25',
      }
    case PAYMENT_STATUS.PROCESSING:
      return {
        label: t('se_pay_status_processing'),
        badgeClass: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
      }
    case PAYMENT_STATUS.FAILED:
      return {
        label: t('se_pay_status_failed'),
        badgeClass: 'bg-surface-container-highest text-error border border-error/30',
      }
    case PAYMENT_STATUS.PENDING:
    default:
      return {
        label: t('se_pay_status_pending'),
        badgeClass: 'bg-secondary-container text-on-secondary-container border border-secondary/35',
      }
  }
}

/**
 * Filters and sorts order-wise earnings rows by Order ID / product search, payment status,
 * date range, and newest/oldest ordering.
 */
export function filterAndSortEarningsRows(rows, filters) {
  const { search = '', paymentStatus = 'all', dateFrom = '', dateTo = '', sortBy = 'newest' } =
    filters || {}
  const q = search.trim().toLowerCase()
  const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null

  const filtered = (Array.isArray(rows) ? rows : []).filter((row) => {
    if (paymentStatus !== 'all' && row.paymentStatus !== paymentStatus) {
      return false
    }

    if (fromMs !== null || toMs !== null) {
      const tMs = new Date(row.orderDate).getTime()
      if (Number.isNaN(tMs)) return false
      if (fromMs !== null && tMs < fromMs) return false
      if (toMs !== null && tMs > toMs) return false
    }

    if (q) {
      const idHit = (row.orderId || '').toLowerCase().includes(q)
      const itemHit = Array.isArray(row.items)
        ? row.items.some(
            (it) =>
              (it.nameEn || it.name || '').toLowerCase().includes(q) ||
              (it.nameOr || '').toLowerCase().includes(q)
          )
        : false
      if (!idHit && !itemHit) return false
    }

    return true
  })

  return [...filtered].sort((a, b) => {
    const tA = new Date(a.orderDate).getTime() || 0
    const tB = new Date(b.orderDate).getTime() || 0
    return sortBy === 'oldest' ? tA - tB : tB - tA
  })
}

/**
 * Builds real historical chart buckets from actual Delivered order rows only.
 * Never fabricates historical sales bars.
 */
export function buildRevenueAnalyticsSeries(rows, period = 'monthly', language = 'en') {
  if (!Array.isArray(rows) || rows.length === 0) return []
  const locale = language === 'or' ? 'or-IN' : 'en-IN'
  const bucketMap = new Map()

  rows.forEach((row) => {
    const d = new Date(row.orderDate)
    if (Number.isNaN(d.getTime())) return

    let key = ''
    let label = ''
    let sortKey = 0

    if (period === 'weekly') {
      const startOfWeek = new Date(d)
      startOfWeek.setHours(0, 0, 0, 0)
      startOfWeek.setDate(d.getDate() - d.getDay())
      key = startOfWeek.toISOString().slice(0, 10)
      label = startOfWeek.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
      sortKey = startOfWeek.getTime()
    } else if (period === 'yearly') {
      const yr = d.getFullYear()
      key = String(yr)
      label = String(yr)
      sortKey = yr
    } else {
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      key = ym
      label = d.toLocaleDateString(locale, { month: 'short', year: '2-digit' })
      sortKey = d.getFullYear() * 100 + (d.getMonth() + 1)
    }

    const existing = bucketMap.get(key) || {
      key,
      label,
      sortKey,
      grossRevenue: 0,
      netEarnings: 0,
      hasAllNetCalculable: true,
      orderCount: 0,
    }

    existing.grossRevenue += row.grossAmount
    if (row.netEarnings === null) {
      existing.hasAllNetCalculable = false
    } else {
      existing.netEarnings += row.netEarnings
    }
    existing.orderCount += 1
    bucketMap.set(key, existing)
  })

  return [...bucketMap.values()]
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-8)
    .map((bucket) => ({
      ...bucket,
      netEarnings: bucket.hasAllNetCalculable ? bucket.netEarnings : null,
    }))
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Generates an earnings CSV statement from actual delivered order rows within the selected date range.
 * Strictly omits unnecessary customer personal data and avoids bank/tax statement claims.
 */
export function buildPrototypeEarningsCsv({
  rows,
  activeApp,
  dateFrom,
  dateTo,
  commissionConfig,
}) {
  const filtered = filterAndSortEarningsRows(rows, { dateFrom, dateTo, sortBy: 'newest' })
  const generatedAt = new Date().toISOString()
  const shgName = activeApp?.shgName || 'Unassigned SHG'
  const appId = activeApp?.applicationId || 'N/A'
  const commissionPolicy = commissionConfig
    ? `Configured (${commissionConfig.ratePercent}%)`
    : 'Not Configured'
  const rangeLabel = `${dateFrom || 'Start'} to ${dateTo || 'Present'}`

  const lines = [
    ['UDYAMINI Prototype Earnings Statement - Local Marketplace Data Only (Not an Official Bank or Tax Document)'].map(escapeCsvCell).join(','),
    ['SHG Name', shgName, 'Application ID', appId].map(escapeCsvCell).join(','),
    ['Date Range', rangeLabel, 'Generated At (UTC)', generatedAt].map(escapeCsvCell).join(','),
    ['Platform Commission Policy', commissionPolicy].map(escapeCsvCell).join(','),
    '',
    [
      'Order ID',
      'Order Date',
      'Product Summary',
      'Gross Revenue (INR)',
      'Platform Commission',
      'Other Deductions (INR)',
      'Net Earnings',
      'Payment Status',
      'Record Type',
    ]
      .map(escapeCsvCell)
      .join(','),
  ]

  filtered.forEach((row) => {
    const productSummary = row.items
      .map((it) => `${it.nameEn || it.name || 'Item'} (x${it.quantity || 1})`)
      .join(' | ')
    lines.push(
      [
        row.orderId,
        row.orderDate ? row.orderDate.slice(0, 10) : '',
        productSummary,
        row.grossAmount,
        row.platformCommission !== null ? row.platformCommission : 'Not Configured',
        row.otherDeductions,
        row.netEarnings !== null ? row.netEarnings : 'Not Configured',
        row.paymentStatus,
        row.isDemoData ? 'PROTOTYPE DEMO DATA' : 'LOCAL RECORD',
      ]
        .map(escapeCsvCell)
        .join(',')
    )
  })

  return {
    csvText: lines.join('\r\n'),
    rowCount: filtered.length,
    filename: `udyamini-prototype-earnings-${appId.toLowerCase()}.csv`,
  }
}
