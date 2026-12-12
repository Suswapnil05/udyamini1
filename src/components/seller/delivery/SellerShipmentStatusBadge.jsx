import { useLanguage } from '../../../hooks/useLanguage'
import { getShipmentStatusMeta } from '../../../utils/sellerDeliveryHelpers'

/**
 * Bilingual status badge representing canonical SHG shipment states.
 */
export function SellerShipmentStatusBadge({ status, orderId }) {
  const { t } = useLanguage()
  const { label, badgeClass } = getShipmentStatusMeta(status, t)

  return (
    <span
      data-sd-status-badge={orderId || status}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badgeClass}`}
    >
      {label}
    </span>
  )
}
