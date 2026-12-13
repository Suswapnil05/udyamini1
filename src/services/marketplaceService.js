import { EXPLORE_CATEGORIES, EXPLORE_PRODUCTS } from '../data/productsData'
import { getProductDetailBySlug } from '../data/productDetailsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolveCanonicalProductImages } from '../utils/productImageUtils'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

const FOOD_CATEGORY_SLUGS = new Set(['pitha', 'snacks', 'pickles', 'badi', 'sweets', 'organic'])
const CRAFT_CATEGORY_SLUGS = new Set(['artifacts', 'pattachitra', 'handicrafts', 'handloom'])
const MTO_DEFAULT_SLUGS = new Set([
  'arisa-pitha',
  'manda-pitha',
  'festive-odia-pitha-platter',
  'kakara-pitha',
  'sal-leaf-chhena-poda',
  'puri-khaja-rasabali-combo',
])
const PERISHABLE_IN_STOCK_SLUGS = new Set([
  'sun-dried-mango-kasundi',
  'ambula-bamboo-shoot-pickle',
])

const DEFAULT_SHELF_LIFE_DAYS_BY_SLUG = {
  'arisa-pitha': 15,
  'manda-pitha': 3,
  'festive-odia-pitha-platter': 5,
  'kakara-pitha': 5,
  'sal-leaf-chhena-poda': 5,
  'puri-khaja-rasabali-combo': 7,
  'sun-dried-mango-kasundi': 180,
  'ambula-bamboo-shoot-pickle': 180,
}

function resolveClassificationMeta(row, categorySlug) {
  const slug = String(row.slug || '')
  const stockQuantity = Number(row.stock_quantity ?? 0)
  const rawAvailability = row.availability || 'instock'

  let fulfillmentType = row.fulfillment_type
  if (!fulfillmentType) {
    if (CRAFT_CATEGORY_SLUGS.has(categorySlug)) {
      fulfillmentType = 'in_stock'
    } else if (MTO_DEFAULT_SLUGS.has(slug) || rawAvailability === 'mto') {
      fulfillmentType = 'made_to_order'
    } else {
      fulfillmentType = 'in_stock'
    }
  }

  let isPerishable
  if (typeof row.is_perishable === 'boolean') {
    isPerishable = row.is_perishable
  } else if (CRAFT_CATEGORY_SLUGS.has(categorySlug)) {
    isPerishable = false
  } else if (
    fulfillmentType === 'made_to_order' ||
    categorySlug === 'pitha' ||
    categorySlug === 'sweets' ||
    categorySlug === 'pickles' ||
    PERISHABLE_IN_STOCK_SLUGS.has(slug)
  ) {
    isPerishable = true
  } else {
    isPerishable = false
  }

  const preparationTimeDays =
    row.preparation_time_days !== null && row.preparation_time_days !== undefined
      ? Number(row.preparation_time_days)
      : fulfillmentType === 'made_to_order'
        ? 1
        : null

  const dispatchTimeDays =
    row.dispatch_time_days !== null && row.dispatch_time_days !== undefined
      ? Number(row.dispatch_time_days)
      : CRAFT_CATEGORY_SLUGS.has(categorySlug)
        ? 2
        : 1

  const shelfLifeDays =
    row.shelf_life_days !== null && row.shelf_life_days !== undefined
      ? Number(row.shelf_life_days)
      : isPerishable
        ? DEFAULT_SHELF_LIFE_DAYS_BY_SLUG[slug] || 7
        : null

  const minOrderQuantity = Math.max(
    1,
    Number(row.minimum_order_quantity ?? row.min_order_quantity ?? 1) || 1
  )
  const maximumOrderQuantity = Math.max(
    minOrderQuantity,
    Number(row.maximum_order_quantity ?? 25) || 25
  )
  const preparationTimeMinutes =
    row.preparation_time_minutes !== null && row.preparation_time_minutes !== undefined
      ? Number(row.preparation_time_minutes)
      : fulfillmentType === 'made_to_order'
        ? Math.max(60, (preparationTimeDays || 1) * 180)
        : null
  const additionalPrepMinutesPerUnit =
    row.additional_prep_minutes_per_unit !== null &&
    row.additional_prep_minutes_per_unit !== undefined
      ? Number(row.additional_prep_minutes_per_unit)
      : 15
  const shelfLifeHours =
    row.shelf_life_hours !== null && row.shelf_life_hours !== undefined
      ? Number(row.shelf_life_hours)
      : shelfLifeDays
        ? shelfLifeDays * 24
        : null
  const quantityUnit = row.quantity_unit || row.unit_en || 'pack'
  const dailyProductionCapacity = Math.max(
    0,
    Number(row.daily_production_capacity ?? row.stock_quantity ?? 25) || 0
  )
  const minimumAdvanceOrderMinutes = Math.max(
    0,
    Number(row.minimum_advance_order_minutes ?? 60) || 60
  )
  const supportsDelivery = row.supports_delivery !== false
  const supportsPickup = row.supports_pickup !== false
  const orderCutoffTime = row.order_cutoff_time || '18:00:00'
  const specialInstructionsHint = row.special_instructions_hint || ''
  const seasonalAvailability = row.seasonal_availability || 'year_round'

  let availability
  if (fulfillmentType === 'made_to_order') {
    availability = rawAvailability === 'out_of_stock' ? 'out_of_stock' : 'mto'
  } else if (
    rawAvailability === 'out_of_stock' ||
    (row.stock_quantity !== null && row.stock_quantity !== undefined && stockQuantity <= 0)
  ) {
    availability = 'out_of_stock'
  } else {
    availability = 'instock'
  }

  return {
    fulfillmentType,
    isPerishable,
    preparationTimeDays,
    preparationTimeMinutes,
    additionalPrepMinutesPerUnit,
    dispatchTimeDays,
    shelfLifeDays,
    shelfLifeHours,
    minOrderQuantity,
    maximumOrderQuantity,
    quantityUnit,
    dailyProductionCapacity,
    minimumAdvanceOrderMinutes,
    supportsDelivery,
    supportsPickup,
    orderCutoffTime,
    specialInstructionsHint,
    seasonalAvailability,
    availability,
    stockQuantity,
  }
}

