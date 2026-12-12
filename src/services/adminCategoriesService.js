import { EXPLORE_CATEGORIES } from '../data/productsData'
import { readAllSellerProducts, SELLER_PRODUCT_CATEGORIES } from '../data/sellerProductsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchAdminProductsDirectory, PRODUCT_DATA_SOURCE } from './adminProductsService'

export const CATEGORY_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const CATEGORY_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
}

export const CATEGORY_REVIEW_STATUS = {
  APPROVED: 'approved',
  PENDING_REVIEW: 'pending_review',
}

export const CATEGORY_ICON_OPTIONS = [
  'UtensilsCrossed',
  'Cookie',
  'Flame',
  'Wheat',
  'Sprout',
  'Sparkles',
  'Palette',
  'ShoppingBasket',
  'Layers',
  'Package',
  'Tag',
]

const EXISTING_META_BY_ID = {
  pitha: {
    icon: 'Cookie',
    descriptionEn:
      'Authentic handmade Odia festival & heirloom pithas crafted fresh by women SHGs.',
    descriptionOr: 'ମହିଳା ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା।',
    seoTitle: 'Traditional Odia Pithas | UDYAMINI Odisha Marketplace',
    seoDescription: 'Buy handmade Arisa, Kakara, Manda, and Enduri Pitha prepared by Odisha SHGs.',
  },
  sweets: {
    icon: 'Flame',
    descriptionEn: 'Traditional baked & syrup sweets including Chhena Poda, Rasabali, and Khaja.',
    descriptionOr: 'ଛେନାପୋଡ଼, ରସାବଳି ଓ ଖଜା ପରି ପାରମ୍ପରିକ ଓଡ଼ିଆ ମିଠା।',
    seoTitle: 'Traditional Odia Sweets | UDYAMINI',
    seoDescription: 'Authentic Nayagarh Chhena Poda and Odia sweets crafted by village collectives.',
  },
  snacks: {
    icon: 'UtensilsCrossed',
    descriptionEn: 'Homemade savoury snacks, roasted millet crisps, Mudki, and tea-time mixes.',
    descriptionOr: 'ଘରୋଇ ଜଳଖିଆ, ମୁଡ଼କି, ନିମକି ଏବଂ ଭଜା ଖାଦ୍ୟ ସାମଗ୍ରୀ।',
    seoTitle: 'Homemade Odia Snacks | UDYAMINI',
    seoDescription: 'Fresh village-made snacks prepared hygienically by Odisha women entrepreneurs.',
  },
  pickles: {
    icon: 'ShoppingBasket',
    descriptionEn: 'Sun-cured mango kasundi, Ambula, lemon, and bamboo-shoot pickles in jars.',
    descriptionOr: 'ଖରାରେ ଶୁଖା ଆମ୍ବ କସୁନ୍ଦି, ଆମ୍ବୁଲ, ଲେମ୍ବୁ ଓ କରଡ଼ି ଆଚାର।',
    seoTitle: 'Homemade Odisha Pickles | UDYAMINI',
    seoDescription: 'Mustard-oil sun-cured Odisha pickles made without synthetic preservatives.',
  },
  badi: {
    icon: 'Wheat',
    descriptionEn: 'Hand-whipped Phula Badi, Masala Badi, and sun-dried black-gram papads.',
    descriptionOr: 'ହାତ ଫେଣ୍ଟା ଫୁଲ ବଡ଼ି, ମସଲା ବଡ଼ି ଓ ବିରି ପାମ୍ପଡ଼।',
    seoTitle: 'Odisha Badi & Papad | UDYAMINI',
    seoDescription: 'Traditional sun-dried black-gram badi and papads from Odisha collectives.',
  },
  organic: {
    icon: 'Sprout',
    descriptionEn: 'Kandhamal turmeric, Koraput wild forest honey, unpolished millets & grains.',
    descriptionOr: 'କନ୍ଧମାଳ ହଳଦୀ, କୋରାପୁଟ ଜଙ୍ଗଲ ମହୁ, ମାଣ୍ଡିଆ ଓ ଜୈବିକ ସାମଗ୍ରୀ।',
    seoTitle: 'Organic & Tribal Harvests | UDYAMINI',
    seoDescription: 'Naturally grown spices, wild honey, and heritage grains from Odisha.',
  },
  handloom: {
    icon: 'Sparkles',
    descriptionEn: 'Handwoven Sambalpuri Ikat sarees, Bomkai cottons, Tussar silk & textiles.',
    descriptionOr: 'ସମ୍ବଲପୁରୀ ଇକତ୍ ଶାଢ଼ୀ, ବୋମକାଇ ସୂତା ଓ ହସ୍ତତନ୍ତ ବସ୍ତ୍ର।',
    seoTitle: 'Odisha Handloom & Sarees | UDYAMINI',
    seoDescription: 'Authentic pit-loom handloom sarees woven by Odisha women weaver collectives.',
  },
  handicrafts: {
    icon: 'Layers',
    descriptionEn: 'Terracotta home decor, Sabai grass baskets, Dokra art, and bamboo crafts.',
    descriptionOr: 'ସବାଇ ଘାସ ଟୋକେଇ, ଟେରାକୋଟା, ଡୋକ୍ରା ଏବଂ ବାଉଁଶ ହସ୍ତଶିଳ୍ପ।',
    seoTitle: 'Odisha Handicrafts & Home Decor | UDYAMINI',
    seoDescription: 'Eco-friendly village handicrafts made by women artisans across Odisha.',
  },
  pattachitra: {
    icon: 'Palette',
    descriptionEn: 'Traditional Raghurajpur cloth & palm-leaf Pattachitra scroll paintings.',
    descriptionOr: 'ରଘୁରାଜପୁରର ପାରମ୍ପରିକ ପଟ୍ଟଚିତ୍ର ଓ ତାଳପତ୍ର କଳାକୃତି।',
    seoTitle: 'Odisha Pattachitra Art | UDYAMINI',
    seoDescription: 'Hand-painted heritage Pattachitra artworks by Chitrakar women artisans.',
  },
  artifacts: {
    icon: 'Sparkles',
    descriptionEn: 'Brass decorative pieces, Dhokra crafts, wooden & cultural home decor.',
    descriptionOr: 'ପିତ୍ତଳ, ଡୋକ୍ରା, କାଠ ଓ ସାଂସ୍କୃତିକ ଘର ସଜା କଳାକୃତି।',
    seoTitle: 'Odisha Decorative Artifacts | UDYAMINI',
    seoDescription: 'Traditional handcrafted Odisha brass, Dhokra, and wooden decorative artifacts.',
  },
  other: {
    icon: 'Package',
    descriptionEn: 'Additional regional village staples and seasonal SHG offerings.',
    descriptionOr: 'ଅନ୍ୟାନ୍ୟ ଆଞ୍ଚଳିକ ଓଡ଼ିଆ ସାମଗ୍ରୀ ଓ ଋତୁକାଳୀନ ଉତ୍ପାଦ।',
    seoTitle: 'Other Regional Products | UDYAMINI',
    seoDescription: 'Special seasonal and regional creations by Odisha SHGs.',
  },
}

