export const CATEGORY_IMAGE_MAX_BYTES = 2 * 1024 * 1024 // 2 MB
export const ACCEPTED_CATEGORY_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Normalizes raw text into a clean URL-safe lowercase kebab-case slug.
 */
export function slugifyCategoryName(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Validates category image uploads locally (type + size only, never creates fake remote URLs).
 */
export function validateCategoryImageFile(file) {
  if (!file) return { valid: false, errorKey: 'admc_val_img_invalid' }
  if (!ACCEPTED_CATEGORY_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, errorKey: 'admc_val_img_type' }
  }
  if (file.size <= 0 || file.size > CATEGORY_IMAGE_MAX_BYTES) {
    return { valid: false, errorKey: 'admc_val_img_size' }
  }
  return { valid: true, errorKey: '' }
}

/**
 * Checks whether `candidateParentId` is the target category itself or one of its descendants
 * to prevent self-parenting and circular category trees.
 */
export function isCircularCategoryParent(categories, categoryId, candidateParentId) {
  if (!candidateParentId) return false
  if (!categoryId) return false
  if (candidateParentId === categoryId) return true

  const byId = new Map((Array.isArray(categories) ? categories : []).map((c) => [c.id, c]))
  const visited = new Set([categoryId])
  let cursor = candidateParentId

  while (cursor) {
    if (visited.has(cursor)) return true
    visited.add(cursor)
    const node = byId.get(cursor)
    cursor = node?.parentId || null
  }
  return false
}

/**
 * Collects all descendant category IDs of `categoryId` for hierarchy filtering/UI guards.
 */
export function getDescendantCategoryIds(categories, categoryId) {
  const arr = Array.isArray(categories) ? categories : []
  const descendants = new Set()
  const queue = [categoryId]

  while (queue.length > 0) {
    const current = queue.shift()
    arr.forEach((cat) => {
      if (cat.parentId === current && !descendants.has(cat.id)) {
        descendants.add(cat.id)
        queue.push(cat.id)
      }
    })
  }
  return descendants
}

/**
 * Validates Add / Edit Category form inputs including duplicate slug/name checks
 * and circular hierarchy prevention.
 */
export function validateAdminCategoryForm(form, existingCategories = [], editingId = null) {
  const errors = {}
  const nameEn = String(form?.nameEn || '').trim()
  const nameOr = String(form?.nameOr || '').trim()
  const slug = slugifyCategoryName(form?.slug || nameEn)
  const parentId = form?.parentId ? String(form.parentId).trim() : null

  if (nameEn.length < 2) {
    errors.nameEn = 'admc_val_name_en'
  }

  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.slug = 'admc_val_slug_format'
  }

  const others = (Array.isArray(existingCategories) ? existingCategories : []).filter(
    (c) => c.id !== editingId
  )

  if (slug && others.some((c) => String(c.slug || c.id).toLowerCase() === slug)) {
    errors.slug = 'admc_val_slug_dup'
  }

  if (nameEn && others.some((c) => String(c.nameEn || '').trim().toLowerCase() === nameEn.toLowerCase())) {
    errors.nameEn = 'admc_val_name_dup'
  }

  if (nameOr && others.some((c) => String(c.nameOr || '').trim() === nameOr)) {
    errors.nameOr = 'admc_val_name_or_dup'
  }

  if (parentId) {
    if (editingId && parentId === editingId) {
      errors.parentId = 'admc_val_self_parent'
    } else if (editingId && isCircularCategoryParent(existingCategories, editingId, parentId)) {
      errors.parentId = 'admc_val_circular_parent'
    } else if (!others.some((c) => c.id === parentId)) {
      errors.parentId = 'admc_val_parent_missing'
    }
  }

  const orderVal = Number(form?.displayOrder)
  if (form?.displayOrder === '' || Number.isNaN(orderVal) || !Number.isInteger(orderVal) || orderVal < 1) {
    errors.displayOrder = 'admc_val_display_order'
  }

  return {
    errors,
    normalizedSlug: slug,
  }
}

/**
 * Dependency guard before category deletion: blocks deletion if any child subcategories
 * or assigned products still reference the category.
 */
export function validateCategoryDeletion({ categories = [], categoryId, assignedProductsCount = 0 }) {
  const childCategories = (Array.isArray(categories) ? categories : []).filter(
    (c) => c.parentId === categoryId
  )
  const hasChildren = childCategories.length > 0
  const hasProducts = Number(assignedProductsCount) > 0

  return {
    canDelete: !hasChildren && !hasProducts,
    hasChildren,
    childCount: childCategories.length,
    hasProducts,
    productCount: Number(assignedProductsCount) || 0,
  }
}
