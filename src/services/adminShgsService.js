import {
  MAIN_PRODUCT_CATEGORIES,
  SHG_TYPE_OPTIONS,
} from '../data/sellerOnboardingData'
import {
  computeOrderItemsGross,
  PAYMENT_STATUS,
  readSellerCommissionConfig,
  readSellerPaymentRecords,
  resolveOrderPaymentStatus,
  summarizeSellerEarnings,
} from '../data/sellerEarningsData'
import { ORDER_STATUS, readOrdersForApplication } from '../data/sellerOrdersData'
import {
  readAllSellerProducts,
  SELLER_PRODUCT_CATEGORIES,
} from '../data/sellerProductsData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const SHG_DATA_SOURCE = {
  LIVE_BACKEND: 'live_backend',
  LOCAL_PROTOTYPE: 'local_prototype',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
}

export const SHG_ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  PENDING_ACTIVATION: 'pending_activation',
  INACTIVE: 'inactive',
}

export const ODISHA_30_DISTRICTS = [
  'Angul',
  'Balangir',
  'Balasore',
  'Bargarh',
  'Bhadrak',
  'Boudh',
  'Cuttack',
  'Deogarh',
  'Dhenkanal',
  'Gajapati',
  'Ganjam',
  'Jagatsinghpur',
  'Jajpur',
  'Jharsuguda',
  'Kalahandi',
  'Kandhamal',
  'Kendrapara',
  'Keonjhar',
  'Khordha',
  'Koraput',
  'Malkangiri',
  'Mayurbhanj',
  'Nabarangpur',
  'Nayagarh',
  'Nuapada',
  'Puri',
  'Rayagada',
  'Sambalpur',
  'Subarnapur',
  'Sundargarh',
]

function resolveCategoryLabel(catValue, language) {
  const allCats = [...SELLER_PRODUCT_CATEGORIES, ...MAIN_PRODUCT_CATEGORIES]
  const found = allCats.find((c) => c.value === catValue)
  if (!found) return catValue || '—'
  return language === 'or' && found.labelOr ? found.labelOr : found.label
}

function resolveShgTypeLabel(value, language) {
  const found = SHG_TYPE_OPTIONS.find((s) => s.value === value)
  if (!found) return value || '—'
  return language === 'or' && found.labelOr ? found.labelOr : found.label
}

function summarizeOrderItemNames(items) {
  const arr = Array.isArray(items) ? items : []
  if (arr.length === 0) return '—'
  const first = arr[0].nameEn || 'Item'
  return arr.length > 1 ? `${first} (+${arr.length - 1})` : first
}

