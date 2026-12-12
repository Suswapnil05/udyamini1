import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchMarketplaceCategories, fetchMarketplaceProducts } from './marketplaceService'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

export const GUEST_CHAT_SESSION_KEY = 'udyamini_website_chatbot_guest_v1'

function mapRecommendedProduct(item) {
  const rawImg = item.imagePath || item.image || '/images/traditional-pitha-platter.jpg'
  return {
    id: item.id,
    slug: item.slug,
    nameEn: item.nameEn || item.name_en || item.name || '',
    nameOr: item.nameOr || item.name_or || item.nameEn || item.name || '',
    price: Number(item.price) || 0,
    originalPrice: item.originalPrice ? Number(item.originalPrice) : null,
    unitEn: item.unitEn || item.unit || 'pack',
    unitOr: item.unitOr || item.unitEn || item.unit || 'ପ୍ୟାକ୍',
    availability: item.availability || (item.fulfillmentType === 'made_to_order' ? 'mto' : 'instock'),
    stockQuantity: Number(item.stockQuantity ?? item.stock ?? 0),
    district: item.district || 'Odisha',
    shgName: item.shgName || 'UDYAMINI SHG',
    shgNameOr: item.shgNameOr || item.shgName || 'ଉଦ୍ୟମିନୀ SHG',
    categorySlug: item.categorySlug || item.category || '',
    imageUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, rawImg),
  }
}

export function readGuestChatMessages() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.sessionStorage.getItem(GUEST_CHAT_SESSION_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeGuestChatMessages(messages) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(GUEST_CHAT_SESSION_KEY, JSON.stringify((messages || []).slice(-30)))
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchChatbotConversations(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  const { data, error } = await supabase
    .from('chatbot_conversations')
    .select('*, chatbot_messages (*)')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(20)

  if (error || !Array.isArray(data)) return []

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    userRoleContext: row.user_role_context,
    language: row.language,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messages: Array.isArray(row.chatbot_messages)
      ? [...row.chatbot_messages]
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          .map((m) => ({
            id: m.id,
            senderType: m.sender_type,
            content: m.content,
            language: m.language,
            recommendedProducts: Array.isArray(m.recommended_products)
              ? m.recommended_products.map(mapRecommendedProduct)
              : [],
            suggestedActions: Array.isArray(m.suggested_actions) ? m.suggested_actions : [],
            meta: m.meta || {},
            createdAt: m.created_at,
          }))
      : [],
  }))
}

export async function createChatbotConversation({
  userId,
  title = 'UDYAMINI Assistant Chat',
  userRoleContext = 'customer',
  language = 'en',
}) {
  if (!isSupabaseConfigured || !supabase || !userId) return null
  const { data, error } = await supabase
    .from('chatbot_conversations')
    .insert({
      user_id: userId,
      title: String(title || 'UDYAMINI Assistant Chat').slice(0, 80),
      user_role_context: userRoleContext === 'seller' ? 'seller' : 'customer',
      language: language === 'or' ? 'or' : 'en',
    })
    .select('*')
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    title: data.title,
    userRoleContext: data.user_role_context,
    language: data.language,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    messages: [],
  }
}

