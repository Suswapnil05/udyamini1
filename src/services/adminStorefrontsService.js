import { readAllSellerProducts, SELLER_PRODUCT_CATEGORIES } from '../data/sellerProductsData'
import { readProfileOverrideForApp } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchAdminProductsDirectory, PRODUCT_DATA_SOURCE } from './adminProductsService'
import { fetchAdminShgsDirectory, SHG_DATA_SOURCE } from './adminShgsService'

export const STOREFRONT_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const STOREFRONT_VISIBILITY = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  TEMPORARILY_HIDDEN: 'temporarily_hidden',
  PENDING_REVIEW: 'pending_review',
}

export const CONTENT_REVIEW_STATUS = {
  APPROVED: 'approved',
  PENDING_REVIEW: 'pending_review',
  CORRECTION_REQUESTED: 'correction_requested',
  REJECTED: 'rejected',
  FLAGGED: 'flagged',
}

const DEMO_STOREFRONT_METADATA = {
  'SHG-OD-001': {
    storefrontName: 'Subhadra Sambalpuri Loom House',
    storefrontNameOr: 'ସୁଭଦ୍ରା ସମ୍ବଲପୁରୀ ହସ୍ତତନ୍ତ ଗୃହ',
    coverImage: '/images/sambalpuri-saree.jpg',
    logoImage: '/images/shg-mamata-majhi.jpg',
    descriptionEn:
      'Authentic Barpali handwoven Sambalpuri Ikat sarees, Pasapalli cotton yardage, and natural vegetable-dyed dupattas woven by 22 women artisans.',
    descriptionOr:
      'ବରପାଲିର ୨୨ ଜଣ ମହିଳା ବୁଣାକାରଙ୍କ ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ଅସଲ ସମ୍ବଲପୁରୀ ପାଶପାଲି ଶାଢ଼ୀ ଓ ପ୍ରାକୃତିକ ରଙ୍ଗର ବସ୍ତ୍ର।',
    storyHighlight: 'Preserving double-ikat bandha craft since 2018 across 22 artisan households.',
    storyHighlightOr: '୨୦୧୮ ମସିହାରୁ ୨୨ଟି ପରିବାରର ପାରମ୍ପରିକ ବାନ୍ଧ କଳାକୁ ସୁରକ୍ଷିତ ରଖିଛି।',
    visibilityStatus: STOREFRONT_VISIBILITY.ACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.APPROVED,
    featuredProductIds: ['PRD-DEMO-101'],
  },
  'SHG-OD-002': {
    storefrontName: 'Raghurajpur Chitrakar Studio',
    storefrontNameOr: 'ରଘୁରାଜପୁର ଚିତ୍ରକର ଷ୍ଟୁଡିଓ',
    coverImage: '/images/pattachitra-art.jpg',
    logoImage: '/images/shg-pratima-devi.jpg',
    descriptionEn:
      'Heritage palm-leaf Pattachitra scrolls, tusser paintings, and hand-painted wooden folk decor crafted in Raghurajpur.',
    descriptionOr:
      'ରଘୁରାଜପୁରର ପାରମ୍ପରିକ ତାଳପତ୍ର ପଟ୍ଟଚିତ୍ର, ଟସର ଚିତ୍ର ଏବଂ ହାତରଙ୍ଗା ଲୋକଶିଳ୍ପ।',
    storyHighlight: 'Recipient of state handicraft exhibition recognition for palm-leaf etching.',
    storyHighlightOr: 'ତାଳପତ୍ର ଖୋଦେଇ କଳା ପାଇଁ ରାଜ୍ୟସ୍ତରୀୟ ହସ୍ତଶିଳ୍ପ ପ୍ରଦର୍ଶନୀରେ ସମ୍ମାନିତ।',
    visibilityStatus: STOREFRONT_VISIBILITY.ACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.APPROVED,
    featuredProductIds: ['PRD-DEMO-102'],
  },
  'SHG-OD-003': {
    storefrontName: 'Maa Mangala Odia Kitchen',
    storefrontNameOr: 'ମା ମଙ୍ଗଳା ଓଡ଼ିଆ ରୋଷେଇଘର',
    coverImage: '/images/traditional-pitha-platter.jpg',
    logoImage: '/images/shg-pratima-devi.jpg',
    descriptionEn:
      'Fresh homemade Arisa Pitha, Kakara, Manda, and sun-cured mustard-oil mango pickles from Pipili.',
    descriptionOr: 'ପିପିଲିର ତାଜା ଘରୋଇ ଆରିସା ପିଠା, କାକରା, ମଣ୍ଡା ଏବଂ ସୋରିଷ ତେଲ ଆମ୍ବ ଆଚାର।',
    storyHighlight: 'First-time rural women kitchen collective preparing made-to-order festival pithas.',
    storyHighlightOr: 'ପର୍ବପର୍ବାଣି ପାଇଁ ଅର୍ଡର ଅନୁଯାୟୀ ତାଜା ପିଠା ପ୍ରସ୍ତୁତ କରୁଥିବା ମହିଳା ଗୋଷ୍ଠୀ।',
    visibilityStatus: STOREFRONT_VISIBILITY.PENDING_REVIEW,
    contentReviewStatus: CONTENT_REVIEW_STATUS.PENDING_REVIEW,
    featuredProductIds: ['PRD-DEMO-103'],
  },
  'SHG-OD-004': {
    storefrontName: 'Chilika Heritage Pickles & Ambula',
    storefrontNameOr: 'ଚିଲିକା ଘରୋଇ ଆଚାର ଓ ଆମ୍ବୁଲ',
    coverImage: '/images/mango-pickle.jpg',
    logoImage: '/images/mango-pickle.jpg',
    descriptionEn:
      'Sun-cured coastal pickles, Ambula, and traditional mustard kasundi aged in earthenware.',
    descriptionOr: 'ମାଟି ହାଣ୍ଡିରେ ପ୍ରସ୍ତୁତ ଚିଲିକା ଉପକୂଳର ଆମ୍ବ କସୁନ୍ଦି ଓ ଶୁଖିଲା ଆମ୍ବୁଲ।',
    storyHighlight: 'Temporarily hidden during packaging weight-label correction verification.',
    storyHighlightOr: 'ପ୍ୟାକେଜିଂ ଓଜନ ଲେବଲ୍ ସଂଶୋଧନ ଯାଞ୍ଚ ପାଇଁ ସାମୟିକ ଭାବେ ଲୁଚାଯାଇଛି।',
    visibilityStatus: STOREFRONT_VISIBILITY.TEMPORARILY_HIDDEN,
    contentReviewStatus: CONTENT_REVIEW_STATUS.CORRECTION_REQUESTED,
    featuredProductIds: ['PRD-DEMO-104'],
  },
  'SHG-OD-005': {
    storefrontName: 'Ganjam Chhena Poda Kitchen',
    storefrontNameOr: 'ଗଞ୍ଜାମ ଛେନାପୋଡ଼ ରୋଷେଇଘର',
    coverImage: '/images/chhena-poda.jpg',
    logoImage: '/images/chhena-poda.jpg',
    descriptionEn:
      'Slow-caramelized sal-leaf Chhena Poda and pure ghee sweets prepared fresh daily in Chhatrapur.',
    descriptionOr: 'ଛତ୍ରପୁରରେ ପ୍ରତିଦିନ ଶାଳପତ୍ରରେ ଧୀରେ ଧୀରେ ପ୍ରସ୍ତୁତ ଅସଲ ଓଡ଼ିଆ ଛେନାପୋଡ଼।',
    storyHighlight: 'Wood-fired earthen oven baking perfected by 12 women culinary artisans.',
    storyHighlightOr: '୧୨ ଜଣ ମହିଳା ରାନ୍ଧୁଣିଆଙ୍କ ଦ୍ୱାରା ମାଟି ଚୁଲିରେ ପ୍ରସ୍ତୁତ ପାରମ୍ପରିକ ଛେନାପୋଡ଼।',
    visibilityStatus: STOREFRONT_VISIBILITY.ACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.APPROVED,
    featuredProductIds: ['PRD-DEMO-105'],
  },
  'SHG-OD-006': {
    storefrontName: 'Salepur Phula Badi Collective',
    storefrontNameOr: 'ସାଲେପୁର ଫୁଲ ବଡ଼ି ଗୋଷ୍ଠୀ',
    coverImage: '/images/odia-badi.jpg',
    logoImage: '/images/odia-badi.jpg',
    descriptionEn:
      'Crisp sun-dried aerated Urad dal Phula Badi and spiced papads crafted in Salepur.',
    descriptionOr: 'ସାଲେପୁରର ହାତଫେଣ୍ଟା ବିରି ଫୁଲ ବଡ଼ି ଏବଂ ମସଲାଯୁକ୍ତ ପାମ୍ପଡ଼।',
    storyHighlight: 'Sunrise hand-whisking collective supporting 15 village women.',
    storyHighlightOr: '୧୫ ଜଣ ଗ୍ରାମୀଣ ମହିଳାଙ୍କୁ ରୋଜଗାର ଦେଉଥିବା ବଡ଼ି ପ୍ରସ୍ତୁତି ଗୋଷ୍ଠୀ।',
    visibilityStatus: STOREFRONT_VISIBILITY.PENDING_REVIEW,
    contentReviewStatus: CONTENT_REVIEW_STATUS.PENDING_REVIEW,
    featuredProductIds: ['PRD-DEMO-106'],
  },
  'SHG-OD-007': {
    storefrontName: 'Koraput Wild Forest Harvests',
    storefrontNameOr: 'କୋରାପୁଟ ଜଙ୍ଗଲ ଜାତ ସାମଗ୍ରୀ',
    coverImage: '/images/organic-products.jpg',
    logoImage: '',
    descriptionEn:
      'Raw tribal forest honey, hill spices, and unpolished heirloom grains from Lamtaput.',
    descriptionOr: 'ଲମତାପୁଟର ପ୍ରାକୃତିକ ଜଙ୍ଗଲ ମହୁ ଏବଂ ପାହାଡ଼ି ମସଲା।',
    storyHighlight: '',
    storyHighlightOr: '',
    visibilityStatus: STOREFRONT_VISIBILITY.INACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.REJECTED,
    featuredProductIds: [],
  },
  'SHG-OD-008': {
    storefrontName: 'Nilagiri Millet & Ragi Store',
    storefrontNameOr: 'ନୀଳଗିରି ମାଣ୍ଡିଆ ଓ ପୁଷ୍ଟିକର ଖାଦ୍ୟ',
    coverImage: '/images/kakara-pitha.jpg',
    logoImage: '/images/organic-products.jpg',
    descriptionEn:
      'Millet-flour snacks, roasted ragi laddus, and nutritious traditional bakery packs.',
    descriptionOr: 'ମାଣ୍ଡିଆ ଚୂନା ଜଳଖିଆ ଏବଂ ପୁଷ୍ଟିକର ଘରୋଇ ଖାଦ୍ୟ।',
    storyHighlight: '',
    storyHighlightOr: '',
    visibilityStatus: STOREFRONT_VISIBILITY.INACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.CORRECTION_REQUESTED,
    featuredProductIds: ['PRD-DEMO-109'],
  },
  'SHG-OD-009': {
    storefrontName: 'Mayurbhanj Sabai Craft House',
    storefrontNameOr: 'ମୟୂରଭଞ୍ଜ ସବାଇ ଶିଳ୍ପ ଗୃହ',
    coverImage: '/images/pattachitra-art.jpg',
    logoImage: '',
    descriptionEn:
      'Hand-braided Sabai grass roti baskets, coasters, and sustainable home storage pieces.',
    descriptionOr: 'ସବାଇ ଘାସରେ ନିର୍ମିତ ପରିବେଶ ଉପଯୋଗୀ ଟୋକେଇ ଏବଂ ଗୃହସଜ୍ଜା।',
    storyHighlight: 'Zero-varnish natural Sabai coiling collective of 19 Baripada tribal artisans.',
    storyHighlightOr: 'ବାରିପଦାର ୧୯ ଜଣ ଆଦିବାସୀ ମହିଳା ଶିଳ୍ପୀଙ୍କ ପ୍ରାକୃତିକ ସବାଇ ଶିଳ୍ପ।',
    visibilityStatus: STOREFRONT_VISIBILITY.ACTIVE,
    contentReviewStatus: CONTENT_REVIEW_STATUS.APPROVED,
    featuredProductIds: [],
  },
}

