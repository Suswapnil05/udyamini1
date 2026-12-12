import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Package,
  Route,
  ShieldAlert,
  Truck,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { OdishaShipmentMap } from '../../components/seller/delivery/OdishaShipmentMap'
import { SellerDemoRouteTimeline } from '../../components/seller/delivery/SellerDemoRouteTimeline'
import { SellerOrderStatusBadge } from '../../components/seller/orders/SellerOrderStatusBadge'
import { SellerShipmentActionModal } from '../../components/seller/delivery/SellerShipmentActionModal'
import { SellerShipmentStatusBadge } from '../../components/seller/delivery/SellerShipmentStatusBadge'
import { SmartImage } from '../../components/ui/SmartImage'
import {
  advanceDemoShipmentCheckpoint,
  extractOccurredShipmentEvents,
  findShipmentByOrderId,
  isValidShipmentTransition,
  resolveShipmentStatus,
  resolveShipmentTrackingSnapshot,
  SHIPMENT_STATUS,
  SHIPMENT_STATUS_LIST,
  transitionSellerShipment,
} from '../../data/sellerDeliveryData'
import { enrichOrderItemsWithSellerCatalog } from '../../data/sellerOrdersData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  findSellerShipmentFromSupabase,
  transitionSellerShipmentInSupabase,
} from '../../services/sellerDeliveryService'
import {
  formatShipmentDateValue,
  getShipmentStatusMeta,
} from '../../utils/sellerDeliveryHelpers'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'

/**
 * Seller Shipment Details (/seller/delivery/:id) strictly isolated by active SHG,
 * presenting Order Information, honest Delivery Information, Occurred-Only Shipment Timeline,
 * and valid lifecycle actions synchronized with the shared order store.
 */
