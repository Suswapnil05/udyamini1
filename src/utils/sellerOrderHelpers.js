import { ORDER_STATUS } from '../data/sellerOrdersData'

/**
 * Formats an ISO timestamp for desktop order lists & detail timelines.
 */
export function formatOrderDate(isoString, language = 'en', includeTime = false) {
  if (!isoString) return '—'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return '—'
  const locale = language === 'or' ? 'or-IN' : 'en-IN'
  const options = includeTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' }
  return d.toLocaleString(locale, options)
}

/**
 * Formats payment method key cleanly in English or Odia without exposing raw tokens.
 */
export function getPaymentMethodLabel(method, t) {
  switch ((method || '').toLowerCase()) {
    case 'upi':
      return t('so_pay_upi')
    case 'card':
      return t('so_pay_card')
    case 'cod':
      return t('so_pay_cod')
    default:
      return method || '—'
  }
}

/**
 * Maps canonical order status keys to bilingual labels and design-system styling.
 */
export function getOrderStatusMeta(status, t) {
  switch (status) {
    case ORDER_STATUS.NEW:
      return {
        label: t('so_status_new'),
        badgeClass: 'bg-secondary-container text-on-secondary-container border border-secondary/35',
      }
    case ORDER_STATUS.PROCESSING:
      return {
        label: t('so_status_processing'),
        badgeClass: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
      }
    case ORDER_STATUS.SHIPPED:
      return {
        label: t('so_status_shipped'),
        badgeClass: 'bg-surface-container text-primary border border-primary/35',
      }
    case ORDER_STATUS.DELIVERED:
    case 'completed':
      return {
        label: t('so_status_delivered'),
        badgeClass: 'bg-primary-container text-on-primary-container border border-primary/25',
      }
    case ORDER_STATUS.CANCELLED:
      return {
        label: t('so_status_cancelled'),
        badgeClass: 'bg-surface-container-highest text-error border border-error/30',
      }
    default:
      return {
        label: status || '—',
        badgeClass: 'bg-surface-container-low text-on-surface border border-outline-variant',
      }
  }
}

/**
 * Filters orders by search query, status, date range, and sorts newest or oldest first.
 */
export function filterAndSortSellerOrders(orders, filters) {
  const { search = '', status = 'all', dateFrom = '', dateTo = '', sortBy = 'newest' } =
    filters || {}
  const query = search.trim().toLowerCase()

  const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null

  const filtered = (Array.isArray(orders) ? orders : []).filter((order) => {
    if (status !== 'all') {
      const normalized = order.status === 'completed' ? ORDER_STATUS.DELIVERED : order.status
      if (normalized !== status) return false
    }

    if (fromMs !== null || toMs !== null) {
      const ordTime = new Date(order.orderDate).getTime()
      if (Number.isNaN(ordTime)) return false
      if (fromMs !== null && ordTime < fromMs) return false
      if (toMs !== null && ordTime > toMs) return false
    }

    if (query) {
      const orderIdMatch = (order.orderId || '').toLowerCase().includes(query)
      const custMatch = (order.customer?.name || '').toLowerCase().includes(query)
      const districtMatch = (order.customer?.district || '').toLowerCase().includes(query)
      const itemMatch = Array.isArray(order.items)
        ? order.items.some(
            (it) =>
              (it.nameEn || it.name || '').toLowerCase().includes(query) ||
              (it.nameOr || '').toLowerCase().includes(query)
          )
        : false
      if (!orderIdMatch && !custMatch && !districtMatch && !itemMatch) return false
    }

    return true
  })

  return [...filtered].sort((a, b) => {
    const tA = new Date(a.orderDate).getTime() || 0
    const tB = new Date(b.orderDate).getTime() || 0
    return sortBy === 'oldest' ? tA - tB : tB - tA
  })
}
