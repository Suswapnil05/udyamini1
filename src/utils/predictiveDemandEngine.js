const EXCLUDED_ORDER_STATUSES = new Set(['cancelled', 'failed', 'returned', 'refunded'])
const PIPELINE_ORDER_STATUSES = new Set(['new', 'processing', 'packed'])
const MS_PER_DAY = 24 * 60 * 60 * 1000

function toDateOnly(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function addDaysIso(dateStr, deltaDays) {
  const base = toDateOnly(dateStr) || new Date()
  const next = new Date(base.getTime() + deltaDays * MS_PER_DAY)
  return next.toISOString().slice(0, 10)
}

function normalizeIngredientKey(name, unit) {
  return `${String(name || '').trim().toLowerCase()}__${String(unit || 'kg').trim().toLowerCase()}`
}

export function daysUntilDate(dateStr, refDate = new Date()) {
  const target = toDateOnly(dateStr)
  if (!target) return null
  const startToday = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate())
  const targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((targetDay.getTime() - startToday.getTime()) / MS_PER_DAY)
}

/**
 * Deterministic baseline demand forecasting engine.
 * - Excludes cancelled, failed, returned, and refunded orders.
 * - Deduplicates order line items cleanly.
 * - Separates historical seasonal/recent evidence from explicitly labelled baseline scenarios
 *   when insufficient historical order data exists.
 */
