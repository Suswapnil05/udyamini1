import { buildMarketingCopy, buildProductDescriptionBundle } from '../utils/businessSaathiPricing'

export const SUGGESTED_SAATHI_QUESTIONS = [
  {
    id: 'growth',
    categoryKey: 'bs_cat_growth',
    questionKey: 'bs_sq_growth',
  },
  {
    id: 'pricing',
    categoryKey: 'bs_cat_pricing',
    questionKey: 'bs_sq_pricing',
  },
  {
    id: 'marketing',
    categoryKey: 'bs_cat_marketing',
    questionKey: 'bs_sq_marketing',
  },
  {
    id: 'description',
    categoryKey: 'bs_cat_description',
    questionKey: 'bs_sq_description',
  },
  {
    id: 'sales',
    categoryKey: 'bs_cat_sales',
    questionKey: 'bs_sq_sales',
  },
  {
    id: 'odisha_ideas',
    categoryKey: 'bs_cat_odisha',
    questionKey: 'bs_sq_odisha',
  },
]

function detectIntent(prompt) {
  const q = String(prompt || '').toLowerCase()
  if (/pric|cost|margin|sell.*price|ଦାମ୍|ମୂଲ୍ୟ|ଲାଭ/.test(q)) return 'pricing'
  if (/whatsapp|instagram|facebook|caption|promot|market|ଆକର୍ଷଣୀୟ ପୋଷ୍ଟ|ପ୍ରଚାର|ହ୍ୱାଟ୍ସଆପ୍/.test(q)) return 'marketing'
  if (/descript|arisa|pitha.*write|title|ବିବରଣୀ|ଆରିସା/.test(q)) return 'description'
  if (/sales|monthly|revenue|earn|income|ବିକ୍ରି|ରୋଜଗାର|ଆୟ/.test(q)) return 'sales'
  if (/catalog|stock|inventory|my product|ସାମଗ୍ରୀ|ଷ୍ଟକ୍/.test(q)) return 'catalog'
  if (/odisha|start selling|festival|raja|makar|traditional.*product|ପାରମ୍ପରିକ|ଓଡ଼ିଶା/.test(q)) return 'odisha_ideas'
  return 'growth'
}

/**
 * Clean service abstraction for Business Saathi AI.
 * In Phase 1, generates honest structured prototype guidance grounded strictly in the active
 * SHG's available local context without contacting external AI APIs or storing API keys in Vite.
 * Future Phase 2 can swap the internal transport to a Supabase Edge Function endpoint.
 */
