import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

export const QUANTITY_UNITS = [
  { value: 'pack', labelEn: 'pack', labelOr: 'ପ୍ୟାକ୍' },
  { value: 'piece', labelEn: 'piece', labelOr: 'ଟି' },
  { value: 'kg', labelEn: 'kg', labelOr: 'କେଜି' },
  { value: 'gram', labelEn: 'gram', labelOr: 'ଗ୍ରାମ୍' },
  { value: 'litre', labelEn: 'litre', labelOr: 'ଲିଟର୍' },
  { value: 'packet', labelEn: 'packet', labelOr: 'ପ୍ୟାକେଟ୍' },
  { value: 'dozen', labelEn: 'dozen', labelOr: 'ଡଜନ୍' },
  { value: 'box', labelEn: 'box', labelOr: 'ବାକ୍ସ' },
]

export const MTO_STATUS_META = {
  requested: { labelEn: 'New Request', labelOr: 'ନୂଆ ଅନୁରୋଧ', tone: 'tertiary' },
  accepted: { labelEn: 'Accepted', labelOr: 'ଗୃହୀତ', tone: 'primary' },
  preparing: { labelEn: 'Preparing Fresh', labelOr: 'ତାଜା ପ୍ରସ୍ତୁତି ଚାଲିଛି', tone: 'tertiary' },
  ready_for_pickup: { labelEn: 'Ready for Pickup', labelOr: 'ପିକଅପ୍ ପାଇଁ ପ୍ରସ୍ତୁତ', tone: 'primary' },
  ready_for_dispatch: { labelEn: 'Ready for Dispatch', labelOr: 'ପ୍ରେରଣ ପାଇଁ ପ୍ରସ୍ତୁତ', tone: 'primary' },
  dispatched: { labelEn: 'Dispatched', labelOr: 'ପ୍ରେରିତ', tone: 'primary' },
  delivered: { labelEn: 'Delivered', labelOr: 'ବିତରିତ', tone: 'primary' },
  rejected: { labelEn: 'Declined', labelOr: 'ଅସ୍ୱୀକୃତ', tone: 'secondary' },
  cancelled: { labelEn: 'Cancelled', labelOr: 'ବାତିଲ୍', tone: 'secondary' },
}

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const nLat1 = Number(lat1)
  const nLng1 = Number(lng1)
  const nLat2 = Number(lat2)
  const nLng2 = Number(lng2)
  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLng1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLng2)
  ) {
    return null
  }
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(nLat2 - nLat1)
  const dLng = toRad(nLng2 - nLng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)))
  return Math.round(6371 * c * 10) / 10
}

/**
 * Transparently computes Preparation + Handling + Travel time.
 * Pickup orders strictly have travelMinutes = 0 and deliveryFee = 0.
 */
export function computeFulfilmentEstimate({
  prepMinutesBase = 120,
  perUnitPrepMinutes = 15,
  quantity = 1,
  handlingMinutes = 20,
  distanceKm = null,
  fulfillmentMethod = 'delivery',
  baseDeliveryFee = 50,
  perKmFee = 5,
}) {
  const safeQty = Math.max(1, Number(quantity) || 1)
  const prepMinutes =
    Math.max(15, Number(prepMinutesBase) || 120) +
    Math.max(0, safeQty - 1) * Math.max(0, Number(perUnitPrepMinutes) || 0)
  const safeHandling = Math.max(0, Number(handlingMinutes) || 20)

  const isPickup = fulfillmentMethod === 'pickup'
  const travelMinutes = isPickup
    ? 0
    : distanceKm !== null && distanceKm !== undefined
      ? Math.max(20, Math.round(Number(distanceKm) * 3))
      : 45

  const deliveryFee = isPickup
    ? 0
    : distanceKm !== null && distanceKm !== undefined
      ? Math.round(Math.max(0, Number(baseDeliveryFee) || 50) + Number(distanceKm) * (Number(perKmFee) || 5))
      : Math.round(Math.max(0, Number(baseDeliveryFee) || 50))

  return {
    prepMinutes,
    handlingMinutes: safeHandling,
    travelMinutes,
    totalMinutes: prepMinutes + safeHandling + travelMinutes,
    deliveryFee,
    distanceKm: distanceKm !== null && distanceKm !== undefined ? Number(distanceKm) : null,
    isApproximate: true,
  }
}

