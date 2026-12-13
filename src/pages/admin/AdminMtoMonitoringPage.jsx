import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Building2, ChefHat, MapPin, RefreshCw, ShieldCheck } from 'lucide-react'
import { ODISHA_ONBOARDING_DISTRICTS } from '../../data/sellerOnboardingData'
import {
  adminRegisterShgPublicLocation,
  fetchAdminMtoMonitoring,
} from '../../services/mtoFulfilmentService'

/**
 * Super Admin Made-to-Order Perishable Fulfilment Monitoring (/admin/mto-fulfilment).
 * Restricted strictly to verified super admins via `get_admin_mto_monitoring()` RPC.
 */
export function AdminMtoMonitoringPage() {
  const [data, setData] = useState({
    ok: false,
    summary: null,
    orders: [],
    capacity: [],
    missingLocations: [],
  })
  const [loading, setLoading] = useState(true)
  const [districtFilter, setDistrictFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [onlyDelayed, setOnlyDelayed] = useState(false)
  const [editingShg, setEditingShg] = useState(null)
  const [locForm, setLocForm] = useState({
    district: 'Khordha',
    locality: '',
    pinCode: '',
    publicBusinessAddress: '',
    publicPickupPoint: '',
    latitude: '',
    longitude: '',
    servicePinCodesCsv: '',
    serviceRadiusKm: '25',
  })
  const [locMsg, setLocMsg] = useState('')

  const loadMonitoring = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchAdminMtoMonitoring()
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchAdminMtoMonitoring().then((res) => {
      if (!active) return
      setData(res)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const filteredOrders = useMemo(() => {
    return (data.orders || []).filter((o) => {
      if (districtFilter !== 'all' && o.district !== districtFilter) return false
      if (statusFilter !== 'all' && o.mto_status !== statusFilter) return false
      if (onlyDelayed && !o.is_delayed) return false
      return true
    })
  }, [data.orders, districtFilter, statusFilter, onlyDelayed])

  const filteredCapacity = useMemo(() => {
    return (data.capacity || []).filter(
      (c) => districtFilter === 'all' || c.district === districtFilter
    )
  }, [data.capacity, districtFilter])

  const handleSavePublicLocation = async (e) => {
    e.preventDefault()
    if (!editingShg) return
    setLocMsg('')
    const res = await adminRegisterShgPublicLocation({
      shgId: editingShg.shg_id,
      ...locForm,
    })
    if (!res.ok) {
      setLocMsg(res.error)
      return
    }
    setLocMsg(`Registered verified public fulfilment location for ${editingShg.shg_name}.`)
    setEditingShg(null)
    await loadMonitoring()
  }

  const missingLocations = useMemo(() => {
    return (data.missingLocations || []).filter(
      (ml) => districtFilter === 'all' || ml.district === districtFilter
    )
  }, [data.missingLocations, districtFilter])

  const summary = data.summary || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <ShieldCheck className="w-4 h-4" />
            <span>Super Admin Operations Control</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-on-surface">
            Made-to-Order Perishable Fulfilment
          </h1>
          <p className="text-sm text-on-surface-variant">
            Monitor active SHG daily batch capacity, delayed preparations, and regional MTO performance without exposing private seller residences.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMonitoring}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-outline-variant bg-surface text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {!data.ok && !loading ? (
        <div className="rounded-2xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 text-xs text-on-tertiary-container">
          {data.error || 'Run migration 20261213_perishable_mto_fulfilment.sql in Supabase to enable MTO telemetry.'}
        </div>
      ) : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'MTO Products', value: summary.mto_products_count ?? 0 },
          { label: 'Participating SHGs', value: summary.participating_shgs ?? 0 },
          { label: 'Active MTO Orders', value: summary.active_mto_orders ?? 0 },
          { label: 'Delayed Prep Alerts', value: summary.delayed_orders ?? 0, warn: true },
          { label: 'Missing Public GPS', value: summary.shgs_missing_public_coords ?? missingLocations.length, warn: true },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-1"
          >
            <p className="text-xs text-on-surface-variant">{kpi.label}</p>
            <p
              className={`font-headline font-bold text-2xl tabular-nums ${
                kpi.warn && Number(kpi.value) > 0 ? 'text-error' : 'text-primary'
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-outline-variant bg-surface p-4">
        <select
          aria-label="Filter by district"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
        >
          <option value="all">All Districts</option>
          {ODISHA_ONBOARDING_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by MTO status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
        >
          <option value="all">All Fulfilment Statuses</option>
          <option value="requested">Requested</option>
          <option value="accepted">Accepted</option>
          <option value="preparing">Preparing</option>
          <option value="ready_for_pickup">Ready for Pickup</option>
          <option value="ready_for_dispatch">Ready for Dispatch</option>
          <option value="dispatched">Dispatched</option>
          <option value="delivered">Delivered</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={onlyDelayed}
            onChange={(e) => setOnlyDelayed(e.target.checked)}
            className="accent-primary"
          />
          <span>Delayed Preparation Only</span>
        </label>
      </div>

      {/* MTO Orders Table */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3">
        <h2 className="font-title font-semibold text-base flex items-center gap-2">
          <ChefHat className="w-4 h-4 text-primary" />
          <span>Made-to-Order Fulfilment Queue ({filteredOrders.length})</span>
        </h2>

        {filteredOrders.length === 0 ? (
          <p className="text-xs text-on-surface-variant">No matching MTO orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-outline-variant text-on-surface-variant">
                <tr>
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">SHG</th>
                  <th className="py-2 pr-3">District</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Subtotal</th>
                  <th className="py-2">SLA / Delay</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="border-b border-outline-variant/60">
                    <td className="py-2 pr-3 font-semibold tabular-nums">{o.shg_order_number}</td>
                    <td className="py-2 pr-3">{o.shg_name}</td>
                    <td className="py-2 pr-3">{o.district}</td>
                    <td className="py-2 pr-3 capitalize">{o.fulfillment_method}</td>
                    <td className="py-2 pr-3 capitalize">{String(o.mto_status || '').replace(/_/g, ' ')}</td>
                    <td className="py-2 pr-3 tabular-nums">₹{Number(o.items_subtotal || 0).toLocaleString('en-IN')}</td>
                    <td className="py-2">
                      {o.is_delayed ? (
                        <span className="inline-flex items-center gap-1 text-error font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" /> Delayed
                        </span>
                      ) : (
                        <span className="text-primary font-medium">On Track</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SHG Capacity Schedule */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-3">
        <h2 className="font-title font-semibold text-base flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          <span>SHG Daily Capacity Utilization ({filteredCapacity.length})</span>
        </h2>

        {filteredCapacity.length === 0 ? (
          <p className="text-xs text-on-surface-variant">No capacity schedules configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-outline-variant text-on-surface-variant">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">SHG</th>
                  <th className="py-2 pr-3">District</th>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Capacity</th>
                  <th className="py-2 pr-3">Committed</th>
                  <th className="py-2">Available</th>
                </tr>
              </thead>
              <tbody>
                {filteredCapacity.map((c, idx) => (
                  <tr key={`${c.shg_id}-${c.capacity_date}-${idx}`} className="border-b border-outline-variant/60">
                    <td className="py-2 pr-3 tabular-nums">{c.capacity_date}</td>
                    <td className="py-2 pr-3">{c.shg_name}</td>
                    <td className="py-2 pr-3">{c.district}</td>
                    <td className="py-2 pr-3">{c.product_name}</td>
                    <td className="py-2 pr-3 tabular-nums">{c.daily_capacity}</td>
                    <td className="py-2 pr-3 tabular-nums text-secondary">{c.committed_quantity}</td>
                    <td className="py-2 tabular-nums font-bold text-primary">{c.available_capacity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approved SHGs Missing Consented Public Fulfilment Locations */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title font-semibold text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-secondary" />
            <span>SHGs Missing Public Fulfilment Coordinates ({missingLocations.length})</span>
          </h2>
          <span className="text-[11px] text-on-surface-variant">
            Never uses private home addresses — register only authorized workshop/pickup coordinates.
          </span>
        </div>

        {locMsg ? (
          <div className="rounded-xl border border-primary/40 bg-primary-container/25 px-3 py-2 text-xs font-medium text-on-surface">
            {locMsg}
          </div>
        ) : null}

        {editingShg ? (
          <form
            onSubmit={handleSavePublicLocation}
            className="rounded-xl border border-primary/40 bg-surface-container-low p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-primary">
              Register Verified Public Location for {editingShg.shg_name} ({editingShg.district})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={locForm.publicBusinessAddress}
                onChange={(e) => setLocForm({ ...locForm, publicBusinessAddress: e.target.value })}
                placeholder="Authorized Public Workshop Address"
                required
                className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs sm:col-span-2"
              />
              <input
                type="number"
                step="0.000001"
                value={locForm.latitude}
                onChange={(e) => setLocForm({ ...locForm, latitude: e.target.value })}
                placeholder="Latitude (e.g. 20.2961)"
                required
                className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.000001"
                value={locForm.longitude}
                onChange={(e) => setLocForm({ ...locForm, longitude: e.target.value })}
                placeholder="Longitude (e.g. 85.8245)"
                required
                className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs tabular-nums"
              />
              <input
                type="text"
                value={locForm.servicePinCodesCsv}
                onChange={(e) => setLocForm({ ...locForm, servicePinCodesCsv: e.target.value })}
                placeholder="Service PINs (comma-separated)"
                className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs sm:col-span-2"
              />
              <input
                type="number"
                min="1"
                value={locForm.serviceRadiusKm}
                onChange={(e) => setLocForm({ ...locForm, serviceRadiusKm: e.target.value })}
                placeholder="Radius (km)"
                className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs tabular-nums"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  Save & Verify
                </button>
                <button
                  type="button"
                  onClick={() => setEditingShg(null)}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        ) : null}

        {missingLocations.length === 0 ? (
          <p className="text-xs text-primary font-medium">
            All approved active SHGs have consented public fulfilment coordinates registered.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-outline-variant text-on-surface-variant sticky top-0 bg-surface">
                <tr>
                  <th className="py-2 pr-3">SHG Name</th>
                  <th className="py-2 pr-3">District</th>
                  <th className="py-2 pr-3">Visibility Mode</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {missingLocations.slice(0, 30).map((ml) => (
                  <tr key={ml.shg_id} className="border-b border-outline-variant/60">
                    <td className="py-2 pr-3 font-medium">{ml.shg_name}</td>
                    <td className="py-2 pr-3">{ml.district}</td>
                    <td className="py-2 pr-3 text-secondary">{ml.visibility_mode}</td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingShg(ml)
                          setLocForm((prev) => ({
                            ...prev,
                            district: ml.district || 'Khordha',
                            locality: ml.block || '',
                          }))
                        }}
                        className="text-primary font-semibold underline cursor-pointer"
                      >
                        Register Public Location
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
