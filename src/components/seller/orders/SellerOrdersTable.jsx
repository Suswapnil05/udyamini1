import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { enrichOrderItemsWithSellerCatalog } from '../../../data/sellerOrdersData'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate, getPaymentMethodLabel } from '../../../utils/sellerOrderHelpers'
import { SellerOrderStatusBadge } from './SellerOrderStatusBadge'

/**
 * Seller orders table engineered to fit comfortably at 1440px inside SellerLayout
 * without horizontal clipping or hidden action buttons.
 */
export function SellerOrdersTable({ orders, applicationId }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3">
        <h2 className="font-title font-semibold text-base text-on-surface">{t('so_table_title')}</h2>
        <span className="text-xs font-medium text-on-surface-variant tabular-nums">
          {orders.length} {t('so_orders_count_label')}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs uppercase tracking-wide text-on-surface-variant">
              <th className="py-3 pl-3 pr-1.5 font-semibold">{t('so_th_order_id')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_date')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_customer')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_products')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_total')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_payment')}</th>
              <th className="py-3 px-1.5 font-semibold">{t('so_th_status')}</th>
              <th className="py-3 pl-1.5 pr-3 font-semibold text-right">{t('so_th_action')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {orders.map((order) => {
              const items = enrichOrderItemsWithSellerCatalog(order.items, applicationId)
              const primaryItem = items[0]
              const primaryTitle = primaryItem
                ? (isOr && primaryItem.nameOr ? primaryItem.nameOr : primaryItem.nameEn)
                : '—'
              const extraItemsCount = Math.max(0, items.length - 1)
              const totalUnits = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)

              return (
                <tr
                  key={order.orderId}
                  data-seller-order-row={order.orderId}
                  className="hover:bg-surface-container-low/40 align-middle"
                >
                  <td className="py-3 pl-3 pr-1.5 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label font-semibold text-xs text-primary tabular-nums">
                        #{order.orderId}
                      </span>
                      {order.isDemoData ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-tertiary">
                          {t('so_demo_badge')}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {formatOrderDate(order.orderDate, language)}
                  </td>

                  <td className="py-3 px-1.5 max-w-[125px]">
                    <div className="min-w-0">
                      <p className="font-medium text-on-surface truncate">
                        {order.customer?.name || '—'}
                      </p>
                      {order.customer?.district ? (
                        <p className="text-[11px] text-on-surface-variant truncate">
                          {order.customer.district}
                        </p>
                      ) : null}
                    </div>
                  </td>

                  <td className="py-3 px-1.5 max-w-[160px]">
                    <div className="min-w-0">
                      <p className="font-medium text-on-surface truncate">{primaryTitle}</p>
                      <p className="text-[11px] text-on-surface-variant tabular-nums">
                        {totalUnits} {t('so_units_label')}
                        {extraItemsCount > 0 ? ` • +${extraItemsCount} ${t('so_more_items')}` : ''}
                      </p>
                    </div>
                  </td>

                  <td className="py-3 px-1.5 font-title font-semibold text-on-surface tabular-nums whitespace-nowrap">
                    ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}
                  </td>

                  <td className="py-3 px-1.5 text-xs text-on-surface-variant max-w-[105px]">
                    <span className="line-clamp-2">{getPaymentMethodLabel(order.paymentMethod, t)}</span>
                  </td>

                  <td className="py-3 px-1.5 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <SellerOrderStatusBadge status={order.status} orderId={order.orderId} />
                      {order.shipping?.shipmentStatus === 'delivery_failed' ||
                      order.shipping?.shipmentStatus === 'returned_to_seller' ? (
                        <span className="text-[10px] font-semibold text-error">
                          {t(`sd_status_${order.shipping.shipmentStatus}`)}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td className="py-3 pl-1.5 pr-3 text-right whitespace-nowrap">
                    <Link
                      to={`/seller/orders/${encodeURIComponent(order.orderId)}`}
                      data-so-view-details={order.orderId}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('so_view_details')}</span>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
