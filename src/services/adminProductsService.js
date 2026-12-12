import { EXPLORE_CATEGORIES } from '../data/productsData'
import { computeOrderItemsGross } from '../data/sellerEarningsData'
import { ORDER_STATUS, readAllRawSellerOrders } from '../data/sellerOrdersData'
import {
  LOW_STOCK_THRESHOLD,
  readAllSellerProducts,
  SELLER_PRODUCT_CATEGORIES,
} from '../data/sellerProductsData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const PRODUCT_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const MODERATION_STATUS = {
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CORRECTION_REQUESTED: 'correction_requested',
  FLAGGED: 'flagged',
  REMOVED: 'removed',
  NOT_RECORDED: 'not_recorded',
}

export const STOCK_STATUS = {
  IN_STOCK: 'in_stock',
  LOW_STOCK: 'low_stock',
  OUT_OF_STOCK: 'out_of_stock',
}

/**
 * Reuses existing seller & customer category definitions cleanly without conflicts.
 */
export const ADMIN_PRODUCT_CATEGORIES = (() => {
  const map = new Map()
  SELLER_PRODUCT_CATEGORIES.forEach((c) => {
    map.set(c.value, { value: c.value, label: c.label, labelOr: c.labelOr })
  })
  EXPLORE_CATEGORIES.forEach((c) => {
    if (!map.has(c.id)) {
      map.set(c.id, { value: c.id, label: c.title, labelOr: c.titleOr })
    }
  })
  return Array.from(map.values())
})()

export function getProductCategoryLabel(catValue, language = 'en') {
  const found = ADMIN_PRODUCT_CATEGORIES.find((c) => c.value === catValue)
  if (!found) return catValue || '—'
  return language === 'or' && found.labelOr ? found.labelOr : found.label
}

export function deriveStockStatus(stockQuantity) {
  const qty = Number(stockQuantity)
  if (!Number.isFinite(qty) || qty <= 0) return STOCK_STATUS.OUT_OF_STOCK
  if (qty <= LOW_STOCK_THRESHOLD) return STOCK_STATUS.LOW_STOCK
  return STOCK_STATUS.IN_STOCK
}

function normalizeProductImages(images, storageKind) {
  const arr = Array.isArray(images) ? images : []
  return arr
    .filter((img) => img && (typeof img === 'string' || typeof img === 'object'))
    .map((img, idx) => {
      const rawUrl = typeof img === 'string' ? img : String(img.previewUrl || img.url || '')
      const isBlob = rawUrl.startsWith('blob:')
      const isSafeImg = rawUrl.startsWith('data:image/') || rawUrl.startsWith('/images/')
      const expired = isBlob || Boolean(img?.simulatedExpiredBlob)
      return {
        id: img?.id || `img-${idx}`,
        name: img?.name || `Product Image ${idx + 1}`,
        src: !expired && isSafeImg ? rawUrl : '',
        availability: expired
          ? 'expired_blob'
          : isSafeImg
            ? storageKind === 'demo'
              ? 'demo_preview'
              : 'local_preview'
            : 'unavailable',
      }
    })
}

