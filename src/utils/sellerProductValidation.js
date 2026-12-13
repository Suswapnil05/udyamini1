export const PRODUCT_IMAGE_MAX_BYTES = 2 * 1024 * 1024 // 2 MB per image
export const PRODUCT_IMAGE_MAX_COUNT = 5
export const ACCEPTED_PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Validates selected seller product images client-side.
 * Previews use local browser Object URLs only (never fake Supabase upload URLs).
 */
export function validateSellerProductImage(file) {
  if (!file) return { valid: false, errorKey: 'val_sp_img_invalid' }
  if (!ACCEPTED_PRODUCT_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, errorKey: 'val_sp_img_type' }
  }
  if (file.size <= 0 || file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return { valid: false, errorKey: 'val_sp_img_size' }
  }
  return { valid: true, errorKey: '' }
}

/**
 * Validates Add / Edit Seller Product form fields with conditional Made-to-Order
 * and Perishable requirements so non-perishable / In-Stock items don't require expiry or prep fields.
 */
export function validateSellerProductForm(form) {
  const errors = {}

  if (String(form?.nameEn || '').trim().length < 2) {
    errors.nameEn = 'val_sp_name_en'
  }
  if (String(form?.nameOr || '').trim().length < 2) {
    errors.nameOr = 'val_sp_name_or'
  }
  if (!String(form?.category || '').trim()) {
    errors.category = 'val_sp_category'
  }
  if (String(form?.descriptionEn || '').trim().length < 10) {
    errors.descriptionEn = 'val_sp_desc_en'
  }
  if (String(form?.descriptionOr || '').trim().length < 6) {
    errors.descriptionOr = 'val_sp_desc_or'
  }

  const priceNum = Number(form?.price)
  if (form?.price === '' || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.price = 'val_sp_price'
  }

  if (form?.originalPrice !== '' && form?.originalPrice !== undefined && form?.originalPrice !== null) {
    const origNum = Number(form.originalPrice)
    if (Number.isNaN(origNum) || origNum < priceNum) {
      errors.originalPrice = 'val_sp_orig_price'
    }
  }

  const isMadeToOrder = form?.fulfillmentType === 'made_to_order'
  const stockRaw = form?.stockQuantity
  if (!isMadeToOrder) {
    const stockNum = Number(stockRaw)
    if (stockRaw === '' || !Number.isInteger(stockNum) || stockNum < 0) {
      errors.stockQuantity = 'val_sp_stock'
    }
  } else if (stockRaw !== '' && stockRaw !== undefined && stockRaw !== null) {
    const stockNum = Number(stockRaw)
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      errors.stockQuantity = 'val_sp_stock'
    }
  }

  if (isMadeToOrder) {
    const prepNum = Number(form?.preparationTimeDays)
    if (form?.preparationTimeDays === '' || !Number.isInteger(prepNum) || prepNum < 1) {
      errors.preparationTimeDays = 'val_sp_prep_days'
    }
    const dispatchNum = Number(form?.dispatchTimeDays)
    if (form?.dispatchTimeDays === '' || !Number.isInteger(dispatchNum) || dispatchNum < 0) {
      errors.dispatchTimeDays = 'val_sp_dispatch_days'
    }
    const minQtyNum = Math.max(1, Number(form?.minOrderQuantity) || 1)
    if (form?.maximumOrderQuantity !== '' && form?.maximumOrderQuantity !== undefined) {
      const maxQtyNum = Number(form.maximumOrderQuantity)
      if (!Number.isInteger(maxQtyNum) || maxQtyNum < minQtyNum) {
        errors.maximumOrderQuantity = 'val_sp_stock'
      }
    }
    if (form?.supportsDelivery === false && form?.supportsPickup === false) {
      errors.supportsDelivery = 'val_sp_stock'
    }
  }

  if (form?.isPerishable) {
    const shelfDaysNum = Number(form?.shelfLifeDays)
    if (form?.shelfLifeDays === '' || !Number.isInteger(shelfDaysNum) || shelfDaysNum < 1) {
      errors.shelfLifeDays = 'val_sp_shelf_days'
    }
    if (String(form?.shelfLife || '').trim().length < 2) {
      errors.shelfLife = 'val_sp_shelf'
    }
  }

  if (String(form?.ingredients || '').trim().length < 3) {
    errors.ingredients = 'val_sp_ingredients'
  }
  if (String(form?.weightSize || '').trim().length < 2) {
    errors.weightSize = 'val_sp_weight'
  }
  if (String(form?.craftDetails || '').trim().length < 5) {
    errors.craftDetails = 'val_sp_craft'
  }
  if (String(form?.packaging || form?.shippingInfo || '').trim().length < 2) {
    errors.packaging = 'val_sp_packaging'
  }

  return errors
}
