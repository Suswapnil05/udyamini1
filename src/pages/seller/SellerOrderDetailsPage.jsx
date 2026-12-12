import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Package,
  ShieldAlert,
  Truck,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { SellerOrderCancelModal } from '../../components/seller/orders/SellerOrderCancelModal'
import { SellerOrderStatusBadge } from '../../components/seller/orders/SellerOrderStatusBadge'
import { SmartImage } from '../../components/ui/SmartImage'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import {
  enrichOrderItemsWithSellerCatalog,
  findSellerOrderById,
  isValidOrderTransition,
  ORDER_STATUS,
  ORDER_STATUS_LIST,
  transitionSellerOrderStatus,
} from '../../data/sellerOrdersData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import {
  findSellerOrderFromSupabase,
  transitionSellerOrderStatusInSupabase,
} from '../../services/sellerBackendService'
import {
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentMethodLabel,
} from '../../utils/sellerOrderHelpers'

const ACTIVE_APP_SESSION_KEY = 'udyamini_active_seller_app'

function resolveActiveAppId(applications) {
  if (!Array.isArray(applications) || applications.length === 0) return ''
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY)
    if (saved && applications.some((app) => app.applicationId === saved)) {
      return saved
    }
  } catch {
    // Ignore storage read issues
  }
  return applications[0].applicationId
}

/**
 * Seller Order Details (/seller/orders/:id) with strict SHG ownership verification,
 * valid lifecycle transitions, cancellation confirmation dialog, honest shipping view,
 * and preserved status history.
 */
