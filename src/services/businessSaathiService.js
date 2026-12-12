import { isSupabaseConfigured, supabase } from '../lib/supabase'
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
  {
    id: 'raja_prep',
    categoryKey: 'bs_cat_demand',
    questionKey: 'bs_sq_raja_prep',
  },
  {
    id: 'rice_flour',
    categoryKey: 'bs_cat_demand',
    questionKey: 'bs_sq_rice_flour',
  },
  {
    id: 'price_risk',
    categoryKey: 'bs_cat_demand',
    questionKey: 'bs_sq_price_risk',
  },
]

function detectIntent(prompt) {
  const q = String(prompt || '').toLowerCase()
  if (
    /raja|rath|nuakhai|what should i prepare|how much.*purchase|rice flour|higher demand|maintain|ingredient.*price|procure|ରଜ|ରଥଯାତ୍ରା|ନୂଆଖାଇ|ଚାଉଳ ଚୂନା|କଞ୍ଚାମାଲ/.test(
      q
    )
  ) {
    return 'demand'
  }
  if (/pric|cost|margin|sell.*price|ଦାମ୍|ମୂଲ୍ୟ|ଲାଭ/.test(q)) return 'pricing'
  if (/whatsapp|instagram|facebook|caption|promot|market|ଆକର୍ଷଣୀୟ ପୋଷ୍ଟ|ପ୍ରଚାର|ହ୍ୱାଟ୍ସଆପ୍/.test(q)) return 'marketing'
  if (/descript|arisa|pitha.*write|title|ବିବରଣୀ|ଆରିସା/.test(q)) return 'description'
  if (/sales|monthly|revenue|earn|income|ବିକ୍ରି|ରୋଜଗାର|ଆୟ/.test(q)) return 'sales'
  if (/catalog|stock|inventory|my product|ସାମଗ୍ରୀ|ଷ୍ଟକ୍/.test(q)) return 'catalog'
  if (/odisha|start selling|festival|raja|makar|traditional.*product|ପାରମ୍ପରିକ|ଓଡ଼ିଶା/.test(q)) return 'odisha_ideas'
  return 'growth'
}

export async function fetchSaathiThreadsFromSupabase({ shgId, userId }) {
  if (!isSupabaseConfigured || !supabase || !shgId || !userId) return []
  const { data, error } = await supabase
    .from('business_saathi_threads')
    .select('*, business_saathi_messages (*)')
    .eq('shg_id', shgId)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error || !Array.isArray(data)) return []

  return data.map((row) => ({
    id: row.id,
    applicationId: row.shg_id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messages: Array.isArray(row.business_saathi_messages)
      ? [...row.business_saathi_messages]
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          .map((m) => ({
            id: m.id,
            role: m.role,
            text: m.content,
            language: m.language,
            createdAt: m.created_at,
            ...(m.meta || {}),
          }))
      : [],
    fromSupabase: true,
  }))
}

export async function createSaathiThreadInSupabase({ shgId, userId, title = 'New Business Conversation' }) {
  if (!isSupabaseConfigured || !supabase || !shgId || !userId) return null
  const { data, error } = await supabase
    .from('business_saathi_threads')
    .insert({ shg_id: shgId, user_id: userId, title })
    .select('*')
    .single()
  if (error || !data) return null
  return {
    id: data.id,
    applicationId: data.shg_id,
    title: data.title,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    messages: [],
    fromSupabase: true,
  }
}

export async function appendSaathiMessageInSupabase({ threadId, role, content, language = 'en', meta = {} }) {
  if (!isSupabaseConfigured || !supabase || !threadId) return null
  const { data, error } = await supabase
    .from('business_saathi_messages')
    .insert({
      thread_id: threadId,
      role,
      content,
      language: language === 'or' ? 'or' : 'en',
      meta,
    })
    .select('*')
    .single()
  if (error || !data) return null
  await supabase
    .from('business_saathi_threads')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', threadId)
  return data
}

export async function updateSaathiThreadTitleInSupabase({ threadId, title }) {
  if (!isSupabaseConfigured || !supabase || !threadId || !title) return
  await supabase.from('business_saathi_threads').update({ title }).eq('id', threadId)
}

