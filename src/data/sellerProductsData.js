import { SELLER_PRODUCTS_STORAGE_KEY } from './sellerDashboardData'

export const LOW_STOCK_THRESHOLD = 5

export const SELLER_PRODUCT_CATEGORIES = [
  {
    value: 'pitha',
    label: 'Traditional Pithas',
    labelOr: 'ପାରମ୍ପରିକ ପିଠା',
    fallbackImage: '/images/arisa-pitha.jpg',
  },
  {
    value: 'pickles',
    label: 'Pickles and Preserves',
    labelOr: 'ଆଚାର ଓ କସୁନ୍ଦି',
    fallbackImage: '/images/mango-pickle.jpg',
  },
  {
    value: 'badi',
    label: 'Badi and Papad',
    labelOr: 'ବଡ଼ି ଓ ପାମ୍ପଡ଼',
    fallbackImage: '/images/odia-badi.jpg',
  },
  {
    value: 'handloom',
    label: 'Handloom and Sarees',
    labelOr: 'ହସ୍ତତନ୍ତ ଓ ଶାଢ଼ୀ',
    fallbackImage: '/images/sambalpuri-saree.jpg',
  },
  {
    value: 'pattachitra',
    label: 'Pattachitra and Art',
    labelOr: 'ପଟ୍ଟଚିତ୍ର ଓ କଳା',
    fallbackImage: '/images/pattachitra-art.jpg',
  },
  {
    value: 'handicrafts',
    label: 'Handicrafts',
    labelOr: 'ହସ୍ତଶିଳ୍ପ',
    fallbackImage: '/images/pattachitra-art.jpg',
  },
  {
    value: 'organic',
    label: 'Organic Products',
    labelOr: 'ଜୈବିକ ସାମଗ୍ରୀ',
    fallbackImage: '/images/organic-products.jpg',
  },
  {
    value: 'snacks',
    label: 'Homemade Snacks',
    labelOr: 'ଘରୋଇ ଜଳଖିଆ',
    fallbackImage: '/images/kakara-pitha.jpg',
  },
  {
    value: 'other',
    label: 'Other Odia Products',
    labelOr: 'ଅନ୍ୟାନ୍ୟ ଓଡ଼ିଆ ସାମଗ୍ରୀ',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
  },
]

export const DEFAULT_SELLER_PRODUCT_FORM = {
  nameEn: '',
  nameOr: '',
  category: '',
  descriptionEn: '',
  descriptionOr: '',
  price: '',
  originalPrice: '',
  stockQuantity: '',
  sku: '',
  ingredients: '',
  weightSize: '',
  craftDetails: '',
  shelfLife: '',
  packaging: '',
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
