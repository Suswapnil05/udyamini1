import { SELLER_PRODUCTS_STORAGE_KEY } from './sellerDashboardData'

export const LOW_STOCK_THRESHOLD = 5

export const SELLER_PRODUCT_CATEGORIES = [
  {
    value: 'pitha',
    label: 'Traditional Pithas',
    labelOr: 'ପାରମ୍ପରିକ ପିଠା',
    fallbackImage: '/images/arisa-pitha.jpg',
    defaultFulfillmentType: 'made_to_order',
    defaultIsPerishable: true,
    defaultPrepDays: '1',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '5',
  },
  {
    value: 'sweets',
    label: 'Traditional Sweets',
    labelOr: 'ପାରମ୍ପରିକ ମିଠା',
    fallbackImage: '/images/chhena-poda.jpg',
    defaultFulfillmentType: 'made_to_order',
    defaultIsPerishable: true,
    defaultPrepDays: '1',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '5',
  },
  {
    value: 'pickles',
    label: 'Pickles & Ambula',
    labelOr: 'ଆଚାର ଓ ଆମ୍ବୁଲ',
    fallbackImage: '/images/mango-pickle.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: true,
    defaultPrepDays: '',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '180',
  },
  {
    value: 'badi',
    label: 'Badi & Papad',
    labelOr: 'ବଡ଼ି ଓ ପାମ୍ପଡ଼',
    fallbackImage: '/images/odia-badi.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '',
  },
  {
    value: 'snacks',
    label: 'Traditional Snacks',
    labelOr: 'ଘରୋଇ ଜଳଖିଆ',
    fallbackImage: '/images/kakara-pitha.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '',
  },
  {
    value: 'organic',
    label: 'Organic Food & Harvests',
    labelOr: 'ଜୈବିକ ଖାଦ୍ୟ ସାମଗ୍ରୀ',
    fallbackImage: '/images/organic-products.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '1',
    defaultShelfLifeDays: '',
  },
  {
    value: 'artifacts',
    label: 'Artifacts',
    labelOr: 'ଓଡ଼ିଶା କଳାକୃତି',
    fallbackImage: '/images/pattachitra-art.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '2',
    defaultShelfLifeDays: '',
  },
  {
    value: 'pattachitra',
    label: 'Pattachitra',
    labelOr: 'ପଟ୍ଟଚିତ୍ର କଳା',
    fallbackImage: '/images/pattachitra-art.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '2',
    defaultShelfLifeDays: '',
  },
  {
    value: 'handicrafts',
    label: 'Handicrafts',
    labelOr: 'ହସ୍ତଶିଳ୍ପ',
    fallbackImage: '/images/pattachitra-art.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '2',
    defaultShelfLifeDays: '',
  },
  {
    value: 'handloom',
    label: 'Handloom & Textiles',
    labelOr: 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର',
    fallbackImage: '/images/sambalpuri-saree.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '2',
    defaultShelfLifeDays: '',
  },
  {
    value: 'other',
    label: 'Other Odia Products',
    labelOr: 'ଅନ୍ୟାନ୍ୟ ଓଡ଼ିଆ ସାମଗ୍ରୀ',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
    defaultFulfillmentType: 'in_stock',
    defaultIsPerishable: false,
    defaultPrepDays: '',
    defaultDispatchDays: '2',
    defaultShelfLifeDays: '',
  },
]