function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function mapDbProductToMarketplaceItem(row, storefrontByShgId = null) {
  let categorySlug = row.categories?.slug || 'other'
  let categoryLabel = row.categories?.name_en || 'Traditional Product'
  let categoryLabelOr = row.categories?.name_or || categoryLabel

  // Align palm-leaf scroll under Pattachitra and Handloom label seamlessly even pre-migration.
  if (categorySlug === 'handicrafts' && String(row.slug || '').includes('palm-leaf-scroll')) {
    categorySlug = 'pattachitra'
    categoryLabel = 'Pattachitra'
    categoryLabelOr = 'ପଟ୍ଟଚିତ୍ର କଳା'
  } else if (categorySlug === 'handloom' && categoryLabel === 'Handloom & Sarees') {
    categoryLabel = 'Handloom & Textiles'
    categoryLabelOr = 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର'
  }

  const storefront = storefrontByShgId instanceof Map ? storefrontByShgId.get(row.shg_id) : null
  const shgName = storefront?.display_name_en || row.shgs?.name_en || 'UDYAMINI SHG'
  const shgNameOr = storefront?.display_name_or || row.shgs?.name_or || shgName
  const district = row.district || row.shgs?.district || 'Odisha'

  const {
    fulfillmentType,
    isPerishable,
    preparationTimeDays,
    preparationTimeMinutes,
    additionalPrepMinutesPerUnit,
    dispatchTimeDays,
    shelfLifeDays,
    shelfLifeHours,
    minOrderQuantity,
    maximumOrderQuantity,
    quantityUnit,
    dailyProductionCapacity,
    minimumAdvanceOrderMinutes,
    supportsDelivery,
    supportsPickup,
    orderCutoffTime,
    specialInstructionsHint,
    seasonalAvailability,
    availability,
    stockQuantity,
  } = resolveClassificationMeta(row, categorySlug)

  const statusMap = {
    instock: { status: 'In-Stock', statusOr: 'ଷ୍ଟକରେ ଅଛି', tone: 'primary' },
    mto: { status: 'Made-to-Order', statusOr: 'ଅର୍ଡର ଅନୁଯାୟୀ', tone: 'tertiary' },
    out_of_stock: { status: 'Out of Stock', statusOr: 'ଷ୍ଟକ୍ ନାହିଁ', tone: 'secondary' },
  }
  const statusMeta = statusMap[availability] || statusMap.instock

  const { image, fallbackImage, gallery } = resolveCanonicalProductImages({
    primaryImagePath: row.primary_image_path,
    productImages: row.product_images,
    productName: row.name_en,
  })

  return {
    id: row.id,
    dbId: row.id,
    productCode: row.product_code,
    slug: row.slug,
    name: row.name_en,
    nameOr: row.name_or || row.name_en,
    subtitle: row.subtitle_en || row.craft_details || categoryLabel,
    description: row.description_en || '',
    descriptionOr: row.description_or || row.description_en || '',
    category: categorySlug,
    categoryId: row.category_id,
    categoryLabel,
    categoryLabelOr,
    subcategory: row.subcategory || '',
    group: FOOD_CATEGORY_SLUGS.has(categorySlug) ? 'food' : 'craft',
    fulfillmentType,
    isPerishable,
    preparationTimeDays,
    preparationTimeMinutes,
    additionalPrepMinutesPerUnit,
    dispatchTimeDays,
    shelfLifeDays,
    shelfLifeHours,
    minOrderQuantity,
    minimumOrderQuantity: minOrderQuantity,
    maximumOrderQuantity,
    quantityUnit,
    dailyProductionCapacity,
    minimumAdvanceOrderMinutes,
    supportsDelivery,
    supportsPickup,
    orderCutoffTime,
    specialInstructionsHint,
    seasonalAvailability,
    availability,
    status: statusMeta.status,
    statusOr: statusMeta.statusOr,
    statusTone: statusMeta.tone,
    rating: Number(row.rating) || 4.8,
    reviewCount: Number(row.review_count) || 0,
    price: Number(row.price) || 0,
    originalPrice: row.original_price ? Number(row.original_price) : null,
    unit: row.unit_en || 'pack',
    unitOr: row.unit_or || row.unit_en || 'ପ୍ୟାକ୍',
    weightSize: row.weight_size || '',
    stockQuantity,
    shgId: row.shg_id,
    shgName,
    shgNameOr,
    storefrontSlug: storefront?.slug || null,
    shgMeta: row.shgs || null,
    district,
    districtSlug: toSlug(district),
    newestOrder: row.created_at ? new Date(row.created_at).getTime() : row.featured_order || 0,
    featuredOrder: Number(row.featured_order ?? 999),
    isFeatured: Boolean(row.is_featured),
    isPublished: Boolean(row.is_published),
    moderationStatus: row.moderation_status || 'approved',
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    craftDetails: row.craft_details || '',
    shelfLife: row.shelf_life || '',
    packaging: row.packaging || '',
    heritageTag: row.heritage_tag_en || `${district} Heritage`,
    heritageTagOr: row.heritage_tag_or || row.heritage_tag_en || district,
    gallery,
    image,
    fallbackImage,
    isIllustrative: Boolean(row.is_demo_seeded),
    fromSupabase: true,
  }
}

