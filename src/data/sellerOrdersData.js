import { ODISHA_LOCATION_COORDS } from './odishaGeoData'
import { SELLER_ORDERS_STORAGE_KEY } from './sellerDashboardData'
import { getCategoryFallbackImage, readAllSellerProducts } from './sellerProductsData'

export const ORDER_STATUS = {
  NEW: 'new',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
}

export const ORDER_STATUS_LIST = [
  ORDER_STATUS.NEW,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
]

export const VALID_ORDER_TRANSITIONS = {
  [ORDER_STATUS.NEW]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
}

/**
 * Checks whether transitioning an order from `currentStatus` to `nextStatus` is allowed.
 */
export function isValidOrderTransition(currentStatus, nextStatus, order = null) {
  if (
    nextStatus === ORDER_STATUS.DELIVERED &&
    (order?.shipping?.shipmentStatus === 'delivery_failed' ||
      order?.shipping?.shipmentStatus === 'returned_to_seller')
  ) {
    return false
  }
  const allowed = VALID_ORDER_TRANSITIONS[currentStatus] || []
  return allowed.includes(nextStatus)
}

/**
 * Reads all raw order records across all SHG sellers (internal storage helper).
 */
export function readAllRawSellerOrders() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_ORDERS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Persists full seller orders list to localStorage.
 */
export function writeAllSellerOrders(orders) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SELLER_ORDERS_STORAGE_KEY, JSON.stringify(orders))
    window.dispatchEvent(new CustomEvent('udyamini-seller-orders-changed'))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Strictly reads orders owned by the specified SHG `applicationId`.
 * Never leaks another SHG's orders or global sample orders.
 */
export function readOrdersForApplication(applicationId) {
  if (!applicationId) return []
  return readAllRawSellerOrders().filter((order) => order.applicationId === applicationId)
}

/**
 * Finds a single order strictly owned by `applicationId`.
 */
export function findSellerOrderById(orderId, applicationId) {
  if (!orderId || !applicationId) return null
  return (
    readOrdersForApplication(applicationId).find(
      (order) => order.orderId === orderId || order.id === orderId
    ) || null
  )
}

/**
 * Enriches an order's line items with live metadata (image, bilingual name) from
 * `udyamini_seller_products` if a matching seller-owned product exists.
 * Never mutates inventory automatically.
 */
export function enrichOrderItemsWithSellerCatalog(items, applicationId) {
  if (!Array.isArray(items)) return []
  const sellerCatalog = readAllSellerProducts().filter(
    (p) => !applicationId || p.applicationId === applicationId
  )

  return items.map((item) => {
    const matched = item.sellerProductId
      ? sellerCatalog.find((p) => p.id === item.sellerProductId)
      : null

    const fallbackImage = getCategoryFallbackImage(matched?.category || item.category || 'other')
    const catalogImg = matched?.images?.[0]?.previewUrl
    return {
      ...item,
      nameEn: matched?.nameEn || item.nameEn || item.name || '',
      nameOr: matched?.nameOr || item.nameOr || '',
      image: catalogImg || item.image || fallbackImage,
      fallbackImage,
      linkedSellerProduct: Boolean(matched),
    }
  })
}

/**
 * Validates and persists a status transition strictly for the owning SHG application.
 * Records timestamp and preserves complete status history.
 */
export function transitionSellerOrderStatus({ orderId, applicationId, nextStatus, note = '' }) {
  if (!orderId || !applicationId) {
    return { ok: false, errorKey: 'so_err_not_found' }
  }

  const allOrders = readAllRawSellerOrders()
  const idx = allOrders.findIndex(
    (order) => (order.orderId === orderId || order.id === orderId) && order.applicationId === applicationId
  )

  if (idx === -1) {
    return { ok: false, errorKey: 'so_err_not_found' }
  }

  const target = allOrders[idx]
  if (!isValidOrderTransition(target.status, nextStatus, target)) {
    return { ok: false, errorKey: 'so_err_invalid_transition' }
  }

  const nowIso = new Date().toISOString()
  const prevHistory = Array.isArray(target.statusHistory) ? target.statusHistory : []
  const prevShipping = target.shipping && typeof target.shipping === 'object' ? target.shipping : {}
  const prevShipHistory = Array.isArray(prevShipping.shipmentHistory)
    ? prevShipping.shipmentHistory
    : []

  let nextShipmentStatus = prevShipping.shipmentStatus
  let nextShipHistory = prevShipHistory
  const extraShippingTimestamps = {}

  if (nextStatus === ORDER_STATUS.PROCESSING) {
    if (!nextShipmentStatus || nextShipmentStatus === 'new_order') {
      nextShipmentStatus = 'ready_to_pack'
      nextShipHistory = [
        ...prevShipHistory,
        { status: 'ready_to_pack', updatedAt: nowIso, note: note || '' },
      ]
    }
  } else if (nextStatus === ORDER_STATUS.SHIPPED) {
    if (!nextShipmentStatus || ['new_order', 'ready_to_pack', 'packed'].includes(nextShipmentStatus)) {
      nextShipmentStatus = 'dispatched'
      extraShippingTimestamps.dispatchedAt = prevShipping.dispatchedAt || nowIso
      nextShipHistory = [
        ...prevShipHistory,
        { status: 'dispatched', updatedAt: nowIso, note: note || '' },
      ]
    }
  } else if (nextStatus === ORDER_STATUS.DELIVERED) {
    nextShipmentStatus = 'delivered'
    extraShippingTimestamps.deliveredAt = prevShipping.deliveredAt || nowIso
    if (prevShipping.shipmentStatus !== 'delivered') {
      nextShipHistory = [
        ...prevShipHistory,
        { status: 'delivered', updatedAt: nowIso, note: note || '' },
      ]
    }
  } else if (nextStatus === ORDER_STATUS.CANCELLED) {
    nextShipmentStatus = 'cancelled'
  }

  const updatedOrder = {
    ...target,
    status: nextStatus,
    updatedAt: nowIso,
    shipping: {
      ...prevShipping,
      ...(nextShipmentStatus ? { shipmentStatus: nextShipmentStatus } : {}),
      ...extraShippingTimestamps,
      shipmentHistory: nextShipHistory,
    },
    statusHistory: [
      ...prevHistory,
      {
        status: nextStatus,
        updatedAt: nowIso,
        note: note || '',
      },
    ],
  }

  const updatedAll = [...allOrders]
  updatedAll[idx] = updatedOrder
  writeAllSellerOrders(updatedAll)
  return { ok: true, order: updatedOrder }
}

