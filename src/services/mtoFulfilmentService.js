import { ODISHA_LOCATION_COORDS } from '../data/odishaGeoData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

export const DEFAULT_PREFERRED_RADIUS_KM = 10
export const DEFAULT_EXTENDED_RADIUS_KM = 25

const DISTRICT_ALIAS_MAP = {
  bhubaneswar: 'khordha',
  bbsr: 'khordha',
  khurda: 'khordha',
  berhampur: 'ganjam',
  brahmapur: 'ganjam',
  rourkela: 'sundargarh',
  baripada: 'mayurbhanj',
  phulbani: 'kandhamal',
  balangir: 'bolangir',
}

export function normalizeDistrictAlias(val) {
  const key = String(val || '').trim().toLowerCase()
  return DISTRICT_ALIAS_MAP[key] || key
}

export function validateCoordinates(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined || lat === '' || lng === '') {
    return { valid: false, lat: null, lng: null }
  }
  const nLat = Number(lat)
  const nLng = Number(lng)
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) {
    return { valid: false, lat: null, lng: null }
  }
  if (nLat < -90 || nLat > 90 || nLng < -180 || nLng > 180) {
    return { valid: false, lat: null, lng: null }
  }
  return { valid: true, lat: Number(nLat.toFixed(6)), lng: Number(nLng.toFixed(6)) }
}

/**
 * Finds the nearest civic Odisha hub name for a buyer GPS point strictly as a UI district hint.
 * Never alters exact buyer lat/lng or invents SHG coordinates.
 */
export function inferOdishaDistrictFromCoords(lat, lng) {
  const checked = validateCoordinates(lat, lng)
  if (!checked.valid) return null
  let best = null
  let bestDist = Infinity
  for (const hub of Object.values(ODISHA_LOCATION_COORDS)) {
    const d = haversineDistanceKm(checked.lat, checked.lng, hub.lat, hub.lng)
    if (d !== null && d < bestDist) {
      bestDist = d
      best = { district: hub.district, hubName: hub.name, distanceKm: d }
    }
  }
  return best && bestDist <= 120 ? best : null
}