export function computeProductFestivalForecasts({
  festival,
  products = [],
  orders = [],
  festivalProductLinks = [],
  referenceDate = new Date(),
}) {
  if (!festival) return []

  const windowStart = addDaysIso(festival.festivalDate, -(Number(festival.prepWindowDays) || 21))
  const windowEnd = addDaysIso(festival.festivalDate, Number(festival.demandWindowDays) || 10)
  const peakStart = addDaysIso(festival.festivalDate, -5)
  const peakEnd = addDaysIso(festival.festivalDate, 2)

  const priorFestStart = toDateOnly(addDaysIso(festival.festivalDate, -379))
  const priorFestEnd = toDateOnly(addDaysIso(festival.festivalDate, -358))
  const recent30Cutoff = new Date(referenceDate.getTime() - 30 * MS_PER_DAY)

  const linkByProductId = new Map(
    (Array.isArray(festivalProductLinks) ? festivalProductLinks : []).map((link) => [
      String(link.productId),
      link,
    ])
  )
  const priorityCats = new Set(
    Array.isArray(festival.priorityCategorySlugs) ? festival.priorityCategorySlugs : []
  )

  // Deduplicate order items and accumulate real sales metrics per product
  const seenItemKeys = new Set()
  const salesStatsByProduct = new Map()

  for (const order of Array.isArray(orders) ? orders : []) {
    const orderStatus = String(order.status || '').toLowerCase()
    if (EXCLUDED_ORDER_STATUSES.has(orderStatus)) continue

    const orderDate = toDateOnly(order.orderDate || order.placedAt || order.createdAt)
    const isPipeline = PIPELINE_ORDER_STATUSES.has(orderStatus)
    const isRecent30 = orderDate ? orderDate >= recent30Cutoff : false
    const isPriorFest =
      orderDate && priorFestStart && priorFestEnd
        ? orderDate >= priorFestStart && orderDate <= priorFestEnd
        : false

    const items = Array.isArray(order.items) ? order.items : []
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx]
      const itemProductId = String(item.productId || item.id || item.name || '')
      if (!itemProductId) continue
      const dedupeKey = item.orderItemId
        ? String(item.orderItemId)
        : `${order.id || order.orderId}-${itemProductId}-${idx}`
      if (seenItemKeys.has(dedupeKey)) continue
      seenItemKeys.add(dedupeKey)

      const qty = Math.max(0, Number(item.quantity) || 0)
      if (qty <= 0) continue

      const prev = salesStatsByProduct.get(itemProductId) || {
        historicalUnits: 0,
        recent30dUnits: 0,
        pipelineUnits: 0,
        priorFestivalUnits: 0,
      }
      prev.historicalUnits += qty
      if (isRecent30) prev.recent30dUnits += qty
      if (isPipeline) prev.pipelineUnits += qty
      if (isPriorFest) prev.priorFestivalUnits += qty
      salesStatsByProduct.set(itemProductId, prev)
    }
  }

  return (Array.isArray(products) ? products : []).map((product) => {
    const prodId = String(product.id || product.dbId || product.nameEn)
    const stats =
      salesStatsByProduct.get(prodId) ||
      salesStatsByProduct.get(String(product.nameEn || '')) || {
        historicalUnits: 0,
        recent30dUnits: 0,
        pipelineUnits: 0,
        priorFestivalUnits: 0,
      }

    const customLink = linkByProductId.get(prodId)
    const isCategoryMatch = priorityCats.has(product.category)
    const isFestivalPriority =
      customLink !== undefined ? Boolean(customLink.isPriority) : isCategoryMatch
    const seasonalMultiplier = customLink
      ? Number(customLink.seasonalMultiplier) || 1
      : isFestivalPriority
        ? 1.5
        : 1.0

    let dataAvailability = 'insufficient_history'
    let confidenceLevel = 'scenario_estimate'
    let expectedDemandUnits = 0
    let limitations =
      'No completed historical orders yet. Value is an explicitly labelled baseline planning scenario, not a verified historical forecast.'

    if (stats.priorFestivalUnits > 0 && stats.historicalUnits >= 15) {
      dataAvailability = 'sufficient_history'
      confidenceLevel = 'high'
      expectedDemandUnits = Math.round(
        (stats.priorFestivalUnits * 0.6 + stats.recent30dUnits * 0.4) *
          (isFestivalPriority ? 1.15 : 1.0)
      )
      limitations =
        'Calculated from prior-year festival window sales and 30-day trend (cancelled/returned orders excluded).'
    } else if (stats.historicalUnits > 0) {
      dataAvailability = 'partial_history'
      confidenceLevel = stats.historicalUnits >= 5 ? 'medium' : 'low'
      const base = Math.max(stats.recent30dUnits, Math.round(stats.historicalUnits * 0.35))
      expectedDemandUnits = Math.round(base * seasonalMultiplier) + stats.pipelineUnits
      limitations =
        'Partial order history available; prior-year festival window lacks sufficient seasonal depth.'
    } else {
      expectedDemandUnits = isFestivalPriority ? 12 : 4
    }

    expectedDemandUnits = Math.max(expectedDemandUnits, stats.pipelineUnits)

    const isMadeToOrder =
      product.fulfillmentType === 'made_to_order' || product.availability === 'mto'
    const currentFinishedStock = isMadeToOrder ? 0 : Math.max(0, Number(product.stockQuantity) || 0)
    const expectedUnitsToProduce = isMadeToOrder
      ? expectedDemandUnits
      : Math.max(0, expectedDemandUnits - currentFinishedStock)
    const unitPrice = Number(product.price) || 0
    const expectedSalesVolume = Math.round(expectedDemandUnits * unitPrice)

    return {
      productId: prodId,
      productName: product.nameEn || product.name || '',
      productNameOr: product.nameOr || '',
      category: product.category || 'other',
      fulfillmentType: isMadeToOrder ? 'made_to_order' : 'in_stock',
      currentFinishedStock,
      isFestivalPriority,
      seasonalMultiplier,
      forecastWindowStart: windowStart,
      forecastWindowEnd: windowEnd,
      peakDemandStart: peakStart,
      peakDemandEnd: peakEnd,
      historicalUnits: stats.historicalUnits,
      recent30dUnits: stats.recent30dUnits,
      pipelineUnits: stats.pipelineUnits,
      priorFestivalUnits: stats.priorFestivalUnits,
      expectedDemandUnits,
      expectedUnitsToProduce,
      expectedSalesVolume,
      confidenceLevel,
      dataAvailability,
      limitations,
      assumptions: {
        festivalPriorityMatch: isFestivalPriority,
        seasonalMultiplier,
        excludedOrderStatuses: Array.from(EXCLUDED_ORDER_STATUSES),
        finishedStockDeducted: currentFinishedStock,
        scenarioBaselineUsed: stats.historicalUnits === 0,
      },
    }
  })
}