/**
 * Reuses existing customer Explore + Seller category IDs without introducing duplicate
 * flat identifiers. Shows actual current-browser product assignments only.
 */
function readCurrentBrowserPrototypeCategories() {
  const sellerProducts = readAllSellerProducts()
  const baseMap = new Map()

  EXPLORE_CATEGORIES.forEach((ec, idx) => {
    const meta = EXISTING_META_BY_ID[ec.id] || {}
    baseMap.set(ec.id, {
      id: ec.id,
      slug: ec.id,
      nameEn: ec.title,
      nameOr: ec.titleOr,
      descriptionEn: meta.descriptionEn || ec.subtitle || '',
      descriptionOr: meta.descriptionOr || ec.subtitleOr || '',
      image: ec.image || '/images/traditional-pitha-platter.jpg',
      icon: meta.icon || 'Tag',
      parentId: null,
      displayOrder: idx + 1,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: meta.seoTitle || '',
      seoDescription: meta.seoDescription || '',
      updatedAt: null,
      history: [],
      dataSource: CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE,
      isDemoData: false,
    })
  })

  SELLER_PRODUCT_CATEGORIES.forEach((sc) => {
    if (!baseMap.has(sc.value)) {
      const meta = EXISTING_META_BY_ID[sc.value] || {}
      baseMap.set(sc.value, {
        id: sc.value,
        slug: sc.value,
        nameEn: sc.label,
        nameOr: sc.labelOr || '',
        descriptionEn: meta.descriptionEn || '',
        descriptionOr: meta.descriptionOr || '',
        image: sc.fallbackImage || '/images/traditional-pitha-platter.jpg',
        icon: meta.icon || 'Tag',
        parentId: null,
        displayOrder: baseMap.size + 1,
        status: CATEGORY_STATUS.ACTIVE,
        reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
        seoTitle: meta.seoTitle || '',
        seoDescription: meta.seoDescription || '',
        updatedAt: null,
        history: [],
        dataSource: CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE,
        isDemoData: false,
      })
    }
  })

  const categories = Array.from(baseMap.values())
  const countsByCat = new Map()
  sellerProducts.forEach((p) => {
    const k = String(p?.category || 'other')
    countsByCat.set(k, (countsByCat.get(k) || 0) + 1)
  })

  return categories.map((cat) => ({
    ...cat,
    assignedProductCount: countsByCat.get(cat.id) || 0,
  }))
}