function logMtoDebug(event, payload) {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.debug(`[UDYAMINI MTO Match] ${event}`, payload)
  }
}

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
      : null

  const deliveryFee = isPickup
    ? 0
    : distanceKm !== null && distanceKm !== undefined
      ? Math.round(Math.max(0, Number(baseDeliveryFee) || 50) + Number(distanceKm) * (Number(perKmFee) || 5))
      : Math.round(Math.max(0, Number(baseDeliveryFee) || 50))

  return {
    prepMinutes,
    handlingMinutes: safeHandling,
    travelMinutes,
    totalMinutes: prepMinutes + safeHandling + (travelMinutes ?? 0),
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
    hasPublicCoords: Boolean(row.has_public_coords ?? (row.latitude !== null && row.longitude !== null)),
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
    travelMinutes:
      row.travel_minutes !== null && row.travel_minutes !== undefined ? Number(row.travel_minutes) : null,
    totalMinutes: Number(row.total_minutes) || 140,
    distanceKm: row.distance_km !== null && row.distance_km !== undefined ? Number(row.distance_km) : null,
    distanceSource: row.distance_source || 'district_pin_match',
    matchTier: row.match_tier || 'service_area_pin_district',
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
 * Queries the Supabase 4-tier Nearby SHG Matching Engine RPC (`find_matching_shgs_for_mto`),
 * or executes the mirrored database-backed fallback against approved active SHGs, active storefronts,
 * and `get_public_shg_store_directory()` without ever fabricating SHGs or coordinates.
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
  preferredRadiusKm = DEFAULT_PREFERRED_RADIUS_KM,
  extendedRadiusKm = DEFAULT_EXTENDED_RADIUS_KM,
  permissionStatus = 'unknown',
}) {
  const safeDate = capacityDate || new Date().toISOString().slice(0, 10)
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      matches: [],
      matchTierUsed: 'none',
      reasons: ['supabase_unavailable'],
      filterDiagnostics: {},
      source: 'none',
    }
  }

  const coordCheck = validateCoordinates(buyerLat, buyerLng)
  const validLat = coordCheck.valid ? coordCheck.lat : null
  const validLng = coordCheck.valid ? coordCheck.lng : null

  const rpcParams = {
    p_product_id: productId || null,
    p_product_slug: productSlug || null,
    p_quantity: Math.max(1, Number(quantity) || 1),
    p_capacity_date: safeDate,
    p_fulfillment_method: fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery',
    p_pin_code: String(pinCode || '').trim(),
    p_district: String(district || '').trim(),
    p_buyer_lat: validLat,
    p_buyer_lng: validLng,
    p_preferred_radius_km: Number(preferredRadiusKm) || DEFAULT_PREFERRED_RADIUS_KM,
    p_extended_radius_km: Number(extendedRadiusKm) || DEFAULT_EXTENDED_RADIUS_KM,
  }

  logMtoDebug('request', {
    permissionStatus,
    buyerCoords: validLat !== null ? { lat: validLat, lng: validLng } : null,
    rpcParams: {
      productSlug: rpcParams.p_product_slug,
      quantity: rpcParams.p_quantity,
      method: rpcParams.p_fulfillment_method,
      district: rpcParams.p_district,
      pinPrefix: rpcParams.p_pin_code ? rpcParams.p_pin_code.slice(0, 3) : '',
      preferredRadiusKm: rpcParams.p_preferred_radius_km,
      extendedRadiusKm: rpcParams.p_extended_radius_km,
    },
  })

  // Primary: Server-side Postgres Haversine & Capacity RPC
  try {
    const { data, error } = await supabase.rpc('find_matching_shgs_for_mto', rpcParams)

    if (!error && data && Array.isArray(data.matches)) {
      const normalized = data.matches.map(normalizeMatchRow)
      logMtoDebug('rpc_response', {
        returnedCount: normalized.length,
        matchTierUsed: data.match_tier_used,
        filterDiagnostics: data.filter_diagnostics,
        reasons: data.reasons,
      })
      return {
        ok: true,
        source: 'supabase_rpc',
        matches: normalized,
        matchTierUsed: data.match_tier_used || (normalized[0]?.matchTier ?? 'none'),
        candidateCount: Number(data.candidate_count) || 0,
        filterDiagnostics: data.filter_diagnostics || {},
        reasons: Array.isArray(data.reasons) ? data.reasons : [],
      }
    }
    if (error) {
      logMtoDebug('rpc_unavailable_falling_back', { rpcError: error.message })
    }
  } catch (err) {
    logMtoDebug('rpc_exception_falling_back', {
      rpcError: err instanceof Error ? err.message : 'RPC error',
    })
  }

  // Fallback: Query live approved SHGs, active storefronts, published products & public locations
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

    const [{ data: prodRows, error: prodErr }, { data: sfRows }, { data: dirRows }] =
      await Promise.all([
        prodQuery,
        supabase.from('storefronts').select('shg_id, visibility_status').eq('visibility_status', 'active'),
        supabase.rpc('get_public_shg_store_directory'),
      ])

    if (prodErr || !Array.isArray(prodRows)) {
      return {
        ok: false,
        matches: [],
        matchTierUsed: 'none',
        reasons: ['product_or_seller_unavailable'],
        filterDiagnostics: {},
        source: 'supabase_fallback',
      }
    }

    const activeStorefrontIds = new Set(
      (Array.isArray(sfRows) ? sfRows : []).map((sf) => sf.shg_id)
    )
    const dirByShgId = new Map(
      (Array.isArray(dirRows) ? dirRows : []).map((row) => [row.shg_id, row])
    )

    const safeQty = Math.max(1, Number(quantity) || 1)
    const cleanPin = String(pinCode || '').trim()
    const normBuyerDist = normalizeDistrictAlias(district)
    const method = fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery'
    const prefKm = Number(preferredRadiusKm) || DEFAULT_PREFERRED_RADIUS_KM
    const extKm = Math.max(prefKm, Number(extendedRadiusKm) || DEFAULT_EXTENDED_RADIUS_KM)

    const diagnostics = {
      total_candidates: prodRows.length,
      unapproved_or_inactive_shg: 0,
      inactive_storefront: 0,
      capacity_insufficient: 0,
      holiday_closed: 0,
      method_unsupported: 0,
      missing_public_coords: 0,
      outside_service_radius: 0,
    }

    const tierBuckets = {
      preferred_radius: [],
      extended_radius: [],
      service_area_pin_district: [],
      pickup_or_regional_fallback: [],
    }
    const reasonSet = new Set()

    for (const row of prodRows) {
      const shg = row.shgs
      if (!shg || shg.verification_status !== 'approved' || shg.account_status !== 'active') {
        diagnostics.unapproved_or_inactive_shg += 1
        reasonSet.add('product_or_seller_unavailable')
        continue
      }

      if (activeStorefrontIds.size > 0 && !activeStorefrontIds.has(shg.id)) {
        diagnostics.inactive_storefront += 1
        reasonSet.add('product_or_seller_unavailable')
        continue
      }

      const publicDir = dirByShgId.get(shg.id)
      if (publicDir?.visibility_mode === 'hidden') {
        diagnostics.inactive_storefront += 1
        continue
      }

      const minQ = Math.max(1, Number(row.minimum_order_quantity ?? row.min_order_quantity) || 1)
      const maxQ = Math.max(minQ, Number(row.maximum_order_quantity) || 100)
      const capTotal = Number(row.daily_production_capacity ?? row.stock_quantity ?? 25)
      if (safeQty < minQ || safeQty > maxQ || capTotal < safeQty) {
        diagnostics.capacity_insufficient += 1
        reasonSet.add('quantity_exceeds_capacity')
        continue
      }

      const canDeliv = row.supports_delivery !== false
      const canPickup = row.supports_pickup !== false
      if ((method === 'delivery' && !canDeliv) || (method === 'pickup' && !canPickup)) {
        diagnostics.method_unsupported += 1
        reasonSet.add('fulfilment_method_unavailable')
        continue
      }

      const shgCoordCheck = validateCoordinates(publicDir?.latitude, publicDir?.longitude)
      const hasPublicCoords =
        Boolean(publicDir?.public_location_consented) &&
        publicDir?.visibility_mode === 'public_business_location' &&
        shgCoordCheck.valid

      if (!hasPublicCoords) {
        diagnostics.missing_public_coords += 1
      }

      const distKm =
        hasPublicCoords && validLat !== null && validLng !== null
          ? haversineDistanceKm(validLat, validLng, shgCoordCheck.lat, shgCoordCheck.lng)
          : null

      const shgDistNorm = normalizeDistrictAlias(shg.district)
      const shgPin = String(publicDir?.pin_code || shg.pin_code || '')
      const areaPinDistMatch =
        (cleanPin && shgPin && cleanPin.slice(0, 3) === shgPin.slice(0, 3)) ||
        (normBuyerDist && shgDistNorm === normBuyerDist)

      let matchTier = null
      if (distKm !== null && distKm <= prefKm) {
        matchTier = 'preferred_radius'
      } else if (distKm !== null && distKm <= extKm) {
        matchTier = 'extended_radius'
      } else if (areaPinDistMatch) {
        matchTier = 'service_area_pin_district'
      } else if (distKm !== null && distKm > extKm) {
        diagnostics.outside_service_radius += 1
        if (canPickup) {
          matchTier = 'pickup_or_regional_fallback'
        } else {
          reasonSet.add('delivery_area_not_supported')
        }
      } else if (!hasPublicCoords && (canPickup || canDeliv)) {
        matchTier = 'pickup_or_regional_fallback'
      } else {
        diagnostics.outside_service_radius += 1
        reasonSet.add('delivery_area_not_supported')
      }

      if (!matchTier) continue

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

      tierBuckets[matchTier].push(
        normalizeMatchRow({
          shg_id: shg.id,
          product_id: row.id,
          product_slug: row.slug,
          shg_name_en: publicDir?.storefront_name_en || shg.name_en,
          shg_name_or: publicDir?.storefront_name_or || shg.name_or || shg.name_en,
          verified: true,
          district: shg.district,
          public_locality: publicDir?.locality || shg.block || shg.district,
          public_business_address: hasPublicCoords ? publicDir.public_business_address : '',
          public_pickup_point: hasPublicCoords ? publicDir.public_pickup_point : '',
          latitude: hasPublicCoords ? shgCoordCheck.lat : null,
          longitude: hasPublicCoords ? shgCoordCheck.lng : null,
          has_public_coords: hasPublicCoords,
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
          distance_source:
            distKm !== null
              ? 'haversine_public_coords'
              : hasPublicCoords
                ? 'district_pin_match'
                : 'missing_public_coords',
          match_tier: matchTier,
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

    let matchTierUsed = 'none'
    let matches = []
    for (const tierKey of [
      'preferred_radius',
      'extended_radius',
      'service_area_pin_district',
      'pickup_or_regional_fallback',
    ]) {
      if (tierBuckets[tierKey].length > 0) {
        matchTierUsed = tierKey
        matches = tierBuckets[tierKey].sort((a, b) => {
          if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm
          if (a.distanceKm !== null) return -1
          if (b.distanceKm !== null) return 1
          return a.totalMinutes - b.totalMinutes
        })
        break
      }
    }

    logMtoDebug('fallback_result', {
      returnedCount: matches.length,
      matchTierUsed,
      filterDiagnostics: diagnostics,
      reasons: matches.length === 0 ? Array.from(reasonSet) : [],
    })

    return {
      ok: true,
      source: 'supabase_fallback',
      matches,
      matchTierUsed,
      candidateCount: prodRows.length,
      filterDiagnostics: diagnostics,
      reasons: matches.length === 0 ? Array.from(reasonSet) : [],
    }
  } catch (err) {
    return {
      ok: false,
      matches: [],
      matchTierUsed: 'none',
      reasons: ['network_error'],
      filterDiagnostics: {},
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
  deliveryDate = null,
  slotId = null,
  slotLabel = '',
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

  const baseParams = {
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
  }

  let { data, error } = await supabase.rpc('reserve_mto_capacity_and_place_order', {
    ...baseParams,
    p_slot_id: slotId || null,
    p_slot_label: String(slotLabel || '').trim(),
    p_delivery_date: deliveryDate || capacityDate || null,
  })

  if (error && /could not find the function/i.test(error.message || '')) {
    const retry = await supabase.rpc('reserve_mto_capacity_and_place_order', baseParams)
    data = retry.data
    error = retry.error
  }

  if (error || !data?.ok) {
    return {
      ok: false,
      error:
        error?.message ||
        'Unable to confirm Made-to-Order request. Please verify slot availability, capacity, and address coverage.',
    }
  }

  // Send email confirmation with IST schedule strictly AFTER DB transaction commits
  if (customer?.email) {
    const schedText = `${data.deliveryDate || deliveryDate || capacityDate} (${data.slotLabel || slotLabel || 'Standard Batch'} IST)`
    dispatchMtoEmailNotification({
      toEmail: customer.email,
      subject: `UDYAMINI Made-to-Order Confirmed #${data.orderNumber} (${schedText})`,
      htmlBody: `<p>Namaskar ${customer.fullName || ''},</p><p>Your fresh Made-to-Order request <strong>#${data.orderNumber}</strong> (${quantity} unit(s), ₹${data.totalPayable}) has been scheduled for <strong>${schedText}</strong> (${fulfillmentMethod === 'pickup' ? 'SHG Pickup' : 'Delivery'}).</p><p>Estimated ready time: ${data.expectedReadyAt ? new Date(data.expectedReadyAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : 'Confirmed on SHG acceptance'}.</p>`,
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

export async function fetchShgPublicLocationStatus(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { configured: false, hasPublicCoords: false, missingReason: 'no_shg' }
  }
  const { data, error } = await supabase
    .from('shg_public_locations')
    .select('shg_id, visibility_mode, public_location_consented, latitude, longitude, verified_by_admin, district')
    .eq('shg_id', shgId)
    .maybeSingle()

  if (error || !data) {
    return {
      configured: false,
      hasPublicCoords: false,
      missingReason: error ? 'table_unavailable' : 'missing_row',
    }
  }
  const hasPublicCoords =
    Boolean(data.public_location_consented) &&
    data.visibility_mode === 'public_business_location' &&
    validateCoordinates(data.latitude, data.longitude).valid
  return {
    configured: true,
    hasPublicCoords,
    verifiedByAdmin: Boolean(data.verified_by_admin),
    visibilityMode: data.visibility_mode,
    district: data.district || '',
    missingReason: hasPublicCoords ? '' : 'missing_consented_coords',
  }
}

export async function adminRegisterShgPublicLocation({
  shgId,
  district,
  block = '',
  locality = '',
  pinCode = '',
  publicBusinessAddress = '',
  publicPickupPoint = '',
  latitude,
  longitude,
  servicePinCodesCsv = '',
  serviceRadiusKm = 25,
  supportsDelivery = true,
  supportsPickup = true,
}) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { ok: false, error: 'Supabase & SHG ID required.' }
  }
  const check = validateCoordinates(latitude, longitude)
  if (!check.valid) {
    return { ok: false, error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' }
  }
  const pins = String(servicePinCodesCsv || '')
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter((p) => /^[1-9]\d{5}$/.test(p))

  const { data, error } = await supabase.rpc('admin_register_shg_public_location', {
    p_shg_id: shgId,
    p_district: String(district || '').trim() || 'Odisha',
    p_block: String(block || '').trim(),
    p_locality: String(locality || '').trim(),
    p_pin_code: String(pinCode || '').trim(),
    p_public_business_address: String(publicBusinessAddress || '').trim(),
    p_public_pickup_point: String(publicPickupPoint || '').trim(),
    p_latitude: check.lat,
    p_longitude: check.lng,
    p_service_pin_codes: pins,
    p_service_radius_km: Math.max(1, Number(serviceRadiusKm) || 25),
    p_supports_delivery: Boolean(supportsDelivery),
    p_supports_pickup: Boolean(supportsPickup),
  })
  if (error || !data?.ok) {
    return { ok: false, error: error?.message || 'Unable to register SHG public fulfilment location.' }
  }
  return { ok: true }
}

export async function fetchAdminMtoMonitoring() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, summary: null, orders: [], capacity: [], missingLocations: [] }
  }
  const { data, error } = await supabase.rpc('get_admin_mto_monitoring')
  if (!error && data) {
    return {
      ok: true,
      summary: data.summary || {},
      orders: Array.isArray(data.orders) ? data.orders : [],
      capacity: Array.isArray(data.capacity) ? data.capacity : [],
      missingLocations: Array.isArray(data.missing_locations) ? data.missing_locations : [],
    }
  }

  // Fallback audit query if new monitoring RPC isn't deployed yet
  const [{ data: shgRows }, { data: dirRows }] = await Promise.all([
    supabase
      .from('shgs')
      .select('id, name_en, district, block, verification_status, account_status')
      .eq('verification_status', 'approved')
      .eq('account_status', 'active')
      .order('name_en'),
    supabase.rpc('get_public_shg_store_directory'),
  ])
  const dirMap = new Map((Array.isArray(dirRows) ? dirRows : []).map((d) => [d.shg_id, d]))
  const missingLocations = (Array.isArray(shgRows) ? shgRows : [])
    .filter((s) => {
      const d = dirMap.get(s.id)
      return !d || !d.public_location_consented || d.latitude === null || d.longitude === null
    })
    .map((s) => ({
      shg_id: s.id,
      shg_name: s.name_en,
      district: s.district,
      block: s.block,
      visibility_mode: dirMap.get(s.id)?.visibility_mode || 'missing',
      public_location_consented: Boolean(dirMap.get(s.id)?.public_location_consented),
      latitude: dirMap.get(s.id)?.latitude ?? null,
      longitude: dirMap.get(s.id)?.longitude ?? null,
    }))

  return {
    ok: false,
    error: error?.message || 'Run MTO SQL migration to enable full monitoring telemetry.',
    summary: { shgs_missing_public_coords: missingLocations.length },
    orders: [],
    capacity: [],
    missingLocations,
  }
}