function getCategoryCoverFallback(categories) {
  const arr = Array.isArray(categories) ? categories : []
  const match = SELLER_PRODUCT_CATEGORIES.find((c) => arr.includes(c.value))
  return match?.fallbackImage || '/images/traditional-pitha-platter.jpg'
}

function mapProductsStrictlyToShg(allProducts, shg) {
  const arr = Array.isArray(allProducts) ? allProducts : []
  return arr.filter((p) => {
    if (shg.applicationId && p.applicationId) {
      return p.applicationId === shg.applicationId
    }
    if (shg.shgId && p.shgId) {
      return p.shgId === shg.shgId
    }
    return false
  })
}

function normalizeStorefrontRecord({
  shg,
  ownedProducts,
  source,
  demoMeta = null,
  override = null,
}) {
  const publishedProducts = ownedProducts.filter((p) => p.publishingStatus === 'published')
  const unpublishedProducts = ownedProducts.filter((p) => p.publishingStatus !== 'published')

  const shgNameEn = override?.shgName || shg.shgName || '—'
  const shgNameOr = override?.shgNameOr || shg.shgNameOr || ''
  const storefrontName = demoMeta?.storefrontName || shgNameEn
  const storefrontNameOr = demoMeta?.storefrontNameOr || shgNameOr || ''

  const descEn = override?.descriptionEn || demoMeta?.descriptionEn || shg.descriptionEn || ''
  const descOr = override?.descriptionOr || demoMeta?.descriptionOr || shg.descriptionOr || ''

  const logoImage =
    demoMeta?.logoImage !== undefined ? demoMeta.logoImage : shg.profileImageUrl || ''
  const coverImage =
    demoMeta?.coverImage ||
    publishedProducts[0]?.images?.[0]?.src ||
    getCategoryCoverFallback(shg.categories)

  const defaultVisibility =
    demoMeta?.visibilityStatus ||
    (shg.verificationStatus === 'approved' && shg.accountStatus === 'active'
      ? STOREFRONT_VISIBILITY.ACTIVE
      : shg.verificationStatus === 'rejected'
        ? STOREFRONT_VISIBILITY.INACTIVE
        : STOREFRONT_VISIBILITY.PENDING_REVIEW)

  const defaultContentReview =
    demoMeta?.contentReviewStatus ||
    (shg.verificationStatus === 'approved'
      ? CONTENT_REVIEW_STATUS.APPROVED
      : CONTENT_REVIEW_STATUS.PENDING_REVIEW)

  return {
    id: shg.shgId,
    shgId: shg.shgId,
    applicationId: shg.applicationId || shg.shgId,
    shgName: shgNameEn,
    shgNameOr,
    storefrontName,
    storefrontNameOr,
    logoImage,
    coverImage,
    descriptionEn: descEn,
    descriptionOr: descOr,
    storyHighlight: demoMeta?.storyHighlight || '',
    storyHighlightOr: demoMeta?.storyHighlightOr || '',
    district: shg.district || 'Odisha',
    block: shg.block || '',
    villageTown: shg.villageTown || '',
    establishedYear: shg.establishedYear || '',
    memberCount: Number(shg.memberCount) || 0,
    shgCategoryLabel: shg.shgCategoryLabel || shg.shgCategory || 'Women SHG',
    categories: Array.isArray(shg.categories) ? shg.categories : [],
    verificationStatus: shg.verificationStatus || 'pending',
    accountStatus: shg.accountStatus || 'pending_activation',
    // Public authorized contact info only — omit private mobile/street details from storefront view
    publicEmail: shg.businessEmail || shg.email || '',
    visibilityStatus: defaultVisibility,
    contentReviewStatus: defaultContentReview,
    contentReviewNote: '',
    createdAt: shg.registeredAt || '',
    products: ownedProducts,
    publishedProducts,
    unpublishedProducts,
    publishedProductCount: publishedProducts.length,
    totalProductCount: ownedProducts.length,
    featuredProductIds: Array.isArray(demoMeta?.featuredProductIds)
      ? demoMeta.featuredProductIds
      : publishedProducts.slice(0, 2).map((p) => p.id),
    performance: {
      publishedProducts: publishedProducts.length,
      totalOrders: shg.performance?.totalOrders ?? null,
      deliveredOrders: shg.performance?.deliveredOrders ?? null,
      grossMarketplaceSales: shg.performance?.grossMarketplaceSales ?? null,
      actualPaidSettlements: shg.performance?.actualPaidSettlements ?? null,
      pendingSettlements: shg.performance?.pendingSettlements ?? null,
      // No genuine review storage table exists yet -> always null (renders Unavailable)
      customerRating: null,
      reviewCount: null,
    },
    history: Array.isArray(shg.history) ? shg.history : [],
    dataSource: source,
    isDemoData: source === STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
  }
}