export function SellerOrderDetailsPage() {
  const { id } = useParams()
  const decodedId = id ? decodeURIComponent(id) : ''
  const { language, t } = useLanguage()
  const { isAuthenticated, shgs } = useAuth()
  const activeShgId = shgs?.[0]?.id || null
  const isOr = language === 'or'

  const applications = useMemo(() => readSavedShgApplications(), [])
  const activeAppId = useMemo(() => resolveActiveAppId(applications), [applications])

  const [order, setOrder] = useState(() =>
    isSupabaseConfigured && isAuthenticated ? null : findSellerOrderById(decodedId, activeAppId)
  )
  const [feedback, setFeedback] = useState(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || !activeShgId || !decodedId) {
      return undefined
    }
    let active = true
    findSellerOrderFromSupabase(decodedId, activeShgId).then((loaded) => {
      if (active) setOrder(loaded)
    })
    return () => {
      active = false
    }
  }, [decodedId, isAuthenticated, activeShgId])

  const enrichedItems = useMemo(
    () => (order ? enrichOrderItemsWithSellerCatalog(order.items, activeAppId) : []),
    [order, activeAppId]
  )

  const handleAttemptTransition = async (nextStatus, noteText = '') => {
    if (!order) return

    if (nextStatus === ORDER_STATUS.CANCELLED && !cancelDialogOpen) {
      setCancelDialogOpen(true)
      return
    }

    if (isSupabaseConfigured && isAuthenticated && order.dbShgOrderId) {
      const res = await transitionSellerOrderStatusInSupabase({
        shgOrderId: order.dbShgOrderId,
        nextStatus,
        note: noteText,
      })
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error || 'Unable to update order status.' })
        return
      }
      const refreshed = await findSellerOrderFromSupabase(decodedId, activeShgId)
      if (refreshed) setOrder(refreshed)
      setCancelDialogOpen(false)
      setFeedback({
        type: 'success',
        message: `${t('so_status_updated_prefix')} ${getOrderStatusMeta(nextStatus, t).label}.`,
      })
      return
    }

    if (!activeAppId) return
    const result = transitionSellerOrderStatus({
      orderId: order.orderId,
      applicationId: activeAppId,
      nextStatus,
      note: noteText,
    })

    if (!result.ok) {
      setFeedback({ type: 'error', message: t(result.errorKey) })
      return
    }

    setOrder(result.order)
    setCancelDialogOpen(false)
    setFeedback({
      type: 'success',
      message: `${t('so_status_updated_prefix')} ${getOrderStatusMeta(nextStatus, t).label}.`,
    })
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Link
          to="/seller/orders"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('so_back_to_orders')}</span>
        </Link>

        <section
          data-so-order-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-secondary-container text-secondary inline-flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </span>
          <h1 className="font-headline font-bold text-2xl text-on-surface">
            {t('so_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('so_not_found_desc')}
          </p>
          <Link
            to="/seller/orders"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            {t('so_back_to_orders')}
          </Link>
        </section>
      </div>
    )
  }

  const transitionActions = [
    {
      status: ORDER_STATUS.PROCESSING,
      label: t('so_action_mark_processing'),
      note: t('so_hist_note_processing'),
      btnClass: 'bg-tertiary text-on-tertiary hover:opacity-90',
    },
    {
      status: ORDER_STATUS.SHIPPED,
      label: t('so_action_mark_shipped'),
      note: t('so_hist_note_shipped'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: ORDER_STATUS.DELIVERED,
      label: t('so_action_mark_delivered'),
      note: t('so_hist_note_delivered'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: ORDER_STATUS.CANCELLED,
      label: t('so_action_cancel_order'),
      note: t('so_hist_note_cancelled'),
      btnClass: 'border border-error text-error bg-surface hover:bg-secondary-container/30',
    },
  ]

  const hasTrackingInfo = Boolean(
    order.shipping?.courierName ||
      order.shipping?.trackingNumber ||
      order.shipping?.dispatchDate ||
      order.shipping?.estimatedDelivery ||
      order.shipping?.failureReason
  )
  const historyList = Array.isArray(order.statusHistory) ? order.statusHistory : []

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col gap-2 pb-gutter-md border-b border-outline-variant">
        <Link
          to="/seller/orders"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('so_back_to_orders')}</span>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline font-bold text-3xl text-on-surface">
              {t('so_details_title')}
            </h1>
            <span className="font-label text-label-lg text-primary tabular-nums">
              #{order.orderId}
            </span>
            <SellerOrderStatusBadge
              status={order.status}
              isDemoData={Boolean(order.isDemoData)}
              orderId={order.orderId}
            />
          </div>
          <span className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
            {t('so_placed_on')} {formatOrderDate(order.orderDate, language, true)}
          </span>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          data-so-detail-feedback
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-error bg-secondary-container/60 text-on-secondary-container'
              : 'border-primary/30 bg-primary-container text-on-primary-container'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-error shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      {/* Customer Info + Order & Payment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('so_sec_customer')}</span>
          </h2>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">{t('so_cust_name')}</dt>
              <dd className="font-title font-semibold text-on-surface">{order.customer?.name || '—'}</dd>
            </div>

            {order.customer?.contactNumber ? (
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">
                  {t('so_cust_phone')}
                </dt>
                <dd className="text-on-surface tabular-nums">{order.customer.contactNumber}</dd>
              </div>
            ) : null}

            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">
                {t('so_cust_address')}
              </dt>
              <dd className="text-on-surface leading-relaxed">{order.customer?.address || '—'}</dd>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">
                  {t('so_cust_district')}
                </dt>
                <dd className="font-medium text-on-surface">{order.customer?.district || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('so_cust_pin')}</dt>
                <dd className="font-medium text-on-surface tabular-nums">
                  {order.customer?.pinCode || '—'}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant">
            {t('so_sec_order_payment')}
          </h2>

          <div className="grid grid-cols-2 gap-3 text-sm pb-3 border-b border-outline-variant">
            <div>
              <p className="text-xs text-on-surface-variant">{t('so_th_order_id')}</p>
              <p className="font-semibold text-primary tabular-nums">#{order.orderId}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{t('so_th_date')}</p>
              <p className="font-medium text-on-surface tabular-nums">
                {formatOrderDate(order.orderDate, language)}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{t('so_th_payment')}</p>
              <p className="font-medium text-on-surface">
                {getPaymentMethodLabel(order.paymentMethod, t)}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">{t('so_payment_status')}</p>
              <p className="font-medium text-on-surface text-xs">
                {order.paymentStatus || t('so_payment_unverified')}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>{t('so_sum_subtotal')}</span>
              <span className="tabular-nums font-medium text-on-surface">
                ₹{Number(order.subtotal || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>{t('so_sum_delivery')}</span>
              <span className="tabular-nums font-medium text-on-surface">
                ₹{Number(order.deliveryCharge || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>{t('so_sum_discount')}</span>
              <span className="tabular-nums font-medium text-primary">
                {Number(order.discount || 0) > 0
                  ? `-₹${Number(order.discount).toLocaleString('en-IN')}`
                  : '₹0'}
              </span>
            </div>
            <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
              <span className="font-title font-semibold text-base text-on-surface">
                {t('so_sum_total')}
              </span>
              <span className="font-headline font-bold text-2xl text-primary tabular-nums">
                ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Ordered Products (Integrated read-only with seller catalog) */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('so_sec_products')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant">{t('so_inventory_no_deduct_note')}</span>
        </div>

        <div className="divide-y divide-outline-variant">
          {enrichedItems.map((item, idx) => (
            <div key={`${item.sellerProductId || idx}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
              <SmartImage
                src={item.image}
                fallbackSrc={item.fallbackImage}
                alt={item.nameEn}
                loading="eager"
                className="w-16 h-16 rounded-xl object-cover border border-outline-variant shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-title font-semibold text-base text-on-surface">
                    {isOr && item.nameOr ? item.nameOr : item.nameEn}
                  </p>
                  {item.linkedSellerProduct ? (
                    <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[10px] font-semibold">
                      {t('so_catalog_linked_badge')}
                    </span>
                  ) : null}
                </div>
                {item.nameOr && !isOr ? (
                  <p lang="or" className="text-xs text-primary">
                    {item.nameOr}
                  </p>
                ) : null}
                <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
                  {t('so_qty_label')}: {item.quantity} × ₹{Number(item.unitPrice || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <p className="font-title font-semibold text-base text-on-surface tabular-nums shrink-0">
                ₹{Number(item.subtotal || 0).toLocaleString('en-IN')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Order Status Management Actions */}
      <section
        data-so-status-actions
        className="bg-surface-container border border-primary/20 rounded-2xl p-gutter-lg space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('so_sec_actions')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('so_actions_sub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {transitionActions.map((act) => {
            const allowed = isValidOrderTransition(order.status, act.status, order)
            return (
              <button
                key={act.status}
                type="button"
                aria-disabled={!allowed}
                data-so-transition-btn={act.status}
                onClick={() => handleAttemptTransition(act.status, act.note)}
                className={`min-h-[40px] px-4 rounded-lg font-label text-label-md transition-opacity ${
                  allowed
                    ? `${act.btnClass} cursor-pointer`
                    : 'bg-surface border border-outline-variant text-on-surface-variant opacity-45 cursor-not-allowed'
                }`}
              >
                {act.label}
              </button>
            )
          })}
        </div>

        <div className="text-xs text-on-surface-variant">
          {t('so_valid_flow_hint')}{' '}
          {ORDER_STATUS_LIST.map((st) => getOrderStatusMeta(st, t).label).join(' • ')}
        </div>
      </section>

      {/* Shipping & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <section
          data-so-shipping-card
          className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <Truck className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('so_sec_shipping')}</span>
          </h2>

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                {t('so_ship_status_label')}
              </p>
              <p className="font-medium text-on-surface mt-0.5">
                {order.shipping?.shipmentStatus
                  ? t(`sd_status_${order.shipping.shipmentStatus}`)
                  : getOrderStatusMeta(order.status, t).label}
              </p>
            </div>

            {hasTrackingInfo ? (
              <dl className="space-y-2.5">
                {order.shipping?.courierName ? (
                  <div>
                    <dt className="text-xs text-on-surface-variant">{t('so_ship_courier')}</dt>
                    <dd className="font-medium text-on-surface">{order.shipping.courierName}</dd>
                  </div>
                ) : null}
                {order.shipping?.trackingNumber ? (
                  <div>
                    <dt className="text-xs text-on-surface-variant">{t('so_ship_tracking')}</dt>
                    <dd className="font-mono text-on-surface">{order.shipping.trackingNumber}</dd>
                  </div>
                ) : null}
                {order.shipping?.dispatchDate ? (
                  <div>
                    <dt className="text-xs text-on-surface-variant">{t('sd_th_dispatch_date')}</dt>
                    <dd className="text-on-surface">{order.shipping.dispatchDate}</dd>
                  </div>
                ) : null}
                {order.shipping?.estimatedDelivery ? (
                  <div>
                    <dt className="text-xs text-on-surface-variant">{t('so_ship_eta')}</dt>
                    <dd className="text-on-surface">{order.shipping.estimatedDelivery}</dd>
                  </div>
                ) : null}
                {order.shipping?.failureReason ? (
                  <div>
                    <dt className="text-xs text-error">{t('sd_failure_reason_label')}</dt>
                    <dd className="text-error text-xs font-medium">{order.shipping.failureReason}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <div
                data-so-no-tracking-notice
                className="rounded-xl border border-outline-variant bg-surface-container-low p-3 flex items-start gap-2.5 text-xs text-on-surface-variant leading-relaxed"
              >
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('so_ship_proto_notice')}</span>
              </div>
            )}
          </div>
        </section>

        <section
          data-so-history-card
          className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('so_sec_history')}</span>
          </h2>

          {historyList.length === 0 ? (
            <p className="text-sm text-on-surface-variant">{t('so_history_empty')}</p>
          ) : (
            <ol className="space-y-3">
              {historyList.map((entry, idx) => (
                <li
                  key={`${entry.status}-${idx}`}
                  data-so-history-entry={entry.status}
                  className="flex items-start justify-between gap-3 pb-3 last:pb-0 border-b last:border-b-0 border-outline-variant"
                >
                  <div className="space-y-0.5">
                    <p className="font-title font-semibold text-sm text-on-surface">
                      {getOrderStatusMeta(entry.status, t).label}
                    </p>
                    {entry.note ? (
                      <p className="text-xs text-on-surface-variant">{entry.note}</p>
                    ) : null}
                  </div>
                  <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                    {formatOrderDate(entry.updatedAt, language, true)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <SellerOrderCancelModal
        isOpen={cancelDialogOpen}
        orderId={order.orderId}
        onCancelDialog={() => setCancelDialogOpen(false)}
        onConfirmCancel={() => handleAttemptTransition(ORDER_STATUS.CANCELLED, t('so_hist_note_cancelled'))}
      />
    </div>
  )
}