/**
 * Isolated Illustrative Demo category hierarchy preserving canonical product IDs (`pitha`,
 * `handloom`, `pattachitra`, etc.) alongside sample subcategories, empty & pending-review cases.
 */
export function buildInitialDemoCategories(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()

  const base = [
    {
      id: 'pitha',
      slug: 'pitha',
      nameEn: 'Traditional Odia Pithas',
      nameOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
      descriptionEn: EXISTING_META_BY_ID.pitha.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.pitha.descriptionOr,
      image: '/images/arisa-pitha.jpg',
      icon: 'Cookie',
      parentId: null,
      displayOrder: 1,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.pitha.seoTitle,
      seoDescription: EXISTING_META_BY_ID.pitha.seoDescription,
      updatedAt: daysAgo(3),
      history: [{ id: 'ch-1', action: 'demo_seeded', timestamp: daysAgo(30), noteKey: 'admc_hist_seeded_demo' }],
    },
    {
      id: 'sweets',
      slug: 'sweets',
      nameEn: 'Traditional Sweets',
      nameOr: 'ପାରମ୍ପରିକ ମିଠା',
      descriptionEn: EXISTING_META_BY_ID.sweets.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.sweets.descriptionOr,
      image: '/images/chhena-poda.jpg',
      icon: 'Flame',
      parentId: null,
      displayOrder: 2,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.sweets.seoTitle,
      seoDescription: EXISTING_META_BY_ID.sweets.seoDescription,
      updatedAt: daysAgo(4),
      history: [],
    },
    {
      id: 'snacks',
      slug: 'snacks',
      nameEn: 'Homemade Food & Snacks',
      nameOr: 'ଘରୋଇ ଜଳଖିଆ ଓ ଖାଦ୍ୟ',
      descriptionEn: EXISTING_META_BY_ID.snacks.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.snacks.descriptionOr,
      image: '/images/kakara-pitha.jpg',
      icon: 'UtensilsCrossed',
      parentId: null,
      displayOrder: 3,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.snacks.seoTitle,
      seoDescription: EXISTING_META_BY_ID.snacks.seoDescription,
      updatedAt: daysAgo(6),
      history: [],
    },
    {
      id: 'pickles',
      slug: 'pickles',
      nameEn: 'Pickles & Preserves',
      nameOr: 'ଆଚାର ଓ କସୁନ୍ଦି',
      descriptionEn: EXISTING_META_BY_ID.pickles.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.pickles.descriptionOr,
      image: '/images/mango-pickle.jpg',
      icon: 'ShoppingBasket',
      parentId: null,
      displayOrder: 4,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.pickles.seoTitle,
      seoDescription: EXISTING_META_BY_ID.pickles.seoDescription,
      updatedAt: daysAgo(5),
      history: [],
    },
    {
      id: 'badi',
      slug: 'badi',
      nameEn: 'Badi & Papad',
      nameOr: 'ବଡ଼ି ଓ ପାମ୍ପଡ଼',
      descriptionEn: EXISTING_META_BY_ID.badi.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.badi.descriptionOr,
      image: '/images/odia-badi.jpg',
      icon: 'Wheat',
      parentId: null,
      displayOrder: 5,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.badi.seoTitle,
      seoDescription: EXISTING_META_BY_ID.badi.seoDescription,
      updatedAt: daysAgo(7),
      history: [],
    },
    {
      id: 'organic',
      slug: 'organic',
      nameEn: 'Organic & Natural Products',
      nameOr: 'ଜୈବିକ ଓ ପ୍ରାକୃତିକ ସାମଗ୍ରୀ',
      descriptionEn: EXISTING_META_BY_ID.organic.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.organic.descriptionOr,
      image: '/images/organic-products.jpg',
      icon: 'Sprout',
      parentId: null,
      displayOrder: 6,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.organic.seoTitle,
      seoDescription: EXISTING_META_BY_ID.organic.seoDescription,
      updatedAt: daysAgo(2),
      history: [],
    },
    {
      id: 'tribal-regional',
      slug: 'tribal-regional',
      nameEn: 'Tribal & Regional Harvests',
      nameOr: 'ଆଦିବାସୀ ଓ ଆଞ୍ଚଳିକ ଉତ୍ପାଦ',
      descriptionEn: 'Forest produce, hill pulses, and tribal harvests curated for review.',
      descriptionOr: 'ଜଙ୍ଗଲ ଜାତ ସାମଗ୍ରୀ, ପାହାଡ଼ି ଡାଲି ଓ ଆଦିବାସୀ ଅଞ୍ଚଳର ଉତ୍ପାଦ।',
      image: '/images/organic-products.jpg',
      icon: 'Sprout',
      parentId: 'organic',
      displayOrder: 7,
      status: CATEGORY_STATUS.INACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.PENDING_REVIEW,
      seoTitle: 'Tribal & Regional Harvests | UDYAMINI',
      seoDescription: 'Scheduled seasonal subcategory awaiting catalog verification.',
      updatedAt: daysAgo(1),
      history: [],
    },
    {
      id: 'handloom',
      slug: 'handloom',
      nameEn: 'Handloom & Textiles',
      nameOr: 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର',
      descriptionEn: EXISTING_META_BY_ID.handloom.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.handloom.descriptionOr,
      image: '/images/sambalpuri-saree.jpg',
      icon: 'Sparkles',
      parentId: null,
      displayOrder: 8,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.handloom.seoTitle,
      seoDescription: EXISTING_META_BY_ID.handloom.seoDescription,
      updatedAt: daysAgo(4),
      history: [],
    },
    {
      id: 'sambalpuri-products',
      slug: 'sambalpuri-products',
      nameEn: 'Sambalpuri Ikat Products',
      nameOr: 'ସମ୍ବଲପୁରୀ ଇକତ୍ ସାମଗ୍ରୀ',
      descriptionEn: 'Bandha tie-dye sarees, dupattas, and handwoven yardage from Western Odisha.',
      descriptionOr: 'ପଶ୍ଚିମ ଓଡ଼ିଶାର ସମ୍ବଲପୁରୀ ବାନ୍ଧ ଶାଢ଼ୀ, ଓଢ଼ଣୀ ଓ ବସ୍ତ୍ର।',
      image: '/images/sambalpuri-saree.jpg',
      icon: 'Sparkles',
      parentId: 'handloom',
      displayOrder: 9,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: 'Sambalpuri Ikat Products | UDYAMINI',
      seoDescription: 'Genuine Sambalpuri tie-dye weaves by Barpali & Bargarh women artisans.',
      updatedAt: daysAgo(9),
      history: [],
    },
    {
      id: 'handicrafts',
      slug: 'handicrafts',
      nameEn: 'Handicrafts & Home Decor',
      nameOr: 'ହସ୍ତଶିଳ୍ପ ଓ ଗୃହସଜ୍ଜା',
      descriptionEn: EXISTING_META_BY_ID.handicrafts.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.handicrafts.descriptionOr,
      image: '/images/pattachitra-art.jpg',
      icon: 'Layers',
      parentId: null,
      displayOrder: 10,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.handicrafts.seoTitle,
      seoDescription: EXISTING_META_BY_ID.handicrafts.seoDescription,
      updatedAt: daysAgo(5),
      history: [],
    },
    {
      id: 'pattachitra',
      slug: 'pattachitra',
      nameEn: 'Pattachitra & Traditional Art',
      nameOr: 'ପଟ୍ଟଚିତ୍ର ଓ ପାରମ୍ପରିକ କଳା',
      descriptionEn: EXISTING_META_BY_ID.pattachitra.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.pattachitra.descriptionOr,
      image: '/images/pattachitra-art.jpg',
      icon: 'Palette',
      parentId: 'handicrafts',
      displayOrder: 11,
      status: CATEGORY_STATUS.ACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.pattachitra.seoTitle,
      seoDescription: EXISTING_META_BY_ID.pattachitra.seoDescription,
      updatedAt: daysAgo(6),
      history: [],
    },
    {
      id: 'other',
      slug: 'other',
      nameEn: 'Other Odia Products',
      nameOr: 'ଅନ୍ୟାନ୍ୟ ଓଡ଼ିଆ ସାମଗ୍ରୀ',
      descriptionEn: EXISTING_META_BY_ID.other.descriptionEn,
      descriptionOr: EXISTING_META_BY_ID.other.descriptionOr,
      image: '/images/traditional-pitha-platter.jpg',
      icon: 'Package',
      parentId: null,
      displayOrder: 12,
      status: CATEGORY_STATUS.INACTIVE,
      reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: EXISTING_META_BY_ID.other.seoTitle,
      seoDescription: EXISTING_META_BY_ID.other.seoDescription,
      updatedAt: daysAgo(14),
      history: [],
    },
  ]

  return base.map((c) => ({
    ...c,
    dataSource: CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    isDemoData: true,
  }))
}