function applyDemoOverlay(storefront, demoOverridesMap) {
  if (!demoOverridesMap || !demoOverridesMap[storefront.id]) return storefront
  const ov = demoOverridesMap[storefront.id]
  return {
    ...storefront,
    visibilityStatus: ov.visibilityStatus || storefront.visibilityStatus,
    contentReviewStatus: ov.contentReviewStatus || storefront.contentReviewStatus,
    contentReviewNote: ov.contentReviewNote ?? storefront.contentReviewNote,
    history: [...storefront.history, ...(Array.isArray(ov.events) ? ov.events : [])],
  }
}

function summarizeStorefronts(list) {
  return {
    total: list.length,
    active: list.filter((s) => s.visibilityStatus === STOREFRONT_VISIBILITY.ACTIVE).length,
    inactive: list.filter(
      (s) =>
        s.visibilityStatus === STOREFRONT_VISIBILITY.INACTIVE ||
        s.visibilityStatus === STOREFRONT_VISIBILITY.TEMPORARILY_HIDDEN
    ).length,
    pendingReview: list.filter(
      (s) =>
        s.visibilityStatus === STOREFRONT_VISIBILITY.PENDING_REVIEW ||
        s.contentReviewStatus === CONTENT_REVIEW_STATUS.PENDING_REVIEW
    ).length,
    withoutPublished: list.filter((s) => (s.publishedProductCount || 0) === 0).length,
    totalPublishedProducts: list.reduce((sum, s) => sum + (s.publishedProductCount || 0), 0),
  }
}

