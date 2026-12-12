import {
  DEFAULT_CONFIGURABLE_FESTIVALS,
  DEMAND_STORAGE_KEYS,
} from '../data/predictiveDemandData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  buildPriceTrendsAndAlerts,
  buildProcurementRecommendations,
  computeProductFestivalForecasts,
  computeRawMaterialRequirements,
} from '../utils/predictiveDemandEngine'
import { fetchSellerOrdersFromSupabase, fetchSellerProductsForShg } from './sellerBackendService'

function readLocalJson(key, fallback) {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeLocalJson(key, value) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function isMissingRelationError(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.code === '42P01' ||
    err?.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  )
}

function mapFestivalRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.name_en,
    nameOr: row.name_or || row.name_en,
    festivalDate: row.festival_date,
    year: Number(row.year),
    regionDistricts: Array.isArray(row.region_districts) ? row.region_districts : ['All Odisha'],
    prepWindowDays: Number(row.prep_window_days) || 21,
    demandWindowDays: Number(row.demand_window_days) || 10,
    priorityCategorySlugs: Array.isArray(row.priority_category_slugs)
      ? row.priority_category_slugs
      : [],
    isVerified: Boolean(row.is_verified),
    notesEn: row.notes_en || '',
    notesOr: row.notes_or || '',
    fromSupabase: true,
  }
}

export async function fetchConfigurableFestivals() {
  if (!isSupabaseConfigured || !supabase) {
    const local = readLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, DEFAULT_CONFIGURABLE_FESTIVALS)
    return { source: 'local', festivals: local }
  }

  const { data, error } = await supabase
    .from('festivals')
    .select('*')
    .order('festival_date', { ascending: true })

  if (error) {
    if (isMissingRelationError(error)) {
      const local = readLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, DEFAULT_CONFIGURABLE_FESTIVALS)
      return { source: 'local_schema_pending', festivals: local }
    }
    return { source: 'local', festivals: DEFAULT_CONFIGURABLE_FESTIVALS, error: error.message }
  }

  if (!Array.isArray(data) || data.length === 0) {
    return { source: 'supabase', festivals: DEFAULT_CONFIGURABLE_FESTIVALS }
  }

  return { source: 'supabase', festivals: data.map(mapFestivalRow) }
}

export async function saveFestivalRecord({ festival, userId }) {
  const payload = {
    slug:
      festival.slug ||
      String(festival.nameEn || 'festival')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
    name_en: festival.nameEn.trim(),
    name_or: String(festival.nameOr || '').trim(),
    festival_date: festival.festivalDate,
    year: Number(festival.year) || new Date(festival.festivalDate).getFullYear(),
    region_districts: Array.isArray(festival.regionDistricts)
      ? festival.regionDistricts
      : ['All Odisha'],
    prep_window_days: Math.max(1, Number(festival.prepWindowDays) || 21),
    demand_window_days: Math.max(1, Number(festival.demandWindowDays) || 10),
    priority_category_slugs: Array.isArray(festival.priorityCategorySlugs)
      ? festival.priorityCategorySlugs
      : [],
    is_verified: Boolean(festival.isVerified),
    notes_en: String(festival.notesEn || '').trim(),
    notes_or: String(festival.notesOr || '').trim(),
    updated_at: new Date().toISOString(),
  }

  if (!isSupabaseConfigured || !supabase) {
    const existing = readLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, DEFAULT_CONFIGURABLE_FESTIVALS)
    const id = festival.id || `fest-${payload.slug}-${payload.year}`
    const nextRecord = {
      id,
      slug: payload.slug,
      nameEn: payload.name_en,
      nameOr: payload.name_or,
      festivalDate: payload.festival_date,
      year: payload.year,
      regionDistricts: payload.region_districts,
      prepWindowDays: payload.prep_window_days,
      demandWindowDays: payload.demand_window_days,
      priorityCategorySlugs: payload.priority_category_slugs,
      isVerified: payload.is_verified,
      notesEn: payload.notes_en,
      notesOr: payload.notes_or,
    }
    const updated = existing.some((f) => f.id === id)
      ? existing.map((f) => (f.id === id ? nextRecord : f))
      : [...existing, nextRecord]
    writeLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, updated)
    return { ok: true, festival: nextRecord }
  }

  const query = festival.id && /^[0-9a-f-]{36}$/i.test(festival.id)
    ? supabase.from('festivals').update(payload).eq('id', festival.id).select('*').single()
    : supabase
        .from('festivals')
        .upsert({ ...payload, created_by: userId || null }, { onConflict: 'slug,year' })
        .select('*')
        .single()

  const { data, error } = await query
  if (error) {
    if (isMissingRelationError(error)) {
      const existing = readLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, DEFAULT_CONFIGURABLE_FESTIVALS)
      const id = festival.id || `fest-${payload.slug}-${payload.year}`
      const nextRecord = {
        id,
        slug: payload.slug,
        nameEn: payload.name_en,
        nameOr: payload.name_or,
        festivalDate: payload.festival_date,
        year: payload.year,
        regionDistricts: payload.region_districts,
        prepWindowDays: payload.prep_window_days,
        demandWindowDays: payload.demand_window_days,
        priorityCategorySlugs: payload.priority_category_slugs,
        isVerified: payload.is_verified,
        notesEn: payload.notes_en,
        notesOr: payload.notes_or,
      }
      const updated = existing.some((f) => f.id === id)
        ? existing.map((f) => (f.id === id ? nextRecord : f))
        : [...existing, nextRecord]
      writeLocalJson(DEMAND_STORAGE_KEYS.FESTIVALS, updated)
      return { ok: true, festival: nextRecord, localFallback: true }
    }
    return { ok: false, error: error.message }
  }

  return { ok: true, festival: mapFestivalRow(data) }
}

