import { resolvePublicStorageUrl, STORAGE_BUCKETS } from '../services/storageService'

/**
 * Resolves the canonical primary image and ordered gallery list for a single product
 * using `products.primary_image_path` and `product_images` belonging exclusively to that product.
 */
export function resolveCanonicalProductImages({
  primaryImagePath = '',
  productImages = [],
  productName = '',
} = {}) {
  const sortedRows = Array.isArray(productImages)
    ? [...productImages].sort((a, b) => {
        const primaryDiff = (b?.is_primary ? 1 : 0) - (a?.is_primary ? 1 : 0)
        if (primaryDiff !== 0) return primaryDiff
        return (Number(a?.display_order ?? 0) || 0) - (Number(b?.display_order ?? 0) || 0)
      })
    : []

  const seenUrls = new Set()
  const gallery = []

  for (const row of sortedRows) {
    const rawPath = String(row?.storage_path || row?.src || '').trim()
    if (!rawPath) continue
    const resolvedSrc = resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, rawPath)
    if (!resolvedSrc || seenUrls.has(resolvedSrc)) continue
    seenUrls.add(resolvedSrc)
    gallery.push({
      src: resolvedSrc,
      alt: String(row?.alt_text || row?.alt || productName || 'UDYAMINI product').trim(),
      isPrimary: Boolean(row?.is_primary),
      displayOrder: Number(row?.display_order ?? gallery.length) || 0,
    })
  }

  const trimmedPrimary = String(primaryImagePath || '').trim()
  const resolvedPrimaryFromCol = trimmedPrimary
    ? resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, trimmedPrimary)
    : ''

  const primaryFromRows = gallery.find((item) => item.isPrimary)?.src || gallery[0]?.src || ''
  const canonicalPrimary = resolvedPrimaryFromCol || primaryFromRows || ''

  if (canonicalPrimary) {
    const existingIndex = gallery.findIndex((item) => item.src === canonicalPrimary)
    if (existingIndex > 0) {
      const [match] = gallery.splice(existingIndex, 1)
      gallery.unshift({ ...match, isPrimary: true })
    } else if (existingIndex === -1) {
      gallery.unshift({
        src: canonicalPrimary,
        alt: String(productName || 'UDYAMINI product').trim(),
        isPrimary: true,
        displayOrder: 0,
      })
    } else if (gallery[0]) {
      gallery[0] = { ...gallery[0], isPrimary: true }
    }
  }

  return {
    image: canonicalPrimary,
    fallbackImage: '',
    gallery,
  }
}

/**
 * Normalizes gallery items (`string` or `{ src, alt }`) into clean `{ src, alt }` objects
 * and guarantees the product's primary image is always first when provided.
 */
export function normalizeGalleryList(gallery = [], productName = '', primaryImage = '') {
  const seen = new Set()
  const normalized = []

  const list = Array.isArray(gallery) ? gallery : []
  for (const entry of list) {
    const rawSrc = typeof entry === 'string' ? entry : entry?.src || entry?.previewUrl || entry?.url || ''
    const src = String(rawSrc || '').trim()
    if (!src || seen.has(src)) continue
    seen.add(src)
    normalized.push({
      src,
      alt:
        (typeof entry === 'object' && entry?.alt ? String(entry.alt).trim() : '') ||
        String(productName || 'UDYAMINI product').trim(),
      isPrimary: typeof entry === 'object' ? Boolean(entry?.isPrimary) : false,
    })
  }

  const cleanPrimary = String(primaryImage || '').trim()
  if (cleanPrimary) {
    const idx = normalized.findIndex((item) => item.src === cleanPrimary)
    if (idx > 0) {
      const [match] = normalized.splice(idx, 1)
      normalized.unshift({ ...match, isPrimary: true })
    } else if (idx === -1) {
      normalized.unshift({
        src: cleanPrimary,
        alt: String(productName || 'UDYAMINI product').trim(),
        isPrimary: true,
      })
    }
  }

  return normalized
}
