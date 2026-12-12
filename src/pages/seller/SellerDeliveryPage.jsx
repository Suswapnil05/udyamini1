import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FlaskConical,
  Info,
  RefreshCw,
  SearchX,
  Trash2,
  Truck,
  UserPlus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerDeliveryMapSection } from '../../components/seller/delivery/SellerDeliveryMapSection'
import { SellerDeliveryStats } from '../../components/seller/delivery/SellerDeliveryStats'
import { SellerDeliveryTable } from '../../components/seller/delivery/SellerDeliveryTable'
import { SellerDeliveryToolbar } from '../../components/seller/delivery/SellerDeliveryToolbar'
import { SellerShipmentActionModal } from '../../components/seller/delivery/SellerShipmentActionModal'
import {
  advanceDemoShipmentCheckpoint,
  readShipmentsForApplication,
  transitionSellerShipment,
} from '../../data/sellerDeliveryData'
import {
  clearDemoSellerOrdersForApplication,
  seedDemoSellerOrdersForApplication,
} from '../../data/sellerOrdersData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchSellerShipmentsFromSupabase,
  transitionSellerShipmentInSupabase,
} from '../../services/sellerDeliveryService'
import {
  filterAndSortSellerShipments,
  filterShipmentsForMap,
  getShipmentStatusMeta,
} from '../../utils/sellerDeliveryHelpers'

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sortBy: 'newest',
}

/**
 * Seller Delivery Management (/seller/delivery) backed by canonical `shg_orders`
 * and `shg_shipment_events` in Supabase, isolated by verified SHG ownership.
 */
