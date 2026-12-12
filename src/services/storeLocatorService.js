import { calculateDistanceKm, ODISHA_LOCATION_COORDS } from '../data/odishaGeoData'
import { SHG_REGISTRY_126 } from '../data/shgRegistryData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchMarketplaceProducts } from './marketplaceService'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

const SHG_LOC_LOCAL_KEY = 'udyamini_shg_public_locations_v1'

const KNOWN_LOCALITIES = Object.keys(ODISHA_LOCATION_COORDS)

const CATEGORY_MATCHERS = [
  { slug: 'pitha', re: /pitha|arisa|manda|enduri|kakara|poda|ପିଠା/i },
  { slug: 'pickles', re: /pickle|ambula|kasundi|achaar|ଆଚାର|ଆମ୍ବୁଲ/i },
  { slug: 'badi', re: /badi|papad|ବଡ଼ି|ପାମ୍ପଡ଼/i },
  { slug: 'sweets', re: /sweet|chhena|rasabali|khaja|ମିଠା/i },
  { slug: 'pattachitra', re: /pattachitra|talapatra|palm.?leaf|ପଟ୍ଟଚିତ୍ର/i },
  { slug: 'artifacts', re: /artifact|dhokra|brass|wood|କଳାକୃତି/i },
  { slug: 'handicrafts', re: /handicraft|applique|pipili|bamboo|terracotta|cane|ହସ୍ତଶିଳ୍ପ/i },
  { slug: 'handloom', re: /handloom|sambalpuri|ikat|saree|textile|stole|ହସ୍ତତନ୍ତ/i },
  { slug: 'organic', re: /organic|turmeric|honey|millet|ragi|ଜୈବିକ/i },
  { slug: 'traditional-food', re: /food|kitchen|snack|ଖାଦ୍ୟ/i },
]

function isSchemaMissing(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.code === '42P01' ||
    err?.code === 'PGRST202' ||
    err?.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  )
}

function resolveApproximateDistrictPoint(district, locality) {
  const locKey = String(locality || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z]+/g, '')
  if (locKey && ODISHA_LOCATION_COORDS[locKey]) {
    return ODISHA_LOCATION_COORDS[locKey]
  }
  const distKey = String(district || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z]+/g, '')
  if (distKey && ODISHA_LOCATION_COORDS[distKey]) {
    return ODISHA_LOCATION_COORDS[distKey]
  }
  return null
}

/**
 * Deterministic natural-language query parser fallback (never invents SHGs or storefronts).
 */
export function parseStoreQueryLocally(rawQuery) {
  const q = String(rawQuery || '').trim()
  const lower = q.toLowerCase()
  const pinMatch = q.match(/\b7[567]\d{4}\b/)
  const matchedLoc = KNOWN_LOCALITIES.find((k) => lower.includes(k)) || ''
  const matchedCat = CATEGORY_MATCHERS.find((c) => c.re.test(lower))?.slug || 'all'
  const nearbyRequested = /\bnear\b|\bnearby\b|\bclosest\b|\baround me\b|ନିକଟସ୍ଥ/.test(lower)

  return {
    district: matchedLoc ? ODISHA_LOCATION_COORDS[matchedLoc]?.district || matchedLoc : '',
    locality: matchedLoc,
    pinCode: pinMatch ? pinMatch[0] : '',
    category: matchedCat,
    nearbyRequested,
    searchText: matchedLoc || matchedCat !== 'all' || pinMatch ? '' : q,
  }
}

export async function parseStoreLocatorAssistantQuery(query) {
  const localParsed = parseStoreQueryLocally(query)
  if (!isSupabaseConfigured || !supabase || !String(query || '').trim()) {
    return { mode: 'local_parser', filters: localParsed }
  }
  try {
    const { data, error } = await supabase.functions.invoke('store-locator-assistant', {
      body: { query },
    })
    if (!error && data?.ok && data?.filters) {
      return { mode: data.mode || 'ai_assistant', filters: { ...localParsed, ...data.filters } }
    }
  } catch {
    // Fall back cleanly to local deterministic parser
  }
  return { mode: 'local_parser', filters: localParsed }
}