export async function appendChatbotMessage({
  conversationId,
  senderType,
  content,
  language = 'en',
  recommendedProducts = [],
  suggestedActions = [],
  meta = {},
}) {
  if (!isSupabaseConfigured || !supabase || !conversationId || !content) return null
  const { data, error } = await supabase
    .from('chatbot_messages')
    .insert({
      conversation_id: conversationId,
      sender_type: senderType,
      content,
      language: language === 'or' ? 'or' : 'en',
      recommended_products: recommendedProducts,
      suggested_actions: suggestedActions,
      meta,
    })
    .select('*')
    .single()

  if (error || !data) return null

  await supabase
    .from('chatbot_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)

  return {
    id: data.id,
    senderType: data.sender_type,
    content: data.content,
    language: data.language,
    recommendedProducts: Array.isArray(data.recommended_products)
      ? data.recommended_products.map(mapRecommendedProduct)
      : [],
    suggestedActions: Array.isArray(data.suggested_actions) ? data.suggested_actions : [],
    meta: data.meta || {},
    createdAt: data.created_at,
  }
}

export async function updateChatbotConversationTitle({ conversationId, title }) {
  if (!isSupabaseConfigured || !supabase || !conversationId || !title) return
  await supabase
    .from('chatbot_conversations')
    .update({ title: String(title).slice(0, 80) })
    .eq('id', conversationId)
}

export async function clearChatbotConversationMessages(conversationId) {
  if (!isSupabaseConfigured || !supabase || !conversationId) return false
  const { error } = await supabase
    .from('chatbot_messages')
    .delete()
    .eq('conversation_id', conversationId)
  return !error
}

export async function deleteChatbotConversation(conversationId) {
  if (!isSupabaseConfigured || !supabase || !conversationId) return false
  const { error } = await supabase
    .from('chatbot_conversations')
    .delete()
    .eq('id', conversationId)
  return !error
}

export async function submitChatbotFeedback({
  messageId,
  conversationId,
  userId,
  rating,
  comment = '',
}) {
  if (!isSupabaseConfigured || !supabase || !messageId || !conversationId || !userId) {
    return { ok: false }
  }
  const { error } = await supabase
    .from('chatbot_feedback')
    .upsert(
      {
        message_id: messageId,
        conversation_id: conversationId,
        user_id: userId,
        rating: rating === 'unhelpful' ? 'unhelpful' : 'helpful',
        comment: String(comment || '').slice(0, 400),
      },
      { onConflict: 'message_id,user_id' }
    )
  return { ok: !error }
}

/**
 * Escalates an unresolved conversation to a real UDYAMINI support ticket in `support_tickets`.
 * Strictly requires authenticated user and preserves conversation transcript only when consented.
 */
export async function escalateChatbotToSupportTicket({
  userId,
  conversationId = null,
  subject,
  description,
  includeTranscript = false,
  transcriptMessages = [],
}) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { ok: false, error: 'Sign in required to create a support ticket.' }
  }

  let finalDescription = String(description || '').trim()
  if (includeTranscript && Array.isArray(transcriptMessages) && transcriptMessages.length > 0) {
    const snippet = transcriptMessages
      .slice(-6)
      .map((m) => `${m.senderType === 'user' ? 'User' : 'Assistant'}: ${String(m.content || '').slice(0, 220)}`)
      .join('\n')
    finalDescription = `${finalDescription}\n\n--- Consented Chat Summary ---\n${snippet}`
  }

  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      shg_id: null,
      requester_user_id: userId,
      source: 'chatbot_escalation',
      conversation_id: conversationId || null,
      category: 'orders',
      priority: 'medium',
      subject: String(subject || '').trim().slice(0, 140),
      description: finalDescription.slice(0, 3000),
      status: 'open',
      status_history: [{ status: 'open', updatedAt: nowIso, noteKey: 'ssup_hist_opened' }],
    })
    .select('id, ticket_code, created_at')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to submit support ticket.' }
  }
  return { ok: true, ticketId: data.id, ticketCode: data.ticket_code, createdAt: data.created_at }
}

async function parseFunctionErrorPayload(error) {
  const ctx = error?.context
  if (!ctx || typeof ctx.json !== 'function') return null
  try {
    const cloned = typeof ctx.clone === 'function' ? ctx.clone() : ctx
    return await cloned.json()
  } catch {
    return null
  }
}