export function formatDurationLabel(totalMinutes, language = 'en') {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (language === 'or') {
    if (h > 0 && m > 0) return `${h} ଘଣ୍ଟା ${m} ମିନିଟ୍`
    if (h > 0) return `${h} ଘଣ୍ଟା`
    return `${m} ମିନିଟ୍`
  }
  if (h > 0 && m > 0) return `${h} hr ${m} min`
  if (h > 0) return `${h} hr${h > 1 ? 's' : ''}`
  return `${m} mins`
}

export function validateMtoQuantity(quantity, minQty = 1, maxQty = 25, capacityAvailable = null) {
  const num = Number(quantity)
  if (!Number.isInteger(num) || num < 1) {
    return { valid: false, reasonKey: 'invalid_integer', min: minQty, max: maxQty }
  }
  const safeMin = Math.max(1, Number(minQty) || 1)
  const safeMax = Math.max(safeMin, Number(maxQty) || 25)
  if (num < safeMin) {
    return { valid: false, reasonKey: 'below_min', min: safeMin, max: safeMax }
  }
  if (num > safeMax) {
    return { valid: false, reasonKey: 'above_max', min: safeMin, max: safeMax }
  }
  if (capacityAvailable !== null && capacityAvailable !== undefined && num > Number(capacityAvailable)) {
    return {
      valid: false,
      reasonKey: 'exceeds_capacity',
      min: safeMin,
      max: Number(capacityAvailable),
    }
  }
  return { valid: true, reasonKey: '', min: safeMin, max: safeMax }
}

function normalizeMatchRow(row) {
  return {
    shgId: row.shg_id,
    productId: row.product_id,
    productSlug: row.product_slug,
    shgNameEn: row.shg_name_en,
    shgNameOr: row.shg_name_or || row.shg_name_en,
    verified: Boolean(row.verified),
    district: row.district || 'Odisha',
    publicLocality: row.public_locality || row.district || 'Odisha',
    publicBusinessAddress: row.public_business_address || '',
    publicPickupPoint: row.public_pickup_point || '',
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    imageUrl: resolvePublicStorageUrl(
      STORAGE_BUCKETS.PRODUCT_IMAGES,
      row.image_path || '/images/traditional-pitha-platter.jpg'
    ),
    unitPrice: Number(row.unit_price) || 0,
    quantity: Number(row.quantity) || 1,
    quantityUnit: row.quantity_unit || 'pack',
    availableCapacity: Number(row.available_capacity ?? 0),
    prepMinutes: Number(row.prep_minutes) || 120,
    handlingMinutes: Number(row.handling_minutes) || 20,
    travelMinutes: Number(row.travel_minutes) || 0,
    totalMinutes: Number(row.total_minutes) || 140,
    distanceKm: row.distance_km !== null && row.distance_km !== undefined ? Number(row.distance_km) : null,
    distanceSource: row.distance_source || 'district_pin_match',
    deliveryFee: Number(row.delivery_fee) || 0,
    totalEstimatedPrice: Number(row.total_estimated_price) || 0,
    earliestSlot: row.earliest_slot || 'Morning Fresh Batch (09:00 AM - 01:00 PM)',
    supportsDelivery: Boolean(row.supports_delivery ?? true),
    supportsPickup: Boolean(row.supports_pickup ?? true),
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    reviewCount: Number(row.review_count) || 0,
    isApproximateEstimate: Boolean(row.is_approximate_estimate ?? true),
  }
}

/**
 * Queries the Supabase Nearby SHG Matching Engine RPC (`find_matching_shgs_for_mto`),
 * or falls back cleanly to querying live published Supabase `products` + `shgs` + `shg_public_locations`
 * without ever fabricating SHGs, ratings, or coordinates.
 */
