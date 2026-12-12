import {
  Building2,
  Calendar,
  CreditCard,
  History,
  ImageOff,
  IndianRupee,
  Package,
  Truck,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate, getPaymentMethodLabel } from '../../../utils/sellerOrderHelpers'
import { DataSourceBadge } from '../applications/ApplicationStatusBadge'
import {
  AdminDeliveryStatusBadge,
  AdminOrderStatusBadge,
  AdminPaymentStatusBadge,
} from './OrderStatusBadges'

function ItemThumb({ src, alt }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <span className="w-10 h-10 rounded-lg border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0 text-on-surface-variant">
        <ImageOff className="w-4 h-4" aria-hidden="true" />
      </span>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-10 h-10 rounded-lg border border-outline-variant object-cover shrink-0 bg-surface"
    />
  )
}

function DetailField({ label, value }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
        {label}
      </p>
      <p className="text-xs sm:text-sm font-medium text-on-surface break-words">{value || '—'}</p>
    </div>
  )
}

/**
 * Sections A through G of `/admin/orders/:id` including full Multi-SHG item & allocation split,
 * honest financial breakdown (Delivered != Paid, Collected != Settled), payment records,
 * delivery tracking, and genuine activity timeline.
 */
export function AdminOrderDetailSections({ order, dataSource, extraAuditEvents }) {
  const { language, t } = useLanguage()
  const fin = order.financials
  const pay = order.paymentDetails
  const ship = order.shipping
  const allAudit = [...(order.auditHistory || []), ...(extraAuditEvents || [])]
  const unavail = t('sa_unavailable')

  return (
    <div className="space-y-gutter-lg">
      {/* SECTION A — ORDER OVERVIEW */}
      <section
        data-admo-sec-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                {order.orderId}
              </span>
              <DataSourceBadge dataSource={order.dataSource} />
              {order.isMultiShg ? (
                <span
                  data-admo-detail-multi-badge
                  className="px-2 py-0.5 rounded bg-surface-container text-primary border border-primary/30 text-[10px] font-bold uppercase"
                >
                  {t('admo_multi_shg_tag')} ({order.shgAllocations.length})
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                {t('adms_col_order_date')}:{' '}
                <strong className="text-on-surface">
                  {order.orderDate ? formatOrderDate(order.orderDate, language, true) : '—'}
                </strong>
              </span>
              {order.updatedAt ? (
                <span>
                  {t('admp_fld_updated')}:{' '}
                  <strong className="text-on-surface">
                    {formatOrderDate(order.updatedAt, language, true)}
                  </strong>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminOrderStatusBadge status={order.orderStatus} />
            <AdminPaymentStatusBadge status={order.paymentStatus} />
            <AdminDeliveryStatusBadge status={order.deliveryStatus} />
          </div>
        </div>
      </section>

      {/* SECTION B — AUTHORIZED CUSTOMER INFORMATION */}
      <section
        data-admo-sec-customer
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <User className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admo_sec_customer')}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <DetailField label={t('admo_col_customer')} value={order.customer.fullName} />
          <DetailField
            label={t('adma_fld_mobile')}
            value={order.customer.mobile || t('adma_not_provided')}
          />
          <DetailField
            label={t('adma_fld_email')}
            value={order.customer.email || t('adma_not_provided')}
          />
          <div className="sm:col-span-3">
            <DetailField
              label={t('admo_fld_ship_addr')}
              value={
                [
                  order.customer.addressLine,
                  order.customer.landmark,
                  order.customer.district,
                  order.customer.state,
                  order.customer.pinCode ? `PIN ${order.customer.pinCode}` : '',
                ]
                  .filter(Boolean)
                  .join(', ') || t('adma_not_provided')
              }
            />
          </div>
        </div>
      </section>

      {/* SECTION C — ORDERED PRODUCTS & MULTI-SHG SELLER BREAKDOWN */}
      <section
        data-admo-sec-items
        className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
      >
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admo_sec_items')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {order.items.length} {t('admo_items_count')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[10px] uppercase tracking-wide text-on-surface-variant">
                <th className="py-2.5 pl-4 pr-2 font-semibold">{t('admp_col_product')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('admo_fld_shg')}</th>
                <th className="py-2.5 px-2 font-semibold text-right">{t('admo_fld_qty')}</th>
                <th className="py-2.5 px-2 font-semibold text-right">{t('admo_fld_unit_price')}</th>
                <th className="py-2.5 pl-2 pr-4 font-semibold text-right">{t('admo_fld_line_total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {order.items.map((it, idx) => (
                <tr key={`${it.productId || it.nameEn}-${idx}`} data-admo-item-row={idx}>
                  <td className="py-2.5 pl-4 pr-2 max-w-[230px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ItemThumb src={it.image} alt={it.nameEn} />
                      <div className="min-w-0">
                        {it.productId ? (
                          <Link
                            to={`/admin/products/${encodeURIComponent(it.productId)}?source=${encodeURIComponent(dataSource)}`}
                            data-admo-item-prod-link={it.productId}
                            className="font-semibold text-primary hover:underline block truncate"
                          >
                            {language === 'or' && it.nameOr ? it.nameOr : it.nameEn}
                          </Link>
                        ) : (
                          <p className="font-semibold text-on-surface truncate">
                            {language === 'or' && it.nameOr ? it.nameOr : it.nameEn}
                          </p>
                        )}
                        <p className="text-[10px] font-mono text-on-surface-variant">
                          {it.productId || '—'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 max-w-[170px]">
                    {it.shgId ? (
                      <Link
                        to={`/admin/shgs/${encodeURIComponent(it.shgId)}?source=${encodeURIComponent(dataSource)}`}
                        data-admo-item-shg-link={it.shgId}
                        className="font-medium text-primary hover:underline block truncate"
                      >
                        {it.shgName}
                      </Link>
                    ) : (
                      <span className="font-medium text-on-surface block truncate">{it.shgName}</span>
                    )}
                    <p className="text-[10px] text-on-surface-variant">
                      {it.applicationId || it.shgId || '—'}
                    </p>
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{it.quantity}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{formatInr(it.unitPrice)}</td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-primary tabular-nums">
                    {formatInr(it.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Multi-SHG Split Subtotals & Seller-Specific Fulfillment/Settlement */}
        {order.shgAllocations.length > 0 ? (
          <div
            data-admo-shg-allocations
            className="p-4 border-t border-outline-variant bg-surface-container-low/40 space-y-2.5"
          >
            <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('admo_shg_alloc_title')}</span>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {order.shgAllocations.map((alloc, i) => (
                <div
                  key={`${alloc.shgId || alloc.shgName}-${i}`}
                  data-admo-alloc-card={alloc.shgId || i}
                  className="rounded-xl border border-outline-variant bg-surface p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    {alloc.shgId ? (
                      <Link
                        to={`/admin/shgs/${encodeURIComponent(alloc.shgId)}?source=${encodeURIComponent(dataSource)}`}
                        className="font-semibold text-primary hover:underline truncate"
                      >
                        {alloc.shgName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-on-surface truncate">{alloc.shgName}</span>
                    )}
                    <span className="font-bold text-primary tabular-nums">
                      {formatInr(alloc.itemsSubtotal)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant">
                    <span>
                      {t('admo_col_deliv_st')}:{' '}
                      <strong className="text-on-surface">{t(`admo_deliv_${alloc.shipmentStatus}`)}</strong>
                    </span>
                    <span>
                      {t('adms_col_settlement')}:{' '}
                      <strong className="text-on-surface">
                        {formatInr(alloc.settledAmount)} ({t(`admo_pay_${alloc.settlementStatus}`)})
                      </strong>
                    </span>
                  </div>
                  {alloc.trackingId ? (
                    <p className="text-[10px] font-mono text-on-surface-variant">
                      {alloc.courierName ? `${alloc.courierName} • ` : ''}
                      {alloc.trackingId}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* SECTION D & E — FINANCIAL BREAKDOWN & PAYMENT DETAILS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <section
          data-admo-sec-financials
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
        >
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <IndianRupee className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admo_sec_financials')}</span>
          </h2>
          <dl className="space-y-2 text-xs tabular-nums">
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_subtotal')}</dt>
              <dd className="font-medium text-on-surface">{formatInr(fin.itemSubtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_delivery')}</dt>
              <dd className="font-medium text-on-surface">{formatInr(fin.deliveryCharge)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_discount')}</dt>
              <dd className="font-medium text-on-surface">{formatInr(fin.discount + fin.couponDiscount)}</dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant font-bold text-sm">
              <dt className="text-on-surface">{t('admo_fin_total')}</dt>
              <dd className="text-primary">{formatInr(fin.totalAmount)}</dd>
            </div>
            <div className="flex justify-between pt-1">
              <dt className="text-on-surface-variant">{t('admo_fin_collected')}</dt>
              <dd className="font-semibold text-on-surface">{formatInr(fin.actualPaymentCollected)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_refund')}</dt>
              <dd className="font-semibold text-error">
                {fin.refundAmount !== null ? formatInr(fin.refundAmount) : t('adma_not_provided')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_commission')}</dt>
              <dd className="text-tertiary font-semibold">
                {fin.platformCommission !== null ? formatInr(fin.platformCommission) : t('admo_not_configured')}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_settled')}</dt>
              <dd className="font-semibold text-primary">{formatInr(fin.shgSettlementAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admo_fin_pending_settle')}</dt>
              <dd className="font-semibold text-on-surface">{formatInr(fin.pendingSettlementAmount)}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant">
            {t('admo_fin_honest_note')}
          </p>
        </section>

        <section
          data-admo-sec-payment
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
        >
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <CreditCard className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admo_sec_payment')}</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <DetailField
              label={t('admo_fld_pay_method')}
              value={getPaymentMethodLabel(order.paymentMethod, t)}
            />
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                {t('admo_col_payment')}
              </p>
              <AdminPaymentStatusBadge status={order.paymentStatus} />
            </div>
            <DetailField
              label={t('admo_fld_tx_ref')}
              value={pay.transactionReference || unavail}
            />
            <DetailField
              label={t('admo_fld_paid_at')}
              value={pay.paidAt ? formatOrderDate(pay.paidAt, language, true) : unavail}
            />
          </div>

          <div className="pt-2 border-t border-outline-variant space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
              {t('admo_fld_settlement_records')}
            </p>
            {pay.settlementRecords.length === 0 ? (
              <p className="text-xs text-on-surface-variant">{t('admo_settlement_none')}</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {pay.settlementRecords.map((sr) => (
                  <li
                    key={sr.id}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-mono font-semibold text-on-surface">{sr.id}</p>
                      <p className="text-[11px] text-on-surface-variant">{sr.shgName}</p>
                    </div>
                    <span className="font-bold text-primary tabular-nums">{formatInr(sr.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* SECTION F — DELIVERY & TRACKING */}
      <section
        data-admo-sec-delivery
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <Truck className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admo_sec_delivery')}</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
              {t('admo_col_deliv_st')}
            </p>
            <AdminDeliveryStatusBadge status={order.deliveryStatus} />
          </div>
          <DetailField
            label={t('admo_fld_courier')}
            value={ship.courierPartner || t('adma_not_provided')}
          />
          <DetailField
            label={t('admo_fld_tracking')}
            value={ship.trackingId || t('adma_not_provided')}
          />
          <DetailField
            label={t('admo_fld_dispatch_dt')}
            value={ship.dispatchDate ? formatOrderDate(ship.dispatchDate, language, true) : '—'}
          />
          <DetailField
            label={t('admo_fld_exp_deliv')}
            value={
              ship.expectedDeliveryDate ? formatOrderDate(ship.expectedDeliveryDate, language) : '—'
            }
          />
          <DetailField
            label={t('admo_fld_act_deliv')}
            value={ship.actualDeliveryDate ? formatOrderDate(ship.actualDeliveryDate, language, true) : '—'}
          />
        </div>

        {ship.failureReason || ship.returnReason ? (
          <div className="rounded-xl border border-error/35 bg-secondary-container/40 px-3.5 py-2 text-xs text-error">
            <strong>{t('admo_fld_exception')}: </strong>
            <span>{ship.failureReason || ship.returnReason}</span>
          </div>
        ) : null}
      </section>

      {/* SECTION G — GENUINE ACTIVITY & AUDIT HISTORY */}
      <section
        data-admo-sec-history
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <History className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admo_sec_history')}</span>
        </h2>

        {allAudit.length === 0 ? (
          <div
            data-admo-history-empty
            className="rounded-xl border border-dashed border-outline bg-surface-container-low p-4 text-xs text-on-surface-variant"
          >
            {t('admo_history_empty')}
          </div>
        ) : (
          <ul className="space-y-2">
            {allAudit.map((evt, idx) => (
              <li
                key={evt.id || idx}
                data-admo-history-item={evt.id || idx}
                className="rounded-xl border border-outline-variant bg-surface-container-low/60 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-bold uppercase text-on-surface-variant">
                      {evt.type || evt.status || 'event'}
                    </span>
                    {evt.isDemoData ? (
                      <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                        {t('adm_demo_short')}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-medium text-on-surface pt-0.5">
                    {evt.noteKey ? t(evt.noteKey) : evt.noteText || evt.note || '—'}
                  </p>
                  {evt.reasonText ? (
                    <p className="text-[11px] text-secondary">{evt.reasonText}</p>
                  ) : null}
                </div>
                <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                  {evt.timestamp || evt.updatedAt
                    ? formatOrderDate(evt.timestamp || evt.updatedAt, language, true)
                    : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