/**
 * Counts assigned products for a set of categories strictly from the matching source
 * (`illustrative_demo` or `local_prototype`), never mixing sources.
 */
function attachCategoryMetrics(categories, sourceProducts, demoCategoryOverrides = null) {
  const prods = Array.isArray(sourceProducts) ? sourceProducts : []
  const byId = new Map(categories.map((c) => [c.id, c]))

  return categories.map((cat) => {
    const matched = prods.filter((p) => {
      const effectiveCat =
        demoCategoryOverrides && Object.prototype.hasOwnProperty.call(demoCategoryOverrides, p.id)
          ? demoCategoryOverrides[p.id]
          : p.category
      return effectiveCat === cat.id
    })

    const children = categories.filter((other) => other.parentId === cat.id)
    const parent = cat.parentId ? byId.get(cat.parentId) || null : null

    return {
      ...cat,
      parentNameEn: parent ? parent.nameEn : '',
      parentNameOr: parent ? parent.nameOr || parent.nameEn : '',
      childCount: children.length,
      assignedProductCount: matched.length,
      publishedProductCount: matched.filter((p) => p.publishingStatus === 'published').length,
      unpublishedProductCount: matched.filter((p) => p.publishingStatus !== 'published').length,
    }
  })
}

function summarizeCategories(enriched) {
  const totalProductsAssigned = enriched.reduce((sum, c) => sum + (c.assignedProductCount || 0), 0)
  return {
    total: enriched.length,
    active: enriched.filter((c) => c.status === CATEGORY_STATUS.ACTIVE).length,
    inactive: enriched.filter((c) => c.status !== CATEGORY_STATUS.ACTIVE).length,
    totalProductsAssigned,
    withoutProducts: enriched.filter((c) => (c.assignedProductCount || 0) === 0).length,
    pendingReview: enriched.filter((c) => c.reviewStatus === CATEGORY_REVIEW_STATUS.PENDING_REVIEW).length,
  }
}