export async function matchShgsForMadeToOrder({
  productId = null,
  productSlug = '',
  quantity = 1,
  capacityDate = '',
  fulfillmentMethod = 'delivery',
  pinCode = '',
  district = '',
  buyerLat = null,
  buyerLng = null,
}) {
  const safeDate = capacityDate || new Date().toISOString().slice(0, 10)
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, matches: [], reasons: ['supabase_unavailable'], source: 'none' }
  }

  // Primary: Server-side Postgres Haversine & Capacity RPC
  try {
    const { data, error } = await supabase.rpc('find_matching_shgs_for_mto', {
      p_product_id: productId || null,
      p_product_slug: productSlug || null,
      p_quantity: Math.max(1, Number(quantity) || 1),
      p_capacity_date: safeDate,
      p_fulfillment_method: fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery',
      p_pin_code: String(pinCode || '').trim(),
      p_district: String(district || '').trim(),
      p_buyer_lat: buyerLat !== null && buyerLat !== undefined ? Number(buyerLat) : null,
      p_buyer_lng: buyerLng !== null && buyerLng !== undefined ? Number(buyerLng) : null,
    })

    if (!error && data && Array.isArray(data.matches)) {
      return {
        ok: true,
        source: 'supabase_rpc',
        matches: data.matches.map(normalizeMatchRow),
        candidateCount: Number(data.candidate_count) || 0,
        reasons: Array.isArray(data.reasons) ? data.reasons : [],
      }
    }
  } catch {
    // Fall through if RPC is not yet deployed on Supabase project
  }

  // Fallback: Query live approved Supabase tables directly while enforcing exact privacy & capacity rules
  try {
    let prodQuery = supabase
      .from('products')
      .select(
        `
        *,
        shgs (id, name_en, name_or, district, block, verification_status, account_status)
      `
      )
      .eq('is_published', true)
      .eq('moderation_status', 'approved')

    if (productSlug) {
      prodQuery = prodQuery.eq('slug', productSlug)
    } else if (productId) {
      prodQuery = prodQuery.eq('id', productId)
    }

    const [{ data: prodRows, error: prodErr }, { data: dirRows }] = await Promise.all([
      prodQuery,
      supabase.rpc('get_public_shg_store_directory'),
    ])

    if (prodErr || !Array.isArray(prodRows)) {
      return { ok: false, matches: [], reasons: ['product_or_seller_unavailable'], source: 'supabase_fallback' }
    }

    const dirByShgId = new Map(
      (Array.isArray(dirRows) ? dirRows : []).map((row) => [row.shg_id, row])
    )

    const safeQty = Math.max(1, Number(quantity) || 1)
    const cleanPin = String(pinCode || '').trim()
    const cleanDist = String(district || '').trim().toLowerCase()
    const method = fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery'

    const matches = []
    const reasonSet = new Set()

    for (const row of prodRows) {
      const shg = row.shgs
      if (!shg || shg.verification_status !== 'approved' || shg.account_status !== 'active') {
        reasonSet.add('product_or_seller_unavailable')
        continue
      }

      const publicDir = dirByShgId.get(shg.id)
      const capTotal = Number(row.daily_production_capacity ?? row.stock_quantity ?? 25)
      if (capTotal < safeQty) {
        reasonSet.add('quantity_exceeds_capacity')
        continue
      }

      const canDeliv = row.supports_delivery !== false
      const canPickup = row.supports_pickup !== false
      if ((method === 'delivery' && !canDeliv) || (method === 'pickup' && !canPickup)) {
        reasonSet.add('fulfilment_method_unavailable')
        continue
      }

      const hasPublicCoords =
        publicDir?.public_location_consented &&
        publicDir?.visibility_mode === 'public_business_location' &&
        publicDir?.latitude !== null &&
        publicDir?.longitude !== null

      const distKm =
        hasPublicCoords && buyerLat !== null && buyerLng !== null
          ? haversineDistanceKm(buyerLat, buyerLng, publicDir.latitude, publicDir.longitude)
          : null

      const shgDistrict = String(shg.district || '').toLowerCase()
      const shgPin = String(publicDir?.pin_code || shg.pin_code || '')
      const areaOk =
        (distKm !== null && distKm <= 35) ||
        (cleanPin && cleanPin.slice(0, 3) === shgPin.slice(0, 3)) ||
        (cleanDist && shgDistrict === cleanDist) ||
        (!cleanPin && !cleanDist && buyerLat === null)

      if (!areaOk) {
        reasonSet.add('delivery_area_not_supported')
        continue
      }

      const prepBase =
        Number(row.preparation_time_minutes) ||
        Math.max(1, Number(row.preparation_time_days) || 1) * 180
      const est = computeFulfilmentEstimate({
        prepMinutesBase: prepBase,
        perUnitPrepMinutes: Number(row.additional_prep_minutes_per_unit ?? 15),
        quantity: safeQty,
        handlingMinutes: 20,
        distanceKm: distKm,
        fulfillmentMethod: method,
      })

      matches.push(
        normalizeMatchRow({
          shg_id: shg.id,
          product_id: row.id,
          product_slug: row.slug,
          shg_name_en: publicDir?.storefront_name_en || shg.name_en,
          shg_name_or: publicDir?.storefront_name_or || shg.name_or || shg.name_en,
          verified: true,
          district: shg.district,
          public_locality: publicDir?.locality || shg.village_town || shg.district,
          public_business_address: hasPublicCoords ? publicDir.public_business_address : '',
          public_pickup_point: hasPublicCoords ? publicDir.public_pickup_point : '',
          latitude: hasPublicCoords ? publicDir.latitude : null,
          longitude: hasPublicCoords ? publicDir.longitude : null,
          image_path: row.primary_image_path,
          unit_price: row.price,
          quantity: safeQty,
          quantity_unit: row.quantity_unit || 'pack',
          available_capacity: capTotal,
          prep_minutes: est.prepMinutes,
          handling_minutes: est.handlingMinutes,
          travel_minutes: est.travelMinutes,
          total_minutes: est.totalMinutes,
          distance_km: distKm,
          distance_source: distKm !== null ? 'haversine_public_coords' : 'district_pin_match',
          delivery_fee: est.deliveryFee,
          total_estimated_price: Math.round(Number(row.price) * safeQty + est.deliveryFee),
          supports_delivery: canDeliv,
          supports_pickup: canPickup,
          rating: Number(row.review_count) > 0 ? row.rating : null,
          review_count: Number(row.review_count) || 0,
          is_approximate_estimate: true,
        })
      )
    }

    return {
      ok: true,
      source: 'supabase_fallback',
      matches,
      candidateCount: prodRows.length,
      reasons: matches.length === 0 ? Array.from(reasonSet) : [],
    }
  } catch (err) {
    return {
      ok: false,
      matches: [],
      reasons: ['network_error'],
      error: err instanceof Error ? err.message : 'Unable to find SHGs',
      source: 'none',
    }
  }
}

