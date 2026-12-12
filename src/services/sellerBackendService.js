import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  resolvePublicStorageUrl,
  STORAGE_BUCKETS,
  uploadPrivateShgDocument,
  uploadProductImage,
} from './storageService'

function slugifyProduct(nameEn) {
  const base =
    String(nameEn || 'udyamini-product')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'udyamini-product'
  const suffix = Math.floor(1000 + Math.random() * 9000)
  return `${base}-${suffix}`
}

export async function submitShgApplicationToSupabase({ userId, draft }) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { ok: false, error: 'Authentication and Supabase backend are required.' }
  }

  let photoDocPath = null
  let photoDocName = draft.photoDocument?.name || null
  if (draft.photoDocument?._rawFile) {
    const uploadedPhoto = await uploadPrivateShgDocument({
      userId,
      docType: 'shg-photo',
      file: draft.photoDocument._rawFile,
    })
    if (!uploadedPhoto.ok) {
      return { ok: false, error: uploadedPhoto.error }
    }
    photoDocPath = uploadedPhoto.storagePath
    photoDocName = uploadedPhoto.fileName
  }

  let certDocPath = null
  let certDocName = draft.certificateDocument?.name || null
  if (draft.certificateDocument?._rawFile) {
    const uploadedCert = await uploadPrivateShgDocument({
      userId,
      docType: 'shg-certificate',
      file: draft.certificateDocument._rawFile,
    })
    if (!uploadedCert.ok) {
      return { ok: false, error: uploadedCert.error }
    }
    certDocPath = uploadedCert.storagePath
    certDocName = uploadedCert.fileName
  }

  const { data, error } = await supabase
    .from('shg_applications')
    .insert({
      applicant_user_id: userId,
      shg_name: draft.shgName.trim(),
      registration_number: draft.registrationNumber.trim(),
      established_year: Number(draft.establishedYear) || null,
      member_count: Number(draft.memberCount) || 1,
      shg_category: draft.shgCategory || '',
      contact_name: draft.contactName.trim(),
      mobile: draft.mobile.trim(),
      email: draft.email.trim(),
      district: draft.district,
      block: draft.block.trim(),
      gram_panchayat: draft.gramPanchayat.trim(),
      village_town: draft.villageTown.trim(),
      full_address: draft.fullAddress.trim(),
      pin_code: draft.pinCode.trim(),
      main_category: draft.mainCategory || '',
      products_to_sell: draft.productsToSell.trim(),
      short_description: draft.shortDescription.trim(),
      business_experience: draft.businessExperience || '',
      photo_doc_path: photoDocPath,
      photo_doc_name: photoDocName,
      certificate_doc_path: certDocPath,
      certificate_doc_name: certDocName,
      declaration_accepted: Boolean(draft.declarationAccepted),
      status: 'pending_review',
    })
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to submit application.' }
  }

  return {
    ok: true,
    application: {
      id: data.id,
      applicationId: data.application_code,
      submittedAt: data.submitted_at,
      isPrototypeApplication: false,
      status: data.status,
      shgName: data.shg_name,
      registrationNumber: data.registration_number,
      establishedYear: data.established_year,
      memberCount: data.member_count,
      shgCategory: data.shg_category,
      contactName: data.contact_name,
      mobile: data.mobile,
      email: data.email,
      district: data.district,
      block: data.block,
      gramPanchayat: data.gram_panchayat,
      villageTown: data.village_town,
      fullAddress: data.full_address,
      pinCode: data.pin_code,
      mainCategory: data.main_category,
      productsToSell: data.products_to_sell,
      shortDescription: data.short_description,
      businessExperience: data.business_experience,
      photoDocument: data.photo_doc_name
        ? { name: data.photo_doc_name, storagePath: data.photo_doc_path }
        : null,
      certificateDocument: data.certificate_doc_name
        ? { name: data.certificate_doc_name, storagePath: data.certificate_doc_path }
        : null,
    },
  }
}