function buildIllustrativeDemoProducts(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()

  const items = [
    {
      id: 'PRD-DEMO-101',
      sku: 'SBP-IKT-001',
      nameEn: 'Sambalpuri Pasapalli Cotton Saree',
      nameOr: 'ସମ୍ବଲପୁରୀ ପାଶପାଲି ସୂତା ଶାଢ଼ୀ',
      category: 'handloom',
      subcategory: 'Handloom Sarees',
      shgId: 'SHG-OD-001',
      applicationId: 'UDY-DEMO-2026-102',
      shgName: 'Subhadra Ikat Handloom Collective',
      district: 'Sambalpur',
      sellerVerificationStatus: 'approved',
      price: 3200,
      originalPrice: 3650,
      stockQuantity: 9,
      weightSize: '6.2 Meters (with blouse piece)',
      packaging: 'Handloom cotton dust-cover pouch & kraft gift box',
      shippingInfo: 'Dispatched from Sambalpur cluster in 2–4 business days',
      descriptionEn: 'Traditional tie-and-dye cotton weave crafted over 14 days on pit looms in Barpali.',
      descriptionOr: 'ବରପାଲିର ହସ୍ତତନ୍ତରେ ୧୪ ଦିନ ଧରି ବୁଣାଯାଇଥିବା ପାରମ୍ପରିକ ପାଶପାଲି ଶାଢ଼ୀ।',
      ingredients: '100% combed natural cotton yarn & vegetable dyes',
      craftDetails: 'Double-ikat bandha tie-dye warp and weft pattern',
      shelfLife: 'Hand wash separately in mild cold soap',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.APPROVED,
      createdAt: daysAgo(45),
      updatedAt: daysAgo(4),
      images: [{ name: 'sambalpuri-saree-main.jpg', previewUrl: '/images/sambalpuri-saree.jpg' }],
      performance: {
        totalOrders: 18,
        unitsSold: 22,
        deliveredUnits: 19,
        cancelledUnits: 1,
        grossSales: 60800,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-101', status: MODERATION_STATUS.APPROVED, timestamp: daysAgo(40), noteKey: 'admp_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-102',
      sku: 'PRI-ART-204',
      nameEn: 'Palm-Leaf Dasavatar Pattachitra Scroll',
      nameOr: 'ତାଳପତ୍ର ଦଶାବତାର ପଟ୍ଟଚିତ୍ର',
      category: 'pattachitra',
      subcategory: 'Palm-Leaf Etching',
      shgId: 'SHG-OD-002',
      applicationId: 'UDY-DEMO-2026-105',
      shgName: 'Raghurajpur Pattachitra Sakhi',
      district: 'Puri',
      sellerVerificationStatus: 'approved',
      price: 1850,
      originalPrice: null,
      stockQuantity: 7,
      weightSize: '42 cm × 18 cm',
      packaging: 'Rolled in rigid bamboo-lined craft tube',
      shippingInfo: '',
      descriptionEn: 'Hand-etched seasoned palm leaves filled with natural charcoal & lampblack ink.',
      descriptionOr: 'ସଂରକ୍ଷିତ ତାଳପତ୍ରରେ ପ୍ରାକୃତିକ କାଳି ଦ୍ୱାରା ହାତରେ ଖୋଦିତ ପଟ୍ଟଚିତ୍ର।',
      ingredients: 'Seasoned palm leaf, cotton thread, natural shell pigments',
      craftDetails: 'Traditional stylised iron-stylus etching by Raghurajpur Chitrakars',
      shelfLife: 'Keep away from direct dampness',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.APPROVED,
      createdAt: daysAgo(32),
      updatedAt: daysAgo(6),
      images: [{ name: 'pattachitra-scroll.jpg', previewUrl: '/images/pattachitra-art.jpg' }],
      performance: {
        totalOrders: 11,
        unitsSold: 12,
        deliveredUnits: 11,
        cancelledUnits: 0,
        grossSales: 20350,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-102', status: MODERATION_STATUS.APPROVED, timestamp: daysAgo(30), noteKey: 'admp_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-103',
      sku: 'PTH-ARI-011',
      nameEn: 'Sesame Jaggery Arisa Pitha Pack',
      nameOr: 'ରାଶି ଗୁଡ଼ ଆରିସା ପିଠା',
      category: 'pitha',
      subcategory: 'Festival Pithas',
      shgId: 'SHG-OD-003',
      applicationId: 'UDY-DEMO-2026-101',
      shgName: 'Maa Mangala Women Self-Help Group',
      district: 'Puri',
      sellerVerificationStatus: 'pending',
      price: 280,
      originalPrice: 320,
      stockQuantity: 20,
      weightSize: '500g (12 pieces)',
      packaging: 'Food-grade airtight zip pouch',
      shippingInfo: 'Made fresh to order within 24 hours',
      descriptionEn: 'Authentic Odisha heirloom rice-flour & palm jaggery Arisa crisp outside and soft inside.',
      descriptionOr: 'ଘରେ ତିଆରି ଅରୁଆ ଚାଉଳ ଓ ଗୁଡ଼ର ପାରମ୍ପରିକ ରାଶି ଆରିସା ପିଠା।',
      ingredients: 'Raw aged rice flour, natural palm jaggery, roasted white sesame seeds',
      craftDetails: 'Slow-soaked sun-dried rice batter fried in small wooden-spoon batches',
      shelfLife: '10 days at cool dry room temperature',
      publishingStatus: 'unpublished',
      moderationStatus: MODERATION_STATUS.PENDING_REVIEW,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
      images: [{ name: 'arisa-pitha.jpg', previewUrl: '/images/arisa-pitha.jpg' }],
      performance: {
        totalOrders: 0,
        unitsSold: 0,
        deliveredUnits: 0,
        cancelledUnits: 0,
        grossSales: 0,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [],
    },
    {
      id: 'PRD-DEMO-104',
      sku: 'PKL-KSD-009',
      nameEn: 'Homemade Raw Mango Kasundi Jar',
      nameOr: 'ଘରୋଇ ଆମ୍ବ କସୁନ୍ଦି',
      category: 'pickles',
      subcategory: 'Regional Pickles',
      shgId: 'SHG-OD-004',
      applicationId: 'UDY-DEMO-2026-103',
      shgName: 'Chilika Coastal Pickle Makers',
      district: 'Khordha',
      sellerVerificationStatus: 'approved',
      price: 320,
      originalPrice: null,
      stockQuantity: 0,
      weightSize: '350g Glass Jar',
      packaging: 'Shrink-sealed sterilised glass bottle with jute sleeve',
      shippingInfo: '',
      descriptionEn: 'Sun-cured grated raw mango blended with pungent black mustard paste & kachi ghani oil.',
      descriptionOr: 'ଖରାରେ ଶୁଖାଯାଇଥିବା କଞ୍ଚା ଆମ୍ବ ଓ ସୋରିଷ ବଟାର ଘରୋଇ କସୁନ୍ଦି।',
      ingredients: 'Desi raw mangoes, mustard seeds, turmeric, rock salt, mustard oil',
      craftDetails: '7-day terracotta matka sun-curing before bottling',
      shelfLife: '9 months; always use dry spoon',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.FLAGGED,
      moderationReason: 'Glass bottle packaging label weight verification requested before seasonal promotion.',
      createdAt: daysAgo(24),
      updatedAt: daysAgo(5),
      images: [{ name: 'expired-pickle-preview.jpg', previewUrl: 'blob:http://localhost:5173/demo-expired', simulatedExpiredBlob: true }],
      performance: {
        totalOrders: 6,
        unitsSold: 9,
        deliveredUnits: 7,
        cancelledUnits: 1,
        grossSales: 2240,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-104', status: MODERATION_STATUS.FLAGGED, timestamp: daysAgo(5), noteKey: 'admp_hist_flagged_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-105',
      sku: 'SWT-CHP-005',
      nameEn: 'Caramelized Salted Chhena Poda 500g',
      nameOr: 'ନୟାଗଡ଼ ଶୈଳୀ ଛେନାପୋଡ଼',
      category: 'sweets',
      subcategory: 'Baked Sweets',
      shgId: 'SHG-OD-005',
      applicationId: 'UDY-DEMO-2026-108',
      shgName: 'Ganjam Chhena & Sweets Collective',
      district: 'Ganjam',
      sellerVerificationStatus: 'approved',
      price: 360,
      originalPrice: 400,
      stockQuantity: 15,
      weightSize: '500g',
      packaging: 'Sal-leaf lined vacuum food box',
      shippingInfo: 'Insulated express parcel across Odisha',
      descriptionEn: 'Slow-baked cottage cheese cake caramelised in sal leaf with green cardamom & cashews.',
      descriptionOr: 'ଶାଳପତ୍ରରେ ଧୀରେ ଧୀରେ ପୋଡ଼ାଯାଇଥିବା ଅସଲ ଓଡ଼ିଆ ଛେନାପୋଡ଼।',
      ingredients: 'Fresh cow milk chhena, sugar, suji, green cardamom, roasted cashew',
      craftDetails: 'Baked in covered earthen hearth for smoky crust',
      shelfLife: '5 days refrigerated',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.APPROVED,
      createdAt: daysAgo(16),
      updatedAt: daysAgo(2),
      images: [{ name: 'chhena-poda.jpg', previewUrl: '/images/chhena-poda.jpg' }],
      performance: {
        totalOrders: 9,
        unitsSold: 14,
        deliveredUnits: 13,
        cancelledUnits: 0,
        grossSales: 4680,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-105', status: MODERATION_STATUS.APPROVED, timestamp: daysAgo(15), noteKey: 'admp_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-106',
      sku: 'BDI-PHL-021',
      nameEn: 'Sun-Dried Puri Phula Badi 250g',
      nameOr: 'ପୁରୀ ଫୁଲ ବଡ଼ି',
      category: 'badi',
      subcategory: 'Traditional Badi',
      shgId: 'SHG-OD-006',
      applicationId: 'UDY-DEMO-2026-107',
      shgName: 'Cuttack Silver & Spices SHG',
      district: 'Cuttack',
      sellerVerificationStatus: 'pending',
      price: 185,
      originalPrice: null,
      stockQuantity: 4,
      weightSize: '250g',
      packaging: 'Moisture-locked kraft window bag',
      shippingInfo: '',
      descriptionEn: 'Aerated crispy black-gram sun-dried nuggets whipped by hand before dawn.',
      descriptionOr: 'ହାତରେ ଫେଣ୍ଟା ହୋଇଥିବା ବିରି ଡାଲିର ହାଲୁକା ଓ କୁରୁକୁରିଆ ଫୁଲ ବଡ଼ି।',
      ingredients: 'Split black gram (Biri), jeera, crushed ginger, asafoetida',
      craftDetails: 'Hand-whisked aerating technique dried on clean bamboo mats',
      shelfLife: '6 months in airtight tin',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.PENDING_REVIEW,
      createdAt: daysAgo(8),
      updatedAt: daysAgo(3),
      images: [{ name: 'odia-badi.jpg', previewUrl: '/images/odia-badi.jpg' }],
      performance: {
        totalOrders: 3,
        unitsSold: 5,
        deliveredUnits: 4,
        cancelledUnits: 1,
        grossSales: 740,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [],
    },
    {
      id: 'PRD-DEMO-107',
      sku: 'HND-SBA-014',
      nameEn: 'Hand-Braided Sabai Grass Roti Basket',
      nameOr: 'ସବାଇ ଘାସ ରୁଟି ଟୋକେଇ',
      category: 'handicrafts',
      subcategory: 'Natural Fiber Crafts',
      shgId: 'SHG-OD-009',
      applicationId: 'UDY-DEMO-2026-110',
      shgName: 'Mayurbhanj Sabai Grass Collective',
      district: 'Mayurbhanj',
      sellerVerificationStatus: 'approved',
      price: 490,
      originalPrice: null,
      stockQuantity: 22,
      weightSize: '24 cm Diameter',
      packaging: 'Corrugated eco carton',
      shippingInfo: '',
      descriptionEn: 'Durable coiled Sabai rope bread basket woven naturally by Mayurbhanj tribal women.',
      descriptionOr: 'ମୟୂରଭଞ୍ଜର ଆଦିବାସୀ ମହିଳାଙ୍କ ଦ୍ୱାରା ସବାଇ ଘାସରେ ନିର୍ମିତ ରୁଟି ଟୋକେଇ।',
      ingredients: 'Wild harvested Sabai grass, natural palm-strip binding',
      craftDetails: 'Tight spiral coiling finished without chemical varnish',
      shelfLife: 'Wipe with dry cloth cleanly',
      publishingStatus: 'unpublished',
      moderationStatus: MODERATION_STATUS.APPROVED,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
      images: [],
      performance: {
        totalOrders: 2,
        unitsSold: 3,
        deliveredUnits: 2,
        cancelledUnits: 0,
        grossSales: 980,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-107', status: MODERATION_STATUS.APPROVED, timestamp: daysAgo(11), noteKey: 'admp_hist_approved_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-108',
      sku: 'ORG-KRP-003',
      nameEn: 'Koraput Raw Forest Honey 500g',
      nameOr: 'କୋରାପୁଟ ଜଙ୍ଗଲ ମହୁ',
      category: 'organic',
      subcategory: 'Wild Forest Produce',
      shgId: 'SHG-OD-007',
      applicationId: 'UDY-DEMO-2026-106',
      shgName: 'Kalinga Forest Honey Guild',
      district: 'Koraput',
      sellerVerificationStatus: 'rejected',
      price: 540,
      originalPrice: null,
      stockQuantity: 0,
      weightSize: '500g',
      packaging: 'Glass jar',
      shippingInfo: '',
      descriptionEn: 'Raw unfiltered multiflora honey collected by hill community harvesters.',
      descriptionOr: 'କୋରାପୁଟ ଜଙ୍ଗଲରୁ ସଂଗୃହୀତ ବିଶୁଦ୍ଧ ପ୍ରାକୃତିକ ମହୁ।',
      ingredients: '100% raw wild forest honey',
      craftDetails: '',
      shelfLife: '18 months',
      publishingStatus: 'unpublished',
      moderationStatus: MODERATION_STATUS.REMOVED,
      moderationReason: 'Removed during demo review because associated seller application was rejected.',
      createdAt: daysAgo(60),
      updatedAt: daysAgo(14),
      images: [{ name: 'organic-honey.jpg', previewUrl: '/images/organic-products.jpg' }],
      performance: {
        totalOrders: 0,
        unitsSold: 0,
        deliveredUnits: 0,
        cancelledUnits: 0,
        grossSales: 0,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-108', status: MODERATION_STATUS.REMOVED, timestamp: daysAgo(14), noteKey: 'admp_hist_removed_demo', isDemoData: true },
      ],
    },
    {
      id: 'PRD-DEMO-109',
      sku: 'SNK-MND-018',
      nameEn: 'Roasted Millet & Coconut Kakara Box',
      nameOr: 'ମାଣ୍ଡିଆ ନଡ଼ିଆ କାକରା ପିଠା',
      category: 'snacks',
      subcategory: 'Traditional Snacks',
      shgId: 'SHG-OD-008',
      applicationId: 'UDY-DEMO-2026-104',
      shgName: 'Balasore Millet Foods SHG',
      district: 'Balasore',
      sellerVerificationStatus: 'correction_requested',
      price: 240,
      originalPrice: null,
      stockQuantity: 3,
      weightSize: '300g',
      packaging: 'Food-grade box',
      shippingInfo: '',
      descriptionEn: 'Millet flour Kakara stuffed with fresh grated coconut and crushed black pepper.',
      descriptionOr: 'ନଡ଼ିଆ ଓ ଗୋଲମରିଚ ପୁର ଦିଆ ମାଣ୍ଡିଆ କାକରା ପିଠା।',
      ingredients: 'Finger millet, fresh coconut, jaggery, cardamom, pepper',
      craftDetails: '',
      shelfLife: '6 days',
      publishingStatus: 'published',
      moderationStatus: MODERATION_STATUS.REJECTED,
      moderationReason: 'Ingredient allergen & nutrition box needs clearer photo in seller form.',
      createdAt: daysAgo(29),
      updatedAt: daysAgo(7),
      images: [{ name: 'kakara-pitha.jpg', previewUrl: '/images/kakara-pitha.jpg' }],
      performance: {
        totalOrders: 0,
        unitsSold: 0,
        deliveredUnits: 0,
        cancelledUnits: 0,
        grossSales: 0,
        rating: null,
        reviewCount: 0,
      },
      moderationHistory: [
        { id: 'mh-109', status: MODERATION_STATUS.REJECTED, timestamp: daysAgo(7), noteKey: 'admp_hist_rejected_demo', isDemoData: true },
      ],
    },
  ]

  return items.map((item) => ({
    ...item,
    stockStatus: deriveStockStatus(item.stockQuantity),
    images: normalizeProductImages(item.images, 'demo'),
    dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    isDemoData: true,
  }))
}

/**
 * Reads seller products stored strictly in THIS browser's localStorage and pairs each product
 * strictly with its own owning SHG (`applicationId`) and that SHG's own order history.
 */
function readCurrentBrowserPrototypeProducts() {
  const sellerApps = readResolvedSellerApplications()
  const rawProducts = readAllSellerProducts()
  const allOrders = readAllRawSellerOrders()

  return rawProducts
    .filter((p) => p && p.id)
    .map((p) => {
      const ownerShg = sellerApps.find((a) => a.applicationId === p.applicationId) || null
      // Strict ownership check: compute performance ONLY from orders owned by this product's applicationId
      const shgOrders = p.applicationId
        ? allOrders.filter((o) => o.applicationId === p.applicationId)
        : []

      let totalOrders = 0
      let unitsSold = 0
      let deliveredUnits = 0
      let cancelledUnits = 0
      let grossSales = 0

      shgOrders.forEach((order) => {
        const matchedItems = (Array.isArray(order.items) ? order.items : []).filter((it) =>
          it.sellerProductId
            ? it.sellerProductId === p.id
            : Boolean(it.nameEn && p.nameEn && it.nameEn.toLowerCase() === p.nameEn.toLowerCase())
        )
        if (matchedItems.length === 0) return

        totalOrders += 1
        const orderUnits = matchedItems.reduce((s, it) => s + (Number(it.quantity) || 1), 0)
        unitsSold += orderUnits

        const isShippingException =
          order.shipping?.shipmentStatus === 'delivery_failed' ||
          order.shipping?.shipmentStatus === 'returned_to_seller'

        if (
          (order.status === ORDER_STATUS.DELIVERED || order.status === 'completed') &&
          !isShippingException
        ) {
          deliveredUnits += orderUnits
          const itemSum = matchedItems.reduce(
            (s, it) =>
              s +
              (it.subtotal !== undefined && it.subtotal !== null
                ? Number(it.subtotal) || 0
                : (Number(it.unitPrice) || 0) * (Number(it.quantity) || 1)),
            0
          )
          grossSales += matchedItems.length > 0 ? itemSum : computeOrderItemsGross(order)
        } else if (order.status === ORDER_STATUS.CANCELLED) {
          cancelledUnits += orderUnits
        }
      })

      return {
        id: String(p.id),
        sku: String(p.sku || ''),
        nameEn: String(p.nameEn || '—'),
        nameOr: String(p.nameOr || ''),
        category: String(p.category || 'other'),
        subcategory: '',
        shgId: ownerShg?.applicationId || p.applicationId || '',
        applicationId: p.applicationId || '',
        shgName: ownerShg?.shgName || '—',
        district: ownerShg?.district || 'Odisha',
        // Browser prototype onboarding does not confer real approval
        sellerVerificationStatus: ownerShg ? 'pending' : 'pending',
        price: Number(p.price) || 0,
        originalPrice:
          p.originalPrice !== undefined && p.originalPrice !== null && p.originalPrice !== ''
            ? Number(p.originalPrice)
            : null,
        stockQuantity: Number(p.stockQuantity) || 0,
        stockStatus: deriveStockStatus(p.stockQuantity),
        weightSize: String(p.weightSize || ''),
        packaging: String(p.packaging || ''),
        shippingInfo: '',
        descriptionEn: String(p.descriptionEn || ''),
        descriptionOr: String(p.descriptionOr || ''),
        ingredients: String(p.ingredients || ''),
        craftDetails: String(p.craftDetails || ''),
        shelfLife: String(p.shelfLife || ''),
        publishingStatus: p.status === 'published' ? 'published' : 'unpublished',
        // Preserve separation rule: existing seller products have no recorded moderation unless verified
        moderationStatus: MODERATION_STATUS.NOT_RECORDED,
        moderationReason: '',
        createdAt: p.createdAt || '',
        updatedAt: p.updatedAt || '',
        images: normalizeProductImages(p.images, 'local'),
        performance: {
          totalOrders,
          unitsSold,
          deliveredUnits,
          cancelledUnits,
          grossSales,
          rating: null,
          reviewCount: 0,
        },
        moderationHistory: [],
        dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
        isDemoData: false,
      }
    })
}

function summarizeProducts(list) {
  return {
    total: list.length,
    published: list.filter((p) => p.publishingStatus === 'published').length,
    unpublished: list.filter((p) => p.publishingStatus !== 'published').length,
    pendingReview: list.filter(
      (p) =>
        p.moderationStatus === MODERATION_STATUS.PENDING_REVIEW ||
        p.moderationStatus === MODERATION_STATUS.CORRECTION_REQUESTED
    ).length,
    outOfStock: list.filter((p) => p.stockStatus === STOCK_STATUS.OUT_OF_STOCK).length,
    flagged: list.filter((p) => p.moderationStatus === MODERATION_STATUS.FLAGGED).length,
  }
}

/**
 * Centralized Super Admin Product Directory loader strictly isolated by dataSource.
 */
export function fetchAdminProductsDirectory({
  dataSource = PRODUCT_DATA_SOURCE.LIVE_BACKEND,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const products = readCurrentBrowserPrototypeProducts()
    return {
      dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canModerate: false,
      products,
      summary: summarizeProducts(products),
    }
  }

  if (dataSource === PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const products = buildIllustrativeDemoProducts(referenceMs)
    return {
      dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canModerate: true, // Isolated demo preview only
      products,
      summary: summarizeProducts(products),
    }
  }

  return {
    dataSource: PRODUCT_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canModerate: false,
    products: [],
    summary: {
      total: null,
      published: null,
      unpublished: null,
      pendingReview: null,
      outOfStock: null,
      flagged: null,
    },
  }
}

export function fetchAdminProductById(productId, sourceHint = PRODUCT_DATA_SOURCE.LIVE_BACKEND) {
  if (!productId) return { status: 'not_found', product: null, canModerate: false }

  if (sourceHint === PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const found = buildIllustrativeDemoProducts().find((p) => p.id === productId)
    return found
      ? {
          status: 'ok',
          product: found,
          canModerate: true,
          dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
        }
      : {
          status: 'not_found',
          product: null,
          canModerate: false,
          dataSource: PRODUCT_DATA_SOURCE.ILLUSTRATIVE_DEMO,
        }
  }

  if (sourceHint === PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const found = readCurrentBrowserPrototypeProducts().find((p) => p.id === productId)
    return found
      ? {
          status: 'ok',
          product: found,
          canModerate: false,
          dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
        }
      : {
          status: 'not_found',
          product: null,
          canModerate: false,
          dataSource: PRODUCT_DATA_SOURCE.LOCAL_PROTOTYPE,
        }
  }

  return {
    status: 'unavailable',
    product: null,
    canModerate: false,
    dataSource: PRODUCT_DATA_SOURCE.LIVE_BACKEND,
  }
}

/**
 * Future Supabase server-authorized product moderation entrypoint.
 */
export async function submitServerProductModerationDecision({ productId, action, reason, notes }) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase backend and server super_admin RPC are not configured.',
    }
  }
  const { data, error } = await supabase.rpc('moderate_marketplace_product', {
    p_product_id: productId,
    p_action: action,
    p_reason: reason || null,
    p_notes: notes || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Unauthorized product moderation call.' }
  }
  return { ok: true, data }
}
