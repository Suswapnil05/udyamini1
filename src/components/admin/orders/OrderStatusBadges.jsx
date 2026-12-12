import { PAYMENT_STATUS } from '../../../data/sellerEarningsData'
import { SHIPMENT_STATUS } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'
import { getOrderStatusMeta } from '../../../utils/sellerOrderHelpers'

const PAY_BADGE_MAP = {
  [PAYMENT_STATUS.PAID]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [PAYMENT_STATUS.PROCESSING]:
    'bg-surface-container text-primary border border-primary/25',
  [PAYMENT_STATUS.PENDING]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [PAYMENT_STATUS.FAILED]: 'bg-secondary-container text-error border border-error/35',
}

const DELIV_BADGE_MAP = {
  [SHIPMENT_STATUS.NEW_ORDER]:
    'bg-surface-container-low text-on-surface-variant border border-outline-variant',
  [SHIPMENT_STATUS.READY_TO_PACK]:
    'bg-tertiary-container/60 text-on-tertiary-container border border-mustard/50',
  [SHIPMENT_STATUS.PACKED]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/70',
  [SHIPMENT_STATUS.DISPATCHED]:
    'bg-surface-container text-primary border border-primary/30',
  [SHIPMENT_STATUS.IN_TRANSIT]:
    'bg-surface-container text-primary border border-primary/45',
  [SHIPMENT_STATUS.DELIVERED]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [SHIPMENT_STATUS.DELIVERY_FAILED]:
    'bg-secondary-container text-error border border-error/45',
  [SHIPMENT_STATUS.RETURNED_TO_SELLER]:
    'bg-secondary-container/80 text-secondary border border-secondary/45',
  cancelled: 'bg-surface-container-highest text-error border border-error/30',
}

export function AdminOrderStatusBadge({ status }) {
  const { t } = useLanguage()
  const meta = getOrderStatusMeta(status, t)
  return (
    <span
      data-admo-order-badge={status}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  )
}

export function AdminPaymentStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || PAYMENT_STATUS.PENDING
  return (
    <span
      data-admo-pay-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        PAY_BADGE_MAP[key] || PAY_BADGE_MAP[PAYMENT_STATUS.PENDING]
      }`}
    >
      {t(`admo_pay_${key}`)}
    </span>
  )
}

export function AdminDeliveryStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || SHIPMENT_STATUS.NEW_ORDER
  return (
    <span
      data-admo-deliv-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        DELIV_BADGE_MAP[key] || DELIV_BADGE_MAP[SHIPMENT_STATUS.NEW_ORDER]
      }`}
    >
      {t(`admo_deliv_${key}`)}
    </span>
  )
}