export async function fetchPublicShgStoreDirectory(customerCoords = null) {
  const prodRes = await fetchMarketplaceProducts()
  const allProducts = Array.isArray(prodRes?.products) ? prodRes.products : []

  const productsByShgId = new Map()
  const productsByShgName = new Map()
  for (const p of allProducts) {
    if (p.shgId) {
      const list = productsByShgId.get(p.shgId) || []
      list.push(p)
      productsByShgId.set(p.shgId, list)
    }
    const nameKey = String(p.shgName || '').toLowerCase()
    if (nameKey) {
      const list = productsByShgName.get(nameKey) || []
      list.push(p)
      productsByShgName.set(nameKey, list)
    }
  }

  let directoryRows = []
  let source = 'static'

  if (isSupabaseConfigured && supabase) {
    const { data: rpcRows, error: rpcErr } = await supabase.rpc('get_public_shg_store_directory')
    if (!rpcErr && Array.isArray(rpcRows)) {
      source = 'supabase_rpc'
      directoryRows = rpcRows
    } else {
      // Fallback: query active approved storefronts + shgs (always enforcing district_only privacy)
      const { data: sfRows, error: sfErr } = await supabase
        .from('storefronts')
        .select(
          'shg_id, slug, display_name_en, display_name_or, description_en, description_or, logo_path, shgs (id, name_en, name_or, district, block, village_town, pin_code, verification_status, account_status)'
        )
        .eq('visibility_status', 'active')

      if (!sfErr && Array.isArray(sfRows) && sfRows.length > 0) {
        source = 'supabase_storefronts'
        directoryRows = sfRows
          .filter(
            (sf) =>
              sf.shgs?.verification_status === 'approved' &&
              sf.shgs?.account_status === 'active'
          )
          .map((sf) => ({
            shg_id: sf.shg_id,
            name_en: sf.shgs?.name_en || sf.display_name_en,
            name_or: sf.shgs?.name_or || sf.display_name_or,
            district: sf.shgs?.district || 'Odisha',
            block: sf.shgs?.block || '',
            locality: sf.shgs?.village_town || '',
            pin_code: sf.shgs?.pin_code || '',
            public_business_address: '',
            public_pickup_point: '',
            latitude: null,
            longitude: null,
            visibility_mode: 'district_only',
            public_location_consented: false,
            opening_hours: '',
            location_verified: false,
            storefront_slug: sf.slug,
            storefront_name_en: sf.display_name_en,
            storefront_name_or: sf.display_name_or,
            description_en: sf.description_en,
            description_or: sf.description_or,
            image_path: sf.logo_path,
            verification_status: 'approved',
          }))
      } else {
        const { data: shgRows, error: shgErr } = await supabase
          .from('shgs')
          .select('*')
          .eq('verification_status', 'approved')
          .eq('account_status', 'active')
          .order('name_en', { ascending: true })

        if (!shgErr && Array.isArray(shgRows)) {
          source = 'supabase_shgs'
          directoryRows = shgRows.map((s) => ({
            shg_id: s.shg_code || s.id,
            name_en: s.name_en,
            name_or: s.name_or || s.name_en,
            district: s.district || 'Odisha',
            block: s.block || '',
            locality: s.village_town || s.district || 'Odisha',
            pin_code: s.pin_code || '',
            public_business_address: '',
            public_pickup_point: '',
            latitude: null,
            longitude: null,
            visibility_mode: 'district_only',
            public_location_consented: false,
            opening_hours: '',
            location_verified: false,
            storefront_slug: '',
            storefront_name_en: s.name_en,
            storefront_name_or: s.name_or || s.name_en,
            description_en: s.description_en || `${s.name_en} collective in ${s.district || 'Odisha'}.`,
            description_or: s.description_or || `${s.district || 'ଓଡ଼ିଶା'} ର ମହିଳା SHG ଗୋଷ୍ଠୀ।`,
            image_path: s.profile_image_path || '',
            verification_status: 'approved',
          }))
        }
      }
    }
  }

  // If offline / unconfigured, build directory strictly from non-PII marketplace catalog SHGs
  if (directoryRows.length === 0) {
    const seen = new Set()
    for (const p of allProducts) {
      const key = p.shgName
      if (!key || seen.has(key)) continue
      seen.add(key)
      directoryRows.push({
        shg_id: p.shgId || key,
        name_en: p.shgName,
        name_or: p.shgNameOr || p.shgName,
        district: p.district || 'Odisha',
        block: '',
        locality: p.district || 'Odisha',
        pin_code: '',
        public_business_address: '',
        public_pickup_point: '',
        latitude: null,
        longitude: null,
        visibility_mode: 'district_only',
        public_location_consented: false,
        opening_hours: '',
        location_verified: false,
        storefront_slug: p.storefrontSlug || '',
        storefront_name_en: p.shgName,
        storefront_name_or: p.shgNameOr || p.shgName,
        description_en: `${p.shgName} collective in ${p.district}, Odisha.`,
        description_or: `${p.district} ଜିଲ୍ଲାର ମହିଳା SHG ଗୋଷ୍ଠୀ।`,
        image_path: p.image,
        verification_status: 'approved',
      })
    }
  }

  // Ensure all 126 official Odisha SHG registry groups appear alongside DB/catalog SHGs
  const seenStoreIds = new Set(directoryRows.map((r) => String(r.shg_id || '')))
  const seenStoreNames = new Set(directoryRows.map((r) => String(r.name_en || '').toLowerCase()))
  for (const reg of SHG_REGISTRY_126) {
    if (seenStoreIds.has(reg.shgCode) || seenStoreNames.has(reg.name.toLowerCase())) continue
    seenStoreIds.add(reg.shgCode)
    seenStoreNames.add(reg.name.toLowerCase())
    directoryRows.push({
      shg_id: reg.shgCode,
      name_en: reg.name,
      name_or: reg.name,
      district: reg.district || 'Odisha',
      block: '',
      locality: reg.district || 'Odisha',
      pin_code: '',
      public_business_address: '',
      public_pickup_point: '',
      latitude: null,
      longitude: null,
      visibility_mode: 'district_only',
      public_location_consented: false,
      opening_hours: '',
      location_verified: false,
      storefront_slug: '',
      storefront_name_en: reg.name,
      storefront_name_or: reg.name,
      description_en: reg.descriptionEn,
      description_or: reg.descriptionOr,
      image_path: '/images/hero-women-entrepreneurs.jpg',
      verification_status: 'approved',
      categories: [reg.category],
    })
  }

  const stores = directoryRows.map((row) => {
    const shgProducts =
      productsByShgId.get(row.shg_id) ||
      productsByShgName.get(String(row.name_en || '').toLowerCase()) ||
      []
    const categories = Array.from(
      new Set([
        ...(Array.isArray(row.categories) ? row.categories : []),
        ...shgProducts.map((p) => p.category),
      ].filter(Boolean))
    )

    const hasConsentedPreciseCoords =
      row.public_location_consented === true &&
      row.visibility_mode === 'public_business_location' &&
      row.latitude !== null &&
      row.longitude !== null

    const approxPoint = resolveApproximateDistrictPoint(row.district, row.locality)
    const mapPoint = hasConsentedPreciseCoords
      ? { lat: Number(row.latitude), lng: Number(row.longitude), isExactBusinessPin: true }
      : approxPoint
        ? { lat: approxPoint.lat, lng: approxPoint.lng, isExactBusinessPin: false }
        : null

    const distanceKm =
      customerCoords && mapPoint
        ? calculateDistanceKm(customerCoords, { lat: mapPoint.lat, lng: mapPoint.lng })
        : null

    return {
      shgId: row.shg_id,
      nameEn: row.storefront_name_en || row.name_en,
      nameOr: row.storefront_name_or || row.name_or || row.name_en,
      district: row.district || 'Odisha',
      block: row.block || '',
      locality: row.locality || row.district || 'Odisha',
      pinCode: row.pin_code || '',
      publicBusinessAddress: hasConsentedPreciseCoords ? row.public_business_address || '' : '',
      publicPickupPoint: hasConsentedPreciseCoords ? row.public_pickup_point || '' : '',
      visibilityMode: row.visibility_mode || 'district_only',
      publicLocationConsented: Boolean(row.public_location_consented),
      openingHours: row.location_verified ? row.opening_hours || '' : '',
      locationVerified: Boolean(row.location_verified),
      storefrontSlug: row.storefront_slug || '',
      descriptionEn: row.description_en || '',
      descriptionOr: row.description_or || row.description_en || '',
      imageUrl: resolvePublicStorageUrl(
        STORAGE_BUCKETS.USER_AVATARS,
        row.image_path || shgProducts[0]?.image || '/images/hero-women-entrepreneurs.jpg'
      ),
      isVerified: row.verification_status === 'approved',
      categories,
      products: shgProducts,
      mapPoint,
      distanceKm,
    }
  })

  return { source, stores }
}