/**
 * Loads categories directory strictly isolated by dataSource.
 * Live Backend fails closed with Unavailable metrics until Supabase backend is ready.
 */
export function fetchAdminCategoriesDirectory({
  dataSource = CATEGORY_DATA_SOURCE.LIVE_BACKEND,
  demoCategories = null,
  demoProductReassignments = null,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const prodBundle = fetchAdminProductsDirectory({
      dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
      referenceMs,
    })
    const cats = readCurrentBrowserPrototypeCategories()
    const enriched = attachCategoryMetrics(cats, prodBundle.products, null)
    return {
      dataSource: CATEGORY_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      categories: enriched,
      products: prodBundle.products,
      summary: summarizeCategories(enriched),
    }
  }

  if (dataSource === CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const prodBundle = fetchAdminProductsDirectory({
      dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      referenceMs,
    })
    const rawDemoCats =
      Array.isArray(demoCategories) && demoCategories.length > 0
        ? demoCategories
        : buildInitialDemoCategories(referenceMs)
    const enriched = attachCategoryMetrics(rawDemoCats, prodBundle.products, demoProductReassignments)
    return {
      dataSource: CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true, // In-memory isolated demo preview only
      categories: enriched,
      products: prodBundle.products,
      summary: summarizeCategories(enriched),
    }
  }

  return {
    dataSource: CATEGORY_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    categories: [],
    products: [],
    summary: {
      total: null,
      active: null,
      inactive: null,
      totalProductsAssigned: null,
      withoutProducts: null,
      pendingReview: null,
    },
  }
}

