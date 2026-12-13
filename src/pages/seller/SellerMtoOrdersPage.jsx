import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Store,
  Truck,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerMtoCalendarTab } from '../../components/seller/mto/SellerMtoCalendarTab'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchMtoSellerOrders,
  fetchShgCapacitySchedule,
  fetchShgPublicLocationStatus,
  MTO_STATUS_META,
  transitionMtoSellerOrder,
  upsertShgCapacityDay,
  upsertShgProductionSlot,
} from '../../services/mtoFulfilmentService'

const STATUS_TABS = [
  { id: 'all', labelEn: 'All MTO', labelOr: 'ସମସ୍ତ MTO' },
  { id: 'requested', labelEn: 'New Requests', labelOr: 'ନୂଆ ଅନୁରୋଧ' },
  { id: 'accepted', labelEn: 'Accepted', labelOr: 'ଗୃହୀତ' },
  { id: 'preparing', labelEn: 'Preparing', labelOr: 'ପ୍ରସ୍ତୁତି' },
  { id: 'ready', labelEn: 'Ready (Pickup/Dispatch)', labelOr: 'ପ୍ରସ୍ତୁତ' },
  { id: 'dispatched', labelEn: 'Dispatched', labelOr: 'ପ୍ରେରିତ' },
  { id: 'delivered', labelEn: 'Delivered', labelOr: 'ବିତରିତ' },
  { id: 'closed', labelEn: 'Declined / Cancelled', labelOr: 'ବାତିଲ୍ / ଅସ୍ୱୀକୃତ' },
]

/**
 * Seller Made-to-Order Dashboard (/seller/mto-orders):
 * Manages perishable Made-to-Order preparation queues, ready-time updates,
 * daily batch capacity schedules, holiday closures, and production time slots.
 */