export async function dispatchMtoEmailNotification({ toEmail, subject, htmlBody }) {
  if (!isSupabaseConfigured || !supabase || !toEmail) {
    return { ok: true, emailSent: false }
  }
  try {
    const { data } = await supabase.functions.invoke('send-order-notifications', {
      body: { toEmail, subject, htmlBody },
    })
    return data || { ok: true, emailSent: false }
  } catch {
    return { ok: true, emailSent: false }
  }
}

export async function reserveMtoCapacityHold({
  shgId,
  productId,
  quantity,
  capacityDate,
  fulfillmentMethod = 'delivery',
}) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase unavailable' }
  const { data, error } = await supabase.rpc('reserve_mto_production_capacity', {
    p_shg_id: shgId,
    p_product_id: productId,
    p_quantity: quantity,
    p_capacity_date: capacityDate || new Date().toISOString().slice(0, 10),
    p_fulfillment_method: fulfillmentMethod,
  })
  if (error || !data?.ok) {
    return { ok: false, error: error?.message || 'Could not reserve production capacity.' }
  }
  return { ok: true, reservationId: data.reservation_id, data }
}

export async function releaseMtoCapacityHold(reservationId) {
  if (!isSupabaseConfigured || !supabase || !reservationId) return { ok: true }
  const { data, error } = await supabase.rpc('release_mto_capacity_reservation', {
    p_reservation_id: reservationId,
  })
  return { ok: !error, data }
}