export async function clearSaathiThreadMessagesInSupabase(threadId) {
  if (!isSupabaseConfigured || !supabase || !threadId) return
  await supabase.from('business_saathi_messages').delete().eq('thread_id', threadId)
}

export async function deleteSaathiThreadInSupabase(threadId) {
  if (!isSupabaseConfigured || !supabase || !threadId) return
  await supabase.from('business_saathi_threads').delete().eq('id', threadId)
}

function buildDemandAdvisoryReply({ prompt, language, sellerContext, headerPrefix }) {
  const ds = sellerContext?.demandSummary
  if (!ds || !ds.festival) {
    return {
      ok: true,
      isDemoResponse: true,
      liveAiConnected: false,
      intent: 'demand',
      text:
        language === 'or'
          ? `${headerPrefix}\n\n[ଗଣନା ତଥ୍ୟ]: ବର୍ତ୍ତମାନ କୌଣସି ପର୍ବ ପୂର୍ବାନୁମାନ ରେକର୍ଡ ମିଳିନାହିଁ। ଦୟାକରି ପ୍ରଥମେ "Predictive Demand Engine" ପୃଷ୍ଠାରେ ଆପଣଙ୍କ ଉତ୍ପାଦ ଓ ରେସିପି BOM ସେଟ୍ କରନ୍ତୁ।`
          : `${headerPrefix}\n\n[Calculated Records]: No festival forecast or BOM records are loaded yet for this SHG. Open the Predictive Demand Engine page to configure your product recipes and recalculate the festival forecast.`,
    }
  }

  const festName = language === 'or' ? ds.festival.nameOr || ds.festival.nameEn : ds.festival.nameEn
  const topProducts = (ds.topForecasts || [])
    .slice(0, 4)
    .map(
      (f) =>
        `• ${language === 'or' && f.productNameOr ? f.productNameOr : f.productName}: ${f.expectedDemandUnits} units demand, produce ${f.expectedUnitsToProduce} units (${f.confidenceLevel})`
    )
    .join('\n')

  const materialsList = (ds.materialRequirements || [])
    .slice(0, 5)
    .map(
      (m) =>
        `• ${m.ingredientName}: Req ${m.totalRequired} ${m.unit} | Stock ${m.availableStock} ${m.unit} | To procure ${m.toProcure} ${m.unit}`
    )
    .join('\n')

  const alertsList = (ds.alerts || [])
    .slice(0, 3)
    .map((a) => `• ${language === 'or' ? a.titleOr : a.titleEn}`)
    .join('\n')

  const qLower = String(prompt || '').toLowerCase()
  const mentionsPriceIncrease = /price.*increase|inflation|cost|ଦର/.test(qLower)

  if (language === 'or') {
    return {
      ok: true,
      isDemoResponse: true,
      liveAiConnected: false,
      intent: 'demand',
      text:
        `${headerPrefix}\n\n` +
        `[ଗଣନା ହୋଇଥିବା ପୂର୍ବାନୁମାନ ଓ ଷ୍ଟକ୍ ତଥ୍ୟ — ${festName} (${ds.festival.festivalDate})]\n` +
        `${topProducts || '• କୌଣସି ଉତ୍ପାଦ ପୂର୍ବାନୁମାନ ନାହିଁ'}\n\n` +
        `[କଞ୍ଚାମାଲ BOM ଓ କ୍ରୟ ଆବଶ୍ୟକତା]\n` +
        `${materialsList || '• କୌଣସି ରେସିପି BOM ଯୋଡ଼ାଯାଇନାହିଁ'}\n\n` +
        `[ସତର୍କ ସୂଚନା]\n${alertsList || '• କୌଣସି ଜରୁରୀ ସତର୍କତା ନାହିଁ'}\n\n` +
        `[AI ପରାମର୍ଶ (ଅନୁମାନିକ)]\n` +
        `• ପର୍ବର ୧୪ ଦିନ ପୂର୍ବରୁ ଆବଶ୍ୟକ କଞ୍ଚାମାଲ କିଣିଲେ ଶେଷ ମୁହୂର୍ତ୍ତର ଦର ବୃଦ୍ଧି ବିପଦ କମିବ।` +
        (mentionsPriceIncrease
          ? `\n• ଯଦି କଞ୍ଚାମାଲ ଦର ୧୦–୧୫% ବଢ଼େ, Smart Pricing Calculator ରେ ନୂଆ ବିକ୍ରୟ ମାର୍ଜିନ୍ ଯାଞ୍ଚ କରନ୍ତୁ।`
          : ''),
    }
  }

  return {
    ok: true,
    isDemoResponse: true,
    liveAiConnected: false,
    intent: 'demand',
    text:
      `${headerPrefix}\n\n` +
      `[Calculated Forecast & Inventory Records — ${festName} (${ds.festival.festivalDate})]\n` +
      `${topProducts || '• No product forecasts generated yet.'}\n\n` +
      `[Calculated Raw Material BOM & Procurement]\n` +
      `${materialsList || '• No recipe BOM ingredients configured yet.'}\n\n` +
      `[Recorded Price & Stock Alerts]\n${alertsList || '• No urgent alerts recorded.'}\n\n` +
      `[AI Advisory Suggestions — Planning Guidance Only]\n` +
      `• Prioritize festival-matched Made-to-Order items (${(ds.topForecasts || [])
        .filter((f) => f.isFestivalPriority)
        .map((f) => f.productName)
        .slice(0, 3)
        .join(', ') || 'priority foods'}) during peak window ${ds.peakWindow || ''}.\n` +
      (mentionsPriceIncrease
        ? `• If supplier quotes rise 10–15%, verify your per-unit cost and suggested margin in the Smart Pricing Calculator before bulk purchasing.`
        : `• Lock supplier quotations early for shortage items above so seasonal demand spikes do not delay dispatch.`),
  }
}