function buildIllustrativeDemoShgsDataset(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString()

  const shgs = [
    {
      shgId: 'SHG-OD-001',
      applicationId: 'UDY-DEMO-2026-102',
      shgName: 'Subhadra Ikat Handloom Collective',
      district: 'Sambalpur',
      block: 'Rengali',
      villageTown: 'Barpali Artisan Cluster',
      fullAddress: 'Weavers Colony Lane 2, Behind Cooperative Loom Centre',
      pinCode: '768212',
      contactName: 'Mamata Majhi',
      mobile: '9437099881',
      email: 'subhadra.ikat@example.in',
      businessMobile: '9437099881',
      businessEmail: 'subhadra.ikat@example.in',
      memberCount: 22,
      establishedYear: 2018,
      shgCategory: 'handloom-collective',
      categories: ['handloom'],
      descriptionEn:
        'Master tie-and-dye women weavers producing handwoven Sambalpuri Pasapalli sarees and cotton stoles.',
      verificationStatus: 'approved',
      accountStatus: SHG_ACCOUNT_STATUS.ACTIVE,
      registeredAt: daysAgo(110),
      profileImageUrl: '/images/sambalpuri-saree.jpg',
      products: [
        { id: 'D-PRD-101', nameEn: 'Sambalpuri Pasapalli Cotton Saree', category: 'handloom', price: 3200, stockQuantity: 9, status: 'published' },
        { id: 'D-PRD-102', nameEn: 'Natural Indigo Ikat Dupatta', category: 'handloom', price: 1150, stockQuantity: 14, status: 'published' },
        { id: 'D-PRD-103', nameEn: 'Handwoven Bomkai Stole', category: 'handloom', price: 980, stockQuantity: 4, status: 'draft' },
      ],
      orders: [
        { orderId: 'D-ORD-501', orderDate: daysAgo(4), itemSummary: 'Sambalpuri Pasapalli Cotton Saree', grossAmount: 3200, status: 'delivered', paymentStatus: 'paid', isDemoData: true },
        { orderId: 'D-ORD-502', orderDate: daysAgo(9), itemSummary: 'Natural Indigo Ikat Dupatta (+1)', grossAmount: 2130, status: 'delivered', paymentStatus: 'pending', isDemoData: true },
        { orderId: 'D-ORD-503', orderDate: daysAgo(2), itemSummary: 'Sambalpuri Pasapalli Cotton Saree', grossAmount: 3200, status: 'processing', paymentStatus: 'pending', isDemoData: true },
        { orderId: 'D-ORD-504', orderDate: daysAgo(15), itemSummary: 'Handwoven Bomkai Stole', grossAmount: 980, status: 'cancelled', paymentStatus: 'pending', isDemoData: true },
      ],
      performance: {
        publishedProductsCount: 2,
        totalOrders: 4,
        deliveredOrders: 2,
        cancelledOrders: 1,
        grossMarketplaceSales: 5330,
        actualPaidSettlements: 3200,
        pendingSettlements: 2130,
      },
      history: [
        { id: 'shg-h-1', type: 'verification', labelKey: 'adms_hist_app_approved_demo', timestamp: daysAgo(102), isDemoData: true },
        { id: 'shg-h-2', type: 'account', labelKey: 'adms_hist_acc_activated_demo', timestamp: daysAgo(101), isDemoData: true },
      ],
    },
    {
      shgId: 'SHG-OD-002',
      applicationId: 'UDY-DEMO-2026-105',
      shgName: 'Raghurajpur Pattachitra Sakhi',
      district: 'Puri',
      block: 'Puri Sadar',
      villageTown: 'Raghurajpur Heritage Village',
      fullAddress: 'Heritage Crafts Street, House 18, Raghurajpur',
      pinCode: '752012',
      contactName: 'Kabita Maharana',
      mobile: '9937223344',
      email: 'sakhi.chitra@example.in',
      businessMobile: '9937223344',
      businessEmail: 'sakhi.chitra@example.in',
      memberCount: 16,
      establishedYear: 2017,
      shgCategory: 'artisan-cluster',
      categories: ['handicrafts', 'pattachitra'],
      descriptionEn:
        'Chitrakar women artisans crafting palm-leaf Pattachitra scrolls and hand-painted folk crafts.',
      verificationStatus: 'approved',
      accountStatus: SHG_ACCOUNT_STATUS.ACTIVE,
      registeredAt: daysAgo(88),
      profileImageUrl: '/images/pattachitra-art.jpg',
      products: [
        { id: 'D-PRD-201', nameEn: 'Palm-Leaf Dasavatar Pattachitra', category: 'pattachitra', price: 1850, stockQuantity: 7, status: 'published' },
        { id: 'D-PRD-202', nameEn: 'Hand-Painted Coconut Craft Pair', category: 'handicrafts', price: 620, stockQuantity: 18, status: 'published' },
      ],
      orders: [
        { orderId: 'D-ORD-511', orderDate: daysAgo(6), itemSummary: 'Palm-Leaf Dasavatar Pattachitra', grossAmount: 1850, status: 'delivered', paymentStatus: 'paid', isDemoData: true },
        { orderId: 'D-ORD-512', orderDate: daysAgo(12), itemSummary: 'Hand-Painted Coconut Craft Pair', grossAmount: 1240, status: 'delivered', paymentStatus: 'paid', isDemoData: true },
      ],
      performance: {
        publishedProductsCount: 2,
        totalOrders: 2,
        deliveredOrders: 2,
        cancelledOrders: 0,
        grossMarketplaceSales: 3090,
        actualPaidSettlements: 3090,
        pendingSettlements: 0,
      },
      history: [
        { id: 'shg-h-21', type: 'verification', labelKey: 'adms_hist_app_approved_demo', timestamp: daysAgo(85), isDemoData: true },
        { id: 'shg-h-22', type: 'account', labelKey: 'adms_hist_acc_activated_demo', timestamp: daysAgo(84), isDemoData: true },
      ],
    },
    {
      shgId: 'SHG-OD-003',
      applicationId: 'UDY-DEMO-2026-101',
      shgName: 'Maa Mangala Women Self-Help Group',
      district: 'Puri',
      block: 'Pipili',
      villageTown: 'Pipili',
      fullAddress: 'Near Community Kitchen Hall, Ward 4, Pipili',
      pinCode: '752104',
      contactName: 'Pratima Devi',
      mobile: '9437012345',
      email: 'maamangala.demo@example.in',
      businessMobile: '9437012345',
      businessEmail: 'maamangala.demo@example.in',
      memberCount: 14,
      establishedYear: 2020,
      shgCategory: 'women-shg',
      categories: ['pitha', 'pickles'],
      descriptionEn:
        'Women collective preparing hygienic homemade Odia pithas and traditional sun-cured pickles.',
      verificationStatus: 'pending',
      accountStatus: SHG_ACCOUNT_STATUS.PENDING_ACTIVATION,
      registeredAt: daysAgo(2),
      profileImageUrl: '/images/shg-pratima-devi.jpg',
      products: [
        { id: 'D-PRD-301', nameEn: 'Sesame Arisa Pitha Pack', category: 'pitha', price: 280, stockQuantity: 20, status: 'draft' },
      ],
      orders: [],
      performance: {
        publishedProductsCount: 0,
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        grossMarketplaceSales: null,
        actualPaidSettlements: null,
        pendingSettlements: null,
      },
      history: [],
    },
    {
      shgId: 'SHG-OD-004',
      applicationId: 'UDY-DEMO-2026-103',
      shgName: 'Chilika Coastal Pickle Makers',
      district: 'Khordha',
      block: 'Balugaon',
      villageTown: 'Balugaon',
      fullAddress: 'Station Bazar Road, Near Panchayat Kendra, Balugaon',
      pinCode: '752030',
      contactName: 'Basanti Swain',
      mobile: '9861045678',
      email: '',
      businessMobile: '9861045678',
      businessEmail: '',
      memberCount: 11,
      establishedYear: 2021,
      shgCategory: 'producer-group',
      categories: ['pickles'],
      descriptionEn:
        'Coastal women SHG producing sun-dried Ambula and traditional mango pickles in glass jars.',
      verificationStatus: 'approved',
      accountStatus: SHG_ACCOUNT_STATUS.SUSPENDED,
      registeredAt: daysAgo(62),
      profileImageUrl: '/images/mango-pickle.jpg',
      products: [
        { id: 'D-PRD-401', nameEn: 'Homemade Raw Mango Kasundi', category: 'pickles', price: 320, stockQuantity: 0, status: 'published' },
        { id: 'D-PRD-402', nameEn: 'Sun-Cured Ambula Jar', category: 'pickles', price: 210, stockQuantity: 8, status: 'published' },
      ],
      orders: [
        { orderId: 'D-ORD-521', orderDate: daysAgo(20), itemSummary: 'Homemade Raw Mango Kasundi', grossAmount: 640, status: 'delivered', paymentStatus: 'pending', isDemoData: true },
        { orderId: 'D-ORD-522', orderDate: daysAgo(25), itemSummary: 'Sun-Cured Ambula Jar', grossAmount: 420, status: 'cancelled', paymentStatus: 'pending', isDemoData: true },
      ],
      performance: {
        publishedProductsCount: 2,
        totalOrders: 2,
        deliveredOrders: 1,
        cancelledOrders: 1,
        grossMarketplaceSales: 640,
        actualPaidSettlements: 0,
        pendingSettlements: 640,
      },
      history: [
        { id: 'shg-h-41', type: 'account', labelKey: 'adms_hist_acc_suspended_demo', timestamp: daysAgo(8), isDemoData: true },
      ],
    },
    {
      shgId: 'SHG-OD-005',
      applicationId: 'UDY-DEMO-2026-108',
      shgName: 'Ganjam Chhena & Sweets Collective',
      district: 'Ganjam',
      block: 'Chhatrapur',
      villageTown: 'Chhatrapur',
      fullAddress: 'Old Bus Stand Road, Chhatrapur',
      pinCode: '761020',
      contactName: 'Annapurna Sahu',
      mobile: '9861198765',
      email: 'ganjam.sweets@example.in',
      businessMobile: '9861198765',
      businessEmail: 'ganjam.sweets@example.in',
      memberCount: 12,
      establishedYear: 2020,
      shgCategory: 'producer-group',
      categories: ['sweets'],
      descriptionEn:
        'Women kitchen collective baking slow-caramelized Odisha Chhena Poda and dry Til Ladoo batches.',
      verificationStatus: 'approved',
      accountStatus: SHG_ACCOUNT_STATUS.ACTIVE,
      registeredAt: daysAgo(45),
      profileImageUrl: '/images/chhena-poda.jpg',
      products: [
        { id: 'D-PRD-501', nameEn: 'Caramelized Salted Chhena Poda 500g', category: 'sweets', price: 360, stockQuantity: 15, status: 'published' },
      ],
      orders: [
        { orderId: 'D-ORD-531', orderDate: daysAgo(5), itemSummary: 'Caramelized Salted Chhena Poda 500g', grossAmount: 720, status: 'delivered', paymentStatus: 'paid', isDemoData: true },
      ],
      performance: {
        publishedProductsCount: 1,
        totalOrders: 1,
        deliveredOrders: 1,
        cancelledOrders: 0,
        grossMarketplaceSales: 720,
        actualPaidSettlements: 720,
        pendingSettlements: 0,
      },
      history: [],
    },
    {
      shgId: 'SHG-OD-006',
      applicationId: 'UDY-DEMO-2026-107',
      shgName: 'Cuttack Silver & Spices SHG',
      district: 'Cuttack',
      block: 'Salepur',
      villageTown: 'Salepur',
      fullAddress: 'College Square Lane, Salepur',
      pinCode: '754202',
      contactName: 'Lopamudra Behera',
      mobile: '9437100234',
      email: 'lopamudra.ctc@example.in',
      businessMobile: '9437100234',
      businessEmail: 'lopamudra.ctc@example.in',
      memberCount: 15,
      establishedYear: 2019,
      shgCategory: 'women-shg',
      categories: ['badi'],
      descriptionEn:
        'Sun-cured hand-beaten Odia Phula Badi and crisp lentil papads crafted in hygienic batches.',
      verificationStatus: 'pending',
      accountStatus: SHG_ACCOUNT_STATUS.PENDING_ACTIVATION,
      registeredAt: daysAgo(18),
      profileImageUrl: '/images/odia-badi.jpg',
      products: [],
      orders: [],
      performance: {
        publishedProductsCount: 0,
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        grossMarketplaceSales: null,
        actualPaidSettlements: null,
        pendingSettlements: null,
      },
      history: [],
    },
    {
      shgId: 'SHG-OD-007',
      applicationId: 'UDY-DEMO-2026-106',
      shgName: 'Kalinga Forest Honey Guild',
      district: 'Koraput',
      block: 'Lamtaput',
      villageTown: 'Lamtaput',
      fullAddress: 'Weekly Haat Road, Plot 7, Lamtaput',
      pinCode: '764081',
      contactName: 'Damayanti Sabar',
      mobile: '9438811990',
      email: '',
      businessMobile: '9438811990',
      businessEmail: '',
      memberCount: 8,
      establishedYear: 2024,
      shgCategory: 'organic-collective',
      categories: ['organic'],
      descriptionEn:
        'Tribal women producers packaging sustainably harvested forest honey and heirloom rice.',
      verificationStatus: 'rejected',
      accountStatus: SHG_ACCOUNT_STATUS.INACTIVE,
      registeredAt: daysAgo(14),
      profileImageUrl: '',
      products: [],
      orders: [],
      performance: {
        publishedProductsCount: 0,
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        grossMarketplaceSales: null,
        actualPaidSettlements: null,
        pendingSettlements: null,
      },
      history: [],
    },
    {
      shgId: 'SHG-OD-008',
      applicationId: 'UDY-DEMO-2026-104',
      shgName: 'Balasore Millet Foods SHG',
      district: 'Balasore',
      block: 'Nilagiri',
      villageTown: 'Nilagiri',
      fullAddress: 'Main Panchayat Street, Nilagiri',
      pinCode: '756040',
      contactName: 'Sujata Panda',
      mobile: '9437511209',
      email: 'balasoremillet@example.in',
      businessMobile: '9437511209',
      businessEmail: 'balasoremillet@example.in',
      memberCount: 9,
      establishedYear: 2022,
      shgCategory: 'organic-collective',
      categories: ['organic'],
      descriptionEn:
        'Women nutrition collective processing millet flours and roasted ragi laddus.',
      verificationStatus: 'correction_requested',
      accountStatus: SHG_ACCOUNT_STATUS.PENDING_ACTIVATION,
      registeredAt: daysAgo(6),
      profileImageUrl: '/images/organic-products.jpg',
      products: [],
      orders: [],
      performance: {
        publishedProductsCount: 0,
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        grossMarketplaceSales: null,
        actualPaidSettlements: null,
        pendingSettlements: null,
      },
      history: [],
    },
    {
      shgId: 'SHG-OD-009',
      applicationId: 'UDY-DEMO-2026-110',
      shgName: 'Mayurbhanj Sabai Grass Collective',
      district: 'Mayurbhanj',
      block: 'Baripada',
      villageTown: 'Baripada',
      fullAddress: 'Sabai Craft Hall, Ward 11, Baripada',
      pinCode: '757001',
      contactName: 'Raimani Murmu',
      mobile: '9437345612',
      email: 'sabai.mayurbhanj@example.in',
      businessMobile: '9437345612',
      businessEmail: 'sabai.mayurbhanj@example.in',
      memberCount: 19,
      establishedYear: 2019,
      shgCategory: 'artisan-cluster',
      categories: ['handicrafts'],
      descriptionEn:
        'Artisan women braiding natural Sabai grass into eco-friendly woven baskets and mats.',
      verificationStatus: 'approved',
      accountStatus: SHG_ACCOUNT_STATUS.ACTIVE,
      registeredAt: daysAgo(70),
      profileImageUrl: '',
      products: [
        { id: 'D-PRD-901', nameEn: 'Hand-Braided Sabai Roti Basket', category: 'handicrafts', price: 490, stockQuantity: 22, status: 'published' },
      ],
      orders: [
        { orderId: 'D-ORD-541', orderDate: daysAgo(8), itemSummary: 'Hand-Braided Sabai Roti Basket', grossAmount: 980, status: 'shipped', paymentStatus: 'pending', isDemoData: true },
      ],
      performance: {
        publishedProductsCount: 1,
        totalOrders: 1,
        deliveredOrders: 0,
        cancelledOrders: 0,
        grossMarketplaceSales: 0,
        actualPaidSettlements: 0,
        pendingSettlements: 0,
      },
      history: [],
    },
  ]

  return shgs.map((item) => ({
    ...item,
    productCount: item.products.length,
    totalOrders: item.orders.length,
    dataSource: SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO,
    isDemoData: true,
  }))
}