export async function fetchMarketplaceCategories() {
  if (!isSupabaseConfigured || !supabase) {
    return { source: 'static', categories: EXPLORE_CATEGORIES }
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, slug, name_en, name_or, subtitle_en, subtitle_or, image_path, icon_name, display_order')
      .eq('status', 'active')
      .order('display_order', { ascending: true })

    if (error || !Array.isArray(data) || data.length === 0) {
      return { source: 'static', categories: EXPLORE_CATEGORIES, error: error?.message }
    }

    const mapped = data.map((row) => ({
      id: row.slug,
      dbId: row.id,
      slug: row.slug,
      title:
        row.slug === 'handloom' && row.name_en === 'Handloom & Sarees'
          ? 'Handloom & Textiles'
          : row.name_en,
      titleOr:
        row.slug === 'handloom' && (!row.name_or || row.name_or === 'ହସ୍ତତନ୍ତ ଓ ଶାଢ଼ୀ')
          ? 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର'
          : row.name_or || row.name_en,
      subtitle: row.subtitle_en || '',
      subtitleOr: row.subtitle_or || row.subtitle_en || '',
      image: resolvePublicStorageUrl(
        STORAGE_BUCKETS.PRODUCT_IMAGES,
        row.image_path || '/images/traditional-pitha-platter.jpg'
      ),
      iconName: row.icon_name || 'Package',
    }))

    const seenSlugs = new Set(mapped.map((cat) => cat.id))
    for (const fallbackCat of EXPLORE_CATEGORIES) {
      if (!seenSlugs.has(fallbackCat.id)) {
        mapped.push({ ...fallbackCat, slug: fallbackCat.id })
        seenSlugs.add(fallbackCat.id)
      }
    }

    return {
      source: 'supabase',
      categories: mapped,
    }
  } catch (err) {
    return { source: 'static', categories: EXPLORE_CATEGORIES, error: err?.message }
  }
}

