/**
 * Client-side Smart Pricing Calculator, transparent validation helpers, Marketing copy
 * builder, and Product Description generator using only seller-supplied product details.
 */

export const DEFAULT_PRICING_INPUTS = {
  rawMaterialCost: '900',
  labourCost: '450',
  packagingCost: '150',
  transportCost: '100',
  otherExpenses: '80',
  unitsProduced: '10',
  desiredMarginPercent: '25',
}

/**
 * Validates Smart Pricing inputs and computes cost-per-unit, margin-based selling price,
 * unit profit, total profit, and realized profit margin estimates.
 */
export function evaluateSmartPricing(inputs) {
  const errors = {}
  const num = (val) => {
    const parsed = Number(val)
    return Number.isFinite(parsed) ? parsed : NaN
  }

  const rawMaterialCost = num(inputs?.rawMaterialCost)
  const labourCost = num(inputs?.labourCost)
  const packagingCost = num(inputs?.packagingCost)
  const transportCost = num(inputs?.transportCost)
  const otherExpenses = num(inputs?.otherExpenses)
  const unitsProduced = num(inputs?.unitsProduced)
  const desiredMarginPercent = num(inputs?.desiredMarginPercent)

  if (Number.isNaN(rawMaterialCost) || rawMaterialCost < 0) errors.rawMaterialCost = 'val_bs_non_negative'
  if (Number.isNaN(labourCost) || labourCost < 0) errors.labourCost = 'val_bs_non_negative'
  if (Number.isNaN(packagingCost) || packagingCost < 0) errors.packagingCost = 'val_bs_non_negative'
  if (Number.isNaN(transportCost) || transportCost < 0) errors.transportCost = 'val_bs_non_negative'
  if (Number.isNaN(otherExpenses) || otherExpenses < 0) errors.otherExpenses = 'val_bs_non_negative'
  if (Number.isNaN(unitsProduced) || unitsProduced < 1 || !Number.isInteger(unitsProduced)) {
    errors.unitsProduced = 'val_bs_units_min'
  }
  if (Number.isNaN(desiredMarginPercent) || desiredMarginPercent < 0 || desiredMarginPercent >= 90) {
    errors.desiredMarginPercent = 'val_bs_margin_range'
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, estimate: null }
  }

  const totalProductionCost =
    rawMaterialCost + labourCost + packagingCost + transportCost + otherExpenses
  const costPerUnit = totalProductionCost / unitsProduced
  const marginRatio = desiredMarginPercent / 100
  const rawSuggestedPrice = marginRatio > 0 ? costPerUnit / (1 - marginRatio) : costPerUnit
  const suggestedSellingPrice = Math.round(rawSuggestedPrice)
  const profitPerUnit = suggestedSellingPrice - costPerUnit
  const totalExpectedRevenue = suggestedSellingPrice * unitsProduced
  const totalExpectedProfit = Math.round(profitPerUnit * unitsProduced)
  const realizedMarginPercent =
    suggestedSellingPrice > 0
      ? Number(((profitPerUnit / suggestedSellingPrice) * 100).toFixed(1))
      : 0

  return {
    valid: true,
    errors: {},
    estimate: {
      isEstimateOnly: true,
      totalProductionCost: Math.round(totalProductionCost),
      costPerUnit: Number(costPerUnit.toFixed(2)),
      suggestedSellingPrice,
      profitPerUnit: Number(profitPerUnit.toFixed(2)),
      totalExpectedRevenue,
      totalExpectedProfit,
      realizedMarginPercent,
      unitsProduced,
      desiredMarginPercent,
    },
  }
}

export const MARKETING_CHANNELS = [
  { id: 'whatsapp', key: 'bs_mkt_ch_whatsapp' },
  { id: 'instagram', key: 'bs_mkt_ch_instagram' },
  { id: 'facebook', key: 'bs_mkt_ch_facebook' },
  { id: 'festival', key: 'bs_mkt_ch_festival' },
  { id: 'story', key: 'bs_mkt_ch_story' },
  { id: 'offer', key: 'bs_mkt_ch_offer' },
  { id: 'engagement', key: 'bs_mkt_ch_engagement' },
]

/**
 * Generates honest, Odisha-rooted promotional copy from seller-supplied product and SHG context.
 * Never fabricates certifications, lab claims, or health benefits.
 */