/**
 * Summarizes order counts cleanly into dashboard/overview buckets.
 * Distinguishes Delivered as the completed order state while also honoring legacy 'completed'.
 */
export function summarizeSellerOrders(orders) {
  const list = Array.isArray(orders) ? orders : []
  const newCount = list.filter((o) => o.status === ORDER_STATUS.NEW).length
  const processingCount = list.filter((o) => o.status === ORDER_STATUS.PROCESSING).length
  const shippedCount = list.filter((o) => o.status === ORDER_STATUS.SHIPPED).length
  const deliveredCount = list.filter(
    (o) => o.status === ORDER_STATUS.DELIVERED || o.status === 'completed'
  ).length
  const cancelledCount = list.filter((o) => o.status === ORDER_STATUS.CANCELLED).length

  return {
    total: list.length,
    newCount,
    processingCount,
    shippedCount,
    deliveredCount,
    cancelledCount,
  }
}

/**
 * Helper building a strictly labelled SIMULATED DEMO location & checkpoint bundle.
 * Uses town/district-level Odisha coordinates only — never real GPS telemetry.
 */
function buildDemoSimulatedTracking(originKey, destKey, checkpointsList = [], currentIndex = 0, lastAtIso, demoEstimate = null) {
  const originLoc = ODISHA_LOCATION_COORDS[originKey]
  const destLoc = ODISHA_LOCATION_COORDS[destKey]
  const safeIdx = Math.max(0, Math.min(currentIndex, Math.max(0, checkpointsList.length - 1)))
  const currentCp = checkpointsList[safeIdx] || {
    label: originLoc.name,
    labelOr: originLoc.nameOr,
    lat: originLoc.lat,
    lng: originLoc.lng,
    timestamp: lastAtIso,
  }
  return {
    isSimulatedDemo: true,
    origin: {
      label: `${originLoc.name}, ${originLoc.district}`,
      labelOr: `${originLoc.nameOr}, ${originLoc.district}`,
      lat: originLoc.lat,
      lng: originLoc.lng,
    },
    destination: {
      label: `${destLoc.name}, ${destLoc.district}`,
      labelOr: `${destLoc.nameOr}, ${destLoc.district}`,
      lat: destLoc.lat,
      lng: destLoc.lng,
    },
    currentLocation: {
      label: currentCp.label,
      labelOr: currentCp.labelOr || currentCp.label,
      lat: currentCp.lat,
      lng: currentCp.lng,
    },
    checkpoints: checkpointsList,
    currentCheckpointIndex: safeIdx,
    lastUpdatedAt: lastAtIso,
    demoEstimatedWindow: demoEstimate,
  }
}

/**
 * Generates 12 explicitly labelled Odisha-based DEMO DATA order & shipment records
 * scoped strictly to `applicationId`. Never overwrites genuine orders and never duplicates
 * demo records on repeated calls.
 */