/**
 * Computes BOM raw material totals across forecasted products, deducts SHG inventory,
 * and separates Total Required vs Available Inventory vs Additional Quantity to Procure.
 */
export function computeRawMaterialRequirements({
  forecasts = [],
  recipes = [],
  inventory = [],
}) {
  const recipeByProductId = new Map(
    (Array.isArray(recipes) ? recipes : []).map((r) => [String(r.productId), r])
  )
  const inventoryByKey = new Map(
    (Array.isArray(inventory) ? inventory : []).map((item) => [
      normalizeIngredientKey(item.ingredientName, item.unit),
      item,
    ])
  )

  const rollup = new Map()

  for (const fc of forecasts) {
    const unitsToProduce = Math.max(0, Number(fc.expectedUnitsToProduce) || 0)
    if (unitsToProduce <= 0) continue

    const recipe = recipeByProductId.get(String(fc.productId))
    if (!recipe || !Array.isArray(recipe.ingredients)) continue

    for (const ing of recipe.ingredients) {
      const qtyPerUnit = Math.max(0, Number(ing.quantityPerUnit) || 0)
      if (qtyPerUnit <= 0) continue
      const wastagePct = Math.min(100, Math.max(0, Number(ing.wastagePercent) || 0))
      const lineTotal = unitsToProduce * qtyPerUnit * (1 + wastagePct / 100)
      const key = normalizeIngredientKey(ing.ingredientName, ing.unit)

      const existing = rollup.get(key) || {
        key,
        ingredientName: ing.ingredientName.trim(),
        ingredientNameOr: ing.ingredientNameOr || '',
        unit: ing.unit || 'kg',
        totalRequired: 0,
        contributingProducts: [],
      }

      existing.totalRequired += lineTotal
      existing.contributingProducts.push({
        productId: fc.productId,
        productName: fc.productName,
        unitsToProduce,
        quantityForProduct: Number(lineTotal.toFixed(3)),
      })
      rollup.set(key, existing)
    }
  }

  return Array.from(rollup.values()).map((entry) => {
    const inv = inventoryByKey.get(entry.key)
    const availableStock = inv ? Math.max(0, Number(inv.currentStock) || 0) : 0
    const minStockLevel = inv ? Math.max(0, Number(inv.minStockLevel) || 0) : 0
    const totalRequired = Number(entry.totalRequired.toFixed(3))
    const toProcure = Number(Math.max(0, totalRequired - availableStock).toFixed(3))
    const isInsufficientStock = toProcure > 0 || availableStock < minStockLevel

    return {
      ...entry,
      totalRequired,
      availableStock,
      minStockLevel,
      toProcure,
      isInsufficientStock,
    }
  })
}

/**
 * Evaluates raw material price observations, seller quotations, stock shortfalls,
 * and approaching festival windows into strictly labelled alerts (never fabricating market inflation).
 */