function mapDbProductToSellerProduct(row) {
  const sortedImages = Array.isArray(row.product_images)
    ? [...row.product_images].sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    : []

  const images = sortedImages.map((img) => ({
    id: img.id,
    name: img.alt_text || 'product-image',
    storagePath: img.storage_path,
    previewUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, img.storage_path),
  }))

  if (images.length === 0 && row.primary_image_path) {
    images.push({
      id: `primary-${row.id}`,
      name: row.name_en,
      storagePath: row.primary_image_path,
      previewUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, row.primary_image_path),
    })
  }

  const rawAvailability = row.availability || 'instock'
  const fulfillmentType =
    row.fulfillment_type || (rawAvailability === 'mto' ? 'made_to_order' : 'in_stock')
  const isPerishable =
    typeof row.is_perishable === 'boolean'
      ? row.is_perishable
      : ['pitha', 'sweets', 'pickles'].includes(row.categories?.slug || '')

  return {
    id: row.id,
    dbId: row.id,
    productCode: row.product_code,
    slug: row.slug,
    shgId: row.shg_id,
    applicationId: row.shg_id,
    nameEn: row.name_en,
    nameOr: row.name_or || '',
    category: row.categories?.slug || 'other',
    subcategory: row.subcategory || '',
    descriptionEn: row.description_en || '',
    descriptionOr: row.description_or || '',
    price: Number(row.price) || 0,
    originalPrice: row.original_price !== null ? Number(row.original_price) : null,
    stockQuantity: Number(row.stock_quantity ?? 0),
    sku: row.sku || '',
    fulfillmentType,
    isPerishable,
    preparationTimeDays:
      row.preparation_time_days !== null && row.preparation_time_days !== undefined
        ? String(row.preparation_time_days)
        : '',
    dispatchTimeDays:
      row.dispatch_time_days !== null && row.dispatch_time_days !== undefined
        ? String(row.dispatch_time_days)
        : '1',
    shelfLifeDays:
      row.shelf_life_days !== null && row.shelf_life_days !== undefined
        ? String(row.shelf_life_days)
        : '',
    minOrderQuantity:
      row.minimum_order_quantity !== null && row.minimum_order_quantity !== undefined
        ? String(row.minimum_order_quantity)
        : row.min_order_quantity !== null && row.min_order_quantity !== undefined
          ? String(row.min_order_quantity)
          : '1',
    maximumOrderQuantity:
      row.maximum_order_quantity !== null && row.maximum_order_quantity !== undefined
        ? String(row.maximum_order_quantity)
        : '25',
    quantityUnit: row.quantity_unit || row.unit_en || 'pack',
    preparationTimeMinutes:
      row.preparation_time_minutes !== null && row.preparation_time_minutes !== undefined
        ? String(row.preparation_time_minutes)
        : '180',
    additionalPrepMinutesPerUnit:
      row.additional_prep_minutes_per_unit !== null &&
      row.additional_prep_minutes_per_unit !== undefined
        ? String(row.additional_prep_minutes_per_unit)
        : '15',
    dailyProductionCapacity:
      row.daily_production_capacity !== null && row.daily_production_capacity !== undefined
        ? String(row.daily_production_capacity)
        : String(row.stock_quantity ?? 25),
    minimumAdvanceOrderMinutes:
      row.minimum_advance_order_minutes !== null &&
      row.minimum_advance_order_minutes !== undefined
        ? String(row.minimum_advance_order_minutes)
        : '60',
    shelfLifeHours:
      row.shelf_life_hours !== null && row.shelf_life_hours !== undefined
        ? String(row.shelf_life_hours)
        : row.shelf_life_days
          ? String(Number(row.shelf_life_days) * 24)
          : '',
    supportsDelivery: row.supports_delivery !== false,
    supportsPickup: row.supports_pickup !== false,
    orderCutoffTime: row.order_cutoff_time ? String(row.order_cutoff_time).slice(0, 5) : '18:00',
    seasonalAvailability: row.seasonal_availability || 'year_round',
    specialInstructionsHint: row.special_instructions_hint || '',
    ingredients: Array.isArray(row.ingredients) ? row.ingredients.join(', ') : '',
    weightSize: row.weight_size || row.unit_en || '',
    craftDetails: row.craft_details || '',
    shelfLife: row.shelf_life || '',
    packaging: row.packaging || '',
    shippingInfo: row.packaging || '',
    images,
    status: row.is_published ? 'published' : 'draft',
    moderationStatus: row.moderation_status || 'approved',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    fromSupabase: true,
  }
}

export async function fetchSellerProductsForShg(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) return []
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories (slug, name_en, name_or),
      product_images (id, storage_path, alt_text, is_primary, display_order)
    `
    )
    .eq('shg_id', shgId)
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return []
  return data.map(mapDbProductToSellerProduct)
}

export async function findSellerProductFromSupabase(productId, shgId) {
  if (!isSupabaseConfigured || !supabase || !productId || !shgId) return null
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories (slug, name_en, name_or),
      product_images (id, storage_path, alt_text, is_primary, display_order)
    `
    )
    .eq('id', productId)
    .eq('shg_id', shgId)
    .maybeSingle()

  if (error || !data) return null
  return mapDbProductToSellerProduct(data)
}