/**
 * Fetches single category details, child subcategories, assigned products, and SHG breakdown.
 */
export function fetchAdminCategoryById(
  categoryId,
  {
    dataSource = CATEGORY_DATA_SOURCE.LIVE_BACKEND,
    demoCategories = null,
    demoProductReassignments = null,
    referenceMs = Date.now(),
  } = {}
) {
  if (dataSource === CATEGORY_DATA_SOURCE.LIVE_BACKEND) {
    return {
      status: 'unavailable',
      dataSource: CATEGORY_DATA_SOURCE.LIVE_BACKEND,
      canMutate: false,
      category: null,
      parentCategory: null,
      childCategories: [],
      assignedProducts: [],
      shgBreakdown: [],
      allCategories: [],
    }
  }

  const dir = fetchAdminCategoriesDirectory({
    dataSource,
    demoCategories,
    demoProductReassignments,
    referenceMs,
  })

  const found = dir.categories.find((c) => c.id === categoryId || c.slug === categoryId) || null
  if (!found) {
    return {
      status: 'not_found',
      dataSource,
      canMutate: dir.canMutate,
      category: null,
      parentCategory: null,
      childCategories: [],
      assignedProducts: [],
      shgBreakdown: [],
      allCategories: dir.categories,
    }
  }

  const parentCategory = found.parentId
    ? dir.categories.find((c) => c.id === found.parentId) || null
    : null
  const childCategories = dir.categories.filter((c) => c.parentId === found.id)

  const assignedProducts = dir.products.filter((p) => {
    const effectiveCat =
      demoProductReassignments &&
      Object.prototype.hasOwnProperty.call(demoProductReassignments, p.id)
        ? demoProductReassignments[p.id]
        : p.category
    return effectiveCat === found.id
  })

  // Group assigned products by SHG only from real source records
  const shgMap = new Map()
  assignedProducts.forEach((p) => {
    const key = p.shgId || p.applicationId || p.shgName || 'unknown'
    if (!shgMap.has(key)) {
      shgMap.set(key, {
        shgId: p.shgId || p.applicationId || '',
        shgName: p.shgName || '—',
        district: p.district || 'Odisha',
        productCount: 0,
      })
    }
    shgMap.get(key).productCount += 1
  })

  return {
    status: 'ok',
    dataSource,
    canMutate: dir.canMutate,
    category: found,
    parentCategory,
    childCategories,
    assignedProducts,
    shgBreakdown: Array.from(shgMap.values()),
    allCategories: dir.categories,
  }
}

/**
 * Future Supabase server-authorized category service interfaces.
 * All privileged category mutations require backend setup and fail closed when unavailable.
 */
function failClosedServerRpc() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase category backend and super_admin RPCs are not configured.',
    }
  }
  return {
    ok: false,
    error: 'Supabase category admin RPCs are not provisioned yet.',
  }
}

export async function fetchServerCategories() {
  return failClosedServerRpc()
}

export async function fetchServerCategoryDetails() {
  return failClosedServerRpc()
}

export async function fetchServerChildCategories() {
  return failClosedServerRpc()
}

export async function fetchServerCategoryProducts() {
  return failClosedServerRpc()
}

export async function createServerCategory() {
  return failClosedServerRpc()
}

export async function updateServerCategory() {
  return failClosedServerRpc()
}

export async function updateServerCategoryStatus() {
  return failClosedServerRpc()
}

export async function reorderServerCategories() {
  return failClosedServerRpc()
}

export async function deleteServerCategory() {
  return failClosedServerRpc()
}