export function seedDemoSellerOrdersForApplication(applicationId) {
  if (!applicationId) return []
  const existingForApp = readOrdersForApplication(applicationId)
  if (existingForApp.some((order) => order.isDemoData)) return existingForApp

  const ownProducts = readAllSellerProducts().filter((p) => p.applicationId === applicationId)
  const firstProduct = ownProducts[0] || null
  const suffix = applicationId.slice(-4).toUpperCase()

  const itemArisa = firstProduct
    ? {
        sellerProductId: firstProduct.id,
        category: firstProduct.category,
        nameEn: firstProduct.nameEn,
        nameOr: firstProduct.nameOr || '',
        quantity: 2,
        unitPrice: Number(firstProduct.price) || 280,
        subtotal: (Number(firstProduct.price) || 280) * 2,
        image: firstProduct.images?.[0]?.previewUrl || getCategoryFallbackImage(firstProduct.category),
      }
    : {
        category: 'pitha',
        nameEn: 'Traditional Sesame Arisa Pitha (Demo Item)',
        nameOr: 'ପାରମ୍ପରିକ ରାଶି ଆରିସା ପିଠା',
        quantity: 2,
        unitPrice: 280,
        subtotal: 560,
        image: '/images/arisa-pitha.jpg',
      }

  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  const hrMs = 60 * 60 * 1000
  const isoAgo = (ms) => new Date(now - ms).toISOString()

  const demoRecords = [
    // 1. New Order — Puri -> Bhubaneswar
    {
      id: `ORD-DEMO-${suffix}-01`,
      orderId: `UDY-DEMO-${suffix}-8504`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(1 * dayMs),
      updatedAt: isoAgo(1 * dayMs),
      status: ORDER_STATUS.NEW,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Ananya Das (Demo)',
        contactNumber: '+91 98610 00142',
        address: 'Plot 42, Saheed Nagar, Bhubaneswar',
        district: 'Khordha',
        pinCode: '751007',
      },
      items: [itemArisa],
      subtotal: itemArisa.subtotal,
      deliveryCharge: 40,
      discount: 0,
      totalAmount: itemArisa.subtotal + 40,
      shipping: {
        shipmentStatus: 'new_order',
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'puri',
          'bhubaneswar',
          [
            {
              label: 'Awaiting prep at Puri SHG Workshop (Demo)',
              labelOr: 'ପୁରୀ SHG କେନ୍ଦ୍ରରେ ପ୍ରସ୍ତୁତି ଅପେକ୍ଷାରେ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.puri.lat,
              lng: ODISHA_LOCATION_COORDS.puri.lng,
              timestamp: isoAgo(1 * dayMs),
            },
          ],
          0,
          isoAgo(1 * dayMs),
          '2–3 days after dispatch (Demo Estimate)'
        ),
        shipmentHistory: [],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(1 * dayMs), note: 'Demo order created for UI preview.' },
      ],
    },
    // 2. Ready to Pack — Pipili -> Cuttack
    {
      id: `ORD-DEMO-${suffix}-02`,
      orderId: `UDY-DEMO-${suffix}-8492`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(3 * dayMs),
      updatedAt: isoAgo(2 * dayMs),
      status: ORDER_STATUS.PROCESSING,
      paymentMethod: 'cod',
      paymentStatus: 'Cash on Delivery (Demo Preview)',
      customer: {
        name: 'Subhashree Mohanty (Demo)',
        address: 'Sector 6, CDA Colony, Cuttack',
        district: 'Cuttack',
        pinCode: '753014',
      },
      items: [
        {
          category: 'pickles',
          nameEn: 'Sun-Cured Ambula & Mango Pickle (Demo Item)',
          nameOr: 'ଆମ୍ବୁଲ ଓ ଆମ୍ବ ଆଚାର',
          quantity: 1,
          unitPrice: 240,
          subtotal: 240,
          image: '/images/mango-pickle.jpg',
        },
      ],
      subtotal: 240,
      deliveryCharge: 35,
      discount: 20,
      totalAmount: 255,
      shipping: {
        shipmentStatus: 'ready_to_pack',
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'pipili',
          'cuttack',
          [
            {
              label: 'Prepared at Pipili SHG Hub (Demo)',
              labelOr: 'ପିପିଲି SHG କେନ୍ଦ୍ରରେ ପ୍ରସ୍ତୁତ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.pipili.lat,
              lng: ODISHA_LOCATION_COORDS.pipili.lng,
              timestamp: isoAgo(2 * dayMs),
            },
          ],
          0,
          isoAgo(2 * dayMs),
          '2 days after dispatch (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'ready_to_pack', updatedAt: isoAgo(2 * dayMs), note: 'Marked Ready to Pack (Demo).' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(3 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(2 * dayMs), note: 'Marked Processing by SHG.' },
      ],
    },
    // 3. Ready to Pack — Puri -> Nayagarh (Manda Pitha)
    {
      id: `ORD-DEMO-${suffix}-05`,
      orderId: `UDY-DEMO-${suffix}-8488`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(2 * dayMs),
      updatedAt: isoAgo(18 * hrMs),
      status: ORDER_STATUS.PROCESSING,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Sujata Pradhan (Demo)',
        contactNumber: '+91 94371 22018',
        address: 'College Road, Near Bus Stand, Nayagarh',
        district: 'Nayagarh',
        pinCode: '752069',
      },
      items: [
        {
          category: 'pitha',
          nameEn: 'Steamed Coconut Manda Pitha Box (Demo Item)',
          nameOr: 'ନଡ଼ିଆ ମଣ୍ଡା ପିଠା',
          quantity: 2,
          unitPrice: 220,
          subtotal: 440,
          image: '/images/manda-pitha.jpg',
        },
      ],
      subtotal: 440,
      deliveryCharge: 40,
      discount: 0,
      totalAmount: 480,
      shipping: {
        shipmentStatus: 'ready_to_pack',
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'puri',
          'nayagarh',
          [
            {
              label: 'Fresh batch queued at Puri Hub (Demo)',
              labelOr: 'ପୁରୀ କେନ୍ଦ୍ରରେ ପ୍ୟାକିଂ ଅପେକ୍ଷାରେ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.puri.lat,
              lng: ODISHA_LOCATION_COORDS.puri.lng,
              timestamp: isoAgo(18 * hrMs),
            },
          ],
          0,
          isoAgo(18 * hrMs),
          '2 days after dispatch (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'ready_to_pack', updatedAt: isoAgo(18 * hrMs), note: 'Fresh Manda Pitha batch ready to pack.' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(2 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(18 * hrMs), note: 'Ready to Pack in SHG kitchen.' },
      ],
    },
    // 4. Packed — Kendrapara -> Balasore (Kakara Pitha)
    {
      id: `ORD-DEMO-${suffix}-06`,
      orderId: `UDY-DEMO-${suffix}-8512`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(2 * dayMs),
      updatedAt: isoAgo(12 * hrMs),
      status: ORDER_STATUS.PROCESSING,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Tapaswini Swain (Demo)',
        address: 'FM College Road, Sahadevkhunta, Balasore',
        district: 'Balasore',
        pinCode: '756001',
      },
      items: [
        {
          category: 'pitha',
          nameEn: 'Crisp Suji Kakara Pitha Tin (Demo Item)',
          nameOr: 'ସୁଜି କାକରା ପିଠା',
          quantity: 2,
          unitPrice: 210,
          subtotal: 420,
          image: '/images/kakara-pitha.jpg',
        },
      ],
      subtotal: 420,
      deliveryCharge: 45,
      discount: 0,
      totalAmount: 465,
      shipping: {
        shipmentStatus: 'packed',
        packedAt: isoAgo(12 * hrMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'kendrapara',
          'balasore',
          [
            {
              label: 'Packed & sealed at Kendrapara SHG Hub (Demo)',
              labelOr: 'କେନ୍ଦ୍ରାପଡ଼ା SHG କେନ୍ଦ୍ରରେ ପ୍ୟାକ୍ ହୋଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.kendrapara.lat,
              lng: ODISHA_LOCATION_COORDS.kendrapara.lng,
              timestamp: isoAgo(12 * hrMs),
            },
          ],
          0,
          isoAgo(12 * hrMs),
          '3 days after dispatch (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'ready_to_pack', updatedAt: isoAgo(36 * hrMs), note: 'Batch queued for packing.' },
          { status: 'packed', updatedAt: isoAgo(12 * hrMs), note: 'Moisture-sealed kraft box packed.' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(2 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(36 * hrMs), note: 'Packed cleanly awaiting courier handover.' },
      ],
    },
    // 5. Dispatched — Bhubaneswar -> Rourkela (Phula Badi)
    {
      id: `ORD-DEMO-${suffix}-03`,
      orderId: `UDY-DEMO-${suffix}-8478`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(6 * dayMs),
      updatedAt: isoAgo(4 * dayMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'card',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Bikram Jena (Demo)',
        contactNumber: '+91 94370 11223',
        address: '21/A Civil Township, Rourkela',
        district: 'Sundargarh',
        pinCode: '769004',
      },
      items: [
        {
          category: 'badi',
          nameEn: 'Sundried Phula Badi Pack (Demo Item)',
          nameOr: 'ଫୁଲ ବଡ଼ି',
          quantity: 3,
          unitPrice: 150,
          subtotal: 450,
          image: '/images/odia-badi.jpg',
        },
      ],
      subtotal: 450,
      deliveryCharge: 0,
      discount: 0,
      totalAmount: 450,
      shipping: {
        shipmentStatus: 'dispatched',
        dispatchDate: isoAgo(4 * dayMs).slice(0, 10),
        dispatchedAt: isoAgo(4 * dayMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'bhubaneswar',
          'rourkela',
          [
            {
              label: 'Dispatched from Bhubaneswar Dispatch Hub (Demo)',
              labelOr: 'ଭୁବନେଶ୍ୱର କେନ୍ଦ୍ରରୁ ପ୍ରେରିତ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bhubaneswar.lat,
              lng: ODISHA_LOCATION_COORDS.bhubaneswar.lng,
              timestamp: isoAgo(4 * dayMs),
            },
            {
              label: 'Crossed Dhenkanal / Angul Corridor (Demo)',
              labelOr: 'ଢେଙ୍କାନାଳ / ଅନୁଗୁଳ ପଥରେ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.angul.lat,
              lng: ODISHA_LOCATION_COORDS.angul.lng,
              timestamp: null,
            },
            {
              label: 'Reached Rourkela Destination Hub (Demo)',
              labelOr: 'ରାଉରକେଲା ହବ୍‌ରେ ପହଞ୍ଚିଲା (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.rourkela.lat,
              lng: ODISHA_LOCATION_COORDS.rourkela.lng,
              timestamp: null,
            },
          ],
          0,
          isoAgo(4 * dayMs),
          '3–4 days (Demo Estimate)'
        ),
        shipmentHistory: [],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(6 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(5 * dayMs), note: 'Packing completed by SHG.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(4 * dayMs), note: 'Handed over in prototype simulation (no external courier API).' },
      ],
    },
    // 6. In Transit — Puri -> Cuttack (via Bhubaneswar & Cuttack Ring Hub)
    {
      id: `ORD-DEMO-${suffix}-07`,
      orderId: `UDY-DEMO-${suffix}-8510`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(3 * dayMs),
      updatedAt: isoAgo(6 * hrMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Pravat Ranjan Mishra (Demo)',
        contactNumber: '+91 99372 44109',
        address: 'Link Road, Madhupatna, Cuttack',
        district: 'Cuttack',
        pinCode: '753010',
      },
      items: [
        {
          category: 'handicrafts',
          nameEn: 'Handpainted Pattachitra Palm-Leaf Scroll (Demo Item)',
          nameOr: 'ପଟ୍ଟଚିତ୍ର ତାଳପତ୍ର କଳା',
          quantity: 1,
          unitPrice: 1250,
          subtotal: 1250,
          image: '/images/pattachitra-art.jpg',
        },
      ],
      subtotal: 1250,
      deliveryCharge: 0,
      discount: 0,
      totalAmount: 1250,
      shipping: {
        shipmentStatus: 'in_transit',
        dispatchDate: isoAgo(1 * dayMs).slice(0, 10),
        dispatchedAt: isoAgo(1 * dayMs),
        inTransitAt: isoAgo(6 * hrMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'puri',
          'cuttack',
          [
            {
              label: 'Picked up from Puri Artisan Hub (Demo)',
              labelOr: 'ପୁରୀ କାରିଗର କେନ୍ଦ୍ରରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.puri.lat,
              lng: ODISHA_LOCATION_COORDS.puri.lng,
              timestamp: isoAgo(1 * dayMs),
            },
            {
              label: 'Reached transit hub near Bhubaneswar (Demo)',
              labelOr: 'ଭୁବନେଶ୍ୱର ନିକଟ ଟ୍ରାନ୍‌ଜିଟ୍ ହବ୍‌ରେ ପହଞ୍ଚିଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bhubaneswar.lat,
              lng: ODISHA_LOCATION_COORDS.bhubaneswar.lng,
              timestamp: isoAgo(6 * hrMs),
            },
            {
              label: 'Moving towards Cuttack Ring Road Hub (Demo)',
              labelOr: 'କଟକ ରିଙ୍ଗ ରୋଡ୍ ହବ୍ ଅଭିମୁଖେ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.cuttack_ring.lat,
              lng: ODISHA_LOCATION_COORDS.cuttack_ring.lng,
              timestamp: null,
            },
            {
              label: 'Reached Cuttack Destination Hub (Demo)',
              labelOr: 'କଟକ ଗନ୍ତବ୍ୟ ହବ୍‌ରେ ପହଞ୍ଚିଲା (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.cuttack.lat,
              lng: ODISHA_LOCATION_COORDS.cuttack.lng,
              timestamp: null,
            },
          ],
          1,
          isoAgo(6 * hrMs),
          'Today / Tomorrow (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'packed', updatedAt: isoAgo(30 * hrMs), note: 'Wrapped in protective craft tube (Demo).' },
          { status: 'dispatched', updatedAt: isoAgo(24 * hrMs), note: 'Dispatched from Puri Hub (Demo).' },
          { status: 'in_transit', updatedAt: isoAgo(6 * hrMs), note: 'Simulated transit checkpoint near Bhubaneswar.' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(3 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(30 * hrMs), note: 'Packed at Raghurajpur/Puri hub.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(24 * hrMs), note: 'Dispatched towards Cuttack.' },
      ],
    },
    // 7. In Transit — Sambalpur -> Rourkela (Sambalpuri Handloom Saree)
    {
      id: `ORD-DEMO-${suffix}-08`,
      orderId: `UDY-DEMO-${suffix}-8508`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(4 * dayMs),
      updatedAt: isoAgo(9 * hrMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Rasmita Patel (Demo)',
        contactNumber: '+91 94378 55920',
        address: 'Sector 19, Ambagan, Rourkela',
        district: 'Sundargarh',
        pinCode: '769005',
      },
      items: [
        {
          category: 'handloom',
          nameEn: 'Handwoven Sambalpuri Ikat Cotton Saree (Demo Item)',
          nameOr: 'ସମ୍ବଲପୁରୀ ଇକତ ସୂତା ଶାଢ଼ୀ',
          quantity: 1,
          unitPrice: 2450,
          subtotal: 2450,
          image: '/images/sambalpuri-saree.jpg',
        },
      ],
      subtotal: 2450,
      deliveryCharge: 0,
      discount: 150,
      totalAmount: 2300,
      shipping: {
        shipmentStatus: 'in_transit',
        dispatchDate: isoAgo(2 * dayMs).slice(0, 10),
        dispatchedAt: isoAgo(2 * dayMs),
        inTransitAt: isoAgo(9 * hrMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'sambalpur',
          'rourkela',
          [
            {
              label: 'Picked up from Sambalpur Weaver Collective (Demo)',
              labelOr: 'ସମ୍ବଲପୁର ବୁଣାକାର ଗୋଷ୍ଠୀରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.sambalpur.lat,
              lng: ODISHA_LOCATION_COORDS.sambalpur.lng,
              timestamp: isoAgo(2 * dayMs),
            },
            {
              label: 'Transit check near Jharsuguda Bypass (Demo)',
              labelOr: 'ଝାରସୁଗୁଡ଼ା ବାଇପାସ୍ ନିକଟରେ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.jharsuguda.lat,
              lng: ODISHA_LOCATION_COORDS.jharsuguda.lng,
              timestamp: isoAgo(9 * hrMs),
            },
            {
              label: 'Moving along Sundargarh Corridor (Demo)',
              labelOr: 'ସୁନ୍ଦରଗଡ଼ ପଥରେ ଅଗ୍ରସର (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.sundargarh.lat,
              lng: ODISHA_LOCATION_COORDS.sundargarh.lng,
              timestamp: null,
            },
            {
              label: 'Reached Rourkela Destination Hub (Demo)',
              labelOr: 'ରାଉରକେଲା ହବ୍‌ରେ ପହଞ୍ଚିଲା (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.rourkela.lat,
              lng: ODISHA_LOCATION_COORDS.rourkela.lng,
              timestamp: null,
            },
          ],
          1,
          isoAgo(9 * hrMs),
          '1–2 days (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'packed', updatedAt: isoAgo(52 * hrMs), note: 'Packed in breathable cotton wrap (Demo).' },
          { status: 'dispatched', updatedAt: isoAgo(48 * hrMs), note: 'Dispatched from Sambalpur.' },
          { status: 'in_transit', updatedAt: isoAgo(9 * hrMs), note: 'Simulated transit checkpoint at Jharsuguda.' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(4 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(52 * hrMs), note: 'Handloom parcel packed.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(48 * hrMs), note: 'Dispatched towards Rourkela.' },
      ],
    },
    // 8. In Transit — Koraput -> Berhampur (Handcrafted Bamboo & Organic Forest Honey)
    {
      id: `ORD-DEMO-${suffix}-09`,
      orderId: `UDY-DEMO-${suffix}-8502`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(5 * dayMs),
      updatedAt: isoAgo(14 * hrMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'cod',
      paymentStatus: 'Cash on Delivery (Demo Preview)',
      customer: {
        name: 'Laxmipriya Sahu (Demo)',
        contactNumber: '+91 94375 30881',
        address: 'Gandhi Nagar 2nd Lane, Berhampur',
        district: 'Ganjam',
        pinCode: '760001',
      },
      items: [
        {
          category: 'handicrafts',
          nameEn: 'Koraput Handcrafted Bamboo Basket & Forest Honey Set (Demo Item)',
          nameOr: 'କୋରାପୁଟ ବାଉଁଶ ଟୋକେଇ ଓ ଜଙ୍ଗଲ ମହୁ',
          quantity: 1,
          unitPrice: 680,
          subtotal: 680,
          image: '/images/organic-products.jpg',
        },
      ],
      subtotal: 680,
      deliveryCharge: 50,
      discount: 0,
      totalAmount: 730,
      shipping: {
        shipmentStatus: 'in_transit',
        dispatchDate: isoAgo(2 * dayMs).slice(0, 10),
        dispatchedAt: isoAgo(2 * dayMs),
        inTransitAt: isoAgo(14 * hrMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'koraput',
          'berhampur',
          [
            {
              label: 'Picked up from Koraput SHG Center (Demo)',
              labelOr: 'କୋରାପୁଟ SHG କେନ୍ଦ୍ରରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.koraput.lat,
              lng: ODISHA_LOCATION_COORDS.koraput.lng,
              timestamp: isoAgo(2 * dayMs),
            },
            {
              label: 'Reached Rayagada Transit Point (Demo)',
              labelOr: 'ରାୟଗଡ଼ା ଟ୍ରାନ୍‌ଜିଟ୍ କେନ୍ଦ୍ରରେ ପହଞ୍ଚିଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.rayagada.lat,
              lng: ODISHA_LOCATION_COORDS.rayagada.lng,
              timestamp: isoAgo(14 * hrMs),
            },
            {
              label: 'Moving via Paralakhemundi Route (Demo)',
              labelOr: 'ପାରଳାଖେମୁଣ୍ଡି ପଥରେ ଅଗ୍ରସର (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.paralakhemundi.lat,
              lng: ODISHA_LOCATION_COORDS.paralakhemundi.lng,
              timestamp: null,
            },
            {
              label: 'Reached Berhampur Destination Hub (Demo)',
              labelOr: 'ବ୍ରହ୍ମପୁର ଗନ୍ତବ୍ୟ ହବ୍‌ରେ ପହଞ୍ଚିଲା (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.berhampur.lat,
              lng: ODISHA_LOCATION_COORDS.berhampur.lng,
              timestamp: null,
            },
          ],
          1,
          isoAgo(14 * hrMs),
          '2 days (Demo Estimate)'
        ),
        shipmentHistory: [
          { status: 'packed', updatedAt: isoAgo(58 * hrMs), note: 'Cushioned bamboo parcel sealed.' },
          { status: 'dispatched', updatedAt: isoAgo(48 * hrMs), note: 'Dispatched from Koraput.' },
          { status: 'in_transit', updatedAt: isoAgo(14 * hrMs), note: 'Simulated transit checkpoint at Rayagada.' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(5 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(58 * hrMs), note: 'Packed by Koraput artisans.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(48 * hrMs), note: 'Dispatched towards Berhampur.' },
      ],
    },
    // 9. Delivered — Kandhamal -> Puri (Organic Turmeric)
    {
      id: `ORD-DEMO-${suffix}-04`,
      orderId: `UDY-DEMO-${suffix}-8451`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(10 * dayMs),
      updatedAt: isoAgo(8 * dayMs),
      status: ORDER_STATUS.DELIVERED,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Pravati Sahoo (Demo)',
        address: 'Grand Road, Near Gundicha Temple, Puri',
        district: 'Puri',
        pinCode: '752002',
      },
      items: [
        {
          category: 'organic',
          nameEn: 'Kandhamal Pure Turmeric Powder (Demo Item)',
          nameOr: 'କନ୍ଧମାଳ ହଳଦୀ ଗୁଣ୍ଡ',
          quantity: 2,
          unitPrice: 190,
          subtotal: 380,
          image: '/images/organic-products.jpg',
        },
      ],
      subtotal: 380,
      deliveryCharge: 0,
      discount: 30,
      totalAmount: 350,
      shipping: {
        shipmentStatus: 'delivered',
        dispatchDate: isoAgo(9 * dayMs).slice(0, 10),
        deliveredAt: isoAgo(8 * dayMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'kandhamal',
          'puri',
          [
            {
              label: 'Picked up from Kandhamal SHG Collective (Demo)',
              labelOr: 'କନ୍ଧମାଳ SHG କେନ୍ଦ୍ରରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.kandhamal.lat,
              lng: ODISHA_LOCATION_COORDS.kandhamal.lng,
              timestamp: isoAgo(9 * dayMs),
            },
            {
              label: 'Reached Bhubaneswar Hub (Demo)',
              labelOr: 'ଭୁବନେଶ୍ୱର ହବ୍‌ରେ ପହଞ୍ଚିଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bhubaneswar.lat,
              lng: ODISHA_LOCATION_COORDS.bhubaneswar.lng,
              timestamp: isoAgo(8 * dayMs + 8 * hrMs),
            },
            {
              label: 'Delivered at Puri Destination (Demo)',
              labelOr: 'ପୁରୀରେ ବିତରଣ ହୋଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.puri.lat,
              lng: ODISHA_LOCATION_COORDS.puri.lng,
              timestamp: isoAgo(8 * dayMs),
            },
          ],
          2,
          isoAgo(8 * dayMs),
          null
        ),
        shipmentHistory: [],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(10 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(9 * dayMs), note: 'Packed in moisture-sealed pouch.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(9 * dayMs), note: 'Dispatched locally (Demo).' },
        { status: ORDER_STATUS.DELIVERED, updatedAt: isoAgo(8 * dayMs), note: 'Marked Delivered (Completed) in prototype.' },
      ],
    },
    // 10. Delivered — Raghurajpur -> Kendrapara (Handicrafts)
    {
      id: `ORD-DEMO-${suffix}-10`,
      orderId: `UDY-DEMO-${suffix}-8466`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(8 * dayMs),
      updatedAt: isoAgo(6 * dayMs),
      status: ORDER_STATUS.DELIVERED,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Satyapriya Rout (Demo)',
        address: 'Tinimuhani Chhak, Kendrapara',
        district: 'Kendrapara',
        pinCode: '754211',
      },
      items: [
        {
          category: 'handicrafts',
          nameEn: 'Odisha Handcrafted Applique & Tussar Lamp (Demo Item)',
          nameOr: 'ଚାନ୍ଦୁଆ ଓ ହସ୍ତଶିଳ୍ପ ଲ୍ୟାମ୍ପ',
          quantity: 1,
          unitPrice: 790,
          subtotal: 790,
          image: '/images/pattachitra-art.jpg',
        },
      ],
      subtotal: 790,
      deliveryCharge: 0,
      discount: 0,
      totalAmount: 790,
      shipping: {
        shipmentStatus: 'delivered',
        dispatchDate: isoAgo(7 * dayMs).slice(0, 10),
        deliveredAt: isoAgo(6 * dayMs),
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'raghurajpur',
          'kendrapara',
          [
            {
              label: 'Picked up from Raghurajpur Artisan Cluster (Demo)',
              labelOr: 'ରଘୁରାଜପୁର କାରିଗର କେନ୍ଦ୍ରରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.raghurajpur.lat,
              lng: ODISHA_LOCATION_COORDS.raghurajpur.lng,
              timestamp: isoAgo(7 * dayMs),
            },
            {
              label: 'Delivered at Kendrapara Destination (Demo)',
              labelOr: 'କେନ୍ଦ୍ରାପଡ଼ାରେ ବିତରଣ ହୋଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.kendrapara.lat,
              lng: ODISHA_LOCATION_COORDS.kendrapara.lng,
              timestamp: isoAgo(6 * dayMs),
            },
          ],
          1,
          isoAgo(6 * dayMs),
          null
        ),
        shipmentHistory: [],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(8 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(7 * dayMs + 6 * hrMs), note: 'Packed cleanly.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(7 * dayMs), note: 'Dispatched towards Kendrapara (Demo).' },
        { status: ORDER_STATUS.DELIVERED, updatedAt: isoAgo(6 * dayMs), note: 'Confirmed delivered (Demo).' },
      ],
    },
    // 11. Delivery Failed — Cuttack -> Balasore (Chhena Poda & Sweets)
    {
      id: `ORD-DEMO-${suffix}-11`,
      orderId: `UDY-DEMO-${suffix}-8445`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(7 * dayMs),
      updatedAt: isoAgo(4 * dayMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'cod',
      paymentStatus: 'Cash on Delivery (Demo Preview)',
      customer: {
        name: 'Chinmayee Kar (Demo)',
        address: 'Motiganj Bazar, Balasore',
        district: 'Balasore',
        pinCode: '756003',
      },
      items: [
        {
          category: 'sweets',
          nameEn: 'Baked Chhena Poda Gift Box (Demo Item)',
          nameOr: 'ଛେନାପୋଡ଼ ଉପହାର ବାକ୍ସ',
          quantity: 2,
          unitPrice: 320,
          subtotal: 640,
          image: '/images/chhena-poda.jpg',
        },
      ],
      subtotal: 640,
      deliveryCharge: 40,
      discount: 0,
      totalAmount: 680,
      shipping: {
        shipmentStatus: 'delivery_failed',
        dispatchDate: isoAgo(6 * dayMs).slice(0, 10),
        failedAt: isoAgo(4 * dayMs),
        failureReason: 'Customer phone unreachable at delivery attempt (Demo).',
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'cuttack',
          'balasore',
          [
            {
              label: 'Picked up from Cuttack SHG Kitchen (Demo)',
              labelOr: 'କଟକ SHG ରୋଷେଇଘରୁ ଉଠାଯାଇଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.cuttack.lat,
              lng: ODISHA_LOCATION_COORDS.cuttack.lng,
              timestamp: isoAgo(6 * dayMs),
            },
            {
              label: 'Crossed Bhadrak Transit Hub (Demo)',
              labelOr: 'ଭଦ୍ରକ ଟ୍ରାନ୍‌ଜିଟ୍ ହବ୍ ଅତିକ୍ରମ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bhadrak.lat,
              lng: ODISHA_LOCATION_COORDS.bhadrak.lng,
              timestamp: isoAgo(5 * dayMs),
            },
            {
              label: 'Delivery attempt failed at Balasore Hub (Demo)',
              labelOr: 'ବାଲେଶ୍ୱରରେ ବିତରଣ ଉଦ୍ୟମ ବିଫଳ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.balasore.lat,
              lng: ODISHA_LOCATION_COORDS.balasore.lng,
              timestamp: isoAgo(4 * dayMs),
            },
          ],
          2,
          isoAgo(4 * dayMs),
          null
        ),
        shipmentHistory: [
          { status: 'packed', updatedAt: isoAgo(6 * dayMs + 4 * hrMs), note: 'Packed food-grade sweet box.' },
          { status: 'dispatched', updatedAt: isoAgo(6 * dayMs), note: 'Dispatched towards Balasore.' },
          { status: 'in_transit', updatedAt: isoAgo(5 * dayMs), note: 'Crossed Bhadrak corridor.' },
          { status: 'delivery_failed', updatedAt: isoAgo(4 * dayMs), note: 'Customer phone unreachable at delivery attempt (Demo).' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(7 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(6 * dayMs + 4 * hrMs), note: 'Packed cleanly.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(6 * dayMs), note: 'Dispatched towards Balasore.' },
      ],
    },
    // 12. Returned to Seller — Bargarh -> Sambalpur (Traditional Pitha Platter & Snacks)
    {
      id: `ORD-DEMO-${suffix}-12`,
      orderId: `UDY-DEMO-${suffix}-8439`,
      applicationId,
      isDemoData: true,
      orderDate: isoAgo(9 * dayMs),
      updatedAt: isoAgo(5 * dayMs),
      status: ORDER_STATUS.SHIPPED,
      paymentMethod: 'upi',
      paymentStatus: 'Demo Payment Preview (Not Processed)',
      customer: {
        name: 'Bijaylaxmi Meher (Demo)',
        address: 'Ainthapali Lane 4, Sambalpur',
        district: 'Sambalpur',
        pinCode: '768004',
      },
      items: [
        {
          category: 'pitha',
          nameEn: 'Traditional Odia Pitha & Papad Assortment (Demo Item)',
          nameOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା ଓ ପାମ୍ପଡ଼',
          quantity: 1,
          unitPrice: 360,
          subtotal: 360,
          image: '/images/traditional-pitha-platter.jpg',
        },
      ],
      subtotal: 360,
      deliveryCharge: 30,
      discount: 0,
      totalAmount: 390,
      shipping: {
        shipmentStatus: 'returned_to_seller',
        dispatchDate: isoAgo(8 * dayMs).slice(0, 10),
        failedAt: isoAgo(6 * dayMs),
        returnedAt: isoAgo(5 * dayMs),
        failureReason: 'Incomplete street landmark (Demo).',
        returnReason: 'Parcel returned back to Bargarh SHG hub (Demo).',
        courierName: null,
        trackingNumber: null,
        estimatedDelivery: null,
        simulatedTracking: buildDemoSimulatedTracking(
          'bargarh',
          'sambalpur',
          [
            {
              label: 'Dispatched from Bargarh SHG Collective (Demo)',
              labelOr: 'ବରଗଡ଼ SHG କେନ୍ଦ୍ରରୁ ପ୍ରେରିତ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bargarh.lat,
              lng: ODISHA_LOCATION_COORDS.bargarh.lng,
              timestamp: isoAgo(8 * dayMs),
            },
            {
              label: 'Delivery failed near Sambalpur — Returning (Demo)',
              labelOr: 'ସମ୍ବଲପୁର ନିକଟରେ ବିଫଳ — ଫେରସ୍ତ (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.sambalpur.lat,
              lng: ODISHA_LOCATION_COORDS.sambalpur.lng,
              timestamp: isoAgo(6 * dayMs),
            },
            {
              label: 'Returned to Bargarh SHG Workshop (Demo)',
              labelOr: 'ବରଗଡ଼ SHG କେନ୍ଦ୍ରକୁ ଫେରିଆସିଛି (ଡେମୋ)',
              lat: ODISHA_LOCATION_COORDS.bargarh.lat,
              lng: ODISHA_LOCATION_COORDS.bargarh.lng,
              timestamp: isoAgo(5 * dayMs),
            },
          ],
          2,
          isoAgo(5 * dayMs),
          null
        ),
        shipmentHistory: [
          { status: 'packed', updatedAt: isoAgo(8 * dayMs + 4 * hrMs), note: 'Packed gift box.' },
          { status: 'dispatched', updatedAt: isoAgo(8 * dayMs), note: 'Dispatched from Bargarh.' },
          { status: 'delivery_failed', updatedAt: isoAgo(6 * dayMs), note: 'Incomplete street landmark (Demo).' },
          { status: 'returned_to_seller', updatedAt: isoAgo(5 * dayMs), note: 'Parcel returned back to Bargarh SHG hub (Demo).' },
        ],
      },
      statusHistory: [
        { status: ORDER_STATUS.NEW, updatedAt: isoAgo(9 * dayMs), note: 'Demo order received.' },
        { status: ORDER_STATUS.PROCESSING, updatedAt: isoAgo(8 * dayMs + 4 * hrMs), note: 'Packed for dispatch.' },
        { status: ORDER_STATUS.SHIPPED, updatedAt: isoAgo(8 * dayMs), note: 'Dispatched locally (Demo).' },
      ],
    },
  ]

  const allOrders = readAllRawSellerOrders()
  writeAllSellerOrders([...demoRecords, ...allOrders])
  return [...demoRecords, ...existingForApp]
}

/**
 * Removes only DEMO DATA orders belonging to the specified SHG `applicationId`.
 */
export function clearDemoSellerOrdersForApplication(applicationId) {
  if (!applicationId) return []
  const allOrders = readAllRawSellerOrders()
  const remaining = allOrders.filter(
    (order) => !(order.applicationId === applicationId && order.isDemoData)
  )
  writeAllSellerOrders(remaining)
  return remaining.filter((order) => order.applicationId === applicationId)
}