export function SellerDeliveryDetailsPage() {
  const { id } = useParams()
  const decodedId = id ? decodeURIComponent(id) : ''
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const { useBackend, activeApp, activeAppId, activeShgId } = useActiveSellerWorkspace()

  const [backendOrder, setBackendOrder] = useState(null)
  const [loading, setLoading] = useState(Boolean(useBackend && activeShgId && decodedId))
  const [localOrder, setLocalOrder] = useState(() =>
    !useBackend ? findShipmentByOrderId(decodedId, activeAppId) : null
  )
  const [feedback, setFeedback] = useState(null)
  const [pendingActionStatus, setPendingActionStatus] = useState(null)

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId || !decodedId) {
      queueMicrotask(() => {
        if (!ignore) setLoading(false)
      })
      return () => {
        ignore = true
      }
    }
    queueMicrotask(() => {
      if (!ignore) setLoading(true)
    })
    findSellerShipmentFromSupabase(decodedId, activeShgId)
      .then((found) => {
        if (!ignore) setBackendOrder(found)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId, decodedId])

  const order = useBackend ? backendOrder : localOrder

  const enrichedItems = useMemo(
    () => (order ? enrichOrderItemsWithSellerCatalog(order.items, activeAppId) : []),
    [order, activeAppId]
  )

  const occurredEvents = useMemo(
    () => (order ? extractOccurredShipmentEvents(order) : []),
    [order]
  )

  const trackingSnapshot = useMemo(
    () => (order ? resolveShipmentTrackingSnapshot(order, activeApp) : null),
    [order, activeApp]
  )

  if (loading && !order) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-7 h-7 animate-spin text-primary" aria-hidden="true" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Link
          to="/seller/delivery"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('sd_back_to_delivery')}</span>
        </Link>

        <section
          data-sd-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-secondary-container text-secondary inline-flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </span>
          <h1 className="font-headline font-bold text-2xl text-on-surface">
            {t('sd_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('sd_not_found_desc')}
          </p>
          <Link
            to="/seller/delivery"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            {t('sd_back_to_delivery')}
          </Link>
        </section>
      </div>
    )
  }

  const currentStatus = resolveShipmentStatus(order)
  const addressParts = [order.customer?.address, order.customer?.district, order.customer?.pinCode]
    .filter(Boolean)
    .join(', ')

  const workflowButtons = [
    {
      status: SHIPMENT_STATUS.READY_TO_PACK,
      label: t('sd_btn_ready_to_pack'),
      btnClass: 'bg-tertiary text-on-tertiary hover:opacity-90',
    },
    {
      status: SHIPMENT_STATUS.PACKED,
      label: t('sd_btn_mark_packed'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: SHIPMENT_STATUS.DISPATCHED,
      label: t('sd_btn_dispatch'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: SHIPMENT_STATUS.IN_TRANSIT,
      label: t('sd_btn_in_transit'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: SHIPMENT_STATUS.DELIVERED,
      label: t('sd_btn_confirm_delivered'),
      btnClass: 'bg-primary text-on-primary hover:opacity-90',
    },
    {
      status: SHIPMENT_STATUS.DELIVERY_FAILED,
      label: t('sd_btn_mark_failed'),
      btnClass: 'border border-error text-error bg-surface hover:bg-secondary-container/30',
    },
    {
      status: SHIPMENT_STATUS.RETURNED_TO_SELLER,
      label: t('sd_btn_mark_returned'),
      btnClass: 'border border-error text-error bg-surface hover:bg-secondary-container/30',
    },
  ]

  const handleConfirmAction = async ({ nextStatus, details, note }) => {
    if (useBackend && order?.dbId) {
      const result = await transitionSellerShipmentInSupabase({
        shgOrderId: order.dbId,
        nextShipmentStatus: nextStatus,
        details,
        note,
      })
      setPendingActionStatus(null)
      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error || t('so_error_update_failed') })
        return
      }
      const fresh = await findSellerShipmentFromSupabase(order.dbId || order.orderId, activeShgId)
      if (fresh) setBackendOrder(fresh)
      setFeedback({
        type: 'success',
        message: `${t('sd_status_updated_prefix')} ${getShipmentStatusMeta(nextStatus, t).label}.`,
      })
      return
    }

    const result = transitionSellerShipment({
      orderId: order.orderId,
      applicationId: activeAppId,
      nextStatus,
      details,
      note,
    })

    setPendingActionStatus(null)

    if (!result.ok) {
      setFeedback({ type: 'error', message: t(result.errorKey) })
      return
    }

    setLocalOrder(result.order)
    setFeedback({
      type: 'success',
      message: `${t('sd_status_updated_prefix')} ${getShipmentStatusMeta(nextStatus, t).label}.`,
    })
  }

  const handleAdvanceCheckpoint = (orderId) => {
    if (useBackend) return
    const result = advanceDemoShipmentCheckpoint({ orderId, applicationId: activeAppId })
    if (!result.ok) {
      setFeedback({ type: 'error', message: t(result.errorKey) })
      return
    }
    setLocalOrder(result.order)
    setFeedback({ type: 'success', message: t('sd_checkpoint_advanced_msg') })
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col gap-2 pb-gutter-md border-b border-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/seller/delivery"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('sd_back_to_delivery')}</span>
          </Link>

          <Link
            to={`/seller/orders/${encodeURIComponent(order.orderId)}`}
            data-sd-link-order
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <span>{t('sd_view_order_record')}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline font-bold text-3xl text-on-surface">
              {t('sd_details_title')}
            </h1>
            <span className="font-label text-label-lg text-primary tabular-nums">
              #{order.orderId}
            </span>
            <SellerShipmentStatusBadge status={currentStatus} orderId={order.orderId} />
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
          data-sd-detail-feedback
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

      {/* Order Info & Delivery Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section
          data-sd-order-info
          className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('sd_sec_order_info')}</span>
          </h2>

          <dl className="grid grid-cols-2 gap-3 text-sm pb-3 border-b border-outline-variant">
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_order_id')}</dt>
              <dd className="font-semibold text-primary tabular-nums">#{order.orderId}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_order_date')}</dt>
              <dd className="text-on-surface tabular-nums">
                {formatOrderDate(order.orderDate, language)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">{t('so_cust_name')}</dt>
              <dd className="font-medium text-on-surface">{order.customer?.name || '—'}</dd>
            </div>
            {order.customer?.contactNumber ? (
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('so_cust_phone')}</dt>
                <dd className="text-on-surface tabular-nums">{order.customer.contactNumber}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_linked_order_status')}</dt>
              <dd className="mt-0.5">
                <SellerOrderStatusBadge status={order.status} orderId={order.orderId} />
              </dd>
            </div>
          </dl>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
              {t('so_sec_products')}
            </p>
            <div className="divide-y divide-outline-variant">
              {enrichedItems.map((item, idx) => (
                <div
                  key={`${item.sellerProductId || idx}-${idx}`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                >
                  <SmartImage
                    src={item.image}
                    fallbackSrc={item.fallbackImage}
                    alt={item.nameEn}
                    loading="eager"
                    className="w-12 h-12 rounded-xl object-cover border border-outline-variant shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-title font-semibold text-sm text-on-surface truncate">
                      {isOr && item.nameOr ? item.nameOr : item.nameEn}
                    </p>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      {t('so_qty_label')}: {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          data-sd-delivery-info
          className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <Truck className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('sd_sec_delivery_info')}</span>
          </h2>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>{t('sd_th_address')}</span>
              </dt>
              <dd className="text-on-surface mt-0.5 leading-relaxed">
                {addressParts || t('sd_address_missing')}
              </dd>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant">
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_status')}</dt>
                <dd className="mt-1">
                  <SellerShipmentStatusBadge status={currentStatus} orderId={order.orderId} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_courier')}</dt>
                <dd className="font-medium text-on-surface mt-0.5">
                  {order.shipping?.courierName || t('sd_not_assigned')}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_tracking')}</dt>
                <dd className="font-mono text-on-surface mt-0.5">
                  {order.shipping?.trackingNumber || t('sd_not_entered')}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_dispatch_date')}</dt>
                <dd className="text-on-surface tabular-nums mt-0.5">
                  {formatShipmentDateValue(order.shipping?.dispatchDate, language) || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">{t('sd_th_eta')}</dt>
                <dd className="text-on-surface tabular-nums mt-0.5">
                  {formatShipmentDateValue(order.shipping?.estimatedDelivery, language) || t('sd_not_set')}
                </dd>
              </div>
            </div>

            {order.shipping?.failureReason ? (
              <div
                data-sd-failure-reason-box
                className="rounded-xl border border-error/40 bg-secondary-container/45 px-3.5 py-2.5 space-y-0.5"
              >
                <p className="text-xs font-semibold text-error">{t('sd_failure_reason_label')}</p>
                <p className="text-xs text-on-surface">{order.shipping.failureReason}</p>
              </div>
            ) : null}

            {order.shipping?.returnReason ? (
              <div
                data-sd-return-reason-box
                className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 space-y-0.5"
              >
                <p className="text-xs font-semibold text-error">{t('sd_return_reason_label')}</p>
                <p className="text-xs text-on-surface">{order.shipping.returnReason}</p>
              </div>
            ) : null}

            <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 flex items-start gap-2 text-xs text-on-surface-variant leading-relaxed">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t('sd_no_api_notice')}</span>
            </div>
          </dl>
        </section>
      </div>

      {/* Interactive Route Map & Simulated/Live Tracking Section */}
      <section
        data-sd-detail-map-card
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
              <Route className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{t('sd_detail_map_title')}</span>
            </h2>
            {trackingSnapshot?.isSimulatedDemo ? (
              <span
                data-sd-sim-badge
                className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[10px] font-bold uppercase tracking-wide text-on-tertiary-container"
              >
                {t('sd_sim_badge')}
              </span>
            ) : null}
          </div>

          {trackingSnapshot?.distanceRemainingKm !== null ? (
            <span className="text-xs font-semibold text-primary tabular-nums">
              {t('sd_map_dist_remaining')}: {trackingSnapshot.distanceRemainingKm} km
            </span>
          ) : null}
        </div>

        {trackingSnapshot?.hasCoordinates ? (
          <>
            <OdishaShipmentMap
              shipments={[order]}
              selectedOrderId={order.orderId}
              activeApp={activeApp}
              heightClass="h-[360px]"
            />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-xl bg-surface-container-low border border-outline-variant p-3.5 text-xs">
              <div>
                <p className="font-semibold text-on-surface-variant">{t('sd_map_pickup')}</p>
                <p className="text-on-surface mt-0.5 font-medium">
                  {isOr && trackingSnapshot.origin?.labelOr
                    ? trackingSnapshot.origin.labelOr
                    : trackingSnapshot.origin?.label}
                </p>
              </div>
              <div>
                <p className="font-semibold text-on-surface-variant">{t('sd_map_current')}</p>
                <p data-sd-detail-current-loc className="text-secondary mt-0.5 font-semibold">
                  {trackingSnapshot.currentLocation
                    ? isOr && trackingSnapshot.currentLocation.labelOr
                      ? trackingSnapshot.currentLocation.labelOr
                      : trackingSnapshot.currentLocation.label
                    : '—'}
                </p>
              </div>
              <div>
                <p className="font-semibold text-on-surface-variant">{t('sd_map_dest')}</p>
                <p className="text-on-surface mt-0.5 font-medium">
                  {isOr && trackingSnapshot.destination?.labelOr
                    ? trackingSnapshot.destination.labelOr
                    : trackingSnapshot.destination?.label}
                </p>
              </div>
              <div>
                <p className="font-semibold text-on-surface-variant">{t('sd_map_last_sim_update')}</p>
                <p className="text-on-surface tabular-nums mt-0.5">
                  {formatOrderDate(trackingSnapshot.lastUpdatedAt, language, true)}
                </p>
              </div>
            </div>

            <SellerDemoRouteTimeline
              order={order}
              snapshot={trackingSnapshot}
              onAdvanceCheckpoint={handleAdvanceCheckpoint}
            />
          </>
        ) : (
          <div
            data-sd-real-gps-notice
            className="rounded-xl border border-outline-variant bg-surface-container-low p-4 flex items-start gap-3 text-xs sm:text-sm text-on-surface-variant leading-relaxed"
          >
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-title font-semibold text-on-surface">{t('sd_real_no_gps_title')}</p>
              <p>{t('sd_real_no_gps_desc')}</p>
            </div>
          </div>
        )}
      </section>

      {/* Shipment Workflow Actions */}
      <section
        data-sd-workflow-actions
        className="bg-surface-container border border-primary/20 rounded-2xl p-gutter-lg space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('sd_sec_actions')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_actions_sub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {workflowButtons.map((btn) => {
            const allowed = isValidShipmentTransition(currentStatus, btn.status)
            return (
              <button
                key={btn.status}
                type="button"
                disabled={!allowed}
                aria-disabled={!allowed}
                data-sd-transition-btn={btn.status}
                onClick={() => allowed && setPendingActionStatus(btn.status)}
                className={`min-h-[40px] px-4 rounded-lg font-label text-label-md transition-opacity ${
                  allowed
                    ? `${btn.btnClass} cursor-pointer`
                    : 'bg-surface border border-outline-variant text-on-surface-variant opacity-45 cursor-not-allowed'
                }`}
              >
                {btn.label}
              </button>
            )
          })}
        </div>

        <p className="text-xs text-on-surface-variant">
          {t('sd_workflow_hint')}{' '}
          {SHIPMENT_STATUS_LIST.map((st) => getShipmentStatusMeta(st, t).label).join(' → ')}
        </p>
      </section>

      {/* Occurred-Only Shipment Timeline */}
      <section
        data-sd-timeline-card
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('sd_sec_timeline')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant">{t('sd_timeline_occurred_only')}</span>
        </div>

        {occurredEvents.length === 0 ? (
          <p className="text-sm text-on-surface-variant">{t('so_history_empty')}</p>
        ) : (
          <ol className="space-y-3">
            {occurredEvents.map((ev, idx) => (
              <li
                key={`${ev.status}-${idx}`}
                data-sd-timeline-entry={ev.status}
                className="flex items-start justify-between gap-3 pb-3 last:pb-0 border-b last:border-b-0 border-outline-variant"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SellerShipmentStatusBadge status={ev.status} orderId={order.orderId} />
                    {ev.courierName ? (
                      <span className="text-xs font-medium text-on-surface">{ev.courierName}</span>
                    ) : null}
                    {ev.trackingNumber ? (
                      <span className="text-xs font-mono text-on-surface-variant">
                        ({ev.trackingNumber})
                      </span>
                    ) : null}
                  </div>
                  {ev.note ? <p className="text-xs text-on-surface-variant">{ev.note}</p> : null}
                </div>
                <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                  {formatOrderDate(ev.updatedAt, language, true)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <SellerShipmentActionModal
        order={pendingActionStatus ? order : null}
        targetStatus={pendingActionStatus}
        onClose={() => setPendingActionStatus(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  )
}