export const SUBCATEGORIES_BY_CATEGORY = {
  pitha: [
    'Arisa Pitha',
    'Manda Pitha',
    'Enduri Pitha',
    'Kakara Pitha',
    'Poda Pitha',
    'Festive Pitha Platter',
  ],
  sweets: ['Chhena Poda', 'Rasabali', 'Puri Khaja', 'Festive Sweet Box'],
  pickles: [
    'Mango Pickle & Kasundi',
    'Ambula Preserve',
    'Bamboo Shoot Pickle',
    'Lemon & Mixed Pickle',
  ],
  badi: ['Phula Badi', 'Masala Badi', 'Urad Lentil Papad'],
  snacks: ['Mudki & Nimki', 'Traditional Mixture', 'Tea-Time Crisps'],
  organic: ['Kandhamal Turmeric', 'Millets & Ragi', 'Wild Forest Honey', 'Heirloom Rice'],
  artifacts: [
    'Traditional Odisha decorative artifacts',
    'Brass decorative pieces',
    'Dhokra-inspired decorative crafts',
    'Wooden decorative artifacts',
    'Traditional handcrafted home decor',
    'Cultural decorative items',
  ],
  pattachitra: [
    'Traditional Pattachitra paintings',
    'Palm-leaf engravings',
    'Pattachitra bookmarks',
    'Pattachitra wall decor',
    'Hand-painted traditional artwork',
    'Pattachitra gift items',
  ],
  handicrafts: [
    'Applique crafts',
    'Pipili decorative products',
    'Palm-leaf crafts',
    'Bamboo handicrafts',
    'Cane handicrafts',
    'Terracotta crafts',
    'Stone carvings',
    'Wooden crafts',
    'Traditional handmade jewellery',
    'Handcrafted utility products',
  ],
  handloom: [
    'Sambalpuri textiles',
    'Ikat sarees',
    'Handwoven fabrics',
    'Traditional stoles',
    'Handloom home furnishings',
    'Traditional fabric products',
  ],
  other: ['Regional Specialty', 'Seasonal Gift Pack'],
}

export function getDefaultClassificationForCategory(categoryValue) {
  const cat = SELLER_PRODUCT_CATEGORIES.find((item) => item.value === categoryValue)
  if (!cat) {
    return {
      fulfillmentType: 'in_stock',
      isPerishable: false,
      preparationTimeDays: '',
      dispatchTimeDays: '2',
      shelfLifeDays: '',
    }
  }
  return {
    fulfillmentType: cat.defaultFulfillmentType,
    isPerishable: cat.defaultIsPerishable,
    preparationTimeDays: cat.defaultPrepDays,
    dispatchTimeDays: cat.defaultDispatchDays,
    shelfLifeDays: cat.defaultShelfLifeDays,
  }
}

export const DEFAULT_SELLER_PRODUCT_FORM = {
  nameEn: '',
  nameOr: '',
  category: '',
  subcategory: '',
  descriptionEn: '',
  descriptionOr: '',
  price: '',
  originalPrice: '',
  stockQuantity: '',
  sku: '',
  fulfillmentType: 'in_stock',
  isPerishable: false,
  preparationTimeDays: '',
  dispatchTimeDays: '1',
  shelfLifeDays: '',
  minOrderQuantity: '1',
  maximumOrderQuantity: '25',
  quantityUnit: 'pack',
  preparationTimeMinutes: '180',
  additionalPrepMinutesPerUnit: '15',
  dailyProductionCapacity: '25',
  minimumAdvanceOrderMinutes: '60',
  shelfLifeHours: '',
  supportsDelivery: true,
  supportsPickup: true,
  orderCutoffTime: '18:00',
  seasonalAvailability: 'year_round',
  specialInstructionsHint: '',
  ingredients: '',
  weightSize: '',
  craftDetails: '',
  shelfLife: '',
  packaging: '',
  shippingInfo: '',
  images: [],
}

export function getCategoryFallbackImage(categoryValue) {
  const match = SELLER_PRODUCT_CATEGORIES.find((cat) => cat.value === categoryValue)
  return match?.fallbackImage || '/images/traditional-pitha-platter.jpg'
}

export function readAllSellerProducts() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_PRODUCTS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeSellerProducts(products) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SELLER_PRODUCTS_STORAGE_KEY, JSON.stringify(products))
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function findSellerProductById(productId) {
  if (!productId) return null
  return readAllSellerProducts().find((item) => item.id === productId) || null
}

export function generateSellerProductId() {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `PROD-${num}`
}