export async function askBusinessSaathi({
  prompt,
  language = 'en',
  sellerContext,
  pricingEstimate = null,
}) {
  await new Promise((resolve) => setTimeout(resolve, 320))

  const intent = detectIntent(prompt)
  const ctx = sellerContext || {}
  const shg = ctx.shgName || (language === 'or' ? 'ଆପଣଙ୍କ SHG' : 'your SHG')
  const district = ctx.district || 'Odisha'

  if (intent === 'pricing') {
    if (pricingEstimate) {
      if (language === 'or') {
        return {
          ok: true,
          isDemoResponse: true,
          intent,
          text:
            `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — ଲାଇଭ୍ AI ମଡେଲ୍ ସଂଯୁକ୍ତ ନାହିଁ]\n\n` +
            `ଆପଣଙ୍କ ସ୍ମାର୍ଟ ପ୍ରାଇସିଂ କ୍ୟାଲକୁଲେଟର ଆକଳନ (${pricingEstimate.unitsProduced} ଟି ୟୁନିଟ୍):\n` +
            `• ମୋଟ ଉତ୍ପାଦନ ଖର୍ଚ୍ଚ (ଆକଳନ): ₹${pricingEstimate.totalProductionCost.toLocaleString('en-IN')}\n` +
            `• ପ୍ରତି ୟୁନିଟ୍ ଖର୍ଚ୍ଚ (ଆକଳନ): ₹${pricingEstimate.costPerUnit}\n` +
            `• ପ୍ରସ୍ତାବିତ ବିକ୍ରୟ ମୂଲ୍ୟ (${pricingEstimate.desiredMarginPercent}% ମାର୍ଜିନ୍ ଲକ୍ଷ୍ୟ): ₹${pricingEstimate.suggestedSellingPrice}\n` +
            `• ପ୍ରତି ୟୁନିଟ୍ ଲାଭ (ଆକଳନ): ₹${pricingEstimate.profitPerUnit}\n\n` +
            `ଟିପ୍ପଣୀ: ଏଗୁଡ଼ିକ କେବଳ ଆପଣଙ୍କ ଦିଆଯାଇଥିବା ଖର୍ଚ୍ଚ ଉପରେ ଆଧାରିତ ଆକଳନ, ଯାଞ୍ଚିତ ବଜାର ଦାମ୍ ନୁହେଁ।`,
        }
      }
      return {
        ok: true,
        isDemoResponse: true,
        intent,
        text:
          `[Demo Prototype Guidance — Live AI API Not Connected]\n\n` +
          `Based on your Smart Pricing Calculator inputs (${pricingEstimate.unitsProduced} units):\n` +
          `• Estimated Total Cost: ₹${pricingEstimate.totalProductionCost.toLocaleString('en-IN')}\n` +
          `• Estimated Cost per Unit: ₹${pricingEstimate.costPerUnit}\n` +
          `• Estimated Selling Price (${pricingEstimate.desiredMarginPercent}% target margin): ₹${pricingEstimate.suggestedSellingPrice}\n` +
          `• Estimated Profit per Unit: ₹${pricingEstimate.profitPerUnit} (Est. Total Profit: ₹${pricingEstimate.totalExpectedProfit.toLocaleString('en-IN')})\n\n` +
          `Tip: Review packaging weight and delivery charges clearly before updating your listing price in My Products. These numbers are calculation estimates only, not verified market prices.`,
      }
    }

    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର]\n"${shg}" ପାଇଁ ସଠିକ୍ ବିକ୍ରୟ ମୂଲ୍ୟ ବାହାର କରିବାକୁ:\n1. କଞ୍ଚାମାଲ, ଶ୍ରମ, ପ୍ୟାକେଜିଂ ଓ ପରିବହନ ଖର୍ଚ୍ଚ ଯୋଗ କରନ୍ତୁ।\n2. ମୋଟ ଖର୍ଚ୍ଚକୁ ଉତ୍ପାଦିତ ୟୁନିଟ୍ ସଂଖ୍ୟାରେ ଭାଗ କରି Cost per Unit ବାହାର କରନ୍ତୁ।\n3. ଉପର "Smart Pricing Calculator" ଟ୍ୟାବ୍ ଖୋଲି ନିଜ ଖର୍ଚ୍ଚ ଲେଖନ୍ତୁ — ଏହା ସ୍ୱଚ୍ଛ ଫର୍ମୁଲା ସହ ଆନୁମାନିକ ମୂଲ୍ୟ ଦେଖାଇବ।`
          : `[Demo Prototype Guidance]\nTo price products fairly for ${shg} without underpricing your women artisans' labour:\n1. Add Raw Materials + Fair Labour + Packaging + Transport + Other batch expenses.\n2. Divide Total Cost by Units Produced to find exact Cost per Unit.\n3. Open the "Smart Pricing Calculator" tab above to test margins transparently (all outputs are guidance estimates, not verified market rates).`,
    }
  }

  if (intent === 'marketing') {
    const sampleProd = ctx.catalog?.sampleNames?.[0]?.nameEn || 'Homemade Arisa Pitha & Pickles'
    const msg = buildMarketingCopy({
      channel: 'whatsapp',
      productName: sampleProd,
      shgName: ctx.shgName,
      district: ctx.district,
      language,
    })
    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        (language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Marketing Saathi]\nଆପଣଙ୍କ SHG ପାଇଁ ଏକ ପ୍ରସ୍ତୁତ ହ୍ୱାଟ୍ସଆପ୍ ସନ୍ଦେଶ:\n\n${msg}\n\nଅଧିକ Instagram, Facebook ଏବଂ ପର୍ବପର୍ବାଣି ପୋଷ୍ଟ ପାଇଁ "Marketing Saathi" ଟ୍ୟାବ୍ ଦେଖନ୍ତୁ।`
          : `[Demo Prototype Guidance — Marketing Saathi]\nHere is an honest WhatsApp message tailored to ${shg} (${district}):\n\n${msg}\n\nOpen the "Marketing Saathi" tab above to generate Instagram, Facebook, Festival, or Offer variations using your own product details.`),
    }
  }

  if (intent === 'description') {
    const bundle = buildProductDescriptionBundle({
      nameEn: 'Traditional Sesame Arisa Pitha',
      nameOr: 'ପାରମ୍ପରିକ ରାଶି ଆରିସା ପିଠା',
      category: 'Traditional Pithas',
      ingredients: 'Rice flour, palm jaggery, roasted sesame seeds, cardamom',
      weightSize: '500 g',
      shgName: ctx.shgName || 'Maa Tarini SHG',
      district: ctx.district || 'Puri',
    })
    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Product Description Writer]\n• ଶୀର୍ଷକ (ଓଡ଼ିଆ): ${bundle.titleOr}\n• ବିବରଣୀ: ${bundle.descriptionOr}\n• ପ୍ୟାକେଜିଂ ପରାମର୍ଶ: ${bundle.packagingTipOr}\n\nଆପଣଙ୍କ ନିଜ ସାମଗ୍ରୀର ଉପାଦାନ ଦେଇ ତିଆରି କରିବାକୁ "Description Writer" ଟ୍ୟାବ୍ ବ୍ୟବହାର କରନ୍ତୁ।`
          : `[Demo Prototype Guidance — Product Description Writer]\n• Title (EN): ${bundle.titleEn}\n• Title (OR): ${bundle.titleOr}\n• Description (EN): ${bundle.descriptionEn}\n• Packaging Tip: ${bundle.packagingTipEn}\n\nOpen the "Description Writer" tab above to input your exact ingredients and craft notes (zero unverified health claims).`,
    }
  }

  if (intent === 'sales') {
    const ord = ctx.orders || {}
    const earn = ctx.earnings || {}
    if (!ctx.hasActiveApp || ord.total === 0) {
      return {
        ok: true,
        isDemoResponse: true,
        intent,
        text:
          language === 'or'
            ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Sales Advisor]\n"${shg}" ପାଇଁ ବର୍ତ୍ତମାନ କୌଣସି ସ୍ଥାନୀୟ ଅର୍ଡର କିମ୍ବା ରୋଜଗାର ରେକର୍ଡ ମିଳିଲା ନାହିଁ। ଆମେ ନକଲି ବିକ୍ରୟ ସଂଖ୍ୟା ଦେଖାଉନାହୁଁ।\n\nବିକ୍ରୟ ଆରମ୍ଭ କରିବାକୁ ପଦକ୍ଷେପ:\n• "My Products" ରେ ଅତିକମ୍ ୨–୩ ଟି ସାମଗ୍ରୀ ଭଲ ଫଟୋ ସହ Publish କରନ୍ତୁ।\n• ଗ୍ରାହକଙ୍କୁ ୫୦୦ ଗ୍ରାମ୍ ଓ ୧ କିଗ୍ରା ପ୍ୟାକ୍ ବିକଳ୍ପ ଦିଅନ୍ତୁ।\n• ଅର୍ଡର Delivered ହେଲେ ହିଁ ତାହା My Earnings ରେ ଗଣାଯାଏ (ଏବଂ Paid ରେକର୍ଡ ଥିଲେ ହିଁ ପେମେଣ୍ଟ ସମ୍ପୂର୍ଣ୍ଣ ବୁଝାଏ)।`
            : `[Demo Prototype Guidance — Sales Advisor]\nYour active SHG (${shg}) currently has 0 recorded orders in local storage — no fabricated sales figures are shown.\n\nPractical next steps to grow monthly sales:\n1. Keep at least 2–3 signature products Published in My Products with clear daylight photos and bilingual descriptions.\n2. Offer festive gift packs (500 g & 1 kg) before upcoming Odisha occasions.\n3. Remember: Only Delivered orders contribute to gross sales in My Earnings, and Delivered status alone does not mean payment has been settled.`,
      }
    }

    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Sales Advisor]\n${shg} (${district}) ର ବର୍ତ୍ତମାନର ସ୍ଥାନୀୟ ତଥ୍ୟ${ord.hasDemoOnly ? ' (DEMO DATA ଅନ୍ତର୍ଭୁକ୍ତ)' : ''}:\n• ମୋଟ ଅର୍ଡର: ${ord.total} (Delivered: ${ord.delivered}, Shipped/Transit: ${ord.shipped}, Processing: ${ord.processing}, New: ${ord.newCount})\n• Delivered ରୁ ମୋଟ ବିକ୍ରୟ (ଆକଳନ): ₹${earn.grossSalesRevenue.toLocaleString('en-IN')}\n• ନିଶ୍ଚିତ Paid ପେମେଣ୍ଟ ରେକର୍ଡ: ${earn.paymentRecordsCount} (₹${earn.completedPayments.toLocaleString('en-IN')})\n\nମନେରଖନ୍ତୁ: Delivered ହେଲେ ସ୍ୱୟଂଚାଳିତ ପେମେଣ୍ଟ ବୁଝାଏ ନାହିଁ। ପେଣ୍ଡିଂ ଅର୍ଡରଗୁଡ଼ିକୁ ଡେଲିଭରି ପରିଚାଳନାରେ ସମୟସୀମା ମଧ୍ୟରେ ପ୍ରେରଣ କଲେ ଗ୍ରାହକ ବିଶ୍ୱାସ ବଢ଼େ।`
          : `[Demo Prototype Guidance — Sales Advisor]\nHere is a factual summary from ${shg}'s local records${ord.hasDemoOnly ? ' (currently includes DEMO DATA)' : ''}:\n• Orders: ${ord.total} total (${ord.delivered} Delivered, ${ord.shipped} Shipped, ${ord.processing} Processing, ${ord.newCount} New)\n• Eligible Delivered Gross Sales: ₹${earn.grossSalesRevenue.toLocaleString('en-IN')}\n• Confirmed Paid Settlements: ${earn.paymentRecordsCount} records (₹${earn.completedPayments.toLocaleString('en-IN')} Paid)\n\nKey Reminder: Delivered status qualifies an order for sales reporting, NOT automatic payout. Clear pending/processing orders promptly in Delivery Management to strengthen repeat orders.`,
    }
  }

  if (intent === 'catalog') {
    const cat = ctx.catalog || {}
    const lowStockNote =
      cat.lowStockItems?.length > 0
        ? cat.lowStockItems.map((i) => `${i.nameEn} (${i.stock} left)`).join(', ')
        : 'None'
    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Product Advisor]\n${shg} ସାମଗ୍ରୀ ତାଲିକା ସ୍ଥିତି: ମୋଟ ${cat.total} ଟି (Published: ${cat.published}, Draft: ${cat.draft})।\nକମ୍ ଷ୍ଟକ୍ ସାମଗ୍ରୀ: ${cat.lowStockItems?.length > 0 ? lowStockNote : 'କିଛି ନାହିଁ'}।\nପରାମର୍ଶ: ଡ୍ରାଫ୍ଟ ସାମଗ୍ରୀର ଓଜନ ଓ ସେଲ୍ଫ-ଲାଇଫ୍ ତଥ୍ୟ ପୂରଣ କରି Publish କରନ୍ତୁ।`
          : `[Demo Prototype Guidance — Product Advisor]\nCatalog summary for ${shg}: ${cat.total} total products (${cat.published} Published, ${cat.draft} Draft).\nLow-stock alerts (<=5 units): ${lowStockNote}.\nRecommendation: Publish ready Draft listings with clear Odia titles, shelf-life details, and restock low-quantity items ahead of weekend demand.`,
    }
  }

  if (intent === 'odisha_ideas') {
    return {
      ok: true,
      isDemoResponse: true,
      intent,
      text:
        language === 'or'
          ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Odisha Business Guide]\nଓଡ଼ିଶାର ବିଭିନ୍ନ ପର୍ବପର୍ବାଣି ଓ ବଜାର ପାଇଁ ଉପଯୁକ୍ତ ଘରୋଇ ସାମଗ୍ରୀ:\n1. ରଜ ଓ ମକର ସଂକ୍ରାନ୍ତି: ଆରିସା ପିଠା, ମଣ୍ଡା, କାକରା ଓ ଏଣ୍ଡୁରି ଗିଫ୍ଟ ବକ୍ସ।\n2. ଦୈନନ୍ଦିନ ରୋଷେଇଘର: ଖରାଶୁଖା ଫୁଲ ବଡ଼ି, ଆମ୍ବୁଲ ଓ ଆମ୍ବ ଆଚାର, ପାମ୍ପଡ଼।\n3. ହସ୍ତତନ୍ତ ଓ କଳା: ସମ୍ବଲପୁରୀ ସୂତା ଶାଢ଼ୀ/ଦୁପଟ୍ଟା, ରଘୁରାଜପୁର ପଟ୍ଟଚିତ୍ର ଓ ପିପିଲି ଚାନ୍ଦୁଆ।\n4. ଜୈବିକ ଉତ୍ପାଦ: କନ୍ଧମାଳ ହଳଦୀ, କୋରାପୁଟ ମାଣ୍ଡିଆ ଓ ମହୁ।`
          : `[Demo Prototype Guidance — Odisha Business Guide]\nStrong Odisha SHG product categories tailored to regional demand & festivals:\n1. Seasonal Pitha Assortments (Makar Sankranti, Raja, Prathamastami): Arisa, Manda, Kakara in sealed festive packs.\n2. Year-Round Odia Pantry Staples: Sundried Phula Badi, Ambula & Mango Pickles in cushioned glass jars.\n3. Heritage Crafts & Weaves: Sambalpuri cotton textiles, Raghurajpur Pattachitra scrolls, Pipili applique.\n4. Natural Produce: District-sourced turmeric, millet mixes, and forest honey packaged cleanly with batch dates.`,
    }
  }

  // Default Business Growth Advisor
  return {
    ok: true,
    isDemoResponse: true,
    intent: 'growth',
    text:
      language === 'or'
        ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — Business Growth Advisor]\n${shg} (${district}) ର ବ୍ୟବସାୟ ବଢ଼ାଇବା ପାଇଁ ୪ଟି ସହଜ ପଦକ୍ଷେପ:\n1. ସ୍ୱଚ୍ଛ ପ୍ୟାକେଜିଂ ଓ ଲେବଲ୍: ସାମଗ୍ରୀର ଓଜନ, ପ୍ରସ୍ତୁତି ତାରିଖ ଓ SHG ନାମ ସ୍ପଷ୍ଟ ଲେଖନ୍ତୁ।\n2. ଉଚିତ୍ ମୂଲ୍ୟ ନିର୍ଦ୍ଧାରଣ: Smart Pricing Calculator ରେ କଞ୍ଚାମାଲ ଓ ଶ୍ରମ ଖର୍ଚ୍ଚ ହିସାବ କରି ମୂଲ୍ୟ ରଖନ୍ତୁ।\n3. ଦ୍ୱିଭାଷୀ ବିବରଣୀ: ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ଉଭୟରେ ସାମଗ୍ରୀ ବିବରଣୀ ଦେଲେ ସ୍ଥାନୀୟ ଓ ବାହାର ଗ୍ରାହକ ବୁଝିପାରନ୍ତି।\n4. ସମୟାନୁବର୍ତ୍ତୀ ଡେଲିଭରି: ଅର୍ଡରଗୁଡ଼ିକୁ ଶୀଘ୍ର ପ୍ୟାକ୍ କରି ଡେଲିଭରି ପରିଚାଳନାରେ ଅପଡେଟ୍ ରଖନ୍ତୁ।`
        : `[Demo Prototype Guidance — Business Growth Advisor]\nPractical steps to grow ${shg} (${district}) sustainably:\n1. Standardize Batch Packaging: Print clear net weight, preparation date, shelf life, and your SHG identity cleanly.\n2. Price Confidently: Use the Smart Pricing Calculator tab so artisan hours and packaging costs are never left out.\n3. Bilingual Storytelling: Share both English and Odia titles/descriptions to connect with Odia households everywhere.\n4. Reliable Fulfillment: Pack orders promptly and record genuine courier details in Delivery Management to earn repeat buyers.`,
  }
}