function scopeLocalKey(baseKey, shgId) {
  return `${baseKey}__${shgId || 'local'}`
}

export async function loadSellerDemandWorkspace({ shgId, festivalId, localProducts = [], localOrders = [] }) {
  const festRes = await fetchConfigurableFestivals()
  const festivals = festRes.festivals
  const selectedFestival =
    festivals.find((f) => f.id === festivalId) || festivals[0] || DEFAULT_CONFIGURABLE_FESTIVALS[0]

  let products = localProducts
  let orders = localOrders
  let recipes = readLocalJson(scopeLocalKey(DEMAND_STORAGE_KEYS.RECIPES, shgId), [])
  let inventory = readLocalJson(scopeLocalKey(DEMAND_STORAGE_KEYS.INVENTORY, shgId), [])
  let priceHistory = readLocalJson(scopeLocalKey(DEMAND_STORAGE_KEYS.PRICE_HISTORY, shgId), [])
  let festivalLinks = readLocalJson(scopeLocalKey(DEMAND_STORAGE_KEYS.FESTIVAL_LINKS, shgId), [])
  let savedProcurement = readLocalJson(scopeLocalKey(DEMAND_STORAGE_KEYS.PROCUREMENT, shgId), [])
  let procurementRecords = readLocalJson(
    scopeLocalKey(DEMAND_STORAGE_KEYS.PROCUREMENT_RECORDS, shgId),
    []
  )
  let backendSchemaReady = false

  if (isSupabaseConfigured && supabase && shgId) {
    const [sbProducts, sbOrders, recRes, invRes, priceRes, linkRes, procRes, procRecRes] =
      await Promise.all([
        fetchSellerProductsForShg(shgId),
        fetchSellerOrdersFromSupabase(shgId),
        supabase
          .from('product_recipes')
          .select('*, recipe_ingredients (*)')
          .eq('shg_id', shgId),
        supabase.from('raw_material_inventory').select('*').eq('shg_id', shgId),
        supabase
          .from('raw_material_price_history')
          .select('*')
          .or(`shg_id.eq.${shgId},shg_id.is.null`)
          .order('observed_date', { ascending: false }),
        supabase
          .from('festival_product_links')
          .select('*')
          .eq('shg_id', shgId)
          .eq('festival_id', selectedFestival.id),
        supabase
          .from('procurement_recommendations')
          .select('*')
          .eq('shg_id', shgId)
          .eq('festival_id', selectedFestival.id),
        supabase
          .from('procurement_records')
          .select('*')
          .eq('shg_id', shgId)
          .order('purchased_date', { ascending: false })
          .limit(30),
      ])

    products = sbProducts
    orders = sbOrders

    if (!recRes.error && Array.isArray(recRes.data)) {
      backendSchemaReady = true
      recipes = recRes.data.map((r) => ({
        id: r.id,
        productId: r.product_id,
        yieldUnits: Number(r.yield_units) || 1,
        notes: r.notes || '',
        ingredients: Array.isArray(r.recipe_ingredients)
          ? r.recipe_ingredients.map((ing) => ({
              id: ing.id,
              ingredientName: ing.ingredient_name,
              ingredientNameOr: ing.ingredient_name_or || '',
              quantityPerUnit: Number(ing.quantity_per_unit),
              unit: ing.unit,
              wastagePercent: Number(ing.wastage_percent) || 0,
            }))
          : [],
      }))
    }
    if (!invRes.error && Array.isArray(invRes.data)) {
      inventory = invRes.data.map((row) => ({
        id: row.id,
        ingredientName: row.ingredient_name,
        ingredientNameOr: row.ingredient_name_or || '',
        unit: row.unit,
        currentStock: Number(row.current_stock) || 0,
        minStockLevel: Number(row.min_stock_level) || 0,
      }))
    }
    if (!priceRes.error && Array.isArray(priceRes.data)) {
      priceHistory = priceRes.data.map((row) => ({
        id: row.id,
        ingredientName: row.ingredient_name,
        supplierName: row.supplier_name || '',
        location: row.location || '',
        unit: row.unit,
        previousPrice: row.previous_price !== null ? Number(row.previous_price) : null,
        currentPrice: Number(row.current_price),
        priceChangePct: row.price_change_pct !== null ? Number(row.price_change_pct) : null,
        observedDate: row.observed_date,
        priceSource: row.price_source,
        notes: row.notes || '',
      }))
    }
    if (!linkRes.error && Array.isArray(linkRes.data)) {
      festivalLinks = linkRes.data.map((row) => ({
        id: row.id,
        festivalId: row.festival_id,
        productId: row.product_id,
        isPriority: Boolean(row.is_priority),
        seasonalMultiplier: Number(row.seasonal_multiplier) || 1,
      }))
    }
    if (!procRes.error && Array.isArray(procRes.data)) {
      savedProcurement = procRes.data.map((row) => ({
        id: row.id,
        festivalId: row.festival_id,
        ingredientName: row.ingredient_name,
        unit: row.unit,
        requiredQuantity: Number(row.required_quantity) || 0,
        availableQuantity: Number(row.available_quantity) || 0,
        recommendedPurchaseQty: Number(row.recommended_purchase_qty) || 0,
        editedPurchaseQty:
          row.edited_purchase_qty !== null ? Number(row.edited_purchase_qty) : null,
        estimatedUnitPrice:
          row.estimated_unit_price !== null ? Number(row.estimated_unit_price) : null,
        estimatedBudget: row.estimated_budget !== null ? Number(row.estimated_budget) : null,
        suggestedProcurementDate: row.suggested_procurement_date,
        demandPeriodLabel: row.demand_period_label,
        status: row.status,
        actualPurchasePrice:
          row.actual_purchase_price !== null ? Number(row.actual_purchase_price) : null,
        purchasedAt: row.purchased_at,
        notes: row.notes || '',
      }))
    }
    if (!procRecRes.error && Array.isArray(procRecRes.data)) {
      procurementRecords = procRecRes.data.map((row) => ({
        id: row.id,
        ingredientName: row.ingredient_name,
        unit: row.unit,
        quantityPurchased: Number(row.quantity_purchased) || 0,
        actualUnitPrice: Number(row.actual_unit_price) || 0,
        totalSpent: Number(row.total_spent) || 0,
        supplierName: row.supplier_name || '',
        purchasedDate: row.purchased_date,
      }))
    }
  }

  const forecasts = computeProductFestivalForecasts({
    festival: selectedFestival,
    products,
    orders,
    festivalProductLinks: festivalLinks,
  })
  const materialRequirements = computeRawMaterialRequirements({
    forecasts,
    recipes,
    inventory,
  })
  const { latestQuotesByKey, alerts } = buildPriceTrendsAndAlerts({
    festival: selectedFestival,
    materialRequirements,
    inventory,
    priceHistory,
  })
  const recommendations = buildProcurementRecommendations({
    festival: selectedFestival,
    materialRequirements,
    latestQuotesByKey,
    existingRecommendations: savedProcurement,
  })

  return {
    festivals,
    selectedFestival,
    festivalSource: festRes.source,
    backendSchemaReady,
    products,
    orders,
    recipes,
    inventory,
    priceHistory,
    festivalLinks,
    forecasts,
    materialRequirements,
    alerts,
    recommendations,
    procurementRecords,
    generatedAt: new Date().toISOString(),
  }
}