/**
 * Projects SHGs stored in THIS browser only (`readResolvedSellerApplications`),
 * strictly associating ONLY products, orders, and settlements matching `app.applicationId`
 * and stripping private customer contact info from order summaries.
 */
function readCurrentBrowserPrototypeShgs() {
  const apps = readResolvedSellerApplications()
  const allProducts = readAllSellerProducts()

  return apps.map((app) => {
    const appId = app.applicationId
    const shgProducts = allProducts.filter((p) => p.applicationId === appId)
    const shgOrders = readOrdersForApplication(appId)
    const shgPayments = readSellerPaymentRecords(appId)
    const commissionConfig = readSellerCommissionConfig(appId)
    const earnings = summarizeSellerEarnings(shgOrders, shgPayments, commissionConfig)

    const deliveredOrders = shgOrders.filter(
      (o) => o.status === ORDER_STATUS.DELIVERED || o.status === 'completed'
    ).length
    const cancelledOrders = shgOrders.filter((o) => o.status === ORDER_STATUS.CANCELLED).length
    const publishedProducts = shgProducts.filter((p) => p.status === 'published').length

    const orderSummaries = shgOrders.map((order) => {
      const { status: paySt } = resolveOrderPaymentStatus(order, shgPayments)
      return {
        orderId: order.orderId || order.id,
        orderDate: order.orderDate,
        itemSummary: summarizeOrderItemNames(order.items),
        grossAmount: computeOrderItemsGross(order),
        status: order.status,
        paymentStatus: paySt || PAYMENT_STATUS.PENDING,
        isDemoData: Boolean(order.isDemoData),
      }
    })

    const rawImg = app.profileImage?.previewUrl || ''
    const safeImg = rawImg.startsWith('data:image/') || rawImg.startsWith('/images/') ? rawImg : ''

    return {
      shgId: appId,
      applicationId: appId,
      shgName: app.shgName || '—',
      district: app.district || 'Odisha',
      block: app.block || '',
      villageTown: app.villageTown || '',
      fullAddress: app.fullAddress || '',
      pinCode: app.pinCode || '',
      contactName: app.contactName || '—',
      mobile: app.mobile || '',
      email: app.email || '',
      businessMobile: app.businessMobile || app.mobile || '',
      businessEmail: app.businessEmail || app.email || '',
      memberCount: Number(app.memberCount) || 0,
      establishedYear: app.establishedYear || '',
      shgCategory: app.shgCategory || '',
      categories: Array.isArray(app.categories) ? app.categories : [],
      descriptionEn: app.descriptionEn || app.shortDescription || '',
      // Onboarding records in browser storage are unverified prototypes unless backend approves
      verificationStatus: 'pending',
      accountStatus: SHG_ACCOUNT_STATUS.PENDING_ACTIVATION,
      registeredAt: app.submittedAt || '',
      profileImageUrl: safeImg,
      products: shgProducts,
      orders: orderSummaries,
      productCount: shgProducts.length,
      totalOrders: shgOrders.length,
      performance: {
        publishedProductsCount: publishedProducts,
        totalOrders: shgOrders.length,
        deliveredOrders,
        cancelledOrders,
        grossMarketplaceSales:
          deliveredOrders > 0 ? earnings.grossSalesRevenue : shgOrders.length > 0 ? 0 : null,
        actualPaidSettlements:
          shgPayments.length > 0 || deliveredOrders > 0 ? earnings.completedPayments : null,
        pendingSettlements:
          shgPayments.length > 0 || deliveredOrders > 0 ? earnings.pendingPayments : null,
      },
      history: [],
      dataSource: SHG_DATA_SOURCE.LOCAL_PROTOTYPE,
      isDemoData: false,
    }
  })
}

