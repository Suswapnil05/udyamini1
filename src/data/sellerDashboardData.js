import { readResolvedSellerApplications } from './sellerSettingsData'

export const SELLER_PRODUCTS_STORAGE_KEY = 'udyamini_seller_products'
export const SELLER_ORDERS_STORAGE_KEY = 'udyamini_seller_orders'

/**
 * Reads all saved prototype SHG onboarding applications merged cleanly with
 * seller profile overrides (without mutating original onboarding submissions).
 */
export function readSavedShgApplications() {
  return readResolvedSellerApplications()
}

/**
 * Reads seller-owned product listings when created by the seller.
 * Never returns global marketplace sample products.
 */
export function readSellerProducts(applicationId) {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_PRODUCTS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    if (!applicationId) return parsed
    return parsed.filter((item) => !item.applicationId || item.applicationId === applicationId)
  } catch {
    return []
  }
}

/**
 * Reads seller-owned order records when created.
 * Never fabricates customer purchases.
 */
export function readSellerOrders(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return []
  try {
    const raw = window.localStorage.getItem(SELLER_ORDERS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item.applicationId === applicationId)
  } catch {
    return []
  }
}

/**
 * Explicitly labelled illustrative demonstration dataset for Seller Dashboard Sales Analytics.
 * Used solely to preview analytics chart layout when live seller telemetry does not exist yet.
 */
export const ILLUSTRATIVE_DEMO_ANALYTICS = {
  isIllustrativeDemo: true,
  monthly: {
    revenueLabel: '₹28,420 (Demo Example)',
    growthLabel: '+14.2% sample benchmark',
    ordersCompleted: '24 example orders',
    topCategory: 'Traditional Pithas & Pickles (Demo)',
    bars: [
      { label: 'Jul', value: '₹18k', heightClass: 'h-20', tone: 'subtle' },
      { label: 'Aug', value: '₹21k', heightClass: 'h-24', tone: 'subtle' },
      { label: 'Sep', value: '₹19k', heightClass: 'h-22', tone: 'subtle' },
      { label: 'Oct', value: '₹24k', heightClass: 'h-28', tone: 'warm' },
      { label: 'Nov', value: '₹25k', heightClass: 'h-30', tone: 'warm' },
      { label: 'Dec', value: '₹28.4k', heightClass: 'h-36', tone: 'primary' },
    ],
  },
  weekly: {
    revenueLabel: '₹7,250 (Demo Example)',
    growthLabel: '+8.5% sample benchmark',
    ordersCompleted: '6 example orders',
    topCategory: 'Festive Snacks & Badi (Demo)',
    bars: [
      { label: 'Mon', value: '₹800', heightClass: 'h-16', tone: 'subtle' },
      { label: 'Tue', value: '₹1.1k', heightClass: 'h-20', tone: 'subtle' },
      { label: 'Wed', value: '₹950', heightClass: 'h-18', tone: 'subtle' },
      { label: 'Thu', value: '₹1.3k', heightClass: 'h-24', tone: 'warm' },
      { label: 'Fri', value: '₹1.5k', heightClass: 'h-28', tone: 'warm' },
      { label: 'Sat', value: '₹1.6k', heightClass: 'h-32', tone: 'primary' },
    ],
  },
}

/**
 * Practical business growth tips tailored for Odisha women SHG entrepreneurs.
 */
