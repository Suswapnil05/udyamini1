import {
  isValidShipmentTransition,
  resolveShipmentStatus,
  SHIPMENT_STATUS,
} from '../data/sellerDeliveryData'

/**
 * Returns bilingual label and UDYAMINI design-system badge classes for a shipment status.
 */
export function getShipmentStatusMeta(status, t) {
  switch (status) {
    case SHIPMENT_STATUS.NEW_ORDER:
      return {
        label: t('sd_status_new_order'),
        badgeClass: 'bg-secondary-container text-on-secondary-container border border-secondary/35',
      }
    case SHIPMENT_STATUS.READY_TO_PACK:
      return {
        label: t('sd_status_ready_to_pack'),
        badgeClass: 'bg-tertiary-container text-on-tertiary-container border border-mustard/65',
      }
    case SHIPMENT_STATUS.PACKED:
      return {
        label: t('sd_status_packed'),
        badgeClass: 'bg-surface-container text-primary border border-primary/40',
      }
    case SHIPMENT_STATUS.DISPATCHED:
      return {
        label: t('sd_status_dispatched'),
        badgeClass: 'bg-primary/10 text-primary border border-primary/40',
      }
    case SHIPMENT_STATUS.IN_TRANSIT:
      return {
        label: t('sd_status_in_transit'),
        badgeClass: 'bg-primary text-on-primary border border-primary',
      }
    case SHIPMENT_STATUS.DELIVERED:
      return {
        label: t('sd_status_delivered'),
        badgeClass: 'bg-primary-container text-on-primary-container border border-primary/35',
      }
    case SHIPMENT_STATUS.DELIVERY_FAILED:
      return {
        label: t('sd_status_delivery_failed'),
        badgeClass: 'bg-secondary-container text-error border border-error/45',
      }
    case SHIPMENT_STATUS.RETURNED_TO_SELLER:
      return {
        label: t('sd_status_returned_to_seller'),
        badgeClass: 'bg-surface-container-highest text-error border border-error/35',
      }
    default:
      return {
        label: status || '—',
        badgeClass: 'bg-surface-container-low text-on-surface border border-outline-variant',
      }
  }
}

/**
 * Formats an expected/dispatch YYYY-MM-DD date string or ISO timestamp cleanly.
 */
export function formatShipmentDateValue(dateValue, language = 'en') {
  if (!dateValue) return null
  const parsed =
    /^\d{4}-\d{2}-\d{2}$/.test(dateValue) ? new Date(`${dateValue}T00:00:00`) : new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return String(dateValue)
  const locale = language === 'or' ? 'or-IN' : 'en-IN'
  return parsed.toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Filters and sorts seller shipments by Order ID, customer name/district, tracking ID,
 * shipment status, date range, and newest/oldest order date.
 */
export function filterAndSortSellerShipments(shipments, filters) {
  const { search = '', status = 'all', dateFrom = '', dateTo = '', sortBy = 'newest' } =
    filters || {}
  const q = search.trim().toLowerCase()
  const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null

  const filtered = (Array.isArray(shipments) ? shipments : []).filter((order) => {
    const shipStatus = resolveShipmentStatus(order)
    if (status !== 'all' && shipStatus !== status) return false

    if (fromMs !== null || toMs !== null) {
      const ordMs = new Date(order.orderDate).getTime()
      if (Number.isNaN(ordMs)) return false
      if (fromMs !== null && ordMs < fromMs) return false
      if (toMs !== null && ordMs > toMs) return false
    }

    if (q) {
      const orderIdHit = (order.orderId || '').toLowerCase().includes(q)
      const custHit = (order.customer?.name || '').toLowerCase().includes(q)
      const distHit = (order.customer?.district || '').toLowerCase().includes(q)
      const trackHit = (order.shipping?.trackingNumber || '').toLowerCase().includes(q)
      const courierHit = (order.shipping?.courierName || '').toLowerCase().includes(q)
      if (!orderIdHit && !custHit && !distHit && !trackHit && !courierHit) return false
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
 * Validates manual courier dispatch form fields without fabricating defaults.
 */
export function validateDispatchForm(form) {
  const errors = {}
  const courier = String(form?.courierName || '').trim()
  const tracking = String(form?.trackingNumber || '').trim()
  const dispatchDate = String(form?.dispatchDate || '').trim()
  const eta = String(form?.expectedDeliveryDate || '').trim()

  if (courier.length < 2) {
    errors.courierName = 'val_sd_courier_required'
  }
  if (!dispatchDate) {
    errors.dispatchDate = 'val_sd_dispatch_date_required'
  }
  if (tracking && !/^[A-Za-z0-9-_]{4,40}$/.test(tracking)) {
    errors.trackingNumber = 'val_sd_tracking_format'
  }
  if (eta && dispatchDate && eta < dispatchDate) {
    errors.expectedDeliveryDate = 'val_sd_eta_before_dispatch'
  }

  return errors
}

/**
 * Validates delivery failure reason input.
 */
export function validateFailureForm(form) {
  const errors = {}
  if (String(form?.failureReason || '').trim().length < 5) {
    errors.failureReason = 'val_sd_failure_reason_required'
  }
  return errors
}

/**
 * Returns the primary linear next step button metadata for table row quick action, or null.
 */
export function getNextPrimaryActionForShipment(order, t) {
  const current = resolveShipmentStatus(order)
  const map = {
    [SHIPMENT_STATUS.NEW_ORDER]: {
      nextStatus: SHIPMENT_STATUS.READY_TO_PACK,
      label: t('sd_btn_ready_to_pack'),
    },
    [SHIPMENT_STATUS.READY_TO_PACK]: {
      nextStatus: SHIPMENT_STATUS.PACKED,
      label: t('sd_btn_mark_packed'),
    },
    [SHIPMENT_STATUS.PACKED]: {
      nextStatus: SHIPMENT_STATUS.DISPATCHED,
      label: t('sd_btn_dispatch'),
    },
    [SHIPMENT_STATUS.DISPATCHED]: {
      nextStatus: SHIPMENT_STATUS.IN_TRANSIT,
      label: t('sd_btn_in_transit'),
    },
    [SHIPMENT_STATUS.IN_TRANSIT]: {
      nextStatus: SHIPMENT_STATUS.DELIVERED,
      label: t('sd_btn_confirm_delivered'),
    },
  }
  const candidate = map[current]
  if (!candidate || !isValidShipmentTransition(current, candidate.nextStatus)) return null
  return candidate
}

/**
 * Filters shipments according to Interactive Map filter tabs:
 * All, Ready to Dispatch, Packed, In Transit, Delivered, Delivery Exceptions.
 */
export function filterShipmentsForMap(shipments, mapFilter = 'all') {
  const list = Array.isArray(shipments) ? shipments : []
  return list.filter((order) => {
    const st = resolveShipmentStatus(order)
    switch (mapFilter) {
      case 'ready_to_dispatch':
        return st === SHIPMENT_STATUS.READY_TO_PACK || st === SHIPMENT_STATUS.PACKED
      case 'packed':
        return st === SHIPMENT_STATUS.PACKED
      case 'in_transit':
        return st === SHIPMENT_STATUS.DISPATCHED || st === SHIPMENT_STATUS.IN_TRANSIT
      case 'delivered':
        return st === SHIPMENT_STATUS.DELIVERED
      case 'exceptions':
        return (
          st === SHIPMENT_STATUS.DELIVERY_FAILED ||
          st === SHIPMENT_STATUS.RETURNED_TO_SELLER
        )
      case 'all':
      default:
        return true
    }
  })
}