export function buildPriceTrendsAndAlerts({
  festival,
  materialRequirements = [],
  inventory = [],
  priceHistory = [],
  referenceDate = new Date(),
}) {
  const latestByKey = new Map()
  const sortedHistory = [...(Array.isArray(priceHistory) ? priceHistory : [])].sort((a, b) => {
    const da = new Date(b.observedDate || b.createdAt || 0).getTime()
    const db = new Date(a.observedDate || a.createdAt || 0).getTime()
    return da - db
  })

  for (const row of sortedHistory) {
    const key = normalizeIngredientKey(row.ingredientName, row.unit)
    if (!latestByKey.has(key)) {
      const prev =
        row.previousPrice !== null && row.previousPrice !== undefined
          ? Number(row.previousPrice)
          : null
      const curr = Number(row.currentPrice) || 0
      const pct =
        prev && prev > 0 ? Number((((curr - prev) / prev) * 100).toFixed(2)) : null
      latestByKey.set(key, {
        ...row,
        previousPrice: prev,
        currentPrice: curr,
        priceChangePct: row.priceChangePct ?? pct,
      })
    }
  }

  const alerts = []
  const daysToFestival = festival ? daysUntilDate(festival.festivalDate, referenceDate) : null
  const prepWindowDays = Number(festival?.prepWindowDays) || 21
  const festivalApproaching =
    daysToFestival !== null && daysToFestival >= 0 && daysToFestival <= prepWindowDays + 14

  if (festival && festivalApproaching) {
    alerts.push({
      id: `alert-fest-${festival.id}`,
      type: 'festival_approaching',
      severity: daysToFestival <= prepWindowDays ? 'high' : 'medium',
      classification: 'festival_calendar',
      titleEn: `${festival.nameEn} is in ${daysToFestival} day(s)`,
      titleOr: `${festival.nameOr || festival.nameEn} ଆଉ ${daysToFestival} ଦିନରେ`,
      messageEn: festival.isVerified
        ? `Preparation window (${prepWindowDays} days) is active. Review BOM shortages and supplier quotes early.`
        : `Festival date is pending admin verification; verify date before bulk purchasing.`,
      messageOr:
        'ପ୍ରସ୍ତୁତି ସମୟ ଆରମ୍ଭ ହୋଇଛି। କଞ୍ଚାମାଲ ଅଭାବ ଓ ଯୋଗାଣକାରୀ ଦର ଯାଞ୍ଚ କରନ୍ତୁ।',
    })
  }

  for (const [key, obs] of latestByKey.entries()) {
    if (obs.priceChangePct !== null && obs.priceChangePct >= 8) {
      const isSellerQuote = obs.priceSource === 'seller_quotation'
      alerts.push({
        id: `alert-price-${key}`,
        type: 'price_increase',
        severity: obs.priceChangePct >= 15 ? 'high' : 'medium',
        classification: isSellerQuote ? 'seller_quotation' : 'observed_change',
        ingredientName: obs.ingredientName,
        unit: obs.unit,
        changePct: obs.priceChangePct,
        titleEn: `${obs.ingredientName}: +${obs.priceChangePct}% (${
          isSellerQuote ? 'Seller Quotation' : 'Observed Price Change'
        })`,
        titleOr: `${obs.ingredientName}: +${obs.priceChangePct}% ଦର ବୃଦ୍ଧି (${
          isSellerQuote ? 'ବିକ୍ରେତା କୋଟେସନ୍' : 'ଦେଖାଯାଇଥିବା ପରିବର୍ତ୍ତନ'
        })`,
        messageEn: `Recorded price rose from ₹${obs.previousPrice} to ₹${obs.currentPrice} per ${obs.unit}${
          obs.supplierName ? ` (${obs.supplierName})` : ''
        }.`,
        messageOr: `ଦର ₹${obs.previousPrice} ରୁ ₹${obs.currentPrice} ପ୍ରତି ${obs.unit} କୁ ବଢ଼ିଛି।`,
      })
    }
  }

  const reqByKey = new Map(materialRequirements.map((r) => [r.key, r]))
  for (const req of materialRequirements) {
    if (req.toProcure > 0) {
      const obs = latestByKey.get(req.key)
      const hasPriceJump = obs?.priceChangePct !== null && obs?.priceChangePct >= 8
      const urgent = Boolean(festivalApproaching || hasPriceJump)
      alerts.push({
        id: `alert-stock-${req.key}`,
        type: urgent ? 'procurement_urgent' : 'insufficient_stock',
        severity: urgent ? 'high' : 'medium',
        classification: 'forecast_risk',
        ingredientName: req.ingredientName,
        unit: req.unit,
        titleEn: `${req.ingredientName}: Need ${req.toProcure} ${req.unit}${
          urgent ? ' (Procurement Urgent)' : ''
        }`,
        titleOr: `${req.ingredientName}: ${req.toProcure} ${req.unit} ଆବଶ୍ୟକ`,
        messageEn: `BOM requires ${req.totalRequired} ${req.unit}; available stock is ${req.availableStock} ${req.unit}.${
          hasPriceJump ? ' Recent quotation also shows an upward price shift.' : ''
        }`,
        messageOr: `ମୋଟ ଆବଶ୍ୟକ ${req.totalRequired} ${req.unit}, ଷ୍ଟକ୍ ${req.availableStock} ${req.unit} ଅଛି।`,
      })
    }
  }

  for (const inv of Array.isArray(inventory) ? inventory : []) {
    const key = normalizeIngredientKey(inv.ingredientName, inv.unit)
    if (reqByKey.has(key)) continue
    if (Number(inv.currentStock) < Number(inv.minStockLevel)) {
      alerts.push({
        id: `alert-min-${key}`,
        type: 'insufficient_stock',
        severity: 'low',
        classification: 'inventory_threshold',
        ingredientName: inv.ingredientName,
        unit: inv.unit,
        titleEn: `${inv.ingredientName}: Below minimum stock level`,
        titleOr: `${inv.ingredientName}: ସର୍ବନିମ୍ନ ଷ୍ଟକ୍ ତଳେ`,
        messageEn: `Current stock (${inv.currentStock} ${inv.unit}) is below configured minimum (${inv.minStockLevel} ${inv.unit}).`,
        messageOr: `ବର୍ତ୍ତମାନ ଷ୍ଟକ୍ (${inv.currentStock} ${inv.unit}) ସର୍ବନିମ୍ନ ସୀମା ତଳେ ଅଛି।`,
      })
    }
  }

  return {
    latestQuotesByKey: latestByKey,
    alerts,
  }
}