export function SellerDeliveryPage() {
  const { t } = useLanguage()
  const {
    useBackend,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [localShipments, setLocalShipments] = useState(() =>
    useBackend ? [] : readShipmentsForApplication(activeAppId)
  )
  const [liveShipments, setLiveShipments] = useState([])
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [mapFilter, setMapFilter] = useState('all')
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [page, setPage] = useState(1)
  const [feedback, setFeedback] = useState(null)
  const [modalTarget, setModalTarget] = useState(null) // { order, targetStatus }

  useEffect(() => {
    let active = true
    const syncShipments = async () => {
      if (useBackend) {
        if (!activeShgId) {
          if (active) setLiveShipments([])
          return
        }
        const rows = await fetchSellerShipmentsFromSupabase(activeShgId)
        if (active) setLiveShipments(rows)
      } else {
        if (active) setLocalShipments(readShipmentsForApplication(activeAppId))
      }
    }
    window.addEventListener('udyamini-seller-orders-changed', syncShipments)
    queueMicrotask(syncShipments)
    return () => {
      active = false
      window.removeEventListener('udyamini-seller-orders-changed', syncShipments)
    }
  }, [useBackend, activeShgId, activeAppId])

  const shipments = useBackend ? liveShipments : localShipments

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setFilters(DEFAULT_FILTERS)
    setMapFilter('all')
    setSelectedOrderId('')
    setPage(1)
    setFeedback(null)
    setModalTarget(null)
  }

  const handleRefresh = async () => {
    if (useBackend && activeShgId) {
      const rows = await fetchSellerShipmentsFromSupabase(activeShgId)
      setLiveShipments(rows)
    } else {
      setLocalShipments(readShipmentsForApplication(activeAppId))
    }
    setFeedback({ type: 'success', message: t('sd_refreshed_msg') })
  }

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
    setPage(1)
  }

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.status !== 'all' || filters.dateFrom || filters.dateTo
  )

  const filteredShipments = useMemo(
    () => filterAndSortSellerShipments(shipments, filters),
    [shipments, filters]
  )

  const mapShipments = useMemo(
    () => filterShipmentsForMap(shipments, mapFilter),
    [shipments, mapFilter]
  )

  const selectedOrder = useMemo(
    () => shipments.find((item) => item.orderId === selectedOrderId) || null,
    [shipments, selectedOrderId]
  )

  const hasDemoShipments = shipments.some((item) => item.isDemoData)

  const handleLoadDemo = () => {
    if (useBackend || !activeAppId) return
    seedDemoSellerOrdersForApplication(activeAppId)
    setLocalShipments(readShipmentsForApplication(activeAppId))
    setFeedback({ type: 'success', message: t('so_demo_loaded_msg') })
  }

  const handleClearDemo = () => {
    if (useBackend || !activeAppId) return
    clearDemoSellerOrdersForApplication(activeAppId)
    const remaining = readShipmentsForApplication(activeAppId)
    setLocalShipments(remaining)
    if (selectedOrderId && !remaining.some((r) => r.orderId === selectedOrderId)) {
      setSelectedOrderId('')
    }
    setFeedback({ type: 'success', message: t('so_demo_cleared_msg') })
  }

  const handleAdvanceCheckpoint = (orderId) => {
    if (useBackend || !orderId || !activeAppId) return
    const result = advanceDemoShipmentCheckpoint({ orderId, applicationId: activeAppId })
    if (!result.ok) {
      setFeedback({ type: 'error', message: t(result.errorKey) })
      return
    }
    setLocalShipments(readShipmentsForApplication(activeAppId))
    setFeedback({ type: 'success', message: t('sd_checkpoint_advanced_msg') })
  }

  const handleConfirmAction = async ({ nextStatus, details, note }) => {
    if (!modalTarget?.order) return

    if (useBackend && modalTarget.order.dbShgOrderId) {
      const res = await transitionSellerShipmentInSupabase({
        shgOrderId: modalTarget.order.dbShgOrderId,
        nextShipmentStatus: nextStatus,
        details,
        note,
      })
      setModalTarget(null)
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error || 'Unable to update shipment.' })
        return
      }
      if (activeShgId) {
        const rows = await fetchSellerShipmentsFromSupabase(activeShgId)
        setLiveShipments(rows)
      }
      setFeedback({
        type: 'success',
        message: `${t('sd_status_updated_prefix')} ${getShipmentStatusMeta(nextStatus, t).label}.`,
      })
      return
    }

    if (!activeAppId) return
    const result = transitionSellerShipment({
      orderId: modalTarget.order.orderId,
      applicationId: activeAppId,
      nextStatus,
      details,
      note,
    })

    if (!result.ok) {
      setFeedback({ type: 'error', message: t(result.errorKey) })
      setModalTarget(null)
      return
    }

    setLocalShipments(readShipmentsForApplication(activeAppId))
    setModalTarget(null)
    setFeedback({
      type: 'success',
      message: `${t('sd_status_updated_prefix')} ${getShipmentStatusMeta(nextStatus, t).label}.`,
    })
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('sd_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('sd_page_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeApp ? (
            <>
              <button
                type="button"
                onClick={handleRefresh}
                data-sd-refresh-btn
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('sd_refresh_btn')}</span>
              </button>

              {useBackend ? null : !hasDemoShipments ? (
                <button
                  type="button"
                  onClick={handleLoadDemo}
                  data-sd-load-demo
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-md cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4" aria-hidden="true" />
                  <span>{t('so_load_demo_btn')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClearDemo}
                  data-sd-clear-demo
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/30 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('so_clear_demo_btn')}</span>
                </button>
              )}
            </>
          ) : null}
        </div>
      </section>

      {/* Active SHG Switcher */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('sd_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          {applications.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="sd-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="sd-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-sd-shg-switcher
                className="min-h-[36px] px-3 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                {applications.map((app) => (
                  <option key={app.applicationId} value={app.applicationId}>
                    {app.shgName} ({app.applicationId})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          data-sd-no-app-notice
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-xl">
            <h2 className="font-title font-semibold text-lg text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('sd_del_no_app_desc')}</p>
          </div>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      )}

      {/* Prototype & Shared Sync Notice */}
      <div
        role="note"
        data-sd-proto-notice
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('sd_proto_notice')}</span>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          data-sd-feedback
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

      {/* 6 Summary Cards */}
      <SellerDeliveryStats shipments={shipments} />

      {/* Interactive Odisha Delivery Tracking Map */}
      <SellerDeliveryMapSection
        allShipments={shipments}
        mapShipments={mapShipments}
        mapFilter={mapFilter}
        onMapFilterChange={(nextFilter) => {
          setMapFilter(nextFilter)
          if (selectedOrderId) {
            const stillVisible = filterShipmentsForMap(shipments, nextFilter).some(
              (s) => s.orderId === selectedOrderId
            )
            if (!stillVisible) setSelectedOrderId('')
          }
        }}
        selectedOrder={selectedOrder}
        activeApp={activeApp}
        onSelectOrderId={setSelectedOrderId}
        onAdvanceCheckpoint={handleAdvanceCheckpoint}
      />

      {/* Search & Filters */}
      <SellerDeliveryToolbar
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Empty States or Shipments Table */}
      {shipments.length === 0 ? (
        <section
          data-sd-empty-state
          className="bg-surface border border-dashed border-outline rounded-2xl p-section text-center flex flex-col items-center gap-3"
        >
          <span className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <Truck className="w-7 h-7" aria-hidden="true" />
          </span>
          <h2 className="font-headline font-bold text-2xl text-on-surface">{t('sd_empty_title')}</h2>
          <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
            {t('sd_empty_desc')}
          </p>
          {activeApp ? (
            <button
              type="button"
              onClick={handleLoadDemo}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
              <span>{t('so_load_demo_btn')}</span>
            </button>
          ) : null}
        </section>
      ) : filteredShipments.length === 0 ? (
        <section
          data-sd-empty-search
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </span>
          <h2 className="font-title font-semibold text-lg text-on-surface">
            {t('sd_no_match_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-md">{t('sd_no_match_desc')}</p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-sm font-semibold cursor-pointer"
          >
            {t('sd_clear_filters')}
          </button>
        </section>
      ) : (
        <SellerDeliveryTable
          shipments={filteredShipments}
          applicationId={activeAppId}
          page={page}
          selectedOrderId={selectedOrderId}
          onSelectShipment={setSelectedOrderId}
          onPageChange={setPage}
          onTriggerAction={(order, targetStatus) => setModalTarget({ order, targetStatus })}
        />
      )}

      <SellerShipmentActionModal
        order={modalTarget?.order || null}
        targetStatus={modalTarget?.targetStatus || null}
        onClose={() => setModalTarget(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  )
}
