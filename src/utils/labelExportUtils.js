import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

/**
 * Validates food nutrition values entered by the seller (non-negative & internally consistent).
 * Never auto-invents missing nutritional figures.
 */
export function validateNutritionFacts(nutrition = {}, isFoodTemplate = false) {
  const errors = {}
  if (!isFoodTemplate) return errors

  const num = (val) => (val === '' || val === null || val === undefined ? null : Number(val))
  const keys = [
    'energyKcal',
    'proteinG',
    'carbohydratesG',
    'totalSugarsG',
    'addedSugarsG',
    'totalFatG',
    'saturatedFatG',
    'transFatG',
    'sodiumMg',
  ]

  for (const k of keys) {
    const n = num(nutrition[k])
    if (n !== null && (Number.isNaN(n) || n < 0)) {
      errors[k] = 'Must be 0 or greater.'
    }
  }

  const carbs = num(nutrition.carbohydratesG)
  const totalSugars = num(nutrition.totalSugarsG)
  const addedSugars = num(nutrition.addedSugarsG)
  const totalFat = num(nutrition.totalFatG)
  const satFat = num(nutrition.saturatedFatG)
  const transFat = num(nutrition.transFatG)

  if (carbs !== null && totalSugars !== null && totalSugars > carbs) {
    errors.totalSugarsG = 'Total sugars cannot exceed carbohydrates.'
  }
  if (totalSugars !== null && addedSugars !== null && addedSugars > totalSugars) {
    errors.addedSugarsG = 'Added sugars cannot exceed total sugars.'
  }
  if (totalFat !== null && satFat !== null && satFat > totalFat) {
    errors.saturatedFatG = 'Saturated fat cannot exceed total fat.'
  }
  if (totalFat !== null && transFat !== null && transFat > totalFat) {
    errors.transFatG = 'Trans fat cannot exceed total fat.'
  }

  return errors
}

/**
 * Generates a stable public UDYAMINI product URL (zero private buyer/seller PII).
 */
export function buildPublicProductQrUrl(productSlug, originOverride = '') {
  const slug = String(productSlug || '').trim() || 'arisa-pitha'
  const origin =
    originOverride ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://udyamini.in')
  return `${origin.replace(/\/+$/, '')}/products/${encodeURIComponent(slug)}`
}

export async function generateQrDataUrl(targetUrl, sizePx = 320) {
  return QRCode.toDataURL(targetUrl, {
    width: sizePx,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#141714', light: '#FFFFFF' },
  })
}

export async function generateQrSvgString(targetUrl) {
  return QRCode.toString(targetUrl, {
    type: 'svg',
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#141714', light: '#FFFFFF' },
  })
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  let line = ''
  let curY = y
  let linesUsed = 0

  for (let i = 0; i < words.length; i += 1) {
    const candidate = line ? `${line} ${words[i]}` : words[i]
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, curY)
      linesUsed += 1
      if (linesUsed >= maxLines) return curY + lineHeight
      line = words[i]
      curY += lineHeight
    } else {
      line = candidate
    }
  }
  if (line && linesUsed < maxLines) {
    ctx.fillText(line, x, curY)
    curY += lineHeight
  }
  return curY
}

/**
 * Renders a high-resolution (300 DPI equivalent) printable label PNG DataURL
 * using the exact physical mm dimensions (widthMm x heightMm).
 */