function summarizeShgDirectory(list) {
  return {
    total: list.length,
    approved: list.filter((s) => s.verificationStatus === 'approved').length,
    pendingVerification: list.filter(
      (s) =>
        s.verificationStatus === 'pending' ||
        s.verificationStatus === 'under_review' ||
        s.verificationStatus === 'correction_requested'
    ).length,
    rejected: list.filter((s) => s.verificationStatus === 'rejected').length,
    suspended: list.filter((s) => s.accountStatus === SHG_ACCOUNT_STATUS.SUSPENDED).length,
    active: list.filter((s) => s.accountStatus === SHG_ACCOUNT_STATUS.ACTIVE).length,
  }
}

function computeDistrictDistribution(list) {
  const counts = Object.fromEntries(
    ODISHA_30_DISTRICTS.map((d) => [d, { district: d, total: 0, approved: 0, pending: 0 }])
  )
  list.forEach((shg) => {
    const dist = shg.district || 'Khordha'
    if (!counts[dist]) {
      counts[dist] = { district: dist, total: 0, approved: 0, pending: 0 }
    }
    counts[dist].total += 1
    if (shg.verificationStatus === 'approved') {
      counts[dist].approved += 1
    } else if (
      shg.verificationStatus === 'pending' ||
      shg.verificationStatus === 'under_review' ||
      shg.verificationStatus === 'correction_requested'
    ) {
      counts[dist].pending += 1
    }
  })
  return Object.values(counts)
}