export const SHG_GROWTH_TIPS = [
  {
    id: 'tip-photography',
    icon: 'Camera',
    tone: 'primary',
    title: 'Clear Daylight Product Photography',
    titleOr: 'ସ୍ପଷ୍ଟ ଦିବାଲୋକରେ ସାମଗ୍ରୀ ଫଟୋ ଉଠାନ୍ତୁ',
    description:
      'Photograph pithas, glass pickle jars, and weaves beside natural window light on clean banana leaves or neutral cotton cloth.',
    descriptionOr:
      'ପିଠା, ଆଚାର ଜାର୍ ଓ ଶାଢ଼ୀର ଫଟୋ ପରିଷ୍କାର କଦଳୀ ପତ୍ର କିମ୍ବା ସୂତା କପଡ଼ା ଉପରେ ପ୍ରାକୃତିକ ଆଲୋକରେ ଉଠାନ୍ତୁ।',
  },
  {
    id: 'tip-odia-desc',
    icon: 'Languages',
    tone: 'secondary',
    title: 'Add Authentic Odia Descriptions',
    titleOr: 'ଓଡ଼ିଆ ଓ ଇଂରାଜୀରେ ସ୍ୱତନ୍ତ୍ର ବିବରଣୀ ଲେଖନ୍ତୁ',
    description:
      'Mention traditional recipes, heirloom rice or jaggery sources, and your district craft heritage in both Odia and English.',
    descriptionOr:
      'ଆପଣଙ୍କ ଅଞ୍ଚଳର ପାରମ୍ପରିକ ପ୍ରଣାଳୀ, ଦେଶୀ ଗୁଡ଼, ରାଶି ଓ ଜିଲ୍ଲାର ବିଶେଷତା ବିଷୟରେ ଓଡ଼ିଆରେ ସ୍ପଷ୍ଟ ଲେଖନ୍ତୁ।',
  },
  {
    id: 'tip-quality',
    icon: 'ShieldCheck',
    tone: 'tertiary',
    title: 'Consistent Kitchen & Loom Quality',
    titleOr: 'ସମାନ ଗୁଣବତ୍ତା ଓ ସ୍ୱଚ୍ଛତା ବଜାୟ ରଖନ୍ତୁ',
    description:
      'Standardize batch weights (e.g., 250g / 500g), roasting warmth, and oil freshness so repeat households trust every order.',
    descriptionOr:
      'ପ୍ରତିଟି ବ୍ୟାଚ୍‌ର ଓଜନ (୨୫୦ ଗ୍ରାମ୍ / ୫୦୦ ଗ୍ରାମ୍) ଓ ସ୍ୱଚ୍ଛତା ସମାନ ରଖିଲେ ଗ୍ରାହକ ବାରମ୍ବାର କିଣିବାକୁ ପସନ୍ଦ କରନ୍ତି।',
  },
  {
    id: 'tip-packaging',
    icon: 'PackageCheck',
    tone: 'primary',
    title: 'Sturdy, Eco-Conscious Packaging',
    titleOr: 'ସୁରକ୍ଷିତ ଓ ଆକର୍ଷଣୀୟ ପ୍ୟାକେଜିଂ',
    description:
      'Use sealed kraft boxes lined with parchment or clean glass jars cushioned safely so crispy snacks and delicate jars arrive intact.',
    descriptionOr:
      'କାଚ ଜାର୍ ଓ ମସମସିଆ ଜଳଖିଆ ସୁରକ୍ଷିତ ଭାବେ ପହଞ୍ଚିବା ପାଇଁ ଏୟାର-ଟାଇଟ୍ ବକ୍ସ ଓ ସୁରକ୍ଷିତ ପ୍ୟାକିଂ ବ୍ୟବହାର କରନ୍ତୁ।',
  },
  {
    id: 'tip-seasonal',
    icon: 'Sparkles',
    tone: 'secondary',
    title: 'Promote Seasonal Pithas & Pickles',
    titleOr: 'ଋତୁକାଳୀନ ପିଠା ଓ ଆଚାରର ପ୍ରଚାର କରନ୍ତୁ',
    description:
      'Highlight Raja Pitha assortments, Prathamastami Enduri, and summer raw-mango kasundi boxes ahead of Odia festivals.',
    descriptionOr:
      'ରଜ ପିଠା ବାକ୍ସ, ପ୍ରଥମାଷ୍ଟମୀ ଏଣ୍ଡୁରି ଏବଂ ଖରାଦିନିଆ ଆମ୍ବ କସୁନ୍ଦିକୁ ପର୍ବପର୍ବାଣି ପୂର୍ବରୁ ପ୍ରମୁଖତା ଦିଅନ୍ତୁ।',
  },
  {
    id: 'tip-leadtime',
    icon: 'Clock',
    tone: 'tertiary',
    title: 'Share Fresh-Batch Lead Times Clearly',
    titleOr: 'ତାଜା ପ୍ରସ୍ତୁତି ସମୟ ସ୍ପଷ୍ଟ ଭାବରେ ଜଣାନ୍ତୁ',
    description:
      'Specify Made-to-Order preparation hours versus In-Stock dispatch readiness so customers plan festival deliveries smoothly.',
    descriptionOr:
      'ତାଜା ଅର୍ଡର ପ୍ରସ୍ତୁତି ସମୟ ଏବଂ ଷ୍ଟକ୍ ସାମଗ୍ରୀ ପ୍ରେରଣ ସୂଚନା ସ୍ପଷ୍ଟ ରଖିଲେ ଗ୍ରାହକ ସହଜରେ ଅର୍ଡର କରିପାରନ୍ତି।',
  },
]
