import { readSellerPaymentRecords } from './sellerEarningsData'
import { ORDER_STATUS, readOrdersForApplication } from './sellerOrdersData'
import { LOW_STOCK_THRESHOLD, readAllSellerProducts } from './sellerProductsData'
import { readSellerPreferencesForApp } from './sellerSettingsData'

export const SELLER_NOTIFICATIONS_STORAGE_KEY = 'udyamini_seller_notifications'

export const NOTIFICATION_CATEGORIES = {
  ALL: 'all',
  ORDERS: 'orders',
  PRODUCTS: 'products',
  PAYMENTS: 'payments',
  PLATFORM: 'platform',
}

/**
 * Reads all raw notifications across all SHG sellers (internal storage helper).
 */
export function readAllRawNotifications() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_NOTIFICATIONS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Persists notifications array and notifies mounted portal listeners (e.g., SellerHeader Bell badge).
 */
export function writeAllNotifications(list) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SELLER_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list))
    window.dispatchEvent(new Event('udyamini-seller-notifications-updated'))
  } catch {
    // Ignore storage quota issues cleanly
  }
}

/**
 * Reads active (non-archived) notifications strictly for `applicationId`, sorted newest first.
 */
export function readNotificationsForApplication(applicationId) {
  if (!applicationId) return []
  return readAllRawNotifications()
    .filter((n) => n.applicationId === applicationId && !n.isArchived)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

/**
 * Counts unread active notifications strictly for `applicationId`.
 */
export function countUnreadNotificationsForApplication(applicationId) {
  return readNotificationsForApplication(applicationId).filter((n) => !n.isRead).length
}

/**
 * Appends a single deduplicated notification record if `eventKey` does not already exist
 * for `applicationId` (checks both active and archived records to prevent re-alerting).
 */
function appendNotificationIfNew(allNotifications, candidate) {
  const duplicate = allNotifications.some(
    (n) => n.applicationId === candidate.applicationId && n.eventKey === candidate.eventKey
  )
  if (duplicate) return false
  allNotifications.unshift(candidate)
  return true
}

function makeNotifId() {
  const rand = Math.floor(100000 + Math.random() * 900000)
  return `NTF-${Date.now()}-${rand}`
}

/**
 * Synchronizes notifications strictly from real available local prototype records
 * for `applicationId` while respecting notification preferences and deduplicating by eventKey.
 * Never fabricates orders, payments, or customer PII.
 */
export function syncSellerNotificationsForApplication(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return []

  const prefs = readSellerPreferencesForApp(applicationId)
  const allNotifs = readAllRawNotifications()
  let mutated = false

  // 1. Orders source (respects orderNotifications preference)
  if (prefs.orderNotifications) {
    const orders = readOrdersForApplication(applicationId)
    orders.forEach((order) => {
      if (!order?.orderId) return
      const timestamp = order.updatedAt || order.orderDate || new Date().toISOString()

      if (order.status === ORDER_STATUS.NEW) {
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `order:${order.orderId}:new`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.ORDERS,
            titleKey: 'sn_evt_order_new_title',
            descKey: 'sn_evt_order_new_desc',
            params: { orderId: order.orderId, totalAmount: Number(order.totalAmount) || 0 },
            relatedEntityId: order.orderId,
            actionTo: `/seller/orders/${encodeURIComponent(order.orderId)}`,
            isDemoData: Boolean(order.isDemoData),
            createdAt: order.orderDate || timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      } else if (order.status === ORDER_STATUS.CANCELLED) {
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `order:${order.orderId}:cancelled`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.ORDERS,
            titleKey: 'sn_evt_order_cancelled_title',
            descKey: 'sn_evt_order_cancelled_desc',
            params: { orderId: order.orderId },
            relatedEntityId: order.orderId,
            actionTo: `/seller/orders/${encodeURIComponent(order.orderId)}`,
            isDemoData: Boolean(order.isDemoData),
            createdAt: timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      } else {
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `order:${order.orderId}:status:${order.status}`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.ORDERS,
            titleKey: 'sn_evt_order_status_title',
            descKey: 'sn_evt_order_status_desc',
            params: { orderId: order.orderId, status: order.status },
            relatedEntityId: order.orderId,
            actionTo: `/seller/orders/${encodeURIComponent(order.orderId)}`,
            isDemoData: Boolean(order.isDemoData),
            createdAt: timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      }

      // Genuine shipment lifecycle events recorded by Delivery Management actions
      const shipHistory = Array.isArray(order.shipping?.shipmentHistory)
        ? order.shipping.shipmentHistory
        : []
      shipHistory.forEach((entry) => {
        if (
          !entry?.status ||
          !['packed', 'in_transit', 'delivery_failed', 'returned_to_seller'].includes(entry.status)
        ) {
          return
        }
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `shipment:${order.orderId}:${entry.status}:${entry.updatedAt}`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.ORDERS,
            titleKey: 'sn_evt_ship_status_title',
            descKey: 'sn_evt_ship_status_desc',
            params: { orderId: order.orderId, shipmentStatus: entry.status },
            relatedEntityId: order.orderId,
            actionTo: `/seller/delivery/${encodeURIComponent(order.orderId)}`,
            isDemoData: Boolean(order.isDemoData),
            createdAt: entry.updatedAt || timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      })
    })
  }

  // 2. Products source (respects productUpdateNotifications preference)
  if (prefs.productUpdateNotifications) {
    const products = readAllSellerProducts().filter((p) => p.applicationId === applicationId)
    products.forEach((product) => {
      if (!product?.id) return
      const qty = Number(product.stockQuantity)
      const timestamp = product.updatedAt || product.createdAt || new Date().toISOString()

      if (Number.isFinite(qty) && qty === 0) {
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `product:${product.id}:out_of_stock`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.PRODUCTS,
            titleKey: 'sn_evt_prod_oos_title',
            descKey: 'sn_evt_prod_oos_desc',
            params: { nameEn: product.nameEn, nameOr: product.nameOr || '' },
            relatedEntityId: product.id,
            actionTo: `/seller/products/${encodeURIComponent(product.id)}/edit`,
            isDemoData: false,
            createdAt: timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      } else if (Number.isFinite(qty) && qty > 0 && qty <= LOW_STOCK_THRESHOLD) {
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `product:${product.id}:low_stock`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.PRODUCTS,
            titleKey: 'sn_evt_prod_low_title',
            descKey: 'sn_evt_prod_low_desc',
            params: { nameEn: product.nameEn, nameOr: product.nameOr || '', stock: qty },
            relatedEntityId: product.id,
            actionTo: `/seller/products/${encodeURIComponent(product.id)}/edit`,
            isDemoData: false,
            createdAt: timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      }

      if (product.status === 'published') {
        const hasAnyPublishAlert = allNotifs.some(
          (n) =>
            n.applicationId === applicationId &&
            n.eventKey.startsWith(`product:${product.id}:published`)
        )
        if (
          !hasAnyPublishAlert &&
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `product:${product.id}:published`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.PRODUCTS,
            titleKey: 'sn_evt_prod_pub_title',
            descKey: 'sn_evt_prod_pub_desc',
            params: { nameEn: product.nameEn, nameOr: product.nameOr || '' },
            relatedEntityId: product.id,
            actionTo: `/seller/products/${encodeURIComponent(product.id)}/edit`,
            isDemoData: false,
            createdAt: timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      }

      // Genuine shipment lifecycle events recorded by Delivery Management actions
      const shipHistory = Array.isArray(order.shipping?.shipmentHistory)
        ? order.shipping.shipmentHistory
        : []
      shipHistory.forEach((entry) => {
        if (
          !entry?.status ||
          !['packed', 'in_transit', 'delivery_failed', 'returned_to_seller'].includes(entry.status)
        ) {
          return
        }
        if (
          appendNotificationIfNew(allNotifs, {
            id: makeNotifId(),
            eventKey: `shipment:${order.orderId}:${entry.status}:${entry.updatedAt}`,
            applicationId,
            category: NOTIFICATION_CATEGORIES.ORDERS,
            titleKey: 'sn_evt_ship_status_title',
            descKey: 'sn_evt_ship_status_desc',
            params: { orderId: order.orderId, shipmentStatus: entry.status },
            relatedEntityId: order.orderId,
            actionTo: `/seller/delivery/${encodeURIComponent(order.orderId)}`,
            isDemoData: Boolean(order.isDemoData),
            createdAt: entry.updatedAt || timestamp,
            isRead: false,
            isArchived: false,
          })
        ) {
          mutated = true
        }
      })
    })
  }

  // 3. Legitimate Payment Records source ONLY (never infer paid from Delivered order status)
  const payments = readSellerPaymentRecords(applicationId)
  payments.forEach((tx) => {
    if (!tx?.orderId && !tx?.transactionId) return
    const txKeyId = tx.transactionId || tx.orderId
    const txStatus = (tx.status || 'pending').toLowerCase()
    const isPaid = txStatus === 'paid'

    if (
      appendNotificationIfNew(allNotifs, {
        id: makeNotifId(),
        eventKey: `payment:${txKeyId}:${txStatus}`,
        applicationId,
        category: NOTIFICATION_CATEGORIES.PAYMENTS,
        titleKey: isPaid ? 'sn_evt_pay_paid_title' : 'sn_evt_pay_status_title',
        descKey: isPaid ? 'sn_evt_pay_paid_desc' : 'sn_evt_pay_status_desc',
        params: {
          orderId: tx.orderId || '',
          amount: Number(tx.amount) || 0,
          status: txStatus,
        },
        relatedEntityId: tx.orderId || txKeyId,
        actionTo: '/seller/earnings',
        isDemoData: Boolean(tx.isDemoData),
        createdAt: tx.paymentDate || new Date().toISOString(),
        isRead: false,
        isArchived: false,
      })
    ) {
      mutated = true
    }
  })

  if (mutated) {
    writeAllNotifications(allNotifs)
  }

  return allNotifs
    .filter((n) => n.applicationId === applicationId && !n.isArchived)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

/**
 * Records explicit product publish/unpublish/update events emitted from Seller Product Management UI.
 */
export function recordSellerProductChangeNotification({ applicationId, prevProduct, nextProduct }) {
  if (typeof window === 'undefined' || !applicationId || !nextProduct?.id) return
  const prefs = readSellerPreferencesForApp(applicationId)
  if (!prefs.productUpdateNotifications) return

  const allNotifs = readAllRawNotifications()
  const timestamp = nextProduct.updatedAt || new Date().toISOString()
  let mutated = false

  if (prevProduct && prevProduct.status !== nextProduct.status) {
    const isNowPub = nextProduct.status === 'published'
    if (
      appendNotificationIfNew(allNotifs, {
        id: makeNotifId(),
        eventKey: `product:${nextProduct.id}:${isNowPub ? 'published' : 'unpublished'}:${timestamp}`,
        applicationId,
        category: NOTIFICATION_CATEGORIES.PRODUCTS,
        titleKey: isNowPub ? 'sn_evt_prod_pub_title' : 'sn_evt_prod_unpub_title',
        descKey: isNowPub ? 'sn_evt_prod_pub_desc' : 'sn_evt_prod_unpub_desc',
        params: { nameEn: nextProduct.nameEn, nameOr: nextProduct.nameOr || '' },
        relatedEntityId: nextProduct.id,
        actionTo: `/seller/products/${encodeURIComponent(nextProduct.id)}/edit`,
        isDemoData: false,
        createdAt: timestamp,
        isRead: false,
        isArchived: false,
      })
    ) {
      mutated = true
    }
  } else if (prevProduct && prevProduct.status === nextProduct.status) {
    if (
      appendNotificationIfNew(allNotifs, {
        id: makeNotifId(),
        eventKey: `product:${nextProduct.id}:updated:${timestamp}`,
        applicationId,
        category: NOTIFICATION_CATEGORIES.PRODUCTS,
        titleKey: 'sn_evt_prod_upd_title',
        descKey: 'sn_evt_prod_upd_desc',
        params: { nameEn: nextProduct.nameEn, nameOr: nextProduct.nameOr || '' },
        relatedEntityId: nextProduct.id,
        actionTo: `/seller/products/${encodeURIComponent(nextProduct.id)}/edit`,
        isDemoData: false,
        createdAt: timestamp,
        isRead: false,
        isArchived: false,
      })
    ) {
      mutated = true
    }
  }

  if (mutated) {
    writeAllNotifications(allNotifs)
  }
  syncSellerNotificationsForApplication(applicationId)
}

/**
 * Adds an explicitly labelled DEMO sample platform announcement when requested manually.
 * Never claims government grants, schemes, or real official communications.
 */
export function addDemoPlatformAnnouncement(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return []
  const allNotifs = readAllRawNotifications()
  const added = appendNotificationIfNew(allNotifs, {
    id: makeNotifId(),
    eventKey: `platform:demo_tip_packaging`,
    applicationId,
    category: NOTIFICATION_CATEGORIES.PLATFORM,
    titleKey: 'sn_evt_plat_demo_title',
    descKey: 'sn_evt_plat_demo_desc',
    params: {},
    relatedEntityId: 'demo-announcement',
    actionTo: '/about',
    isDemoData: true,
    createdAt: new Date().toISOString(),
    isRead: false,
    isArchived: false,
  })
  if (added) {
    writeAllNotifications(allNotifs)
  }
  return readNotificationsForApplication(applicationId)
}

export function markNotificationAsRead(notificationId, applicationId) {
  if (!notificationId || !applicationId) return []
  const allNotifs = readAllRawNotifications().map((n) =>
    n.id === notificationId && n.applicationId === applicationId ? { ...n, isRead: true } : n
  )
  writeAllNotifications(allNotifs)
  return readNotificationsForApplication(applicationId)
}

export function markAllNotificationsAsRead(applicationId) {
  if (!applicationId) return []
  const allNotifs = readAllRawNotifications().map((n) =>
    n.applicationId === applicationId && !n.isArchived ? { ...n, isRead: true } : n
  )
  writeAllNotifications(allNotifs)
  return readNotificationsForApplication(applicationId)
}

export function archiveNotificationById(notificationId, applicationId) {
  if (!notificationId || !applicationId) return []
  const allNotifs = readAllRawNotifications().map((n) =>
    n.id === notificationId && n.applicationId === applicationId
      ? { ...n, isArchived: true, isRead: true }
      : n
  )
  writeAllNotifications(allNotifs)
  return readNotificationsForApplication(applicationId)
}

export function archiveAllNotificationsForApplication(applicationId) {
  if (!applicationId) return []
  const allNotifs = readAllRawNotifications().map((n) =>
    n.applicationId === applicationId ? { ...n, isArchived: true, isRead: true } : n
  )
  writeAllNotifications(allNotifs)
  return []
}