/**
 * Fetches SHG directory cleanly isolated by dataSource. Live Backend remains default.
 */
export function fetchAdminShgsDirectory({
  dataSource = SHG_DATA_SOURCE.LIVE_BACKEND,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === SHG_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const shgs = readCurrentBrowserPrototypeShgs()
    return {
      dataSource: SHG_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutateAccount: false,
      shgs,
      summary: summarizeShgDirectory(shgs),
      districtStats: computeDistrictDistribution(shgs),
    }
  }

  if (dataSource === SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const shgs = buildIllustrativeDemoShgsDataset(referenceMs)
    return {
      dataSource: SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutateAccount: true,
      shgs,
      summary: summarizeShgDirectory(shgs),
      districtStats: computeDistrictDistribution(shgs),
    }
  }

  return {
    dataSource: SHG_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutateAccount: false,
    shgs: [],
    summary: {
      total: null,
      approved: null,
      pendingVerification: null,
      rejected: null,
      suspended: null,
      active: null,
    },
    districtStats: [],
  }
}

export function fetchAdminShgProfileById(shgId, sourceHint = SHG_DATA_SOURCE.LIVE_BACKEND) {
  if (!shgId) return { status: 'not_found', shg: null, canMutateAccount: false }

  if (sourceHint === SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const found = buildIllustrativeDemoShgsDataset().find(
      (s) => s.shgId === shgId || s.applicationId === shgId
    )
    return found
      ? { status: 'ok', shg: found, canMutateAccount: true, dataSource: SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO }
      : { status: 'not_found', shg: null, canMutateAccount: false, dataSource: SHG_DATA_SOURCE.ILLUSTRATIVE_DEMO }
  }

  if (sourceHint === SHG_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const found = readCurrentBrowserPrototypeShgs().find(
      (s) => s.shgId === shgId || s.applicationId === shgId
    )
    return found
      ? { status: 'ok', shg: found, canMutateAccount: false, dataSource: SHG_DATA_SOURCE.LOCAL_PROTOTYPE }
      : { status: 'not_found', shg: null, canMutateAccount: false, dataSource: SHG_DATA_SOURCE.LOCAL_PROTOTYPE }
  }

  return {
    status: 'unavailable',
    shg: null,
    canMutateAccount: false,
    dataSource: SHG_DATA_SOURCE.LIVE_BACKEND,
  }
}

/**
 * Future Supabase server-authorized SHG account governance entrypoint.
 * Always fails closed until centralized database & RPC are configured.
 */
export async function submitServerShgAccountStatusChange({ shgId, action, reason, notes }) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase backend and server super_admin RPC are not configured.',
    }
  }
  const { data, error } = await supabase.rpc('update_shg_account_status', {
    p_shg_id: shgId,
    p_action: action,
    p_reason: reason || null,
    p_notes: notes || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Unauthorized account action.' }
  }
  return { ok: true, data }
}

export function resolveShgDisplayMeta(shg, language = 'en') {
  if (!shg) return {}
  return {
    shgTypeLabel: resolveShgTypeLabel(shg.shgCategory, language),
    categoryLabels: (shg.categories || []).map((c) => resolveCategoryLabel(c, language)),
  }
}

export function resolveProductCategoryText(categoryValue, language = 'en') {
  return resolveCategoryLabel(categoryValue, language)
}