/**
 * Loads SHG Storefronts strictly isolated by dataSource without duplicating SHG identities
 * or mixing seller-owned prototype records across applications.
 */
export function fetchAdminStorefrontsDirectory({
  dataSource = STOREFRONT_DATA_SOURCE.LIVE_BACKEND,
  demoOverrides = null,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const shgDir = fetchAdminShgsDirectory({
      dataSource: SHG_DATA_SOURCE.LOCAL_PROTOTYPE,
      referenceMs,
    })
    const prodDir = fetchAdminProductsDirectory({
      dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
      referenceMs,
    })
    const rawSellerProds = readAllSellerProducts()

    const storefronts = shgDir.shgs.map((shg) => {
      const override = readProfileOverrideForApp(shg.applicationId)
      const ownedFromDir = mapProductsStrictlyToShg(prodDir.products, shg)
      // Fallback image enrichment only from matching appId seller records
      const enrichedOwned = ownedFromDir.map((p) => {
        const rawMatch = rawSellerProds.find(
          (rp) => rp.id === p.id && rp.applicationId === shg.applicationId
        )
        return rawMatch ? { ...p, rawSellerMatch: true } : p
      })
      return normalizeStorefrontRecord({
        shg,
        ownedProducts: enrichedOwned,
        source: STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE,
        override,
      })
    })

    return {
      dataSource: STOREFRONT_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      storefronts,
      summary: summarizeStorefronts(storefronts),
    }
  }

  if (dataSource === STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const shgDir = fetchAdminShgsDirectory({
      dataSource: SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      referenceMs,
    })
    const prodDir = fetchAdminProductsDirectory({
      dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      referenceMs,
    })

    const storefronts = shgDir.shgs.map((shg) => {
      const owned = mapProductsStrictlyToShg(prodDir.products, shg)
      const base = normalizeStorefrontRecord({
        shg,
        ownedProducts: owned,
        source: STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
        demoMeta: DEMO_STOREFRONT_METADATA[shg.shgId] || null,
      })
      return applyDemoOverlay(base, demoOverrides)
    })

    return {
      dataSource: STOREFRONT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true, // In-memory isolated demo preview only
      storefronts,
      summary: summarizeStorefronts(storefronts),
    }
  }

  return {
    dataSource: STOREFRONT_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    storefronts: [],
    summary: {
      total: null,
      active: null,
      inactive: null,
      pendingReview: null,
      withoutPublished: null,
      totalPublishedProducts: null,
    },
  }
}