function detectChatIntent(message) {
  const q = String(message || '').toLowerCase()
  if (/track|order|status|shipment|parcel|ଅର୍ଡର|ଟ୍ରାକ୍/.test(q)) return 'orders'
  if (/return|refund|replace|damage|cancel|support|ticket|help|ରିଟର୍ଣ୍ଣ|ରିଫଣ୍ଡ|ସହାୟତା/.test(q)) {
    return 'returns_support'
  }
  if (/deliver|shipping|charge|fee|free|discount|coupon|odisha100|ଡେଲିଭରି|ରିହାତି|ଶୁଳ୍କ/.test(q)) {
    return 'delivery'
  }
  if (/onboard|register|become.*seller|shg.*seller|sell on|join.*shg|ପଞ୍ଜୀକରଣ|ଅନ୍‌ବୋର୍ଡିଂ|ବିକ୍ରେତା/.test(q)) {
    return 'seller_onboarding'
  }
  if (/find.*shg|near|locator|map|district|raghurajpur|pipili|sambalpur|କେଉଁଠି|ନିକଟସ୍ଥ|ମାନଚିତ୍ର/.test(q)) {
    return 'store_locator'
  }
  if (
    /pitha|arisa|manda|enduri|kakara|poda|pickle|achaar|ambula|badi|papad|pattachitra|sambalpuri|ikat|saree|handloom|artifact|handicraft|brass|dhokra|terracotta|bamboo|sweet|khaja|chhena|ପିଠା|ଆଚାର|ଆମ୍ବୁଲ|ବଡ଼ି|ପାମ୍ପଡ଼|ପଟ୍ଟଚିତ୍ର|ସମ୍ବଲପୁରୀ|ହସ୍ତତନ୍ତ|ହସ୍ତଶିଳ୍ପ/.test(
      q
    )
  ) {
    return 'product_search'
  }
  return 'explore'
}

const KEYWORD_CATEGORY_HINTS = [
  { regex: /pitha|arisa|manda|enduri|kakara|poda|ପିଠା|ଆରିସା|ମଣ୍ଡା/, slug: 'pitha' },
  { regex: /pickle|achaar|ambula|kasundi|ଆଚାର|ଆମ୍ବୁଲ/, slug: 'pickles' },
  { regex: /badi|papad|ବଡ଼ି|ପାମ୍ପଡ଼/, slug: 'badi' },
  { regex: /sweet|khaja|chhena|rasabali|ମିଠା|ଛେନା/, slug: 'sweets' },
  { regex: /pattachitra|palm.?leaf|ପଟ୍ଟଚିତ୍ର/, slug: 'pattachitra' },
  { regex: /artifact|brass|dhokra|dokra|ମୂର୍ତ୍ତି|ପିତ୍ତଳ/, slug: 'artifacts' },
  { regex: /handicraft|pipili|applique|bamboo|terracotta|cane|ଶିଳ୍ପ/, slug: 'handicrafts' },
  { regex: /sambalpuri|ikat|saree|handloom|textile|stole|ସମ୍ବଲପୁରୀ|ଶାଢ଼ୀ|ହସ୍ତତନ୍ତ/, slug: 'handloom' },
  { regex: /snack|mixture|ଖାଦ୍ୟ/, slug: 'snacks' },
  { regex: /organic|honey|turmeric|spice|ଜୈବିକ/, slug: 'organic' },
]

function selectRelevantProducts(query, liveProducts, preMatchedProducts = []) {
  const q = String(query || '').toLowerCase()
  const matchedSlugs = KEYWORD_CATEGORY_HINTS.filter((h) => h.regex.test(q)).map((h) => h.slug)
  const tokens = q
    .replace(/[^a-z0-9\u0B00-\u0B7F\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)

  const scored = (Array.isArray(liveProducts) ? liveProducts : [])
    .map((p) => {
      const cat = String(p.category || '').toLowerCase()
      const hay = `${p.name || ''} ${p.nameOr || ''} ${cat} ${p.district || ''} ${p.shgName || ''}`.toLowerCase()
      let score = p.isFeatured ? 1 : 0
      if (matchedSlugs.includes(cat)) score += 6
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2
      }
      return { product: p, score }
    })
    .sort((a, b) => b.score - a.score)

  const topMatches = scored.filter((entry) => entry.score > 1).slice(0, 4).map((e) => e.product)
  if (topMatches.length > 0) {
    return topMatches.map(mapRecommendedProduct)
  }
  if (Array.isArray(preMatchedProducts) && preMatchedProducts.length > 0) {
    return preMatchedProducts.slice(0, 4)
  }
  return (Array.isArray(liveProducts) ? liveProducts : []).slice(0, 4).map(mapRecommendedProduct)
}

