import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { resolveShipmentStatus } from '../../../data/sellerDeliveryData'
import { enrichOrderItemsWithSellerCatalog } from '../../../data/sellerOrdersData'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  formatShipmentDateValue,
  getNextPrimaryActionForShipment,
} from '../../../utils/sellerDeliveryHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { SellerShipmentStatusBadge } from './SellerShipmentStatusBadge'

const PAGE_SIZE = 10

/**
 * Desktop Shipment Management table displaying all required shipment columns,
 * genuine courier/tracking/expected-date states (without fabrication), and quick actions.
 */
export function SellerDeliveryTable({
  shipments,
  applicationId,
  page,
  selectedOrderId = '',
  onSelectShipment,
  onPageChange,
  onTriggerAction,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const totalPages = Math.max(1, Math.ceil(shipments.length / PAGE_SIZE))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const visibleRows = shipments.slice(startIdx, startIdx + PAGE_SIZE)

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3">
        <h2 className="font-title font-semibold text-base text-on-surface">
          {t('sd_table_title')}
        </h2>
        <span className="text-xs font-medium text-on-surface-variant tabular-nums">
          {shipments.length} {t('sd_shipments_count_label')}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-left border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low/60 text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-2.5 pl-2.5 pr-1 font-semibold w-[11%]">{t('sd_th_order_id')}</th>
              <th className="py-2.5 px-1 font-semibold w-[9%]">{t('sd_th_customer')}</th>
              <th className="py-2.5 px-1 font-semibold w-[11%]">{t('sd_th_products')}</th>
              <th className="py-2.5 px-1 font-semibold w-[8%]">{t('sd_th_order_date')}</th>
              <th className="py-2.5 px-1 font-semibold w-[11%]">{t('sd_th_address')}</th>
              <th className="py-2.5 px-1 font-semibold w-[12%]">{t('sd_th_status')}</th>
              <th className="py-2.5 px-1 font-semibold w-[8%]">{t('sd_th_courier')}</th>
              <th className="py-2.5 px-1 font-semibold w-[9%]">{t('sd_th_tracking')}</th>
              <th className="py-2.5 px-1 font-semibold w-[7%]">{t('sd_th_eta')}</th>
              <th className="py-2.5 pl-1 pr-2.5 font-semibold text-right w-[14%]">{t('sd_th_action')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {visibleRows.map((order) => {
              const shipStatus = resolveShipmentStatus(order)
              const items = enrichOrderItemsWithSellerCatalog(order.items, applicationId)
              const primaryItem = items[0]
              const primaryTitle = primaryItem
                ? (isOr && primaryItem.nameOr ? primaryItem.nameOr : primaryItem.nameEn)
                : '—'
              const extraCount = Math.max(0, items.length - 1)
              const totalUnits = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)
              const addressParts = [order.customer?.address, order.customer?.district, order.customer?.pinCode]
                .filter(Boolean)
                .join(', ')

              const courier = order.shipping?.courierName || ''
              const tracking = order.shipping?.trackingNumber || ''
              const eta = formatShipmentDateValue(order.shipping?.estimatedDelivery, language)
              const nextAct = getNextPrimaryActionForShipment(order, t)

              const isSelected = Boolean(selectedOrderId && order.orderId === selectedOrderId)
              return (
                <tr
                  key={order.orderId}
                  data-sd-row={order.orderId}
                  data-sd-row-selected={isSelected ? 'true' : 'false'}
                  onClick={() => onSelectShipment?.(order.orderId)}
                  className={`cursor-pointer transition-colors align-middle ${
                    isSelected
                      ? 'bg-primary-container/35 hover:bg-primary-container/45'
                      : 'hover:bg-surface-container-low/40'
                  }`}
                >
                  <td className="py-2.5 pl-2.5 pr-1">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-label font-semibold text-primary tabular-nums break-all leading-tight">
                        #{order.orderId}
                      </span>
                      {order.isDemoData ? (
                        <span className="text-[9px] font-bold uppercase tracking-wider text-tertiary">
                          {t('so_demo_badge')}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td className="py-2.5 px-1">
                    <p className="font-medium text-on-surface line-clamp-2 leading-tight">
                      {order.customer?.name || '—'}
                    </p>
                  </td>

                  <td className="py-2.5 px-1">
                    <p className="font-medium text-on-surface truncate">{primaryTitle}</p>
                    <p className="text-[10px] text-on-surface-variant tabular-nums">
                      {totalUnits} {t('so_units_label')}
                      {extraCount > 0 ? ` • +${extraCount}` : ''}
                    </p>
                  </td>

                  <td className="py-2.5 px-1 text-on-surface-variant tabular-nums leading-tight">
                    {formatOrderDate(order.orderDate, language)}
                  </td>

                  <td className="py-2.5 px-1">
                    <p className="text-on-surface-variant line-clamp-2 leading-tight">
                      {addressParts || '—'}
                    </p>
                  </td>

                  <td className="py-2.5 px-1">
                    <SellerShipmentStatusBadge status={shipStatus} orderId={order.orderId} />
                  </td>

                  <td className="py-2.5 px-1">
                    {courier ? (
                      <span className="font-medium text-on-surface line-clamp-2 leading-tight">{courier}</span>
                    ) : (
                      <span className="text-on-surface-variant italic">{t('sd_not_assigned')}</span>
                    )}
                  </td>

                  <td className="py-2.5 px-1">
                    {tracking ? (
                      <span className="font-mono text-on-surface break-all leading-tight">{tracking}</span>
                    ) : (
                      <span className="text-on-surface-variant">—</span>
                    )}
                  </td>

                  <td className="py-2.5 px-1 tabular-nums leading-tight">
                    {eta ? (
                      <span className="text-on-surface font-medium">{eta}</span>
                    ) : (
                      <span className="text-on-surface-variant">—</span>
                    )}
                  </td>

                  <td className="py-2.5 pl-1 pr-2.5 text-right">
                    <div className="inline-flex flex-col items-end gap-1">
                      {nextAct ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onTriggerAction(order, nextAct.nextStatus)
                          }}
                          data-sd-quick-action={order.orderId}
                          className="px-2 py-1 rounded-md bg-primary text-on-primary hover:opacity-90 text-[10px] font-semibold cursor-pointer leading-tight text-center"
                        >
                          {nextAct.label}
                        </button>
                      ) : null}
                      <Link
                        to={`/seller/delivery/${encodeURIComponent(order.orderId)}`}
                        onClick={(e) => e.stopPropagation()}
                        data-sd-view-details={order.orderId}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-primary text-primary hover:bg-surface-container text-[10px] font-semibold whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>{t('sd_view_btn')}</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex items-center justify-between text-xs text-on-surface-variant">
          <span className="tabular-nums">
            {t('sd_page_label')} {safePage} / {totalPages}
          </span>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('sd_prev_page')}</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface disabled:opacity-45 cursor-pointer"
            >
              <span>{t('sd_next_page')}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