/**
 * Atomic server-side checkout for perishable Made-to-Order orders.
 * Never trusts frontend prices, delivery fees, or SHG eligibility.
 */
export async function placeMadeToOrderRequest({
  shgId,
  productId,
  quantity,
  capacityDate,
  fulfillmentMethod = 'delivery',
  customer,
  shippingAddress,
  paymentMethod = 'upi',
  buyerInstructions = '',
  buyerLat = null,
  buyerLng = null,
}) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase backend connection required.' }
  }

  const { data, error } = await supabase.rpc('reserve_mto_capacity_and_place_order', {
    p_shg_id: shgId,
    p_product_id: productId,
    p_quantity: Math.max(1, Number(quantity) || 1),
    p_capacity_date: capacityDate || new Date().toISOString().slice(0, 10),
    p_fulfillment_method: fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery',
    p_customer: customer || {},
    p_shipping_address: shippingAddress || {},
    p_payment_method: paymentMethod || 'upi',
    p_buyer_instructions: String(buyerInstructions || '').trim(),
    p_buyer_lat: buyerLat !== null && buyerLat !== undefined ? Number(buyerLat) : null,
    p_buyer_lng: buyerLng !== null && buyerLng !== undefined ? Number(buyerLng) : null,
  })

  if (error || !data?.ok) {
    return {
      ok: false,
      error:
        error?.message ||
        'Unable to confirm Made-to-Order request. Please verify capacity and address coverage.',
    }
  }

  // Send email confirmation strictly AFTER DB transaction commits
  if (customer?.email) {
    dispatchMtoEmailNotification({
      toEmail: customer.email,
      subject: `UDYAMINI Made-to-Order Request Placed #${data.orderNumber}`,
      htmlBody: `<p>Namaskar ${customer.fullName || ''},</p><p>Your fresh Made-to-Order request <strong>#${data.orderNumber}</strong> (${quantity} unit(s), ₹${data.totalPayable}) has been received and assigned to the verified SHG. Preparation starts after SHG acceptance.</p>`,
    })
  }

  return { ok: true, order: data }
}

export async function fetchShgCapacitySchedule(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { products: [], schedule: [], slots: [] }
  }
  const today = new Date().toISOString().slice(0, 10)
  const [prodRes, capRes, slotRes] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('shg_id', shgId)
      .order('name_en'),
    supabase
      .from('shg_production_capacity')
      .select('*')
      .eq('shg_id', shgId)
      .gte('capacity_date', today)
      .order('capacity_date', { ascending: true }),
    supabase
      .from('shg_production_slots')
      .select('*')
      .eq('shg_id', shgId)
      .order('start_time', { ascending: true }),
  ])

  return {
    products: Array.isArray(prodRes.data) ? prodRes.data : [],
    schedule: Array.isArray(capRes.data) ? capRes.data : [],
    slots: Array.isArray(slotRes.data) ? slotRes.data : [],
  }
}

