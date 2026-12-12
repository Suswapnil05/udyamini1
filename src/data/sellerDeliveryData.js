import { calculateDistanceKm } from './odishaGeoData'
import {
  ORDER_STATUS,
  readAllRawSellerOrders,
  readOrdersForApplication,
  writeAllSellerOrders,
} from './sellerOrdersData'

export const SHIPMENT_STATUS = {
  NEW_ORDER: 'new_order',
  READY_TO_PACK: 'ready_to_pack',
  PACKED: 'packed',
  DISPATCHED: 'dispatched',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  DELIVERY_FAILED: 'delivery_failed',
  RETURNED_TO_SELLER: 'returned_to_seller',
}

export const SHIPMENT_STATUS_LIST = [
  SHIPMENT_STATUS.NEW_ORDER,
  SHIPMENT_STATUS.READY_TO_PACK,
  SHIPMENT_STATUS.PACKED,
  SHIPMENT_STATUS.DISPATCHED,
  SHIPMENT_STATUS.IN_TRANSIT,
  SHIPMENT_STATUS.DELIVERED,
  SHIPMENT_STATUS.DELIVERY_FAILED,
  SHIPMENT_STATUS.RETURNED_TO_SELLER,
]

export const SHIPMENT_STANDARD_FLOW = [
  SHIPMENT_STATUS.NEW_ORDER,
  SHIPMENT_STATUS.READY_TO_PACK,
  SHIPMENT_STATUS.PACKED,
  SHIPMENT_STATUS.DISPATCHED,
  SHIPMENT_STATUS.IN_TRANSIT,
  SHIPMENT_STATUS.DELIVERED,
]

export const VALID_SHIPMENT_TRANSITIONS = {
  [SHIPMENT_STATUS.NEW_ORDER]: [SHIPMENT_STATUS.READY_TO_PACK],
  [SHIPMENT_STATUS.READY_TO_PACK]: [SHIPMENT_STATUS.PACKED],
  [SHIPMENT_STATUS.PACKED]: [SHIPMENT_STATUS.DISPATCHED],
  [SHIPMENT_STATUS.DISPATCHED]: [
    SHIPMENT_STATUS.IN_TRANSIT,
    SHIPMENT_STATUS.DELIVERY_FAILED,
    SHIPMENT_STATUS.RETURNED_TO_SELLER,
  ],
  [SHIPMENT_STATUS.IN_TRANSIT]: [
    SHIPMENT_STATUS.DELIVERED,
    SHIPMENT_STATUS.DELIVERY_FAILED,
    SHIPMENT_STATUS.RETURNED_TO_SELLER,
  ],
  [SHIPMENT_STATUS.DELIVERED]: [],
  [SHIPMENT_STATUS.DELIVERY_FAILED]: [
    SHIPMENT_STATUS.DISPATCHED,
    SHIPMENT_STATUS.IN_TRANSIT,
    SHIPMENT_STATUS.RETURNED_TO_SELLER,
  ],
  [SHIPMENT_STATUS.RETURNED_TO_SELLER]: [],
}

/**
 * Checks whether transitioning a shipment from `currentStatus` to `nextStatus` is permitted.
 */
export function isValidShipmentTransition(currentStatus, nextStatus) {
  const allowed = VALID_SHIPMENT_TRANSITIONS[currentStatus] || []
  return allowed.includes(nextStatus)
}

/**
 * Maps an underlying seller order record to its canonical shipment lifecycle status
 * without inventing courier states or bypassing cancellation rules.
 */
export function resolveShipmentStatus(order) {
  if (!order) return SHIPMENT_STATUS.NEW_ORDER
  const explicit = order.shipping?.shipmentStatus
  if (explicit && SHIPMENT_STATUS_LIST.includes(explicit)) {
    return explicit
  }
  switch (order.status) {
    case ORDER_STATUS.NEW:
      return SHIPMENT_STATUS.NEW_ORDER
    case ORDER_STATUS.PROCESSING:
      return SHIPMENT_STATUS.READY_TO_PACK
    case ORDER_STATUS.SHIPPED:
      return SHIPMENT_STATUS.DISPATCHED
    case ORDER_STATUS.DELIVERED:
    case 'completed':
      return SHIPMENT_STATUS.DELIVERED
    case ORDER_STATUS.CANCELLED:
      return 'cancelled'
    default:
      return SHIPMENT_STATUS.NEW_ORDER
  }
}

