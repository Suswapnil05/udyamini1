export const STUDIO_ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const STUDIO_MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB

export const STUDIO_STYLE_PRESETS = [
  { id: 'white_studio', label: 'White Studio', labelOr: 'ଧଳା ଷ୍ଟୁଡିଓ', bg: '#FFFFFF', pad: 0.08 },
  { id: 'premium_marketplace', label: 'Premium Marketplace', labelOr: 'ପ୍ରିମିୟମ୍ ବଜାର', bg: '#FAF8F2', pad: 0.09 },
  { id: 'rustic_odisha', label: 'Rustic Odisha Terracotta', labelOr: 'ଓଡ଼ିଆ ଟେରାକୋଟା', bg: '#F4E7DF', pad: 0.1 },
  { id: 'kitchen_lifestyle', label: 'Kitchen Lifestyle', labelOr: 'ରୋଷେଇଘର ଶୈଳୀ', bg: '#F9F3E6', pad: 0.09 },
  { id: 'handicraft_display', label: 'Handicraft Display', labelOr: 'ହସ୍ତଶିଳ୍ପ ପ୍ରଦର୍ଶନ', bg: '#EFECE3', pad: 0.1 },
  { id: 'minimal_luxury', label: 'Minimal Luxury', labelOr: 'ମିନିମାଲ୍ ଲକ୍ସରି', bg: '#E8ECE6', pad: 0.11 },
]

export const CATALOG_FORMATS = [
  { id: 'original', label: 'Original Ratio', labelOr: 'ମୂଳ ଆକାର', ratio: null, w: 1200, h: 1200 },
  { id: 'catalog_square', label: 'Square (1:1)', labelOr: 'ବର୍ଗାକାର (1:1)', ratio: 1, w: 1080, h: 1080 },
  { id: 'catalog_portrait', label: 'Portrait (3:4)', labelOr: 'ପୋର୍ଟ୍ରେଟ୍ (3:4)', ratio: 3 / 4, w: 900, h: 1200 },
  { id: 'catalog_banner', label: 'Banner (16:9)', labelOr: 'ବ୍ୟାନର୍ (16:9)', ratio: 16 / 9, w: 1280, h: 720 },
]

export function validateStudioUploadFile(file) {
  if (!file) return { valid: false, error: 'Please choose an image file.' }
  if (!STUDIO_ACCEPTED_MIME_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only JPG, PNG, and WEBP image formats are supported.' }
  }
  if (file.size <= 0 || file.size > STUDIO_MAX_FILE_BYTES) {
    return { valid: false, error: 'Image size must be under 5 MB.' }
  }
  return { valid: true, error: '' }
}

/**
 * Applies safe client-side canvas enhancements (rotate, crop aspect, brightness, contrast,
 * sharpness approximation via unsharp contrast, and studio canvas backdrop framing) without
 * altering or fabricating the product inside the photo.
 */
export async function renderStudioCanvasImage({
  imageSrc,
  rotation = 0,
  brightness = 100,
  contrast = 100,
  sharpness = 0,
  formatId = 'catalog_square',
  presetId = 'white_studio',
}) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Unable to load image for Studio processing.'))
    el.src = imageSrc
  })

  const format = CATALOG_FORMATS.find((f) => f.id === formatId) || CATALOG_FORMATS[1]
  const preset = STUDIO_STYLE_PRESETS.find((p) => p.id === presetId) || STUDIO_STYLE_PRESETS[0]

  const normRot = ((rotation % 360) + 360) % 360
  const swapped = normRot === 90 || normRot === 270
  const rawW = swapped ? img.naturalHeight : img.naturalWidth
  const rawH = swapped ? img.naturalWidth : img.naturalHeight

  const targetW = format.ratio ? format.w : Math.min(1400, rawW)
  const targetH = format.ratio
    ? format.h
    : Math.max(200, Math.round((targetW * rawH) / Math.max(1, rawW)))

  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')

  // Studio backdrop fill
  ctx.fillStyle = preset.bg
  ctx.fillRect(0, 0, targetW, targetH)

  // Compute safe centered fit inside padding
  const padX = Math.round(targetW * preset.pad)
  const padY = Math.round(targetH * preset.pad)
  const innerW = targetW - padX * 2
  const innerH = targetH - padY * 2
  const scale = Math.min(innerW / Math.max(1, rawW), innerH / Math.max(1, rawH))
  const drawW = Math.round(img.naturalWidth * scale)
  const drawH = Math.round(img.naturalHeight * scale)

  ctx.save()
  ctx.translate(targetW / 2, targetH / 2)
  ctx.rotate((normRot * Math.PI) / 180)
  const boostContrast = Number(contrast) + Number(sharpness) * 0.25
  ctx.filter = `brightness(${Number(brightness)}%) contrast(${Math.round(boostContrast)}%)`
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.92))
  const dataUrl = canvas.toDataURL('image/png', 0.92)
  return {
    blob,
    dataUrl,
    width: targetW,
    height: targetH,
    mimeType: 'image/png',
  }
}