export async function saveSellerProductToSupabase({
  userId,
  shg,
  existingProduct,
  formValues,
  targetStatus,
}) {
  if (!isSupabaseConfigured || !supabase || !userId || !shg?.id) {
    return { ok: false, error: 'Verified SHG seller account is required.' }
  }

  const wantPublish = targetStatus === 'published'
  if (wantPublish && (shg.verification_status !== 'approved' || shg.account_status !== 'active')) {
    return {
      ok: false,
      error: 'Your SHG must be approved and active before publishing products.',
    }
  }

  const categorySlug = formValues.category || 'pitha'
  let { data: categoryRow } = await supabase
    .from('categories')
    .select('id, slug')
    .eq('slug', categorySlug)
    .maybeSingle()

  if (!categoryRow) {
    const { data: fallbackCat } = await supabase
      .from('categories')
      .select('id, slug')
      .order('display_order', { ascending: true })
      .limit(1)
      .maybeSingle()
    categoryRow = fallbackCat
  }

  if (!categoryRow?.id) {
    return { ok: false, error: 'No matching marketplace category found.' }
  }

  const rawImages = Array.isArray(formValues.images) ? formValues.images : []
  const uploadedPaths = []

  for (const img of rawImages) {
    if (img._rawFile) {
      const uploaded = await uploadProductImage({ userId, file: img._rawFile })
      if (!uploaded.ok) {
        return { ok: false, error: uploaded.error }
      }
      uploadedPaths.push({
        storage_path: uploaded.storagePath,
        alt_text: img.name || formValues.nameEn.trim(),
      })
    } else if (img.storagePath) {
      uploadedPaths.push({
        storage_path: img.storagePath,
        alt_text: img.name || formValues.nameEn.trim(),
      })
    }
  }

  const primaryPath =
    uploadedPaths[0]?.storage_path || '/images/traditional-pitha-platter.jpg'
  const ingredientsList = String(formValues.ingredients || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const isMadeToOrder = formValues.fulfillmentType === 'made_to_order'
  const isPerishable = Boolean(formValues.isPerishable)
  const stockQty = Math.max(0, Number(formValues.stockQuantity) || 0)
  const derivedAvailability = isMadeToOrder ? 'mto' : stockQty > 0 ? 'instock' : 'out_of_stock'
  const shippingNotes = String(formValues.shippingInfo || formValues.packaging || '').trim()

  const basePayload = {
    shg_id: shg.id,
    category_id: categoryRow.id,
    name_en: formValues.nameEn.trim(),
    name_or: formValues.nameOr.trim(),
    subtitle_en:
      String(formValues.subcategory || '').trim() ||
      formValues.weightSize.trim() ||
      formValues.descriptionEn.trim().slice(0, 80),
    description_en: formValues.descriptionEn.trim(),
    description_or: formValues.descriptionOr.trim(),
    sku: String(formValues.sku || '').trim(),
    price: Number(formValues.price),
    original_price:
      formValues.originalPrice !== '' && formValues.originalPrice !== null
        ? Number(formValues.originalPrice)
        : null,
    unit_en: formValues.weightSize.trim() || 'pack',
    weight_size: formValues.weightSize.trim(),
    stock_quantity: stockQty,
    availability: derivedAvailability,
    district: shg.district || 'Odisha',
    ingredients: ingredientsList,
    craft_details: formValues.craftDetails.trim(),
    shelf_life: isPerishable ? formValues.shelfLife.trim() : '',
    packaging: shippingNotes,
    primary_image_path: primaryPath,
    is_published: wantPublish,
  }

  const extendedPayload = {
    ...basePayload,
    subcategory: String(formValues.subcategory || '').trim() || null,
    fulfillment_type: isMadeToOrder ? 'made_to_order' : 'in_stock',
    is_perishable: isPerishable,
    preparation_time_days:
      isMadeToOrder && formValues.preparationTimeDays !== ''
        ? Math.max(0, Number(formValues.preparationTimeDays) || 0)
        : null,
    dispatch_time_days:
      formValues.dispatchTimeDays !== ''
        ? Math.max(0, Number(formValues.dispatchTimeDays) || 0)
        : null,
    shelf_life_days:
      isPerishable && formValues.shelfLifeDays !== ''
        ? Math.max(1, Number(formValues.shelfLifeDays) || 1)
        : null,
    min_order_quantity: Math.max(1, Number(formValues.minOrderQuantity) || 1),
  }

  const mtoExtendedPayload = {
    ...extendedPayload,
    minimum_order_quantity: Math.max(1, Number(formValues.minOrderQuantity) || 1),
    maximum_order_quantity: Math.max(
      Math.max(1, Number(formValues.minOrderQuantity) || 1),
      Number(formValues.maximumOrderQuantity) || 25
    ),
    quantity_unit: String(formValues.quantityUnit || 'pack').trim() || 'pack',
    preparation_time_minutes: isMadeToOrder
      ? Math.max(15, Number(formValues.preparationTimeMinutes) || 180)
      : null,
    additional_prep_minutes_per_unit: isMadeToOrder
      ? Math.max(0, Number(formValues.additionalPrepMinutesPerUnit) || 15)
      : null,
    daily_production_capacity: isMadeToOrder
      ? Math.max(1, Number(formValues.dailyProductionCapacity || stockQty) || 25)
      : stockQty,
    minimum_advance_order_minutes: isMadeToOrder
      ? Math.max(0, Number(formValues.minimumAdvanceOrderMinutes) || 60)
      : 0,
    shelf_life_hours:
      isPerishable && (formValues.shelfLifeHours || formValues.shelfLifeDays)
        ? Math.max(
            1,
            Number(formValues.shelfLifeHours) ||
              (Number(formValues.shelfLifeDays) || 1) * 24
          )
        : null,
    supports_delivery: Boolean(formValues.supportsDelivery ?? true),
    supports_pickup: Boolean(formValues.supportsPickup ?? true),
    order_cutoff_time: String(formValues.orderCutoffTime || '18:00').slice(0, 5) + ':00',
    seasonal_availability: String(formValues.seasonalAvailability || 'year_round'),
    special_instructions_hint: String(formValues.specialInstructionsHint || '').trim(),
  }

  const runPersist = async (payloadToSave) => {
    if (existingProduct?.id) {
      return supabase
        .from('products')
        .update(payloadToSave)
        .eq('id', existingProduct.id)
        .eq('shg_id', shg.id)
        .select('*')
        .single()
    }
    return supabase
      .from('products')
      .insert({
        ...payloadToSave,
        slug: slugifyProduct(formValues.nameEn),
      })
      .select('*')
      .single()
  }

  let { data: savedRow, error: saveError } = await runPersist(mtoExtendedPayload)
  // Graceful fallback if DB migration for new MTO columns has not yet been applied
  if (saveError && /column .* does not exist|schema cache/i.test(saveError.message || '')) {
    const extRetry = await runPersist(extendedPayload)
    savedRow = extRetry.data
    saveError = extRetry.error
    if (saveError && /column .* does not exist|schema cache/i.test(saveError.message || '')) {
      const retry = await runPersist(basePayload)
      savedRow = retry.data
      saveError = retry.error
    }
  }

  if (saveError) return { ok: false, error: saveError.message }

  if (savedRow?.id && uploadedPaths.length > 0) {
    await supabase.from('product_images').delete().eq('product_id', savedRow.id)
    await supabase.from('product_images').insert(
      uploadedPaths.map((img, idx) => ({
        product_id: savedRow.id,
        storage_path: img.storage_path,
        alt_text: img.alt_text,
        is_primary: idx === 0,
        display_order: idx,
      }))
    )
  }

  return { ok: true, product: savedRow }
}

export async function toggleSellerProductPublishInSupabase({ productId, shgId, nextPublished }) {
  if (!isSupabaseConfigured || !supabase || !productId || !shgId) {
    return { ok: false, error: 'Missing product or SHG context.' }
  }
  const { data, error } = await supabase
    .from('products')
    .update({ is_published: Boolean(nextPublished) })
    .eq('id', productId)
    .eq('shg_id', shgId)
    .select('id, is_published')
    .single()
  if (error) return { ok: false, error: error.message }
  return { ok: true, data }
}

export async function updateSellerProductStockInSupabase({ productId, shgId, stockQuantity }) {
  if (!isSupabaseConfigured || !supabase || !productId || !shgId) {
    return { ok: false, error: 'Missing product or SHG context.' }
  }
  const safeQty = Math.max(0, Number(stockQuantity) || 0)
  const { data: currentRow } = await supabase
    .from('products')
    .select('availability')
    .eq('id', productId)
    .eq('shg_id', shgId)
    .maybeSingle()

  const nextAvailability =
    currentRow?.availability === 'mto' ? 'mto' : safeQty > 0 ? 'instock' : 'out_of_stock'

  const { data, error } = await supabase
    .from('products')
    .update({
      stock_quantity: safeQty,
      availability: nextAvailability,
    })
    .eq('id', productId)
    .eq('shg_id', shgId)
    .select('id, stock_quantity')
    .single()
  if (error) return { ok: false, error: error.message }
  return { ok: true, data }
}

export async function deleteSellerProductFromSupabase({ productId, shgId }) {
  if (!isSupabaseConfigured || !supabase || !productId || !shgId) {
    return { ok: false, error: 'Missing product or SHG context.' }
  }
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId)
    .eq('shg_id', shgId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

function mapDbShgOrderToSellerOrder(row) {
  const addr = row.shipping_address || {}
  const fullAddr = [addr.addressLine, addr.landmark, row.shipping_district, addr.state, row.shipping_pin_code]
    .filter(Boolean)
    .join(', ')

  return {
    id: row.id,
    dbShgOrderId: row.id,
    orderId: row.shg_order_number || row.orders?.order_number || row.id,
    parentOrderNumber: row.orders?.order_number || '',
    applicationId: row.shg_id,
    shgId: row.shg_id,
    orderDate: row.orders?.placed_at || row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      mobile: row.customer_mobile,
      address: fullAddr,
      district: row.shipping_district,
      pinCode: row.shipping_pin_code,
    },
    shipping: {
      shipmentStatus: row.shipment_status || 'new_order',
      courierName: row.courier_partner || '',
      trackingNumber: row.tracking_id || '',
      estimatedDelivery: row.expected_delivery_date || '',
    },
    paymentMethod: row.payment_method,
    status: row.status,
    totalAmount: Number(row.items_subtotal) || 0,
    totals: {
      subtotal: Number(row.items_subtotal) || 0,
      deliveryCharge: 0,
      totalPayable: Number(row.items_subtotal) || 0,
    },
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    items: Array.isArray(row.order_items)
      ? row.order_items.map((it) => ({
          id: it.product_id,
          productId: it.product_id,
          name: it.product_name_en,
          nameEn: it.product_name_en,
          nameOr: it.product_name_or || it.product_name_en,
          unitPrice: Number(it.unit_price) || 0,
          price: Number(it.unit_price) || 0,
          quantity: Number(it.quantity) || 1,
          subtotal: Number(it.line_subtotal) || 0,
          image: resolvePublicStorageUrl(
            STORAGE_BUCKETS.PRODUCT_IMAGES,
            it.image_path || '/images/traditional-pitha-platter.jpg'
          ),
        }))
      : [],
    isDemoData: false,
    fromSupabase: true,
  }
}

export async function fetchSellerOrdersFromSupabase(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) return []
  const { data, error } = await supabase
    .from('shg_orders')
    .select('*, order_items (*), orders (order_number, placed_at)')
    .eq('shg_id', shgId)
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return []
  return data.map(mapDbShgOrderToSellerOrder)
}

export async function findSellerOrderFromSupabase(orderIdOrCode, shgId) {
  if (!isSupabaseConfigured || !supabase || !orderIdOrCode || !shgId) return null
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderIdOrCode)
  let query = supabase
    .from('shg_orders')
    .select('*, order_items (*), orders (order_number, placed_at)')
    .eq('shg_id', shgId)

  query = isUuid ? query.eq('id', orderIdOrCode) : query.eq('shg_order_number', orderIdOrCode)
  const { data, error } = await query.maybeSingle()
  if (error || !data) return null
  return mapDbShgOrderToSellerOrder(data)
}

export async function transitionSellerOrderStatusInSupabase({ shgOrderId, nextStatus, note }) {
  if (!isSupabaseConfigured || !supabase || !shgOrderId) {
    return { ok: false, error: 'Missing order or Supabase context.' }
  }
  const { data, error } = await supabase.rpc('update_shg_order_status', {
    p_shg_order_id: shgOrderId,
    p_next_status: nextStatus,
    p_note: note || null,
  })
  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to update order status.' }
  }
  return { ok: true, data }
}