async function fetchRecentCustomerOrders(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('order_number, overall_status, total_payable, placed_at')
      .eq('customer_id', userId)
      .order('placed_at', { ascending: false })
      .limit(3)
    if (error || !Array.isArray(data)) return []
    return data
  } catch {
    return []
  }
}

async function buildGroundedMarketplaceReply({
  message,
  language = 'en',
  userId = '',
  preMatchedProducts = [],
}) {
  const isOr = language === 'or'
  const intent = detectChatIntent(message)

  const [catRes, prodRes, recentOrders] = await Promise.all([
    fetchMarketplaceCategories(),
    fetchMarketplaceProducts(),
    intent === 'orders' && userId ? fetchRecentCustomerOrders(userId) : Promise.resolve([]),
  ])

  const categories = Array.isArray(catRes?.categories) ? catRes.categories : []
  const products = Array.isArray(prodRes?.products) ? prodRes.products : []
  const recommendedProducts = selectRelevantProducts(message, products, preMatchedProducts)

  let replyText = ''
  let suggestedFollowUps = []
  let needsSupportEscalation = false

  if (intent === 'orders') {
    if (userId && recentOrders.length > 0) {
      const orderLines = recentOrders
        .map(
          (ord) =>
            `• #${ord.order_number} — ${ord.overall_status} (₹${Number(ord.total_payable || 0)})`
        )
        .join('\n')
      replyText = isOr
        ? `ଆପଣଙ୍କ ସାମ୍ପ୍ରତିକ UDYAMINI ଅର୍ଡରଗୁଡ଼ିକ:\n${orderLines}\n\nସମ୍ପୂର୍ଣ୍ଣ ଟ୍ରାକିଂ ଏବଂ ଇନଭଏସ୍ ଦେଖିବାକୁ /account ପୃଷ୍ଠା ଖୋଲନ୍ତୁ।`
        : `Here are your latest UDYAMINI orders:\n${orderLines}\n\nOpen /account for full shipment progress, SHG dispatch details, and support.`
    } else if (userId) {
      replyText = isOr
        ? `ଆପଣଙ୍କ ଆକାଉଣ୍ଟରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଅର୍ଡର ମିଳିନାହିଁ। ଅର୍ଡର ଦେଖିବାକୁ /account କିମ୍ବା ସାମଗ୍ରୀ କିଣିବାକୁ /explore ଖୋଲନ୍ତୁ।`
        : `No orders were found on your account yet. Visit /account to check order history anytime, or browse SHG products at /explore.`
    } else {
      replyText = isOr
        ? `ଆପଣଙ୍କ ଅର୍ଡର ଟ୍ରାକ୍ କରିବାକୁ ଦୟାକରି ପ୍ରଥମେ /login ରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ ଏବଂ /account ରେ "My Orders" ଦେଖନ୍ତୁ।`
        : `To track your orders, please sign in at /login and open /account to view live SHG dispatch and delivery status.`
    }
    suggestedFollowUps = isOr
      ? ['ଡେଲିଭରି ନିୟମ କ’ଣ?', 'ସହାୟତା ଟିକେଟ୍ ଖୋଲନ୍ତୁ', 'ସାମଗ୍ରୀ ଦେଖନ୍ତୁ']
      : ['What are delivery charges?', 'Create a support ticket', 'Explore featured products']
  } else if (intent === 'delivery') {
    replyText = isOr
      ? `UDYAMINI ଡେଲିଭରି ଓ ରିହାତି ନିୟମ:\n• ₹1,500 କିମ୍ବା ତା’ଠାରୁ ଅଧିକ ଅର୍ଡରରେ ମାଗଣା ଡେଲିଭରି (₹1,500 ରୁ କମ୍ ଅର୍ଡରରେ ₹80 ମାନକ SHG ସିପିଂ)।\n• 2+ SHG ରୁ କିମ୍ବା ₹1,200+ ଅର୍ଡରରେ ₹150 ବଣ୍ଡଲ୍ ରିହାତି।\n• ₹300+ ଅର୍ଡରରେ ODISHA100 କୋଡ୍ ବ୍ୟବହାର କରି ₹100 ରିହାତି ପାଆନ୍ତୁ।\n\nଆପଣଙ୍କ କାର୍ଟ ଯାଞ୍ଚ କରିବାକୁ /cart ଖୋଲନ୍ତୁ।`
      : `UDYAMINI Delivery & Discount Rules:\n• Free delivery on orders of ₹1,500 or above (₹80 standard SHG shipping below ₹1,500).\n• Automatic ₹150 bundle discount when ordering from 2+ SHGs or on orders ₹1,200+.\n• Use coupon ODISHA100 for ₹100 off on orders ₹300+.\n\nReview totals in /cart or continue shopping at /explore.`
    suggestedFollowUps = isOr
      ? ['ରିଟର୍ଣ୍ଣ ନୀତି କ’ଣ?', 'ଓଡ଼ିଆ ପିଠା ଦେଖାନ୍ତୁ', 'ମୋ ଅର୍ଡର ଟ୍ରାକ୍ କରନ୍ତୁ']
      : ['What is the return policy?', 'Show Made-to-Order pithas', 'How do I track my order?']
  } else if (intent === 'returns_support') {
    needsSupportEscalation = true
    replyText = isOr
      ? `ଅର୍ଡର ସମସ୍ୟା, କ୍ଷତିଗ୍ରସ୍ତ ପ୍ୟାକେଜିଂ କିମ୍ବା ରିଫଣ୍ଡ ସହାୟତା ପାଇଁ:\n• ପ୍ରସ୍ତୁତ (Made-to-Order) ତାଜା ଖାଦ୍ୟ ଅର୍ଡରଗୁଡ଼ିକ ପ୍ରେରଣ ପୂର୍ବରୁ ସହାୟତା ଦଳ ସହ ଯାଞ୍ଚ କରାଯାଏ; ପ୍ୟାକେଜିଂ ସମସ୍ୟା ଥିଲେ /account ରୁ କିମ୍ବା ତଳେ ଥିବା "Create Support Ticket" ବଟନ୍ ବ୍ୟବହାର କରି ସହାୟତା ଟିକେଟ୍ ଖୋଲନ୍ତୁ।\n• SHG ବିକ୍ରେତାମାନେ /seller/support ବ୍ୟବହାର କରିପାରିବେ।`
      : `For order issues, damaged packaging, or refund assistance:\n• Open /account to inspect your order details, or click "Create Support Ticket" below to reach the UDYAMINI support team directly with your account.\n• SHG Sellers can also manage tickets from /seller/support.`
    suggestedFollowUps = isOr
      ? ['ସହାୟତା ଟିକେଟ୍ ଖୋଲନ୍ତୁ', 'ଡେଲିଭରି ଚାର୍ଜ କ’ଣ?']
      : ['Check delivery charges', 'Track my order', 'Explore Odisha crafts']
  } else if (intent === 'seller_onboarding') {
    replyText = isOr
      ? `ଓଡ଼ିଶାର ମହିଳା SHG ବିକ୍ରେତା ହେବା ପାଇଁ ୨-ଟି ସୋପାନ ପ୍ରକ୍ରିୟା:\n1. /register?type=seller ରେ ଆପଣଙ୍କ ବିକ୍ରେତା ଲଗଇନ୍ ଆକାଉଣ୍ଟ ସୃଷ୍ଟି କରନ୍ତୁ।\n2. /seller/onboarding ରେ SHG ପ୍ରମାଣପତ୍ର ଓ ବ୍ୟାଙ୍କ/ଉତ୍ପାଦ ତଥ୍ୟ ଦାଖଲ କରନ୍ତୁ (ଅନୁମୋଦନ ପରେ Seller Dashboard ଖୋଲିବ)।\n\nଅନୁମୋଦିତ ବିକ୍ରେତାଙ୍କ ପାଇଁ /seller/business-saathi, /seller/demand-forecast ଓ /seller/instant-studio ଉପଲବ୍ଧ ଅଛି।`
      : `How to join UDYAMINI as an Odisha Women SHG Seller (2 Steps):\n1. Create your Seller account at /register?type=seller.\n2. Complete verification & bank/SHG details at /seller/onboarding (Seller Dashboard access unlocks after verification).\n\nApproved SHGs also get Business Saathi (/seller/business-saathi), Predictive Demand Engine (/seller/demand-forecast), and Instant Studio AI (/seller/instant-studio).`
    suggestedFollowUps = isOr
      ? ['ସାମଗ୍ରୀ ଦେଖନ୍ତୁ', 'ନିକଟସ୍ଥ SHG ଖୋଜନ୍ତୁ']
      : ['Open SHG Registration', 'Find Local SHGs', 'Explore Categories']
  } else if (intent === 'store_locator') {
    replyText = isOr
      ? `ଓଡ଼ିଶାର ବିଭିନ୍ନ ଜିଲ୍ଲାର ଯାଞ୍ଚ ହୋଇଥିବା ମହିଳା SHG ଷ୍ଟୋରଫ୍ରଣ୍ଟଗୁଡ଼ିକୁ ମାନଚିତ୍ର, ଜିଲ୍ଲା କିମ୍ବା PIN କୋଡ୍ ଅନୁଯାୟୀ ଖୋଜିବା ପାଇଁ /find-shgs ଖୋଲନ୍ତୁ।`
      : `Discover verified women-led SHG storefronts across Odisha by district, PIN code, or product category on our interactive map at /find-shgs.`
    suggestedFollowUps = isOr
      ? ['ଓଡ଼ିଆ ପିଠା ଓ ଆଚାର', 'ପଟ୍ଟଚିତ୍ର ଓ ହସ୍ତତନ୍ତ']
      : ['Browse Pithas & Pickles', 'Explore Pattachitra & Handloom', 'Explore Shop']
  } else {
    const categoryNames = categories
      .slice(0, 10)
      .map((c) => (isOr ? c.titleOr || c.title : c.title))
      .filter(Boolean)
      .join(', ')

    if (intent === 'product_search') {
      replyText = isOr
        ? `ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଅନୁଯାୟୀ UDYAMINI ର ପ୍ରକୃତ SHG ସାମଗ୍ରୀଗୁଡ଼ିକ ତଳେ ଦିଆଯାଇଛି। ଅଧିକ ଫିଲ୍ଟର୍ ପାଇଁ /explore କିମ୍ବା /odia-kitchen ଦେଖନ୍ତୁ।`
        : `Here are matching UDYAMINI SHG products currently listed in our marketplace. Browse all filters in /explore or explore traditional staples in /odia-kitchen.`
    } else {
      replyText = isOr
        ? `UDYAMINI ରେ ଉପଲବ୍ଧ ପ୍ରମୁଖ ଶ୍ରେଣୀଗୁଡ଼ିକ: ${categoryNames || 'ପାରମ୍ପରିକ ପିଠା, ଆଚାର ଓ ଆମ୍ବୁଲ, ବଡ଼ି ଓ ପାମ୍ପଡ଼, ପଟ୍ଟଚିତ୍ର, ହସ୍ତଶିଳ୍ପ, କଳାକୃତି, ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର'}।\n\nତଳେ କିଛି ବିଶେଷ SHG ସାମଗ୍ରୀ ଦିଆଯାଇଛି। ସମ୍ପୂର୍ଣ୍ଣ କ୍ୟାଟାଲଗ୍ ପାଇଁ /explore, /odia-kitchen କିମ୍ବା /find-shgs ଖୋଲନ୍ତୁ।`
        : `UDYAMINI features authentic Odisha SHG categories including: ${categoryNames || 'Traditional Pithas, Pickles & Ambula, Badi & Papad, Pattachitra, Artifacts, Handicrafts, Handloom & Textiles'}.\n\nHere are featured marketplace items right now — browse everything at /explore, visit /odia-kitchen, or discover makers near you at /find-shgs.`
    }
    suggestedFollowUps = isOr
      ? ['ଓଡ଼ିଆ ପିଠା ଓ ଆଚାର ଦେଖାନ୍ତୁ', 'SHG ବିକ୍ରେତା ପଞ୍ଜୀକରଣ', 'ଡେଲିଭରି ଚାର୍ଜ କ’ଣ?']
      : ['Show Pithas & Pickles', 'How to become an SHG Seller?', 'Delivery charges & offers']
  }

  return {
    ok: true,
    configured: true,
    mode: 'db_assistant',
    model: 'supabase-catalog-guide',
    replyText,
    recommendedProducts,
    suggestedFollowUps,
    needsSupportEscalation,
  }
}

