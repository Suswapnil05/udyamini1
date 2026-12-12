import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

function mapDbOrderRowToDeliveryShipment(row) {
  const addr = row.shipping_address || {}
  const fullAddr = [
    addr.addressLine,
    addr.landmark,
    row.shipping_district,
    addr.state,
    row.shipping_pin_code,
  ]
    .filter(Boolean)
    .join(', ')

  const events = Array.isArray(row.shg_shipment_events)
    ? [...row.shg_shipment_events].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
    : []

  const shipmentHistory = events.map((ev) => ({
    status: ev.shipment_status,
    updatedAt: ev.created_at,
    note: ev.note || ev.reason || '',
    courierName: ev.courier_partner || '',
    trackingNumber: ev.tracking_id || '',
    locationName: ev.location_name || '',
    lat: ev.lat !== null && ev.lat !== undefined ? Number(ev.lat) : null,
    lng: ev.lng !== null && ev.lng !== undefined ? Number(ev.lng) : null,
  }))

  const hasGenuineCoords =
    row.current_lat !== null &&
    row.current_lat !== undefined &&
    row.current_lng !== null &&
    row.current_lng !== undefined

  return {
    id: row.id,
    dbShgOrderId: row.id,
    orderId: row.shg_order_number || row.orders?.order_number || row.id,
    parentOrderNumber: row.orders?.order_number || '',
    applicationId: row.shg_id,
    shgId: row.shg_id,
    orderDate: row.orders?.placed_at || row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      mobile: row.customer_mobile,
      address: fullAddr,
      district: row.shipping_district,
      pinCode: row.shipping_pin_code,
    },
    paymentMethod: row.payment_method,
    status: row.status,
    totalAmount: Number(row.items_subtotal) || 0,
    totals: {
      subtotal: Number(row.items_subtotal) || 0,
      deliveryCharge: 0,
      totalPayable: Number(row.items_subtotal) || 0,
    },
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    shipping: {
      shipmentStatus: row.shipment_status || 'new_order',
      courierName: row.courier_partner || '',
      trackingNumber: row.tracking_id || '',
      dispatchDate: row.dispatched_at || '',
      estimatedDelivery: row.expected_delivery_date || '',
      deliveredAt: row.delivered_at || '',
      failureReason: row.failure_reason || '',
      returnReason: row.return_reason || '',
      trackingNotes: row.tracking_notes || '',
      currentLocationName: row.current_location_name || '',
      currentCoords: hasGenuineCoords
        ? { lat: Number(row.current_lat), lng: Number(row.current_lng), isGenuine: true }
        : null,
      shipmentHistory,
    },
    items: Array.isArray(row.order_items)
      ? row.order_items.map((it) => ({
          id: it.product_id,
          productId: it.product_id,
          nameEn: it.product_name_en,
          nameOr: it.product_name_or || it.product_name_en,
          unitPrice: Number(it.unit_price) || 0,
          quantity: Number(it.quantity) || 1,
          subtotal: Number(it.line_subtotal) || 0,
          image: resolvePublicStorageUrl(
            STORAGE_BUCKETS.PRODUCT_IMAGES,
            it.image_path || '/images/traditional-pitha-platter.jpg'
          ),
        }))
      : [],
    isDemoData: false,
    fromSupabase: true,
  }
}

export async function fetchSellerShipmentsFromSupabase(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) return []
  const { data, error } = await supabase
    .from('shg_orders')
    .select('*, order_items (*), orders (order_number, placed_at), shg_shipment_events (*)')
    .eq('shg_id', shgId)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return []
  return data.map(mapDbOrderRowToDeliveryShipment)
}

export async function findSellerShipmentFromSupabase(orderIdOrCode, shgId) {
  if (!isSupabaseConfigured || !supabase || !orderIdOrCode || !shgId) return null
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderIdOrCode)
  let query = supabase
    .from('shg_orders')
    .select('*, order_items (*), orders (order_number, placed_at), shg_shipment_events (*)')
    .eq('shg_id', shgId)

  query = isUuid ? query.eq('id', orderIdOrCode) : query.eq('shg_order_number', orderIdOrCode)
  const { data, error } = await query.maybeSingle()
  if (error || !data) return null
  return mapDbOrderRowToDeliveryShipment(data)
}

export async function transitionSellerShipmentInSupabase({
  shgOrderId,
  nextShipmentStatus,
  details = {},
  note = '',
}) {
  if (!isSupabaseConfigured || !supabase || !shgOrderId) {
    return { ok: false, error: 'Missing shipment or Supabase configuration.' }
  }
  const { data, error } = await supabase.rpc('transition_shg_shipment', {
    p_shg_order_id: shgOrderId,
    p_next_shipment_status: nextShipmentStatus,
    p_details: details || {},
    p_note: note || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to transition shipment.' }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('udyamini-seller-orders-changed'))
    window.dispatchEvent(new Event('udyamini-seller-notifications-updated'))
  }
  return { ok: true, data }
}