export async function fetchMarketplaceProducts({ featuredOnly = false } = {}) {
  if (!isSupabaseConfigured || !supabase) {
    return { source: 'static', products: EXPLORE_PRODUCTS }
  }

  try {
    let query = supabase
      .from('products')
      .select(
        `
        *,
        categories (id, slug, name_en, name_or),
        shgs (id, name_en, name_or, district, block, member_count, established_year, description_en, description_or, profile_image_path, verification_status, account_status),
        product_images (storage_path, alt_text, is_primary, display_order)
      `
      )
      .eq('is_published', true)
      .eq('moderation_status', 'approved')
      .order('featured_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (featuredOnly) {
      query = query.eq('is_featured', true)
    }

    const [{ data, error }, { data: storefrontRows }] = await Promise.all([
      query,
      supabase
        .from('storefronts')
        .select('shg_id, slug, display_name_en, display_name_or, visibility_status')
        .eq('visibility_status', 'active'),
    ])
    if (error || !Array.isArray(data)) {
      return { source: 'static', products: EXPLORE_PRODUCTS, error: error?.message }
    }

    const storefrontByShgId = new Map(
      (Array.isArray(storefrontRows) ? storefrontRows : []).map((sf) => [sf.shg_id, sf])
    )

    return {
      source: 'supabase',
      products: data.map((row) => mapDbProductToMarketplaceItem(row, storefrontByShgId)),
    }
  } catch (err) {
    return { source: 'static', products: EXPLORE_PRODUCTS, error: err?.message }
  }
}