export function buildMarketingCopy({
  channel = 'whatsapp',
  productName = '',
  festivalName = '',
  offerNote = '',
  shgName = '',
  district = '',
  language = 'en',
}) {
  const prod = String(productName || '').trim() || (language === 'or' ? 'ଘରୋଇ ଓଡ଼ିଆ ସାମଗ୍ରୀ' : 'Homemade Odia Products')
  const maker = String(shgName || '').trim() || (language === 'or' ? 'ଆମ ମହିଳା SHG' : 'our Women SHG')
  const place = String(district || '').trim() || (language === 'or' ? 'ଓଡ଼ିଶା' : 'Odisha')
  const fest = String(festivalName || '').trim() || (language === 'or' ? 'ପର୍ବପର୍ବାଣି' : 'Makar Sankranti / Raja')
  const offer = String(offerNote || '').trim() || (language === 'or' ? 'ତାଜା ପ୍ରି-ବୁକିଂ ବ୍ୟାଚ୍ ଉପଲବ୍ଧ' : 'Fresh batch pre-orders open')

  if (language === 'or') {
    const templatesOr = {
      whatsapp: `ନମସ୍କାର! ${place} ର "${maker}" ଦ୍ୱାରା ପାରମ୍ପରିକ ପ୍ରଣାଳୀରେ ପ୍ରସ୍ତୁତ "${prod}" ଏବେ UDYAMINI ରେ ଉପଲବ୍ଧ।\n• ${offer}\n• ସ୍ଥାନୀୟ ମହିଳା ଉଦ୍ୟୋଗୀଙ୍କ ହାତତିଆରି ସାମଗ୍ରୀ।\nଅର୍ଡର କରିବା ପାଇଁ UDYAMINI ମାର୍କେଟପ୍ଲେସ୍ ଦେଖନ୍ତୁ।`,
      instagram: `${place} ର ପରମ୍ପରା ଏବେ ଆପଣଙ୍କ ଘରେ! ${maker} ର ମହିଳାମାନେ ସ୍ନେହରେ ପ୍ରସ୍ତୁତ କରିଥିବା "${prod}"। ${offer}।\n#UDYAMINI #OdishaSHG #MadeInOdisha #WomenEntrepreneurs`,
      facebook: `"${maker}" (${place}) ପକ୍ଷରୁ "${prod}" — ଓଡ଼ିଶାର ପାରମ୍ପରିକ ସ୍ୱାଦ ଓ କଳାକୁ ନେଇ ଆମର ଛୋଟ ପ୍ରୟାସ। ${offer}। ସ୍ଥାନୀୟ ମହିଳା SHG କୁ ସମର୍ଥନ କରିବାକୁ UDYAMINI ରେ ଅର୍ଡର କରନ୍ତୁ।`,
      festival: `ଏହି "${fest}" ଅବସରରେ ପରିବାର ସହ ବାଣ୍ଟନ୍ତୁ ${place} ର "${prod}"! "${maker}" ଦ୍ୱାରା ସୀମିତ ପର୍ବ ବ୍ୟାଚ୍ ପ୍ରସ୍ତୁତ ହେଉଛି। ${offer}।`,
      story: `"${maker}" ର ମହିଳା ସଦସ୍ୟାମାନେ ${place} ରେ ଏକାଠି ହୋଇ ପାରମ୍ପରିକ ପ୍ରଣାଳୀରେ "${prod}" ତିଆରି କରନ୍ତି। ଆପଣଙ୍କ ପ୍ରତିଟି ଅର୍ଡର ଗ୍ରାମୀଣ ମହିଳାଙ୍କୁ ଆତ୍ମନିର୍ଭର ହେବାରେ ସାହାଯ୍ୟ କରେ।`,
      offer: `ବିଶେଷ ସୂଚନା (${maker}, ${place}): "${prod}" ଉପରେ ${offer}। ସୀମିତ ସମୟ ପାଇଁ UDYAMINI ରେ ଉପଲବ୍ଧ।`,
      engagement: `ଆପଣଙ୍କୁ "${prod}" କିପରି ଲାଗିଲା? ${place} ର "${maker}" ପାଇଁ ଆପଣଙ୍କ ମତାମତ ଅତ୍ୟନ୍ତ ମୂଲ୍ୟବାନ। ପରବର୍ତ୍ତୀ ତାଜା ବ୍ୟାଚ୍ ପାଇଁ ଆଜି ହିଁ ଜଣାନ୍ତୁ!`,
    }
    return templatesOr[channel] || templatesOr.whatsapp
  }

  const templatesEn = {
    whatsapp: `Namaskar! Fresh "${prod}" prepared traditionally by ${maker} in ${place} is now available on UDYAMINI.\n• ${offer}\n• Support women-led Odisha SHG entrepreneurship directly.\nVisit our UDYAMINI store to place your order.`,
    instagram: `Handcrafted heritage from ${place}! Meet "${prod}" thoughtfully made in small batches by the women of ${maker}.\n${offer}.\nDiscover authentic Odisha SHGs on UDYAMINI.\n#UDYAMINI #OdishaSHG #HandmadeInOdisha #WomenEntrepreneurs`,
    facebook: `Supporting rural livelihoods across ${place}: "${prod}" is prepared with traditional care by ${maker}. ${offer}. Explore our SHG collection on UDYAMINI and bring home authentic Odisha craftsmanship.`,
    festival: `Celebrate ${fest} with authentic "${prod}" crafted by ${maker} (${place}). ${offer}. Reserve your festive SHG batch early on UDYAMINI!`,
    story: `Behind every pack of "${prod}" is the collective dedication of women entrepreneurs at ${maker} in ${place}. Choosing SHG-made products keeps traditional Odia skills thriving.`,
    offer: `SHG Batch Update from ${maker} (${place}): ${offer} on "${prod}". Available directly through our UDYAMINI digital storefront.`,
    engagement: `Thank you for supporting ${maker} in ${place}! Tell us how you enjoyed "${prod}" or reply to reserve your spot in our next freshly prepared batch.`,
  }
  return templatesEn[channel] || templatesEn.whatsapp
}

