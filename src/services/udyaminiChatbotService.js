import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from './storageService'

export const GUEST_CHAT_SESSION_KEY = 'udyamini_website_chatbot_guest_v1'

function mapRecommendedProduct(item) {
  return {
    id: item.id,
    slug: item.slug,
    nameEn: item.nameEn || item.name_en || '',
    nameOr: item.nameOr || item.name_or || item.nameEn || '',
    price: Number(item.price) || 0,
    originalPrice: item.originalPrice ? Number(item.originalPrice) : null,
    unitEn: item.unitEn || 'pack',
    unitOr: item.unitOr || item.unitEn || 'ପ୍ୟାକ୍',
    availability: item.availability || 'in_stock',
    stockQuantity: Number(item.stockQuantity ?? 0),
    district: item.district || 'Odisha',
    shgName: item.shgName || 'UDYAMINI SHG',
    shgNameOr: item.shgNameOr || item.shgName || 'ଉଦ୍ୟମିନୀ SHG',
    categorySlug: item.categorySlug || '',
    imageUrl: resolvePublicStorageUrl(
      STORAGE_BUCKETS.PRODUCT_IMAGES,
      item.imagePath || '/images/traditional-pitha-platter.jpg'
    ),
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

/**
 * Invokes the live `udyamini-chatbot` Supabase Edge Function and normalizes DB product cards
 * without ever fabricating AI responses when Gemini is unconfigured.
 */
export async function askUdyaminiChatbot({
  message,
  language = 'en',
  currentPath = '/',
  history = [],
}) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      configured: false,
      mode: 'supabase_unconfigured',
      replyText: '',
      recommendedProducts: [],
      suggestedFollowUps: [],
      needsSupportEscalation: false,
    }
  }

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

    const products = Array.isArray(data?.recommendedProducts)
      ? data.recommendedProducts.map(mapRecommendedProduct)
      : []

    if (!error && data?.ok) {
      return {
        ok: true,
        configured: Boolean(data.configured),
        mode: data.mode || 'live_ai',
        model: data.model || '',
        visitorRole: data.visitorRole || 'guest',
        replyText: data.replyText || '',
        recommendedProducts: products,
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps) ? data.suggestedFollowUps : [],
        needsSupportEscalation: Boolean(data.needsSupportEscalation),
      }
    }

    if (data && data.configured === false) {
      return {
        ok: false,
        configured: false,
        mode: 'unconfigured',
        reason: data.reason || 'GEMINI_API_KEY not configured.',
        visitorRole: data.visitorRole || 'guest',
        recommendedProducts: products,
        suggestedFollowUps: [],
        needsSupportEscalation: false,
      }
    }

    const status = error?.context?.status || 0
    return {
      ok: false,
      configured: true,
      mode: status === 429 ? 'rate_limit' : 'error',
      statusCode: status,
      error: data?.error || error?.message || 'Chatbot request failed.',
      recommendedProducts: products,
      suggestedFollowUps: [],
      needsSupportEscalation: false,
    }
  } catch (err) {
    return {
      ok: false,
      configured: true,
      mode: 'network_error',
      error: err instanceof Error ? err.message : 'Network error.',
      recommendedProducts: [],
      suggestedFollowUps: [],
      needsSupportEscalation: false,
    }
  }
}
