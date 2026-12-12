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
 * Validates Add / Edit Seller Product form fields.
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

  const stockNum = Number(form?.stockQuantity)
  if (
    form?.stockQuantity === '' ||
    !Number.isInteger(stockNum) ||
    stockNum < 0
  ) {
    errors.stockQuantity = 'val_sp_stock'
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
  if (String(form?.shelfLife || '').trim().length < 2) {
    errors.shelfLife = 'val_sp_shelf'
  }
  if (String(form?.packaging || '').trim().length < 2) {
    errors.packaging = 'val_sp_packaging'
  }

  return errors
}