/**
 * Generates actionable (non-automated) procurement recommendations from BOM shortfalls
 * and available SHG quotations.
 */
export function buildProcurementRecommendations({
  festival,
  materialRequirements = [],
  latestQuotesByKey = new Map(),
  existingRecommendations = [],
  referenceDate = new Date(),
}) {
  if (!festival) return []
  const existingByKey = new Map(
    (Array.isArray(existingRecommendations) ? existingRecommendations : []).map((rec) => [
      normalizeIngredientKey(rec.ingredientName, rec.unit),
      rec,
    ])
  )

  const windowStart = addDaysIso(festival.festivalDate, -(Number(festival.prepWindowDays) || 21))
  const windowEnd = addDaysIso(festival.festivalDate, Number(festival.demandWindowDays) || 10)
  const suggestedDateCandidate = addDaysIso(festival.festivalDate, -14)
  const todayIso = referenceDate.toISOString().slice(0, 10)
  const suggestedProcurementDate =
    suggestedDateCandidate < todayIso ? todayIso : suggestedDateCandidate
  const demandPeriodLabel = `${windowStart} to ${windowEnd}`

  return materialRequirements.map((req) => {
    const quote = latestQuotesByKey.get(req.key)
    const prevRec = existingByKey.get(req.key)
    const estimatedUnitPrice = quote ? Number(quote.currentPrice) : null
    const effectiveQty =
      prevRec?.editedPurchaseQty !== null && prevRec?.editedPurchaseQty !== undefined
        ? Number(prevRec.editedPurchaseQty)
        : req.toProcure

    return {
      id: prevRec?.id || `proc-${festival.id}-${req.key}`,
      festivalId: festival.id,
      ingredientName: req.ingredientName,
      ingredientNameOr: req.ingredientNameOr || '',
      unit: req.unit,
      requiredQuantity: req.totalRequired,
      availableQuantity: req.availableStock,
      recommendedPurchaseQty: req.toProcure,
      editedPurchaseQty: prevRec?.editedPurchaseQty ?? null,
      estimatedUnitPrice,
      estimatedBudget:
        estimatedUnitPrice !== null ? Number((effectiveQty * estimatedUnitPrice).toFixed(2)) : null,
      quoteSource: quote?.priceSource || null,
      supplierName: quote?.supplierName || '',
      suggestedProcurementDate,
      demandPeriodLabel,
      status: prevRec?.status || 'recommended',
      actualPurchasePrice: prevRec?.actualPurchasePrice ?? null,
      purchasedAt: prevRec?.purchasedAt || null,
      notes: prevRec?.notes || '',
    }
  })
}