export async function triggerServerForecastGeneration({ festivalId }) {
  if (!isSupabaseConfigured || !supabase || !festivalId) {
    return { ok: true, mode: 'local' }
  }
  const { data, error } = await supabase.functions.invoke('predictive-demand-engine', {
    body: { action: 'generate_forecast', festivalId },
  })
  if (!error && data?.ok) {
    return { ok: true, mode: 'edge_function', result: data.result }
  }
  const rpcRes = await supabase.rpc('generate_shg_festival_forecast', {
    p_festival_id: festivalId,
  })
  if (!rpcRes.error && rpcRes.data?.ok) {
    return { ok: true, mode: 'rpc', result: rpcRes.data }
  }
  return { ok: true, mode: 'client_fallback', reason: rpcRes.error?.message || error?.message }
}

export async function saveProductRecipeBom({ shgId, productId, ingredients }) {
  const cleanIngredients = (Array.isArray(ingredients) ? ingredients : [])
    .filter((ing) => String(ing.ingredientName || '').trim() && Number(ing.quantityPerUnit) > 0)
    .map((ing) => ({
      ingredientName: ing.ingredientName.trim(),
      ingredientNameOr: String(ing.ingredientNameOr || '').trim(),
      quantityPerUnit: Number(ing.quantityPerUnit),
      unit: ing.unit || 'kg',
      wastagePercent: Math.min(100, Math.max(0, Number(ing.wastagePercent) || 0)),
    }))

  if (!isSupabaseConfigured || !supabase || !shgId) {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.RECIPES, shgId)
    const existing = readLocalJson(key, [])
    const next = existing.filter((r) => String(r.productId) !== String(productId))
    next.push({ id: `rec-${productId}`, productId, yieldUnits: 1, ingredients: cleanIngredients })
    writeLocalJson(key, next)
    return { ok: true }
  }

  const { data: recipeRow, error: recErr } = await supabase
    .from('product_recipes')
    .upsert({ shg_id: shgId, product_id: productId, yield_units: 1 }, { onConflict: 'shg_id,product_id' })
    .select('*')
    .single()

  if (recErr) {
    if (isMissingRelationError(recErr)) {
      const key = scopeLocalKey(DEMAND_STORAGE_KEYS.RECIPES, shgId)
      const existing = readLocalJson(key, [])
      const next = existing.filter((r) => String(r.productId) !== String(productId))
      next.push({ id: `rec-${productId}`, productId, yieldUnits: 1, ingredients: cleanIngredients })
      writeLocalJson(key, next)
      return { ok: true, localFallback: true }
    }
    return { ok: false, error: recErr.message }
  }

  await supabase.from('recipe_ingredients').delete().eq('recipe_id', recipeRow.id)
  if (cleanIngredients.length > 0) {
    const { error: ingErr } = await supabase.from('recipe_ingredients').insert(
      cleanIngredients.map((ing) => ({
        recipe_id: recipeRow.id,
        shg_id: shgId,
        ingredient_name: ing.ingredientName,
        ingredient_name_or: ing.ingredientNameOr,
        quantity_per_unit: ing.quantityPerUnit,
        unit: ing.unit,
        wastage_percent: ing.wastagePercent,
      }))
    )
    if (ingErr) return { ok: false, error: ingErr.message }
  }

  return { ok: true }
}