export function fetchAdminStorefrontById(
  storefrontId,
  {
    dataSource = STOREFRONT_DATA_SOURCE.LIVE_BACKEND,
    demoOverrides = null,
    referenceMs = Date.now(),
  } = {}
) {
  if (dataSource === STOREFRONT_DATA_SOURCE.LIVE_BACKEND) {
    return {
      status: 'unavailable',
      dataSource: STOREFRONT_DATA_SOURCE.LIVE_BACKEND,
      canMutate: false,
      storefront: null,
    }
  }

  const dir = fetchAdminStorefrontsDirectory({
    dataSource,
    demoOverrides,
    referenceMs,
  })

  const found =
    dir.storefronts.find(
      (s) => s.id === storefrontId || s.applicationId === storefrontId || s.shgId === storefrontId
    ) || null

  if (!found) {
    return {
      status: 'not_found',
      dataSource,
      canMutate: dir.canMutate,
      storefront: null,
    }
  }

  return {
    status: 'ok',
    dataSource,
    canMutate: dir.canMutate,
    storefront: found,
  }
}

/**
 * Validates storefront visibility transition safeguards:
 * Prevents activating a storefront for an unverified SHG and requires an admin reason.
 */
export function validateStorefrontVisibilityChange({
  storefront,
  targetVisibility,
  reason,
}) {
  if (!storefront) return { valid: false, errorKey: 'admsf_err_missing' }
  if (String(reason || '').trim().length < 5) {
    return { valid: false, errorKey: 'admsf_err_reason' }
  }
  if (
    targetVisibility === STOREFRONT_VISIBILITY.ACTIVE &&
    storefront.verificationStatus !== 'approved'
  ) {
    return { valid: false, errorKey: 'admsf_err_unverified_activate' }
  }
  return { valid: true, errorKey: '' }
}

/**
 * Future Supabase server-authorized Storefront Management RPC stubs.
 * Fail closed when backend is not configured.
 */
function failClosedStorefrontRpc() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase storefront backend and super_admin RPCs are not configured.',
    }
  }
  return {
    ok: false,
    error: 'Supabase storefront admin RPCs are not provisioned yet.',
  }
}

export async function fetchServerStorefronts() {
  return failClosedStorefrontRpc()
}

export async function fetchServerStorefrontDetails() {
  return failClosedStorefrontRpc()
}

export async function fetchServerStorefrontShg() {
  return failClosedStorefrontRpc()
}

export async function fetchServerStorefrontProducts() {
  return failClosedStorefrontRpc()
}

export async function fetchServerStorefrontPerformance() {
  return failClosedStorefrontRpc()
}

export async function fetchServerStorefrontContent() {
  return failClosedStorefrontRpc()
}

export async function updateServerStorefrontVisibility() {
  return failClosedStorefrontRpc()
}

export async function submitServerStorefrontContentReview() {
  return failClosedStorefrontRpc()
}

export async function recordServerStorefrontAuditEvent() {
  return failClosedStorefrontRpc()
}