export async function fetchMarketplaceProductBySlug(slug) {
  const staticDetail = getProductDetailBySlug(slug)
  if (!isSupabaseConfigured || !supabase || !slug) {
    return { source: 'static', product: staticDetail }
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(
        `
        *,
        categories (id, slug, name_en, name_or),
        shgs (id, name_en, name_or, district, block, member_count, established_year, description_en, description_or, profile_image_path, verification_status, account_status),
        product_images (storage_path, alt_text, is_primary, display_order)
      `
      )
      .eq('slug', slug)
      .eq('is_published', true)
      .eq('moderation_status', 'approved')
      .maybeSingle()

    if (error || !data) {
      return { source: 'static', product: staticDetail }
    }

    const { data: storefrontRows } = data.shg_id
      ? await supabase
          .from('storefronts')
          .select('shg_id, slug, display_name_en, display_name_or, visibility_status')
          .eq('shg_id', data.shg_id)
          .eq('visibility_status', 'active')
      : { data: [] }

    const storefrontByShgId = new Map(
      (Array.isArray(storefrontRows) ? storefrontRows : []).map((sf) => [sf.shg_id, sf])
    )

    const mapped = mapDbProductToMarketplaceItem(data, storefrontByShgId)

    const { data: peerRows } = await supabase
      .from('products')
      .select(
        `
        *,
        categories (id, slug, name_en, name_or),
        shgs (id, name_en, name_or, district, verification_status, account_status),
        product_images (storage_path, alt_text, is_primary, display_order)
      `
      )
      .eq('is_published', true)
      .eq('moderation_status', 'approved')
      .neq('id', mapped.id)
      .order('featured_order', { ascending: true })
      .limit(12)

    const peers = Array.isArray(peerRows)
      ? peerRows.map((peer) => mapDbProductToMarketplaceItem(peer, storefrontByShgId))
      : []
    const sameSellerProducts = peers.filter((p) => p.shgId === mapped.shgId).slice(0, 4)
    const relatedProducts = peers
      .filter((p) => p.shgId !== mapped.shgId && p.category === mapped.category)
      .concat(peers.filter((p) => p.shgId !== mapped.shgId && p.category !== mapped.category))
      .slice(0, 4)

    const shgRow = data.shgs
    const sellerProfile = shgRow
      ? {
        id: shgRow.id,
        name: shgRow.name_en,
        nameOr: shgRow.name_or || shgRow.name_en,
        district: shgRow.district,
        districtSlug: toSlug(shgRow.district),
        location: [shgRow.block, shgRow.district, 'Odisha'].filter(Boolean).join(', '),
        locationOr: [shgRow.block, shgRow.district, 'ଓଡ଼ିଶା'].filter(Boolean).join(', '),
        membersCount: shgRow.member_count || null,
        experienceYears: shgRow.established_year
          ? Math.max(1, new Date().getFullYear() - Number(shgRow.established_year))
          : null,
        foundedYear: shgRow.established_year || null,
        intro: shgRow.description_en || staticDetail?.sellerProfile?.intro || '',
        introOr: shgRow.description_or || shgRow.description_en || staticDetail?.sellerProfile?.introOr || '',
        image: shgRow.profile_image_path || '/images/hero-women-entrepreneurs.jpg',
        fallbackImage: '/images/hero-women-entrepreneurs.jpg',
      }
      : staticDetail?.sellerProfile || null

    return {
      source: 'supabase',
      product: {
        ...(staticDetail || {}),
        ...mapped,
        image: mapped.image,
        fallbackImage: mapped.fallbackImage,
        gallery: mapped.gallery,
        packs:
          Array.isArray(staticDetail?.packs) && staticDetail.packs.length > 0
            ? staticDetail.packs
            : [{ label: mapped.unit, labelOr: mapped.unitOr, price: mapped.price }],
        specs: Array.isArray(staticDetail?.specs) ? staticDetail.specs : [],
        shortDesc: mapped.description || staticDetail?.shortDesc || mapped.subtitle,
        shortDescOr: mapped.descriptionOr || staticDetail?.shortDescOr || mapped.subtitle,
        longDesc: mapped.description || staticDetail?.longDesc || mapped.subtitle,
        longDescOr: mapped.descriptionOr || staticDetail?.longDescOr || mapped.subtitle,
        ingredients:
          mapped.ingredients?.length > 0 ? mapped.ingredients : staticDetail?.ingredients || [],
        craftsmanship: mapped.craftDetails || staticDetail?.craftsmanship || '',
        craftsmanshipOr: mapped.craftDetails || staticDetail?.craftsmanshipOr || '',
        shelfLife: mapped.shelfLife || staticDetail?.shelfLife || '',
        shelfLifeOr: mapped.shelfLife || staticDetail?.shelfLifeOr || '',
        storage: mapped.packaging || staticDetail?.storage || '',
        storageOr: mapped.packaging || staticDetail?.storageOr || '',
        sellerProfile,
        seller: sellerProfile || staticDetail?.seller || null,
        reviews: staticDetail?.reviews || [],
        shippingInfo:
          staticDetail?.shippingInfo ||
          'Dispatched in cushioned, moisture-safe eco-friendly packaging. Express delivery within Odisha in 1–3 days.',
        shippingInfoOr:
          staticDetail?.shippingInfoOr ||
          'ସୁରକ୍ଷିତ ପରିବେଶ ଅନୁକୂଳ ପ୍ୟାକେଜିଂରେ ପ୍ରେରଣ। ଓଡ଼ିଶା ଭିତରେ ୧–୩ ଦିନରେ ଡେଲିଭରି।',
        sameSellerProducts,
        relatedProducts,
      },
    }
  } catch {
    return { source: 'static', product: staticDetail }
  }
}

export async function fetchPublicStorefronts() {
  if (!isSupabaseConfigured || !supabase) return []
  const { data, error } = await supabase
    .from('storefronts')
    .select('*, shgs(id, name_en, name_or, district, verification_status, account_status)')
    .eq('visibility_status', 'active')
    .order('created_at', { ascending: false })
  if (error || !Array.isArray(data)) return []
  return data
}