/**
 * Reads active shipments strictly owned by `applicationId` from the single order store.
 * Excludes orders cancelled prior to fulfillment.
 */
export function readShipmentsForApplication(applicationId) {
  if (!applicationId) return []
  return readOrdersForApplication(applicationId).filter(
    (order) => order.status !== ORDER_STATUS.CANCELLED
  )
}

/**
 * Finds a single non-cancelled shipment record strictly owned by `applicationId`.
 */
export function findShipmentByOrderId(orderId, applicationId) {
  if (!orderId || !applicationId) return null
  return (
    readShipmentsForApplication(applicationId).find(
      (order) => order.orderId === orderId || order.id === orderId
    ) || null
  )
}

/**
 * Computes exact shipment summary KPI counts strictly from seller-owned records.
 */
export function summarizeSellerShipments(shipments) {
  const list = Array.isArray(shipments) ? shipments : []
  let newOrder = 0
  let readyToPack = 0
  let packed = 0
  let dispatched = 0
  let inTransit = 0
  let delivered = 0
  let failed = 0
  let returned = 0

  list.forEach((order) => {
    const st = resolveShipmentStatus(order)
    if (st === SHIPMENT_STATUS.NEW_ORDER) newOrder += 1
    else if (st === SHIPMENT_STATUS.READY_TO_PACK) readyToPack += 1
    else if (st === SHIPMENT_STATUS.PACKED) packed += 1
    else if (st === SHIPMENT_STATUS.DISPATCHED) dispatched += 1
    else if (st === SHIPMENT_STATUS.IN_TRANSIT) inTransit += 1
    else if (st === SHIPMENT_STATUS.DELIVERED) delivered += 1
    else if (st === SHIPMENT_STATUS.DELIVERY_FAILED) failed += 1
    else if (st === SHIPMENT_STATUS.RETURNED_TO_SELLER) returned += 1
  })

  return {
    total: list.length,
    newOrder,
    readyToDispatch: readyToPack + packed,
    readyToPack,
    packed,
    dispatched,
    inTransit,
    delivered,
    exceptions: failed + returned,
    failed,
    returned,
  }
}

/**
 * Extracts only shipment events that have genuinely occurred on an order, ordered oldest first.
 * Never fabricates future stages or missing timestamps.
 */
export function extractOccurredShipmentEvents(order) {
  if (!order) return []
  const events = []
  const seen = new Set()

  const addEvent = (status, updatedAt, note = '', extra = {}) => {
    if (!status || !updatedAt) return
    const key = `${status}:${updatedAt}`
    if (seen.has(key)) return
    seen.add(key)
    events.push({
      status,
      updatedAt,
      note: note || '',
      ...extra,
    })
  }

  // 1. Order received timestamp from order history or orderDate
  const orderHistory = Array.isArray(order.statusHistory) ? order.statusHistory : []
  const receivedEntry = orderHistory.find((h) => h.status === ORDER_STATUS.NEW)
  if (receivedEntry) {
    addEvent(SHIPMENT_STATUS.NEW_ORDER, receivedEntry.updatedAt, receivedEntry.note)
  } else if (order.orderDate) {
    addEvent(SHIPMENT_STATUS.NEW_ORDER, order.orderDate, '')
  }

  // 2. Explicit shipment events saved by Delivery Management or synced Order actions
  const shipHistory = Array.isArray(order.shipping?.shipmentHistory)
    ? order.shipping.shipmentHistory
    : []
  shipHistory.forEach((entry) => {
    addEvent(entry.status, entry.updatedAt, entry.note || '', {
      courierName: entry.courierName || '',
      trackingNumber: entry.trackingNumber || '',
    })
  })

  // 3. Backfill genuine legacy order status transitions if no explicit shipment entry exists for that stage
  const hasStage = (st) => events.some((ev) => ev.status === st)
  orderHistory.forEach((h) => {
    if (h.status === ORDER_STATUS.PROCESSING && !hasStage(SHIPMENT_STATUS.READY_TO_PACK) && !hasStage(SHIPMENT_STATUS.PACKED)) {
      addEvent(SHIPMENT_STATUS.READY_TO_PACK, h.updatedAt, h.note || '')
    } else if (
      h.status === ORDER_STATUS.SHIPPED &&
      !hasStage(SHIPMENT_STATUS.DISPATCHED) &&
      !hasStage(SHIPMENT_STATUS.IN_TRANSIT)
    ) {
      addEvent(SHIPMENT_STATUS.DISPATCHED, h.updatedAt, h.note || '')
    } else if (
      (h.status === ORDER_STATUS.DELIVERED || h.status === 'completed') &&
      !hasStage(SHIPMENT_STATUS.DELIVERED)
    ) {
      addEvent(SHIPMENT_STATUS.DELIVERED, h.updatedAt, h.note || '')
    }
  })

  return events.sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
}