export async function fetchSellerPublicLocation(shgId) {
  const defaultLoc = {
    district: 'Khordha',
    block: '',
    villageLocality: '',
    pinCode: '',
    publicBusinessAddress: '',
    publicPickupPoint: '',
    latitude: '',
    longitude: '',
    visibilityMode: 'district_only',
    publicLocationConsented: false,
    openingHours: '',
  }

  if (!isSupabaseConfigured || !supabase || !shgId) {
    try {
      const raw = window.localStorage.getItem(`${SHG_LOC_LOCAL_KEY}__${shgId || 'local'}`)
      return raw ? { ...defaultLoc, ...JSON.parse(raw) } : defaultLoc
    } catch {
      return defaultLoc
    }
  }

  const { data, error } = await supabase
    .from('shg_public_locations')
    .select('*')
    .eq('shg_id', shgId)
    .maybeSingle()

  if (error || !data) return defaultLoc
  return {
    district: data.district || 'Khordha',
    block: data.block || '',
    villageLocality: data.village_locality || '',
    pinCode: data.pin_code || '',
    publicBusinessAddress: data.public_business_address || '',
    publicPickupPoint: data.public_pickup_point || '',
    latitude: data.latitude !== null ? String(data.latitude) : '',
    longitude: data.longitude !== null ? String(data.longitude) : '',
    visibilityMode: data.visibility_mode || 'district_only',
    publicLocationConsented: Boolean(data.public_location_consented),
    openingHours: data.opening_hours || '',
    servicePinCodesCsv: Array.isArray(data.service_pin_codes) ? data.service_pin_codes.join(', ') : '',
    serviceRadiusKm: data.service_radius_km !== undefined ? String(data.service_radius_km) : '30',
    baseDeliveryFee: data.base_delivery_fee !== undefined ? String(data.base_delivery_fee) : '50',
    perKmFee: data.per_km_fee !== undefined ? String(data.per_km_fee) : '5',
    supportsDelivery: data.supports_delivery !== false,
    supportsPickup: data.supports_pickup !== false,
  }
}