export async function saveRawMaterialInventoryItem({ shgId, item }) {
  const payload = {
    shg_id: shgId,
    ingredient_name: item.ingredientName.trim(),
    ingredient_name_or: String(item.ingredientNameOr || '').trim(),
    unit: item.unit || 'kg',
    current_stock: Math.max(0, Number(item.currentStock) || 0),
    min_stock_level: Math.max(0, Number(item.minStockLevel) || 0),
    last_restocked_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  if (!isSupabaseConfigured || !supabase || !shgId) {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.INVENTORY, shgId)
    const existing = readLocalJson(key, [])
    const idx = existing.findIndex(
      (x) =>
        x.ingredientName.trim().toLowerCase() === payload.ingredient_name.toLowerCase() &&
        x.unit === payload.unit
    )
    const rec = {
      id: existing[idx]?.id || `inv-${Date.now()}`,
      ingredientName: payload.ingredient_name,
      ingredientNameOr: payload.ingredient_name_or,
      unit: payload.unit,
      currentStock: payload.current_stock,
      minStockLevel: payload.min_stock_level,
    }
    if (idx >= 0) existing[idx] = rec
    else existing.push(rec)
    writeLocalJson(key, existing)
    return { ok: true }
  }

  const { data: existingRows, error: findErr } = await supabase
    .from('raw_material_inventory')
    .select('id')
    .eq('shg_id', shgId)
    .ilike('ingredient_name', payload.ingredient_name)
    .eq('unit', payload.unit)
    .limit(1)

  if (findErr && isMissingRelationError(findErr)) {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.INVENTORY, shgId)
    const existing = readLocalJson(key, [])
    existing.push({
      id: `inv-${Date.now()}`,
      ingredientName: payload.ingredient_name,
      ingredientNameOr: payload.ingredient_name_or,
      unit: payload.unit,
      currentStock: payload.current_stock,
      minStockLevel: payload.min_stock_level,
    })
    writeLocalJson(key, existing)
    return { ok: true, localFallback: true }
  }

  const existingId = existingRows?.[0]?.id
  const { error } = existingId
    ? await supabase.from('raw_material_inventory').update(payload).eq('id', existingId)
    : await supabase.from('raw_material_inventory').insert(payload)

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function recordMaterialPriceQuote({ shgId, userId, entry }) {
  const prevPrice =
    entry.previousPrice !== '' && entry.previousPrice !== null && entry.previousPrice !== undefined
      ? Number(entry.previousPrice)
      : null
  const currPrice = Number(entry.currentPrice)
  const changePct =
    prevPrice && prevPrice > 0 ? Number((((currPrice - prevPrice) / prevPrice) * 100).toFixed(2)) : null

  const row = {
    shg_id: shgId || null,
    ingredient_name: entry.ingredientName.trim(),
    supplier_name: String(entry.supplierName || '').trim(),
    location: String(entry.location || '').trim(),
    unit: entry.unit || 'kg',
    previous_price: prevPrice,
    current_price: currPrice,
    observed_date: entry.observedDate || new Date().toISOString().slice(0, 10),
    price_source: entry.priceSource || 'seller_quotation',
    notes: String(entry.notes || '').trim(),
    created_by: userId || null,
  }

  if (!isSupabaseConfigured || !supabase || !shgId) {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.PRICE_HISTORY, shgId)
    const existing = readLocalJson(key, [])
    existing.unshift({
      id: `price-${Date.now()}`,
      ingredientName: row.ingredient_name,
      supplierName: row.supplier_name,
      location: row.location,
      unit: row.unit,
      previousPrice: prevPrice,
      currentPrice: currPrice,
      priceChangePct: changePct,
      observedDate: row.observed_date,
      priceSource: row.price_source,
      notes: row.notes,
    })
    writeLocalJson(key, existing)
    return { ok: true }
  }

  const { error } = await supabase.from('raw_material_price_history').insert(row)
  if (error) {
    if (isMissingRelationError(error)) {
      const key = scopeLocalKey(DEMAND_STORAGE_KEYS.PRICE_HISTORY, shgId)
      const existing = readLocalJson(key, [])
      existing.unshift({
        id: `price-${Date.now()}`,
        ingredientName: row.ingredient_name,
        supplierName: row.supplier_name,
        location: row.location,
        unit: row.unit,
        previousPrice: prevPrice,
        currentPrice: currPrice,
        priceChangePct: changePct,
        observedDate: row.observed_date,
        priceSource: row.price_source,
        notes: row.notes,
      })
      writeLocalJson(key, existing)
      return { ok: true, localFallback: true }
    }
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

export async function updateProcurementRecommendationAction({
  shgId,
  userId,
  recommendation,
  nextStatus,
  editedQty,
  actualPurchasePrice,
  supplierName,
}) {
  const safeQty =
    editedQty !== undefined && editedQty !== null && editedQty !== ''
      ? Math.max(0, Number(editedQty))
      : recommendation.editedPurchaseQty ?? recommendation.recommendedPurchaseQty
  const safeActualPrice =
    actualPurchasePrice !== undefined && actualPurchasePrice !== null && actualPurchasePrice !== ''
      ? Math.max(0, Number(actualPurchasePrice))
      : recommendation.actualPurchasePrice ?? null

  const saveLocal = () => {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.PROCUREMENT, shgId)
    const list = readLocalJson(key, [])
    const idx = list.findIndex(
      (r) =>
        r.festivalId === recommendation.festivalId &&
        r.ingredientName.toLowerCase() === recommendation.ingredientName.toLowerCase() &&
        r.unit === recommendation.unit
    )
    const updatedItem = {
      ...recommendation,
      editedPurchaseQty: safeQty,
      status: nextStatus,
      actualPurchasePrice: safeActualPrice,
      purchasedAt: nextStatus === 'purchased' ? new Date().toISOString() : recommendation.purchasedAt,
    }
    if (idx >= 0) list[idx] = updatedItem
    else list.push(updatedItem)
    writeLocalJson(key, list)

    if (nextStatus === 'purchased' && safeQty > 0) {
      const recKey = scopeLocalKey(DEMAND_STORAGE_KEYS.PROCUREMENT_RECORDS, shgId)
      const recList = readLocalJson(recKey, [])
      recList.unshift({
        id: `prec-${Date.now()}`,
        ingredientName: recommendation.ingredientName,
        unit: recommendation.unit,
        quantityPurchased: safeQty,
        actualUnitPrice: safeActualPrice ?? recommendation.estimatedUnitPrice ?? 0,
        totalSpent: Number(
          (safeQty * (safeActualPrice ?? recommendation.estimatedUnitPrice ?? 0)).toFixed(2)
        ),
        supplierName: supplierName || recommendation.supplierName || '',
        purchasedDate: new Date().toISOString().slice(0, 10),
      })
      writeLocalJson(recKey, recList)
    }
  }

  if (!isSupabaseConfigured || !supabase || !shgId) {
    saveLocal()
    return { ok: true }
  }

  const isUuid = /^[0-9a-f-]{36}$/i.test(String(recommendation.id || ''))
  if (!isUuid) {
    // Upsert recommendation row if generated locally prior to server RPC
    const { data: inserted, error: insErr } = await supabase
      .from('procurement_recommendations')
      .insert({
        shg_id: shgId,
        forecast_run_id: crypto.randomUUID(),
        festival_id: recommendation.festivalId,
        ingredient_name: recommendation.ingredientName,
        unit: recommendation.unit,
        required_quantity: recommendation.requiredQuantity,
        available_quantity: recommendation.availableQuantity,
        recommended_purchase_qty: recommendation.recommendedPurchaseQty,
        edited_purchase_qty: safeQty,
        estimated_unit_price: recommendation.estimatedUnitPrice,
        estimated_budget:
          recommendation.estimatedUnitPrice !== null
            ? Number((safeQty * recommendation.estimatedUnitPrice).toFixed(2))
            : null,
        suggested_procurement_date: recommendation.suggestedProcurementDate,
        demand_period_label: recommendation.demandPeriodLabel,
        status: nextStatus,
        actual_purchase_price: safeActualPrice,
        purchased_at: nextStatus === 'purchased' ? new Date().toISOString() : null,
      })
      .select('id')
      .single()

    if (insErr) {
      if (isMissingRelationError(insErr)) {
        saveLocal()
        return { ok: true, localFallback: true }
      }
      return { ok: false, error: insErr.message }
    }
    recommendation = { ...recommendation, id: inserted.id }
  } else {
    const { error: updErr } = await supabase
      .from('procurement_recommendations')
      .update({
        edited_purchase_qty: safeQty,
        status: nextStatus,
        actual_purchase_price: safeActualPrice,
        purchased_at: nextStatus === 'purchased' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', recommendation.id)
      .eq('shg_id', shgId)

    if (updErr) return { ok: false, error: updErr.message }
  }

  if (nextStatus === 'purchased' && safeQty > 0) {
    const unitPrice = safeActualPrice ?? recommendation.estimatedUnitPrice ?? 0
    await supabase.from('procurement_records').insert({
      shg_id: shgId,
      recommendation_id: /^[0-9a-f-]{36}$/i.test(String(recommendation.id)) ? recommendation.id : null,
      festival_id: recommendation.festivalId,
      ingredient_name: recommendation.ingredientName,
      unit: recommendation.unit,
      quantity_purchased: safeQty,
      actual_unit_price: unitPrice,
      total_spent: Number((safeQty * unitPrice).toFixed(2)),
      supplier_name: supplierName || recommendation.supplierName || '',
      purchased_date: new Date().toISOString().slice(0, 10),
      logged_by: userId || null,
    })

    if (unitPrice > 0) {
      await recordMaterialPriceQuote({
        shgId,
        userId,
        entry: {
          ingredientName: recommendation.ingredientName,
          supplierName: supplierName || recommendation.supplierName || '',
          unit: recommendation.unit,
          previousPrice: recommendation.estimatedUnitPrice,
          currentPrice: unitPrice,
          priceSource: 'actual_purchase',
        },
      })
    }

    await supabase.from('demand_audit_logs').insert({
      shg_id: shgId,
      actor_user_id: userId || null,
      event_type: 'procurement_purchased',
      entity_table: 'procurement_recommendations',
      entity_id: /^[0-9a-f-]{36}$/i.test(String(recommendation.id)) ? recommendation.id : null,
      details_json: {
        ingredient: recommendation.ingredientName,
        qty: safeQty,
        unit: recommendation.unit,
        actual_unit_price: unitPrice,
      },
    })
  }

  return { ok: true }
}

export async function saveFestivalProductLink({ shgId, festivalId, productId, isPriority, seasonalMultiplier }) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    const key = scopeLocalKey(DEMAND_STORAGE_KEYS.FESTIVAL_LINKS, shgId)
    const list = readLocalJson(key, [])
    const next = list.filter(
      (l) => !(String(l.festivalId) === String(festivalId) && String(l.productId) === String(productId))
    )
    next.push({
      festivalId,
      productId,
      isPriority: Boolean(isPriority),
      seasonalMultiplier: Number(seasonalMultiplier) || 1,
    })
    writeLocalJson(key, next)
    return { ok: true }
  }

  const { error } = await supabase.from('festival_product_links').upsert(
    {
      festival_id: festivalId,
      shg_id: shgId,
      product_id: productId,
      is_priority: Boolean(isPriority),
      seasonal_multiplier: Number(seasonalMultiplier) || 1,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'festival_id,product_id' }
  )

  if (error) {
    if (isMissingRelationError(error)) {
      const key = scopeLocalKey(DEMAND_STORAGE_KEYS.FESTIVAL_LINKS, shgId)
      const list = readLocalJson(key, [])
      const next = list.filter(
        (l) => !(String(l.festivalId) === String(festivalId) && String(l.productId) === String(productId))
      )
      next.push({
        festivalId,
        productId,
        isPriority: Boolean(isPriority),
        seasonalMultiplier: Number(seasonalMultiplier) || 1,
      })
      writeLocalJson(key, next)
      return { ok: true, localFallback: true }
    }
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

export async function fetchAdminAggregatedDemand(festivalId) {
  if (!isSupabaseConfigured || !supabase || !festivalId) {
    return {
      source: 'local',
      totals: {
        participating_shgs: 0,
        total_demand_units: 0,
        total_units_to_produce: 0,
        total_expected_sales: 0,
      },
      by_product: [],
      by_district: [],
      combined_materials: [],
      price_observations: [],
    }
  }

  const { data, error } = await supabase.rpc('get_admin_aggregated_festival_demand', {
    p_festival_id: festivalId,
  })
  if (error || !data) {
    return {
      source: isMissingRelationError(error) ? 'schema_pending' : 'error',
      error: error?.message,
      totals: {
        participating_shgs: 0,
        total_demand_units: 0,
        total_units_to_produce: 0,
        total_expected_sales: 0,
      },
      by_product: [],
      by_district: [],
      combined_materials: [],
      price_observations: [],
    }
  }

  return { source: 'supabase', ...data }
}