function buildPrototypeFallbackReply({ prompt, language, sellerContext, pricingEstimate, fallbackReason = '' }) {
  const intent = detectIntent(prompt)
  const ctx = sellerContext || {}
  const shg = ctx.shgName || (language === 'or' ? 'ଆପଣଙ୍କ SHG' : 'your SHG')
  const district = ctx.district || 'Odisha'

  const headerPrefix =
    language === 'or'
      ? `[ପ୍ରୋଟୋଟାଇପ୍ ଡେମୋ ଉତ୍ତର — ଲାଇଭ୍ AI (${fallbackReason || 'GEMINI_API_KEY ସଂଯୁକ୍ତ ନାହିଁ'})]`
      : `[Prototype Fallback — Live AI (${fallbackReason || 'GEMINI_API_KEY not configured in Edge Function secrets'})]`

  if (intent === 'demand') {
    return buildDemandAdvisoryReply({ prompt, language, sellerContext, headerPrefix })
  }

  if (intent === 'pricing' && pricingEstimate) {
    if (language === 'or') {
      return {
        ok: true,
        isDemoResponse: true,
        liveAiConnected: false,
        intent,
        text:
          `${headerPrefix}\n\n` +
          `ଆପଣଙ୍କ ସ୍ମାର୍ଟ ପ୍ରାଇସିଂ କ୍ୟାଲକୁଲେଟର ଆକଳନ (${pricingEstimate.unitsProduced} ଟି ୟୁନିଟ୍):\n` +
          `• ମୋଟ ଉତ୍ପାଦନ ଖର୍ଚ୍ଚ (ଆକଳନ): ₹${pricingEstimate.totalProductionCost.toLocaleString('en-IN')}\n` +
          `• ପ୍ରତି ୟୁନିଟ୍ ଖର୍ଚ୍ଚ (ଆକଳନ): ₹${pricingEstimate.costPerUnit}\n` +
          `• ପ୍ରସ୍ତାବିତ ବିକ୍ରୟ ମୂଲ୍ୟ (${pricingEstimate.desiredMarginPercent}% ମାର୍ଜିନ୍): ₹${pricingEstimate.suggestedSellingPrice}\n` +
          `• ପ୍ରତି ୟୁନିଟ୍ ଲାଭ (ଆକଳନ): ₹${pricingEstimate.profitPerUnit}`,
      }
    }
    return {
      ok: true,
      isDemoResponse: true,
      liveAiConnected: false,
      intent,
      text:
        `${headerPrefix}\n\n` +
        `Based on your Smart Pricing Calculator inputs (${pricingEstimate.unitsProduced} units):\n` +
        `• Estimated Total Cost: ₹${pricingEstimate.totalProductionCost.toLocaleString('en-IN')}\n` +
        `• Estimated Cost per Unit: ₹${pricingEstimate.costPerUnit}\n` +
        `• Estimated Selling Price (${pricingEstimate.desiredMarginPercent}% target margin): ₹${pricingEstimate.suggestedSellingPrice}\n` +
        `• Estimated Profit per Unit: ₹${pricingEstimate.profitPerUnit}`,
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
      liveAiConnected: false,
      intent,
      text: `${headerPrefix}\n\n${msg}`,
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
      liveAiConnected: false,
      intent,
      text: `${headerPrefix}\n\n• ${bundle.titleEn} / ${bundle.titleOr}\n• ${language === 'or' ? bundle.descriptionOr : bundle.descriptionEn}`,
    }
  }

  return {
    ok: true,
    isDemoResponse: true,
    liveAiConnected: false,
    intent,
    text:
      language === 'or'
        ? `${headerPrefix}\n\n"${shg}" (${district}) ପାଇଁ ବ୍ୟବସାୟିକ ପରାମର୍ଶ:\n1. ପ୍ରତି ସାମଗ୍ରୀର ଓଜନ, ପ୍ରସ୍ତୁତି ତାରିଖ ଓ SHG ନାମ ସ୍ପଷ୍ଟ ରଖନ୍ତୁ।\n2. Smart Pricing Calculator ରେ ସଠିକ୍ ଖର୍ଚ୍ଚ ଓ ମାର୍ଜିନ୍ ହିସାବ କରନ୍ତୁ।\n3. ଡେଲିଭରି ଅପଡେଟ୍ ନିୟମିତ ରଖିଲେ ଗ୍ରାହକ ବିଶ୍ୱାସ ବଢ଼େ।`
        : `${headerPrefix}\n\nPractical next steps for ${shg} (${district}):\n1. Keep product net weight, preparation date, shelf life, and SHG name clear on packaging.\n2. Use the Smart Pricing Calculator tab to verify batch costs and margins accurately.\n3. Keep Delivery Management statuses updated so repeat buyers stay informed.`,
  }
}