export async function upsertShgCapacityDay({
  shgId,
  productId,
  capacityDate,
  dailyCapacity,
  isHoliday = false,
  festivalNote = '',
}) {
  if (!isSupabaseConfigured || !supabase || !shgId || !productId || !capacityDate) {
    return { ok: false, error: 'Missing required capacity fields.' }
  }

  const { data: existing } = await supabase
    .from('shg_production_capacity')
    .select('id, committed_quantity, reserved_quantity')
    .eq('shg_id', shgId)
    .eq('product_id', productId)
    .eq('capacity_date', capacityDate)
    .is('slot_id', null)
    .maybeSingle()

  const minAllowed =
    (Number(existing?.committed_quantity) || 0) + (Number(existing?.reserved_quantity) || 0)
  const safeCap = Math.max(minAllowed, Math.max(0, Number(dailyCapacity) || 0))

  if (existing?.id) {
    const { data, error } = await supabase
      .from('shg_production_capacity')
      .update({
        daily_capacity: safeCap,
        is_holiday: Boolean(isHoliday),
        festival_note: String(festivalNote || '').trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*')
      .single()
    return error ? { ok: false, error: error.message } : { ok: true, row: data }
  }

  const { data, error } = await supabase
    .from('shg_production_capacity')
    .insert({
      shg_id: shgId,
      product_id: productId,
      capacity_date: capacityDate,
      slot_id: null,
      daily_capacity: safeCap,
      is_holiday: Boolean(isHoliday),
      festival_note: String(festivalNote || '').trim(),
    })
    .select('*')
    .single()
  return error ? { ok: false, error: error.message } : { ok: true, row: data }
}

export async function upsertShgProductionSlot({
  shgId,
  productId = null,
  slotLabel,
  startTime = '09:00',
  endTime = '13:00',
  cutoffTime = '18:00',
  maxCapacity = 25,
}) {
  if (!isSupabaseConfigured || !supabase || !shgId || !slotLabel) {
    return { ok: false, error: 'Slot label is required.' }
  }
  const { data, error } = await supabase
    .from('shg_production_slots')
    .insert({
      shg_id: shgId,
      product_id: productId || null,
      slot_label: String(slotLabel).trim(),
      start_time: startTime,
      end_time: endTime,
      cutoff_time: cutoffTime,
      max_capacity: Math.max(1, Number(maxCapacity) || 25),
      is_active: true,
    })
    .select('*')
    .single()
  return error ? { ok: false, error: error.message } : { ok: true, slot: data }
}

export async function fetchMtoSellerOrders(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) return []
  const { data, error } = await supabase
    .from('shg_orders')
    .select(
      `
      *,
      order_items (*),
      orders (order_number, placed_at, customer_email),
      fulfilment_estimates (*),
      order_preparation_events (*)
    `
    )
    .eq('shg_id', shgId)
    .eq('fulfillment_type', 'made_to_order')
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return []
  return data
}

export async function transitionMtoSellerOrder({
  shgOrderId,
  nextMtoStatus,
  note = '',
  expectedReadyAt = null,
  rejectionReason = '',
}) {
  if (!isSupabaseConfigured || !supabase || !shgOrderId) {
    return { ok: false, error: 'Missing order identifier.' }
  }
  const { data, error } = await supabase.rpc('transition_mto_shg_order', {
    p_shg_order_id: shgOrderId,
    p_next_mto_status: nextMtoStatus,
    p_note: note || '',
    p_expected_ready_at: expectedReadyAt || null,
    p_rejection_reason: rejectionReason || '',
  })

  if (error || !data?.ok) {
    return { ok: false, error: error?.message || 'Unable to transition Made-to-Order status.' }
  }

  if (data.customerEmail) {
    dispatchMtoEmailNotification({
      toEmail: data.customerEmail,
      subject: `UDYAMINI Order #${data.orderNumber}: ${String(nextMtoStatus).replace(/_/g, ' ')}`,
      htmlBody: `<p>Namaskar ${data.customerName || ''},</p><p>Your Made-to-Order item from <strong>${data.shgName}</strong> is now <strong>${String(nextMtoStatus).replace(/_/g, ' ')}</strong>.</p>${
        expectedReadyAt ? `<p>Expected ready time: ${new Date(expectedReadyAt).toLocaleString()}</p>` : ''
      }${rejectionReason ? `<p>Reason: ${rejectionReason}</p>` : ''}`,
    })
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('udyamini-seller-orders-changed'))
    window.dispatchEvent(new Event('udyamini-seller-notifications-updated'))
  }
  return { ok: true, data }
}

export async function fetchCustomerNotifications(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })
    .limit(20)
  return !error && Array.isArray(data) ? data : []
}

export async function markCustomerNotificationsRead(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return false
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_user_id', userId)
    .eq('is_read', false)
  return !error
}

export async function fetchAdminMtoMonitoring() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, summary: null, orders: [], capacity: [] }
  }
  const { data, error } = await supabase.rpc('get_admin_mto_monitoring')
  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Unable to fetch Admin MTO operational data.',
      summary: null,
      orders: [],
      capacity: [],
    }
  }
  return {
    ok: true,
    summary: data.summary || {},
    orders: Array.isArray(data.orders) ? data.orders : [],
    capacity: Array.isArray(data.capacity) ? data.capacity : [],
  }
}