function mapShipmentToOrderStatus(shipmentStatus, fallbackOrderStatus) {
  switch (shipmentStatus) {
    case SHIPMENT_STATUS.NEW_ORDER:
      return ORDER_STATUS.NEW
    case SHIPMENT_STATUS.READY_TO_PACK:
    case SHIPMENT_STATUS.PACKED:
      return ORDER_STATUS.PROCESSING
    case SHIPMENT_STATUS.DISPATCHED:
    case SHIPMENT_STATUS.IN_TRANSIT:
    case SHIPMENT_STATUS.DELIVERY_FAILED:
    case SHIPMENT_STATUS.RETURNED_TO_SELLER:
      return ORDER_STATUS.SHIPPED
    case SHIPMENT_STATUS.DELIVERED:
      return ORDER_STATUS.DELIVERED
    default:
      return fallbackOrderStatus || ORDER_STATUS.PROCESSING
  }
}

/**
 * Transitions a shipment strictly for the owning SHG application inside the shared
 * `udyamini_seller_orders` record, keeping order status, order history, and genuine
 * shipping metadata completely synchronized without generating fake courier data.
 */
export function transitionSellerShipment({
  orderId,
  applicationId,
  nextStatus,
  details = {},
  note = '',
}) {
  if (!orderId || !applicationId) {
    return { ok: false, errorKey: 'sd_err_not_found' }
  }

  const allOrders = readAllRawSellerOrders()
  const idx = allOrders.findIndex(
    (order) =>
      (order.orderId === orderId || order.id === orderId) && order.applicationId === applicationId
  )

  if (idx === -1) {
    return { ok: false, errorKey: 'sd_err_not_found' }
  }

  const target = allOrders[idx]
  if (target.status === ORDER_STATUS.CANCELLED) {
    return { ok: false, errorKey: 'sd_err_cancelled_order' }
  }

  const currentShipmentStatus = resolveShipmentStatus(target)
  if (!isValidShipmentTransition(currentShipmentStatus, nextStatus)) {
    return { ok: false, errorKey: 'sd_err_invalid_transition' }
  }

  const nowIso = new Date().toISOString()
  const prevShipping = target.shipping && typeof target.shipping === 'object' ? target.shipping : {}
  const prevShipHistory = Array.isArray(prevShipping.shipmentHistory)
    ? prevShipping.shipmentHistory
    : []
  const prevOrderHistory = Array.isArray(target.statusHistory) ? target.statusHistory : []

  const courierName =
    details.courierName !== undefined
      ? String(details.courierName || '').trim() || null
      : prevShipping.courierName || null
  const trackingNumber =
    details.trackingNumber !== undefined
      ? String(details.trackingNumber || '').trim() || null
      : prevShipping.trackingNumber || null
  const dispatchDate =
    details.dispatchDate !== undefined
      ? String(details.dispatchDate || '').trim() || null
      : prevShipping.dispatchDate || null
  const estimatedDelivery =
    details.expectedDeliveryDate !== undefined
      ? String(details.expectedDeliveryDate || '').trim() || null
      : prevShipping.estimatedDelivery || null

  const failureReason =
    nextStatus === SHIPMENT_STATUS.DELIVERY_FAILED
      ? String(details.failureReason || '').trim()
      : nextStatus === SHIPMENT_STATUS.DISPATCHED ||
          nextStatus === SHIPMENT_STATUS.IN_TRANSIT ||
          nextStatus === SHIPMENT_STATUS.DELIVERED
        ? null
        : prevShipping.failureReason || null

  const returnReason =
    nextStatus === SHIPMENT_STATUS.RETURNED_TO_SELLER
      ? String(details.returnReason || '').trim() || null
      : prevShipping.returnReason || null

  const nextOrderStatus = mapShipmentToOrderStatus(nextStatus, target.status)
  const shouldAppendOrderHistory = target.status !== nextOrderStatus

  const updatedOrderHistory = shouldAppendOrderHistory
    ? [
        ...prevOrderHistory,
        {
          status: nextOrderStatus,
          updatedAt: nowIso,
          note: note || '',
        },
      ]
    : prevOrderHistory

  const prevSim = prevShipping.simulatedTracking
  let nextSimulatedTracking = prevSim
  if (prevSim?.isSimulatedDemo && Array.isArray(prevSim.checkpoints) && prevSim.checkpoints.length > 0) {
    const cps = prevSim.checkpoints.map((cp) => ({ ...cp }))
    let nextCpIdx = prevSim.currentCheckpointIndex || 0
    let nextCurrLoc = prevSim.currentLocation

    if (nextStatus === SHIPMENT_STATUS.IN_TRANSIT && nextCpIdx === 0 && cps.length > 1) {
      nextCpIdx = 1
      cps[1].timestamp = cps[1].timestamp || nowIso
      nextCurrLoc = { label: cps[1].label, labelOr: cps[1].labelOr || cps[1].label, lat: cps[1].lat, lng: cps[1].lng }
    } else if (nextStatus === SHIPMENT_STATUS.DELIVERED) {
      nextCpIdx = cps.length - 1
      cps[nextCpIdx].timestamp = nowIso
      nextCurrLoc = prevSim.destination || {
        label: cps[nextCpIdx].label,
        labelOr: cps[nextCpIdx].labelOr || cps[nextCpIdx].label,
        lat: cps[nextCpIdx].lat,
        lng: cps[nextCpIdx].lng,
      }
    } else if (nextStatus === SHIPMENT_STATUS.RETURNED_TO_SELLER) {
      nextCurrLoc = prevSim.origin || nextCurrLoc
    }

    nextSimulatedTracking = {
      ...prevSim,
      checkpoints: cps,
      currentCheckpointIndex: nextCpIdx,
      currentLocation: nextCurrLoc,
      lastUpdatedAt: nowIso,
    }
  }

  const updatedShipping = {
    ...prevShipping,
    shipmentStatus: nextStatus,
    courierName,
    trackingNumber,
    dispatchDate,
    estimatedDelivery,
    failureReason,
    returnReason,
    ...(nextSimulatedTracking ? { simulatedTracking: nextSimulatedTracking } : {}),
    ...(nextStatus === SHIPMENT_STATUS.PACKED ? { packedAt: nowIso } : {}),
    ...(nextStatus === SHIPMENT_STATUS.DISPATCHED ? { dispatchedAt: nowIso } : {}),
    ...(nextStatus === SHIPMENT_STATUS.IN_TRANSIT ? { inTransitAt: nowIso } : {}),
    ...(nextStatus === SHIPMENT_STATUS.DELIVERED ? { deliveredAt: nowIso } : {}),
    ...(nextStatus === SHIPMENT_STATUS.DELIVERY_FAILED ? { failedAt: nowIso } : {}),
    ...(nextStatus === SHIPMENT_STATUS.RETURNED_TO_SELLER ? { returnedAt: nowIso } : {}),
    shipmentHistory: [
      ...prevShipHistory,
      {
        status: nextStatus,
        updatedAt: nowIso,
        note: note || failureReason || '',
        ...(courierName ? { courierName } : {}),
        ...(trackingNumber ? { trackingNumber } : {}),
      },
    ],
  }

  const updatedOrder = {
    ...target,
    status: nextOrderStatus,
    updatedAt: nowIso,
    shipping: updatedShipping,
    statusHistory: updatedOrderHistory,
  }

  const nextAllOrders = [...allOrders]
  nextAllOrders[idx] = updatedOrder
  writeAllSellerOrders(nextAllOrders)

  return { ok: true, order: updatedOrder }
}