export async function renderHighResLabelPng({
  label,
  nutrition = {},
  isFoodTemplate = false,
  qrDataUrl,
}) {
  const widthMm = Math.min(300, Math.max(20, Number(label.widthMm) || 85))
  const heightMm = Math.min(300, Math.max(20, Number(label.heightMm) || 55))
  const pxPerMm = 11.81 // ~300 DPI
  const w = Math.round(widthMm * pxPerMm)
  const h = Math.round(heightMm * pxPerMm)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Background & print-safe border
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, w, h)
  const pad = Math.round(3.5 * pxPerMm)
  ctx.strokeStyle = '#234B38'
  ctx.lineWidth = Math.max(2, Math.round(0.45 * pxPerMm))
  ctx.strokeRect(pad / 2, pad / 2, w - pad, h - pad)

  // Header brand stripe
  const headerH = Math.round(8.5 * pxPerMm)
  ctx.fillStyle = '#234B38'
  ctx.fillRect(pad / 2, pad / 2, w - pad, headerH)

  ctx.fillStyle = '#FAF8F2'
  ctx.font = `700 ${Math.round(3.4 * pxPerMm)}px sans-serif`
  ctx.fillText('UDYAMINI • ODISHA SHG MARKETPLACE', pad, pad / 2 + headerH * 0.65)

  // QR Code on bottom-right
  const qrSize = Math.round(Math.min(h * 0.42, w * 0.25))
  const qrX = w - pad - qrSize
  const qrY = h - pad - qrSize - Math.round(3 * pxPerMm)
  if (qrDataUrl) {
    const qrImg = await new Promise((resolve) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => resolve(null)
      el.src = qrDataUrl
    })
    if (qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize)
    }
  }
  ctx.fillStyle = '#4B5048'
  ctx.font = `600 ${Math.round(2.1 * pxPerMm)}px sans-serif`
  ctx.fillText('Scan for product details', qrX, qrY + qrSize + Math.round(2.8 * pxPerMm))

  // Main Text Column
  const textMaxW = qrX - pad * 1.4
  let curY = pad / 2 + headerH + Math.round(5.5 * pxPerMm)

  ctx.fillStyle = '#141714'
  ctx.font = `700 ${Math.round(4.1 * pxPerMm)}px sans-serif`
  curY = wrapCanvasText(
    ctx,
    label.productNameEn || 'UDYAMINI Product',
    pad,
    curY,
    textMaxW,
    Math.round(4.8 * pxPerMm),
    2
  )

  if (label.productNameOr) {
    ctx.fillStyle = '#234B38'
    ctx.font = `600 ${Math.round(3.1 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(
      ctx,
      label.productNameOr,
      pad,
      curY,
      textMaxW,
      Math.round(3.8 * pxPerMm),
      1
    )
  }

  ctx.fillStyle = '#292B27'
  ctx.font = `600 ${Math.round(2.7 * pxPerMm)}px sans-serif`
  curY = wrapCanvasText(
    ctx,
    `Made by: ${label.shgName || 'Odisha Women SHG'}`,
    pad,
    curY + 2,
    textMaxW,
    Math.round(3.4 * pxPerMm),
    1
  )

  const metaLine = [
    label.netQuantity ? `Net Qty: ${label.netQuantity}` : '',
    label.mrp ? `MRP: ₹${label.mrp}` : '',
    label.batchNumber ? `Batch: ${label.batchNumber}` : '',
  ]
    .filter(Boolean)
    .join('  |  ')

  if (metaLine) {
    ctx.fillStyle = '#141714'
    ctx.font = `700 ${Math.round(2.6 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(ctx, metaLine, pad, curY + 2, textMaxW, Math.round(3.3 * pxPerMm), 2)
  }

  const dateLine = [
    label.mfgDate ? `Pkg: ${label.mfgDate}` : '',
    label.bestBeforeDate ? `Best Before: ${label.bestBeforeDate}` : '',
    label.expiryDate ? `Exp: ${label.expiryDate}` : '',
  ]
    .filter(Boolean)
    .join('  |  ')

  if (dateLine) {
    ctx.fillStyle = '#4B5048'
    ctx.font = `500 ${Math.round(2.3 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(ctx, dateLine, pad, curY + 1, textMaxW, Math.round(3.0 * pxPerMm), 1)
  }

  if (isFoodTemplate && label.ingredients) {
    ctx.fillStyle = '#292B27'
    ctx.font = `500 ${Math.round(2.2 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(
      ctx,
      `Ingredients: ${label.ingredients}`,
      pad,
      curY + 2,
      textMaxW,
      Math.round(2.9 * pxPerMm),
      2
    )
  }

  if (isFoodTemplate && label.allergenDeclarations) {
    ctx.fillStyle = '#8E4D30'
    ctx.font = `700 ${Math.round(2.2 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(
      ctx,
      `Allergens: ${label.allergenDeclarations}`,
      pad,
      curY + 1,
      textMaxW,
      Math.round(2.8 * pxPerMm),
      1
    )
  }

  if (isFoodTemplate && nutrition?.energyKcal !== '' && nutrition?.energyKcal !== undefined) {
    const nutParts = [
      `Per ${nutrition.servingSize || '100g'}:`,
      nutrition.energyKcal ? `${nutrition.energyKcal}kcal` : '',
      nutrition.proteinG ? `Prot ${nutrition.proteinG}g` : '',
      nutrition.carbohydratesG ? `Carb ${nutrition.carbohydratesG}g` : '',
      nutrition.totalFatG ? `Fat ${nutrition.totalFatG}g` : '',
      nutrition.sodiumMg ? `Na ${nutrition.sodiumMg}mg` : '',
    ]
      .filter(Boolean)
      .join(' • ')
    ctx.fillStyle = '#234B38'
    ctx.font = `600 ${Math.round(2.1 * pxPerMm)}px sans-serif`
    curY = wrapCanvasText(ctx, nutParts, pad, curY + 2, textMaxW, Math.round(2.7 * pxPerMm), 2)
  }

  const footerLine = [label.storageInstructions, label.packerDetails, label.supportContact]
    .filter(Boolean)
    .join(' • ')
  if (footerLine) {
    ctx.fillStyle = '#4B5048'
    ctx.font = `500 ${Math.round(2.0 * pxPerMm)}px sans-serif`
    wrapCanvasText(ctx, footerLine, pad, h - pad - Math.round(3.5 * pxPerMm), textMaxW, Math.round(2.6 * pxPerMm), 2)
  }

  return canvas.toDataURL('image/png', 1.0)
}

/**
 * Generates a print-ready PDF matching exact physical label dimensions (mm),
 * or an A4 sticker-sheet PDF tiling multiple labels cleanly with print-safe margins.
 */
export function exportLabelPdf({ labelPngDataUrl, widthMm, heightMm, mode = 'single', filename }) {
  const safeW = Math.min(300, Math.max(20, Number(widthMm) || 85))
  const safeH = Math.min(300, Math.max(20, Number(heightMm) || 55))

  if (mode === 'a4_sheet') {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pageW = 210
    const pageH = 297
    const margin = 10
    const gap = 4
    const cols = Math.max(1, Math.floor((pageW - margin * 2 + gap) / (safeW + gap)))
    const rows = Math.max(1, Math.floor((pageH - margin * 2 + gap) / (safeH + gap)))

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = margin + c * (safeW + gap)
        const y = margin + r * (safeH + gap)
        doc.addImage(labelPngDataUrl, 'PNG', x, y, safeW, safeH)
      }
    }
    doc.save(filename || 'udyamini-labels-a4-sheet.pdf')
    return { cols, rows, totalPerPage: cols * rows }
  }

  const orientation = safeW >= safeH ? 'landscape' : 'portrait'
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: [safeW, safeH],
  })
  doc.addImage(labelPngDataUrl, 'PNG', 0, 0, safeW, safeH)
  doc.save(filename || 'udyamini-product-label.pdf')
  return { cols: 1, rows: 1, totalPerPage: 1 }
}
