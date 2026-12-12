import { useLanguage } from '../../../hooks/useLanguage'
import { getOrderStatusMeta } from '../../../utils/sellerOrderHelpers'

/**
 * Consistent order status pill with optional explicit DEMO DATA indicator.
 */
export function SellerOrderStatusBadge({ status, isDemoData = false, orderId }) {
  const { t } = useLanguage()
  const meta = getOrderStatusMeta(status, t)

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        data-so-status-badge={orderId || status}
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${meta.badgeClass}`}
      >
        {meta.label}
      </span>
      {isDemoData ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-tertiary-container/70 border border-mustard text-[10px] font-bold uppercase tracking-wider text-on-tertiary-container whitespace-nowrap">
          {t('so_demo_badge')}
        </span>
      ) : null}
    </div>
  )
}
