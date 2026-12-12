import {
  CheckCircle2,
  Eye,
  FastForward,
  Home,
  Info,
  MapPin,
  Navigation,
  Route,
  Truck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { resolveShipmentTrackingSnapshot } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { OdishaShipmentMap } from './OdishaShipmentMap'
import { SellerShipmentStatusBadge } from './SellerShipmentStatusBadge'

const MAP_FILTER_TABS = [
  { id: 'all', key: 'sd_map_filter_all' },
  { id: 'ready_to_dispatch', key: 'sd_stat_ready_dispatch' },
  { id: 'packed', key: 'sd_stat_packed' },
  { id: 'in_transit', key: 'sd_stat_in_transit' },
  { id: 'delivered', key: 'sd_stat_delivered' },
  { id: 'exceptions', key: 'sd_stat_exceptions' },
]

/**
 * Interactive Odisha Delivery Tracking Map dashboard panel with map filters,
 * clickable markers synced to table selection, distance remaining, and demo checkpoint controls.
 */
export function SellerDeliveryMapSection({
  allShipments,
  mapShipments,
  mapFilter,
  onMapFilterChange,
  selectedOrder,
  activeApp,
  onSelectOrderId,
  onAdvanceCheckpoint,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const snapshot = selectedOrder
    ? resolveShipmentTrackingSnapshot(selectedOrder, activeApp)
    : null

  const mapEligibleCount = mapShipments.filter(
    (order) => resolveShipmentTrackingSnapshot(order, activeApp)?.hasCoordinates
  ).length

  return (
    <section
      data-sd-map-section
      aria-label={t('sd_map_title')}
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      {/* Header + Honest Simulated Notice */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-bold text-2xl text-on-surface flex items-center gap-2">
              <Route className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>{t('sd_map_title')}</span>
            </h2>
            <span
              data-sd-sim-badge
              className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container"
            >
              {t('sd_sim_badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_map_subtitle')}</p>
        </div>

        {selectedOrder ? (
          <button
            type="button"
            onClick={() => onSelectOrderId('')}
            data-sd-map-reset-focus
            className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface cursor-pointer"
          >
            {t('sd_map_show_all_routes')}
          </button>
        ) : null}
      </div>

      {/* Map Status Filter Pills */}
      <div
        role="group"
        aria-label={t('sd_map_filters_aria')}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {MAP_FILTER_TABS.map((tab) => {
            const active = mapFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                data-sd-map-filter={tab.id}
                onClick={() => onMapFilterChange(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container'
                }`}
              >
                {t(tab.key)}
              </button>
            )
          })}
        </div>

        <span className="text-xs text-on-surface-variant tabular-nums">
          {mapEligibleCount} / {mapShipments.length} {t('sd_map_plotted_label')}
        </span>
      </div>

      {/* Map + Selected Shipment Location Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        <div className="lg:col-span-8 flex flex-col gap-2.5">
          <OdishaShipmentMap
            shipments={mapShipments}
            selectedOrderId={selectedOrder?.orderId || ''}
            activeApp={activeApp}
            onSelectShipment={onSelectOrderId}
            heightClass="h-[410px]"
          />

          {/* Compact Map Legend */}
          <div className="flex flex-wrap items-center gap-4 px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-[11px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
                <Home className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
              <span>{t('sd_map_legend_origin')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-terracotta text-on-primary inline-flex items-center justify-center">
                <Truck className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
              <span>{t('sd_map_legend_current')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-tertiary text-on-tertiary inline-flex items-center justify-center">
                <MapPin className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
              <span>{t('sd_map_legend_dest')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-success text-on-success inline-flex items-center justify-center">
                <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
              <span>{t('sd_stat_delivered')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-error inline-block" aria-hidden="true" />
              <span>{t('sd_stat_exceptions')}</span>
            </span>
          </div>
        </div>

        {/* Right Side Inspector Panel */}
        <aside
          data-sd-map-inspector
          className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-4"
        >
          {selectedOrder && snapshot ? (
            <div className="space-y-3">
              <div className="pb-2.5 border-b border-outline-variant space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label font-bold text-sm text-primary tabular-nums">
                    #{selectedOrder.orderId}
                  </span>
                  <SellerShipmentStatusBadge
                    status={snapshot.shipmentStatus}
                    orderId={selectedOrder.orderId}
                  />
                </div>
                <p className="text-xs font-medium text-on-surface">
                  {selectedOrder.customer?.name || '—'}
                </p>
                {snapshot.isSimulatedDemo ? (
                  <span className="inline-block px-2 py-0.5 rounded bg-tertiary-container border border-mustard text-[10px] font-bold uppercase tracking-wide text-on-tertiary-container">
                    {t('sd_sim_badge')}
                  </span>
                ) : (
                  <span className="inline-block px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-semibold text-on-surface-variant">
                    {t('sd_real_no_gps_tag')}
                  </span>
                )}
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="font-semibold text-on-surface-variant">{t('sd_map_pickup')}</dt>
                  <dd className="text-on-surface mt-0.5">
                    {isOr && snapshot.origin?.labelOr ? snapshot.origin.labelOr : snapshot.origin?.label}
                  </dd>
                </div>

                <div>
                  <dt className="font-semibold text-on-surface-variant">{t('sd_map_current')}</dt>
                  <dd data-sd-inspector-current className="font-medium text-secondary mt-0.5">
                    {snapshot.currentLocation
                      ? isOr && snapshot.currentLocation.labelOr
                        ? snapshot.currentLocation.labelOr
                        : snapshot.currentLocation.label
                      : t('sd_no_live_gps_short')}
                  </dd>
                </div>

                <div>
                  <dt className="font-semibold text-on-surface-variant">{t('sd_map_dest')}</dt>
                  <dd className="text-on-surface mt-0.5">
                    {isOr && snapshot.destination?.labelOr
                      ? snapshot.destination.labelOr
                      : snapshot.destination?.label}
                  </dd>
                </div>

                {snapshot.isSimulatedDemo && snapshot.lastUpdatedAt ? (
                  <div>
                    <dt className="font-semibold text-on-surface-variant">
                      {t('sd_map_last_sim_update')}
                    </dt>
                    <dd data-sd-inspector-updated className="text-on-surface tabular-nums mt-0.5">
                      {formatOrderDate(snapshot.lastUpdatedAt, language, true)}
                    </dd>
                  </div>
                ) : null}

                {snapshot.distanceRemainingKm !== null ? (
                  <div>
                    <dt className="font-semibold text-on-surface-variant">
                      {t('sd_map_dist_remaining')}
                    </dt>
                    <dd data-sd-inspector-distance className="font-semibold text-primary tabular-nums mt-0.5">
                      {snapshot.distanceRemainingKm} km
                    </dd>
                  </div>
                ) : null}

                {(selectedOrder.shipping?.estimatedDelivery || snapshot.demoEstimatedWindow) ? (
                  <div>
                    <dt className="font-semibold text-on-surface-variant">{t('sd_th_eta')}</dt>
                    <dd className="text-on-surface mt-0.5">
                      {selectedOrder.shipping?.estimatedDelivery || snapshot.demoEstimatedWindow}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {snapshot.isSimulatedDemo && snapshot.canAdvanceCheckpoint ? (
                <div className="pt-2 border-t border-outline-variant space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onAdvanceCheckpoint(selectedOrder.orderId)}
                    data-sd-advance-checkpoint={selectedOrder.orderId}
                    className="w-full min-h-[38px] px-3 py-2 rounded-lg bg-secondary text-on-secondary hover:opacity-90 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('sd_advance_checkpoint_btn')}</span>
                  </button>
                  <p className="text-[11px] text-on-surface-variant leading-snug">
                    {t('sd_advance_checkpoint_hint')}
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center my-auto py-8 space-y-2">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center">
                <Navigation className="w-5 h-5" aria-hidden="true" />
              </span>
              <p className="font-title font-semibold text-sm text-on-surface">
                {allShipments.length === 0 ? t('sd_map_empty_title') : t('sd_map_select_title')}
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {allShipments.length === 0 ? t('sd_map_empty_desc') : t('sd_map_select_desc')}
              </p>
            </div>
          )}

          {selectedOrder ? (
            <Link
              to={`/seller/delivery/${encodeURIComponent(selectedOrder.orderId)}`}
              data-sd-inspector-details-link
              className="w-full min-h-[38px] px-3 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('sd_open_shipment_details')}</span>
            </Link>
          ) : (
            <div className="rounded-lg border border-outline-variant bg-surface px-3 py-2 flex items-start gap-2 text-[11px] text-on-surface-variant leading-snug">
              <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t('sd_map_honest_note')}</span>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