/**
 * Builds structured bilingual titles, descriptions, highlights, and packaging tips
 * strictly using the seller-supplied product fields (zero invented claims).
 */
export function buildProductDescriptionBundle({
  nameEn = '',
  nameOr = '',
  category = '',
  ingredients = '',
  weightSize = '',
  packaging = '',
  highlights = '',
  shgName = '',
  district = '',
}) {
  const titleBaseEn = String(nameEn || '').trim() || 'Traditional Odisha Product'
  const titleBaseOr = String(nameOr || '').trim() || titleBaseEn
  const place = String(district || '').trim() || 'Odisha'
  const maker = String(shgName || '').trim() || 'local women SHG'
  const ingList = String(ingredients || '').trim()
  const packInfo = String(packaging || '').trim()
  const wtInfo = String(weightSize || '').trim()
  const featInfo = String(highlights || '').trim()

  const titleEn = wtInfo ? `${titleBaseEn} (${wtInfo}) — Crafted by ${maker}` : `${titleBaseEn} — Crafted by ${maker}`
  const titleOr = wtInfo ? `${titleBaseOr} (${wtInfo}) — ${maker}` : `${titleBaseOr} — ${maker}`

  const descEnParts = [
    `Handcrafted in ${place} by the women entrepreneurs of ${maker}, "${titleBaseEn}" brings authentic Odia tradition straight from our SHG workspace to your home.`,
  ]
  if (ingList) descEnParts.push(`Prepared using ${ingList}.`)
  if (featInfo) descEnParts.push(`${featInfo}.`)
  if (packInfo) descEnParts.push(`Packed cleanly in ${packInfo}.`)

  const descOrParts = [
    `${place} ର "${maker}" ର ମହିଳା ଉଦ୍ୟୋଗୀମାନଙ୍କ ଦ୍ୱାରା ପାରମ୍ପରିକ ପ୍ରଣାଳୀରେ ପ୍ରସ୍ତୁତ "${titleBaseOr}"।`,
  ]
  if (ingList) descOrParts.push(`ମୁଖ୍ୟ ଉପାଦାନ: ${ingList}।`)
  if (featInfo) descOrParts.push(`ବିଶେଷତା: ${featInfo}।`)
  if (packInfo) descOrParts.push(`ପ୍ୟାକେଜିଂ: ${packInfo}।`)

  const bulletPointsEn = [
    `Crafted by ${maker}${place ? `, ${place}` : ''}`,
    category ? `Category: ${category}` : null,
    ingList ? `Ingredients / Materials: ${ingList}` : null,
    wtInfo ? `Pack Weight / Size: ${wtInfo}` : null,
    featInfo || null,
  ].filter(Boolean)

  const packagingTipEn = packInfo
    ? `Current packaging noted (${packInfo}). Ensure inner moisture-barrier lining, clear net weight label, and date of preparation.`
    : 'Use a clean food-grade or breathable craft inner layer with outer cushioning, net weight print, SHG name, and preparation date.'

  const packagingTipOr = packInfo
    ? `ବର୍ତ୍ତମାନ ପ୍ୟାକେଜିଂ (${packInfo}) ସହ ସ୍ପଷ୍ଟ ଓଜନ, SHG ନାମ ଓ ପ୍ରସ୍ତୁତି ତାରିଖ ଲେବଲ୍ ଲଗାନ୍ତୁ।`
    : 'ସୁରକ୍ଷିତ ବାୟୁ-ରୋଧୀ ଭିତର ପ୍ୟାକିଂ ସହ ବାହ୍ୟ ବକ୍ସ, ଓଜନ ଓ ପ୍ରସ୍ତୁତି ତାରିଖ ଲେବଲ୍ ବ୍ୟବହାର କରନ୍ତୁ।'

  return {
    titleEn,
    titleOr,
    descriptionEn: descEnParts.join(' '),
    descriptionOr: descOrParts.join(' '),
    highlightsEn: bulletPointsEn,
    ingredientsText: ingList || 'Not specified by seller',
    packagingTipEn,
    packagingTipOr,
  }
}