/**
 * Invokes the live `udyamini-chatbot` Supabase Edge Function and normalizes DB product cards,
 * transparently falling back to live Supabase catalog + platform guidance if the Edge Function
 * or upstream Gemini model returns an error.
 */
export async function askUdyaminiChatbot({
  message,
  language = 'en',
  currentPath = '/',
  history = [],
  userId = '',
}) {
  if (!isSupabaseConfigured || !supabase) {
    return buildGroundedMarketplaceReply({ message, language, userId })
  }

  let preMatchedProducts = []
  try {
    const { data, error } = await supabase.functions.invoke('udyamini-chatbot', {
      body: {
        message: String(message || '').trim(),
        language: language === 'or' ? 'or' : 'en',
        currentPath,
        history: (Array.isArray(history) ? history : []).slice(-8).map((m) => ({
          senderType: m.senderType,
          content: m.content,
        })),
      },
    })

    const errorPayload = error ? await parseFunctionErrorPayload(error) : null
    const resolvedPayload = data || errorPayload

    preMatchedProducts = Array.isArray(resolvedPayload?.recommendedProducts)
      ? resolvedPayload.recommendedProducts.map(mapRecommendedProduct)
      : []

    if (!error && resolvedPayload?.ok) {
      return {
        ok: true,
        configured: Boolean(resolvedPayload.configured),
        mode: resolvedPayload.mode || 'live_ai',
        model: resolvedPayload.model || '',
        visitorRole: resolvedPayload.visitorRole || 'guest',
        replyText: resolvedPayload.replyText || '',
        recommendedProducts: preMatchedProducts,
        suggestedFollowUps: Array.isArray(resolvedPayload.suggestedFollowUps)
          ? resolvedPayload.suggestedFollowUps
          : [],
        needsSupportEscalation: Boolean(resolvedPayload.needsSupportEscalation),
      }
    }

    const status = error?.context?.status || 0
    if (status === 429) {
      return {
        ok: false,
        configured: true,
        mode: 'rate_limit',
        statusCode: 429,
        error: resolvedPayload?.error || 'Rate limit reached.',
        recommendedProducts: preMatchedProducts,
        suggestedFollowUps: [],
        needsSupportEscalation: false,
      }
    }
  } catch {
    // Fall through cleanly to database-grounded responder below
  }

  return buildGroundedMarketplaceReply({
    message,
    language,
    userId,
    preMatchedProducts,
  })
}