export function SellerMtoOrdersPage() {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const { activeShgId, activeApp } = useActiveSellerWorkspace()

  const [tab, setTab] = useState('orders') // 'orders' | 'capacity'
  const [statusFilter, setStatusFilter] = useState('all')
  const [orders, setOrders] = useState([])
  const [capacityData, setCapacityData] = useState({ products: [], schedule: [], slots: [] })
  const [locStatus, setLocStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [rejectingId, setRejectingId] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [editingReadyId, setEditingReadyId] = useState('')
  const [readyDateTime, setReadyDateTime] = useState('')

  const [capForm, setCapForm] = useState(() => ({
    productId: '',
    capacityDate: new Date().toISOString().slice(0, 10),
    dailyCapacity: '25',
    isHoliday: false,
    festivalNote: '',
  }))
  const [slotForm, setSlotForm] = useState({
    productId: '',
    slotLabel: 'Morning Fresh Batch (08:00 AM - 12:00 PM)',
    startTime: '08:00',
    endTime: '12:00',
    cutoffTime: '18:00',
    maxCapacity: '25',
  })

  const loadWorkspaceData = useCallback(async () => {
    if (!activeShgId) return
    setLoading(true)
    try {
      const [mtoOrders, capSchedule, locationRes] = await Promise.all([
        fetchMtoSellerOrders(activeShgId),
        fetchShgCapacitySchedule(activeShgId),
        fetchShgPublicLocationStatus(activeShgId),
      ])
      setOrders(mtoOrders)
      setCapacityData(capSchedule)
      setLocStatus(locationRes)
      setCapForm((prev) => ({
        ...prev,
        productId: prev.productId || capSchedule.products?.[0]?.id || '',
      }))
    } finally {
      setLoading(false)
    }
  }, [activeShgId])

  useEffect(() => {
    if (!activeShgId) return undefined
    let active = true
    Promise.all([
      fetchMtoSellerOrders(activeShgId),
      fetchShgCapacitySchedule(activeShgId),
      fetchShgPublicLocationStatus(activeShgId),
    ]).then(([mtoOrders, capSchedule, locationRes]) => {
      if (!active) return
      setOrders(mtoOrders)
      setCapacityData(capSchedule)
      setLocStatus(locationRes)
      setCapForm((prev) => ({
        ...prev,
        productId: prev.productId || capSchedule.products?.[0]?.id || '',
      }))
    })
    return () => {
      active = false
    }
  }, [activeShgId])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const st = o.mto_status || 'requested'
      if (statusFilter === 'all') return true
      if (statusFilter === 'ready') return st === 'ready_for_pickup' || st === 'ready_for_dispatch'
      if (statusFilter === 'closed') return st === 'rejected' || st === 'cancelled'
      return st === statusFilter
    })
  }, [orders, statusFilter])

  const handleTransition = async (shgOrderId, nextMtoStatus, opts = {}) => {
    setFeedback('')
    setErrorMsg('')
    const res = await transitionMtoSellerOrder({
      shgOrderId,
      nextMtoStatus,
      note: opts.note || '',
      expectedReadyAt: opts.expectedReadyAt || null,
      rejectionReason: opts.rejectionReason || '',
    })
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setRejectingId('')
    setRejectReason('')
    setEditingReadyId('')
    setFeedback(
      res.data?.readyEstimateChanged
        ? 'Expected ready time updated and customer notified.'
        : `Order updated to ${String(nextMtoStatus).replace(/_/g, ' ')}.`
    )
    await loadWorkspaceData()
  }

  const handleSaveCapacity = async (e) => {
    e.preventDefault()
    setFeedback('')
    setErrorMsg('')
    const res = await upsertShgCapacityDay({
      shgId: activeShgId,
      ...capForm,
    })
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setFeedback('Daily production capacity saved successfully.')
    await loadWorkspaceData()
  }

  const handleSaveSlot = async (e) => {
    e.preventDefault()
    setFeedback('')
    setErrorMsg('')
    const res = await upsertShgProductionSlot({
      shgId: activeShgId,
      ...slotForm,
    })
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setFeedback('Production slot added successfully.')
    await loadWorkspaceData()
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <ChefHat className="w-4 h-4" />
            <span>{activeApp?.shgName || 'SHG Workspace'}</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-on-surface">
            {isOr ? 'ତାଜା Made-to-Order ପ୍ରସ୍ତୁତି ଓ କ୍ଷମତା' : 'Made-to-Order Preparation & Capacity'}
          </h1>
          <p className="text-sm text-on-surface-variant">
            {isOr
              ? 'ପଚନଶୀଳ ସାମଗ୍ରୀର ତାଜା ପ୍ରସ୍ତୁତି, ପିକଅପ୍/ପ୍ରେରଣ ସମୟ ଏବଂ ଦୈନିକ ଉତ୍ପାଦନ କ୍ଷମତା ପରିଚାଳନା କରନ୍ତୁ।'
              : 'Accept perishable Made-to-Order requests, update preparation ready times, and prevent overbooking.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === 'orders'
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface text-on-surface'
            }`}
          >
            MTO Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === 'calendar'
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface text-on-surface'
            }`}
          >
            MTO Calendar & Hours
          </button>
          <button
            type="button"
            onClick={() => setTab('capacity')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === 'capacity'
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface text-on-surface'
            }`}
          >
            Daily Capacity & Slots
          </button>
          <button
            type="button"
            onClick={loadWorkspaceData}
            aria-label="Refresh MTO workspace"
            className="p-2 rounded-xl border border-outline-variant hover:bg-surface-container cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {locStatus && !locStatus.hasPublicCoords ? (
        <div className="rounded-xl border border-mustard/60 bg-tertiary-container/45 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-on-tertiary-container">
          <span>
            Your SHG has no consented public workshop/pickup coordinates yet — live GPS buyers cannot see distance to your kitchen.
          </span>
          <Link
            to="/seller/settings"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Complete Location in Settings</span>
          </Link>
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-primary/40 bg-primary-container/30 px-4 py-2.5 text-xs text-primary font-semibold">
          {feedback}
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl border border-error/40 bg-secondary-container px-4 py-2.5 text-xs text-error font-semibold">
          {errorMsg}
        </div>
      ) : null}

      {tab === 'orders' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low border border-outline-variant text-on-surface'
                }`}
              >
                {isOr ? st.labelOr : st.labelEn}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-outline-variant bg-surface p-8 text-center space-y-2">
              <Flame className="w-8 h-8 text-primary mx-auto opacity-80" />
              <p className="font-title font-semibold text-base text-on-surface">
                No Made-to-Order items in this queue yet
              </p>
              <p className="text-xs text-on-surface-variant">
                When buyers place orders via the Perishable Made-to-Order flow, they appear here scoped strictly to your SHG.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((ord) => {
                const st = ord.mto_status || 'requested'
                const meta = MTO_STATUS_META[st] || MTO_STATUS_META.requested
                const item = ord.order_items?.[0]
                const isPickup = ord.fulfillment_method === 'pickup'

                return (
                  <article
                    key={ord.id}
                    className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-title font-bold text-sm text-primary tabular-nums">
                            #{ord.shg_order_number}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold">
                            {isOr ? meta.labelOr : meta.labelEn}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-semibold">
                            {isPickup ? <Store className="w-3 h-3" /> : <Truck className="w-3 h-3" />}
                            <span>{isPickup ? 'SHG Pickup' : 'Delivery'}</span>
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-on-surface">
                          {item?.quantity || 1} × {item?.product_name_en || 'Made-to-Order Item'} — ₹
                          {Number(ord.items_subtotal || 0).toLocaleString('en-IN')}
                        </p>
                        {ord.delivery_date || ord.slot_label ? (
                          <p className="text-xs text-primary font-semibold">
                            Scheduled: {ord.delivery_date || ord.preparation_date} • {ord.slot_label || 'Standard Batch'} ({ord.schedule_timezone || 'Asia/Kolkata'})
                          </p>
                        ) : null}
                      </div>

                      <div className="text-xs text-right text-on-surface-variant space-y-0.5">
                        <p>Ordered: {new Date(ord.created_at).toLocaleString()}</p>
                        {ord.prep_deadline_at ? (
                          <p className="text-secondary font-medium">
                            Prep Deadline: {new Date(ord.prep_deadline_at).toLocaleString()}
                          </p>
                        ) : null}
                        {ord.expected_ready_at ? (
                          <p className="text-primary font-semibold">
                            Expected Ready: {new Date(ord.expected_ready_at).toLocaleString()}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {ord.buyer_instructions ? (
                      <div className="rounded-xl bg-tertiary-container/35 border border-mustard/50 px-3 py-2 text-xs text-on-tertiary-container">
                        <strong>Buyer Preparation Instructions:</strong> {ord.buyer_instructions}
                      </div>
                    ) : null}

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {st === 'requested' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition(ord.id, 'accepted')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Order</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingId(ord.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-error text-error text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </>
                      ) : null}

                      {st === 'accepted' ? (
                        <button
                          type="button"
                          onClick={() => handleTransition(ord.id, 'preparing')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          <ChefHat className="w-3.5 h-3.5" />
                          <span>Start Preparation</span>
                        </button>
                      ) : null}

                      {st === 'preparing' ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleTransition(
                              ord.id,
                              isPickup ? 'ready_for_pickup' : 'ready_for_dispatch'
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>{isPickup ? 'Mark Ready for Pickup' : 'Mark Ready for Dispatch'}</span>
                        </button>
                      ) : null}

                      {st === 'ready_for_dispatch' ? (
                        <button
                          type="button"
                          onClick={() => handleTransition(ord.id, 'dispatched')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Mark Dispatched</span>
                        </button>
                      ) : null}

                      {st === 'ready_for_pickup' || st === 'dispatched' ? (
                        <button
                          type="button"
                          onClick={() => handleTransition(ord.id, 'delivered')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Delivered / Picked Up</span>
                        </button>
                      ) : null}

                      {['accepted', 'preparing'].includes(st) ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReadyId(ord.id)
                            setReadyDateTime(
                              ord.expected_ready_at
                                ? new Date(ord.expected_ready_at).toISOString().slice(0, 16)
                                : ''
                            )
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Update Ready Time</span>
                        </button>
                      ) : null}
                    </div>

                    {editingReadyId === ord.id ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
                        <input
                          type="datetime-local"
                          value={readyDateTime}
                          onChange={(e) => setReadyDateTime(e.target.value)}
                          className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs"
                        />
                        <button
                          type="button"
                          disabled={!readyDateTime}
                          onClick={() =>
                            handleTransition(ord.id, st, {
                              expectedReadyAt: new Date(readyDateTime).toISOString(),
                              note: 'Seller adjusted expected ready estimate',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                        >
                          Save & Notify Buyer
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingReadyId('')}
                          className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : null}

                    {rejectingId === ord.id ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason for declining (releases capacity)..."
                          className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs"
                        />
                        <button
                          type="button"
                          disabled={!rejectReason.trim()}
                          onClick={() =>
                            handleTransition(ord.id, 'rejected', {
                              rejectionReason: rejectReason.trim(),
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-error text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectingId('')}
                          className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      ) : tab === 'calendar' ? (
        <SellerMtoCalendarTab
          shgId={activeShgId}
          orders={orders}
          capacitySchedule={capacityData.schedule}
          onDataChanged={loadWorkspaceData}
          onFeedback={setFeedback}
          onError={setErrorMsg}
        />
      ) : (
        <section className="space-y-6">
          {/* Daily Capacity Planner Form */}
          <form
            onSubmit={handleSaveCapacity}
            className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4"
          >
            <h2 className="font-headline font-semibold text-xl flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <span>Configure Daily Capacity / Holidays / Festival Boost</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={capForm.productId}
                onChange={(e) => setCapForm({ ...capForm, productId: e.target.value })}
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs lg:col-span-2"
              >
                {capacityData.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name_en} (Default {p.daily_production_capacity} {p.quantity_unit})
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={capForm.capacityDate}
                onChange={(e) => setCapForm({ ...capForm, capacityDate: e.target.value })}
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
              />

              <input
                type="number"
                min="0"
                value={capForm.dailyCapacity}
                onChange={(e) => setCapForm({ ...capForm, dailyCapacity: e.target.value })}
                placeholder="Daily capacity"
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs tabular-nums"
              />

              <input
                type="text"
                value={capForm.festivalNote}
                onChange={(e) => setCapForm({ ...capForm, festivalNote: e.target.value })}
                placeholder="Festival note (optional)"
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={capForm.isHoliday}
                  onChange={(e) => setCapForm({ ...capForm, isHoliday: e.target.checked })}
                  className="accent-primary"
                />
                <span>Mark date as Holiday / Kitchen Closed</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Save Daily Capacity
              </button>
            </div>
          </form>

          {/* Capacity Overview Table */}
          <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3">
            <h3 className="font-title font-semibold text-base">Upcoming Daily Production Capacity</h3>
            {capacityData.schedule.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No custom date overrides configured yet; product default daily capacities apply automatically.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-outline-variant text-on-surface-variant">
                    <tr>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">Daily Capacity</th>
                      <th className="py-2 pr-3">Committed</th>
                      <th className="py-2 pr-3">Active Holds</th>
                      <th className="py-2 pr-3">Available</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {capacityData.schedule.map((row) => {
                      const prod = capacityData.products.find((p) => p.id === row.product_id)
                      const avail = Math.max(
                        0,
                        Number(row.daily_capacity) - Number(row.committed_quantity) - Number(row.reserved_quantity)
                      )
                      return (
                        <tr key={row.id} className="border-b border-outline-variant/60">
                          <td className="py-2 pr-3 tabular-nums font-medium">{row.capacity_date}</td>
                          <td className="py-2 pr-3">{prod?.name_en || row.product_id}</td>
                          <td className="py-2 pr-3 tabular-nums">{row.daily_capacity}</td>
                          <td className="py-2 pr-3 tabular-nums text-secondary">{row.committed_quantity}</td>
                          <td className="py-2 pr-3 tabular-nums">{row.reserved_quantity}</td>
                          <td className="py-2 pr-3 tabular-nums font-bold text-primary">{avail}</td>
                          <td className="py-2">
                            {row.is_holiday ? (
                              <span className="inline-flex items-center gap-1 text-error font-semibold">
                                <AlertTriangle className="w-3 h-3" /> Holiday
                              </span>
                            ) : (
                              'Open'
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Preparation Time Slots */}
          <form
            onSubmit={handleSaveSlot}
            className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4"
          >
            <h3 className="font-title font-semibold text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              <span>Add Production Batch Slot</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                value={slotForm.slotLabel}
                onChange={(e) => setSlotForm({ ...slotForm, slotLabel: e.target.value })}
                placeholder="Slot Name"
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs sm:col-span-2"
              />
              <input
                type="time"
                value={slotForm.startTime}
                onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
              />
              <input
                type="time"
                value={slotForm.cutoffTime}
                onChange={(e) => setSlotForm({ ...slotForm, cutoffTime: e.target.value })}
                className="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl border border-primary text-primary text-xs font-semibold cursor-pointer"
            >
              Add Production Slot
            </button>
          </form>
        </section>
      )}
    </div>
  )
}