/**
 * Business Saathi AI service: invokes secure Supabase Edge Function `business-saathi-chat`
 * when authenticated & configured, and falls back transparently when Gemini secret is absent.
 */
export async function askBusinessSaathi({
  prompt,
  language = 'en',
  mode = 'chat',
  shgId = null,
  sellerContext,
  pricingEstimate = null,
}) {
  if (isSupabaseConfigured && supabase && shgId) {
    try {
      const { data, error } = await supabase.functions.invoke('business-saathi-chat', {
        body: {
          prompt,
          language,
          mode,
          shgId,
          demandSummary: sellerContext?.demandSummary || null,
        },
      })

      if (!error && data?.ok && data?.replyText) {
        return {
          ok: true,
          isDemoResponse: false,
          liveAiConnected: true,
          model: data.model || 'gemini-2.5-flash',
          intent: detectIntent(prompt),
          text: data.replyText,
        }
      }

      if (data && data.configured === false) {
        return buildPrototypeFallbackReply({
          prompt,
          language,
          sellerContext,
          pricingEstimate,
          fallbackReason: data.reason || 'GEMINI_API_KEY not configured',
        })
      }

      return buildPrototypeFallbackReply({
        prompt,
        language,
        sellerContext,
        pricingEstimate,
        fallbackReason: error?.message || data?.reason || 'Edge Function unavailable',
      })
    } catch (err) {
      return buildPrototypeFallbackReply({
        prompt,
        language,
        sellerContext,
        pricingEstimate,
        fallbackReason: err instanceof Error ? err.message : 'AI service unreachable',
      })
    }
  }

  return buildPrototypeFallbackReply({
    prompt,
    language,
    sellerContext,
    pricingEstimate,
  })
}