export async function saveSellerPublicLocation({ shgId, location }) {
  const consented = Boolean(location.publicLocationConsented)
  const visMode =
    location.visibilityMode === 'public_business_location' && !consented
      ? 'district_only'
      : location.visibilityMode || 'district_only'

  const parsedPins = String(location.servicePinCodesCsv || '')
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter((p) => /^[1-9]\d{5}$/.test(p))

  const basePayload = {
    shg_id: shgId,
    district: String(location.district || '').trim(),
    block: String(location.block || '').trim(),
    village_locality: String(location.villageLocality || '').trim(),
    pin_code: String(location.pinCode || '').trim(),
    public_business_address: consented ? String(location.publicBusinessAddress || '').trim() : '',
    public_pickup_point: consented ? String(location.publicPickupPoint || '').trim() : '',
    latitude:
      consented && location.latitude !== '' && !Number.isNaN(Number(location.latitude))
        ? Number(location.latitude)
        : null,
    longitude:
      consented && location.longitude !== '' && !Number.isNaN(Number(location.longitude))
        ? Number(location.longitude)
        : null,
    visibility_mode: visMode,
    public_location_consented: consented,
    opening_hours: String(location.openingHours || '').trim(),
    updated_at: new Date().toISOString(),
  }

  const payload = {
    ...basePayload,
    service_pin_codes: parsedPins,
    service_districts: basePayload.district ? [basePayload.district] : [],
    service_radius_km: Math.max(1, Math.min(500, Number(location.serviceRadiusKm) || 30)),
    base_delivery_fee: Math.max(0, Number(location.baseDeliveryFee) || 50),
    per_km_fee: Math.max(0, Number(location.perKmFee) || 5),
    supports_delivery: location.supportsDelivery !== false,
    supports_pickup: location.supportsPickup !== false,
  }

  if (!isSupabaseConfigured || !supabase || !shgId) {
    try {
      window.localStorage.setItem(`${SHG_LOC_LOCAL_KEY}__${shgId || 'local'}`, JSON.stringify(location))
      return { ok: true, localFallback: true }
    } catch (err) {
      return { ok: false, error: err?.message }
    }
  }

  let { error } = await supabase
    .from('shg_public_locations')
    .upsert(payload, { onConflict: 'shg_id' })

  if (error && /column .* does not exist|schema cache/i.test(error.message || '')) {
    const retry = await supabase
      .from('shg_public_locations')
      .upsert(basePayload, { onConflict: 'shg_id' })
    error = retry.error
  }

  if (error) {
    if (isSchemaMissing(error)) {
      window.localStorage.setItem(`${SHG_LOC_LOCAL_KEY}__${shgId}`, JSON.stringify(location))
      return { ok: true, localFallback: true }
    }
    return { ok: false, error: error.message }
  }
  return { ok: true }
}