/**
 * Resolves simulated demo coordinates & location progress for an order without ever
 * fabricating coordinates or GPS telemetry for genuine non-demo shipments.
 */
export function resolveShipmentTrackingSnapshot(order, shgApp = null) {
  if (!order) return null
  const shipStatus = resolveShipmentStatus(order)
  const sim = order.shipping?.simulatedTracking
  const isDemoSim = Boolean(order.isDemoData && sim?.isSimulatedDemo)

  const fallbackDest = [order.customer?.address, order.customer?.district, order.customer?.pinCode]
    .filter(Boolean)
    .join(', ')
  const fallbackOrigin = shgApp
    ? `${shgApp.shgName}${shgApp.district ? `, ${shgApp.district}` : ''}`
    : ''

  if (!isDemoSim) {
    return {
      isSimulatedDemo: false,
      hasCoordinates: false,
      shipmentStatus: shipStatus,
      origin: { label: fallbackOrigin || 'SHG Pickup Hub', labelOr: fallbackOrigin || 'SHG କେନ୍ଦ୍ର', lat: null, lng: null },
      currentLocation: null,
      destination: { label: fallbackDest || '—', labelOr: fallbackDest || '—', lat: null, lng: null },
      checkpoints: [],
      currentCheckpointIndex: 0,
      canAdvanceCheckpoint: false,
      lastUpdatedAt: order.updatedAt || null,
      distanceRemainingKm: null,
      demoEstimatedWindow: null,
    }
  }

  const checkpoints = Array.isArray(sim.checkpoints) ? sim.checkpoints : []
  const currIdx = Math.max(0, Math.min(sim.currentCheckpointIndex || 0, Math.max(0, checkpoints.length - 1)))
  const origin = sim.origin || null
  const destination = sim.destination || null
  const currentLocation = sim.currentLocation || checkpoints[currIdx] || origin
  const distanceRemainingKm =
    shipStatus === SHIPMENT_STATUS.DELIVERED
      ? 0
      : calculateDistanceKm(currentLocation, destination)

  const canAdvanceCheckpoint =
    Boolean(order.isDemoData) &&
    [SHIPMENT_STATUS.DISPATCHED, SHIPMENT_STATUS.IN_TRANSIT].includes(shipStatus) &&
    checkpoints.length > 1 &&
    currIdx < checkpoints.length - 1

  return {
    isSimulatedDemo: true,
    hasCoordinates: Boolean(
      typeof origin?.lat === 'number' &&
      typeof origin?.lng === 'number' &&
      typeof destination?.lat === 'number' &&
      typeof destination?.lng === 'number'
    ),
    shipmentStatus: shipStatus,
    origin,
    currentLocation,
    destination,
    checkpoints,
    currentCheckpointIndex: currIdx,
    canAdvanceCheckpoint,
    lastUpdatedAt: sim.lastUpdatedAt || order.updatedAt || order.orderDate,
    distanceRemainingKm,
    demoEstimatedWindow: sim.demoEstimatedWindow || null,
  }
}

