import { Megaphone, Package, ReceiptText, Wallet } from 'lucide-react'
import { NOTIFICATION_CATEGORIES } from '../data/sellerNotificationsData'
import { formatInr, getPaymentStatusMeta } from './sellerEarningsHelpers'
import { getOrderStatusMeta } from './sellerOrderHelpers'

/**
 * Returns icon, badge label, and design tokens for each notification category.
 */
export function getNotificationCategoryMeta(category, t) {
  switch (category) {
    case NOTIFICATION_CATEGORIES.ORDERS:
      return {
        label: t('sn_cat_orders'),
        Icon: ReceiptText,
        iconBoxClass: 'bg-secondary-container text-secondary',
      }
    case NOTIFICATION_CATEGORIES.PRODUCTS:
      return {
        label: t('sn_cat_products'),
        iconBoxClass: 'bg-primary-container text-primary',
        Icon: Package,
      }
    case NOTIFICATION_CATEGORIES.PAYMENTS:
      return {
        label: t('sn_cat_payments'),
        iconBoxClass: 'bg-tertiary-container text-tertiary',
        Icon: Wallet,
      }
    case NOTIFICATION_CATEGORIES.PLATFORM:
    default:
      return {
        label: t('sn_cat_platform'),
        iconBoxClass: 'bg-surface-container text-primary',
        Icon: Megaphone,
      }
  }
}

/**
 * Interpolates localized notification title, description, and action CTA label
 * cleanly using LanguageContext keys without hardcoding English text or leaking PII.
 */
export function formatNotificationCopy(notif, language, t) {
  const p = notif?.params || {}
  const isOr = language === 'or'
  const productName = (isOr && p.nameOr ? p.nameOr : p.nameEn) || ''

  const orderStatusText = p.status ? getOrderStatusMeta(p.status, t).label : ''
  const shipmentStatusText = p.shipmentStatus ? t(`sd_status_${p.shipmentStatus}`) : ''
  const payStatusText = p.status ? getPaymentStatusMeta(p.status, t).label : ''
  const amountText = p.amount !== undefined ? formatInr(p.amount) : formatInr(p.totalAmount)

  const replaceTokens = (template) =>
    String(template || '')
      .replace(/\{orderId\}/g, p.orderId || '')
      .replace(/\{productName\}/g, productName)
      .replace(/\{stock\}/g, String(p.stock ?? 0))
      .replace(/\{amount\}/g, amountText)
      .replace(/\{shipmentStatus\}/g, shipmentStatusText)
      .replace(/\{status\}/g, notif.category === NOTIFICATION_CATEGORIES.PAYMENTS ? payStatusText : orderStatusText)

  let actionLabel = ''
  if (notif.actionTo) {
    if (notif.actionTo.startsWith('/seller/delivery')) actionLabel = t('sn_action_view_delivery')
    else if (notif.category === NOTIFICATION_CATEGORIES.ORDERS) actionLabel = t('sn_action_view_order')
    else if (notif.category === NOTIFICATION_CATEGORIES.PRODUCTS) actionLabel = t('sn_action_view_product')
    else if (notif.category === NOTIFICATION_CATEGORIES.PAYMENTS) actionLabel = t('sn_action_view_earnings')
    else actionLabel = t('sn_action_learn_more')
  }

  return {
    title: replaceTokens(t(notif.titleKey)),
    description: replaceTokens(t(notif.descKey)),
    actionLabel,
  }
}
