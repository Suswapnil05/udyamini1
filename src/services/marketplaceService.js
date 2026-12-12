import { EXPLORE_CATEGORIES, EXPLORE_PRODUCTS } from '../data/productsData'
import { getProductDetailBySlug } from '../data/productDetailsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

const FOOD_CATEGORY_SLUGS = new Set(['pitha', 'snacks', 'pickles', 'badi', 'sweets', 'organic'])

function toSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function mapDbProductToMarketplaceItem(row, storefrontByShgId = null) {
  const categorySlug = row.categories?.slug || 'other'
  const categoryLabel = row.categories?.name_en || 'Traditional Product'
  const categoryLabelOr = row.categories?.name_or || categoryLabel
  const storefront = storefrontByShgId instanceof Map ? storefrontByShgId.get(row.shg_id) : null
  const shgName = storefront?.display_name_en || row.shgs?.name_en || 'UDYAMINI SHG'
  const shgNameOr = storefront?.display_name_or || row.shgs?.name_or || shgName
  const district = row.district || row.shgs?.district || 'Odisha'
  const stockQuantity = Number(row.stock_quantity ?? 0)
  const rawAvailability = row.availability || 'instock'
  const availability =
    rawAvailability === 'out_of_stock' ||
    (rawAvailability === 'instock' &&
      row.stock_quantity !== null &&
      row.stock_quantity !== undefined &&
      stockQuantity <= 0)
      ? 'out_of_stock'
      : rawAvailability

  const statusMap = {
    instock: { status: 'In-Stock', statusOr: 'ଷ୍ଟକରେ ଅଛି', tone: 'primary' },
    mto: { status: 'Made-to-Order', statusOr: 'ଅର୍ଡର ଅନୁଯାୟୀ', tone: 'tertiary' },
    out_of_stock: { status: 'Out of Stock', statusOr: 'ଷ୍ଟକ୍ ନାହିଁ', tone: 'secondary' },
  }
  const statusMeta = statusMap[availability] || statusMap.instock

  const sortedImages = Array.isArray(row.product_images)
    ? [...row.product_images].sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    : []
  const primaryImageRaw =
    row.primary_image_path ||
    sortedImages.find((img) => img.is_primary)?.storage_path ||
    sortedImages[0]?.storage_path ||
    row.fallback_image_path ||
    '/images/traditional-pitha-platter.jpg'

  const image = resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, primaryImageRaw)
  const fallbackImage = resolvePublicStorageUrl(
    STORAGE_BUCKETS.PRODUCT_IMAGES,
    row.fallback_image_path || '/images/traditional-pitha-platter.jpg'
  )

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
    group: FOOD_CATEGORY_SLUGS.has(categorySlug) ? 'food' : 'craft',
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
    gallery:
      sortedImages.length > 0
        ? sortedImages.map((img) =>
            resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, img.storage_path)
          )
        : [image],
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

    return {
      source: 'supabase',
      categories: data.map((row) => ({
        id: row.slug,
        dbId: row.id,
        slug: row.slug,
        title: row.name_en,
        titleOr: row.name_or || row.name_en,
        subtitle: row.subtitle_en || '',
        subtitleOr: row.subtitle_or || row.subtitle_en || '',
        image: resolvePublicStorageUrl(
          STORAGE_BUCKETS.PRODUCT_IMAGES,
          row.image_path || '/images/traditional-pitha-platter.jpg'
        ),
        iconName: row.icon_name || 'Package',
      })),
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

    const mapped = mapDbProductToMarketplaceItem(data)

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

    const peers = Array.isArray(peerRows) ? peerRows.map(mapDbProductToMarketplaceItem) : []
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