/**
 * Advances a DEMO shipment's simulated current checkpoint to the next route stop.
 * Never runs on genuine non-demo shipments and never auto-mutates actual shipment lifecycle.
 */
export function advanceDemoShipmentCheckpoint({ orderId, applicationId }) {
  if (!orderId || !applicationId) {
    return { ok: false, errorKey: 'sd_err_not_found' }
  }

  const allOrders = readAllRawSellerOrders()
  const idx = allOrders.findIndex(
    (order) =>
      (order.orderId === orderId || order.id === orderId) && order.applicationId === applicationId
  )
  if (idx === -1) {
    return { ok: false, errorKey: 'sd_err_not_found' }
  }

  const target = allOrders[idx]
  if (!target.isDemoData || !target.shipping?.simulatedTracking?.isSimulatedDemo) {
    return { ok: false, errorKey: 'sd_err_demo_only_sim' }
  }

  const shipStatus = resolveShipmentStatus(target)
  if (![SHIPMENT_STATUS.DISPATCHED, SHIPMENT_STATUS.IN_TRANSIT].includes(shipStatus)) {
    return { ok: false, errorKey: 'sd_err_checkpoint_transit_only' }
  }

  const prevSim = target.shipping.simulatedTracking
  const checkpoints = Array.isArray(prevSim.checkpoints)
    ? prevSim.checkpoints.map((cp) => ({ ...cp }))
    : []
  const currIdx = prevSim.currentCheckpointIndex || 0
  if (currIdx >= checkpoints.length - 1) {
    return { ok: false, errorKey: 'sd_err_checkpoint_final' }
  }

  const nextIdx = currIdx + 1
  const nowIso = new Date().toISOString()
  const nextCp = checkpoints[nextIdx]
  nextCp.timestamp = nowIso

  const updatedOrder = {
    ...target,
    updatedAt: nowIso,
    shipping: {
      ...target.shipping,
      simulatedTracking: {
        ...prevSim,
        checkpoints,
        currentCheckpointIndex: nextIdx,
        currentLocation: {
          label: nextCp.label,
          labelOr: nextCp.labelOr || nextCp.label,
          lat: nextCp.lat,
          lng: nextCp.lng,
        },
        lastUpdatedAt: nowIso,
      },
    },
  }

  const nextAll = [...allOrders]
  nextAll[idx] = updatedOrder
  writeAllSellerOrders(nextAll)

  return { ok: true, order: updatedOrder }
}
