export const BUSINESS_SAATHI_CHATS_KEY = 'udyamini_business_saathi_chats'

function readAllRawChats() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(BUSINESS_SAATHI_CHATS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAllRawChats(list) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(BUSINESS_SAATHI_CHATS_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Generates a unique local prototype conversation ID.
 */
export function makeSaathiChatId() {
  return `CHAT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`
}

/**
 * Derives a short clean conversation title from the first prompt without storing PII.
 */
export function deriveConversationTitle(text, fallbackTitle = 'New Business Chat') {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim()
  if (!cleaned) return fallbackTitle
  return cleaned.length > 46 ? `${cleaned.slice(0, 44)}…` : cleaned
}

/**
 * Strictly reads saved Business Saathi conversations for `applicationId`, sorted newest first.
 */
export function readSaathiConversationsForApp(applicationId) {
  if (!applicationId) return []
  return readAllRawChats()
    .filter((chat) => chat.applicationId === applicationId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

/**
 * Creates a fresh empty conversation scoped strictly to `applicationId`.
 */
export function createSaathiConversation(applicationId, title = 'New Conversation') {
  if (!applicationId) return null
  const nowIso = new Date().toISOString()
  const conv = {
    id: makeSaathiChatId(),
    applicationId,
    title,
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: [],
  }
  const all = readAllRawChats()
  writeAllRawChats([conv, ...all])
  return conv
}

/**
 * Upserts message list and optional updated title for a conversation owned by `applicationId`.
 */
export function saveSaathiConversationMessages({
  applicationId,
  conversationId,
  messages,
  title,
}) {
  if (!applicationId || !conversationId) return []
  const nowIso = new Date().toISOString()
  const all = readAllRawChats()
  const idx = all.findIndex(
    (c) => c.id === conversationId && c.applicationId === applicationId
  )

  if (idx === -1) {
    const newConv = {
      id: conversationId,
      applicationId,
      title: title || 'New Conversation',
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: Array.isArray(messages) ? messages : [],
    }
    writeAllRawChats([newConv, ...all])
  } else {
    const next = [...all]
    next[idx] = {
      ...next[idx],
      ...(title ? { title } : {}),
      updatedAt: nowIso,
      messages: Array.isArray(messages) ? messages : [],
    }
    writeAllRawChats(next)
  }

  return readSaathiConversationsForApp(applicationId)
}

/**
 * Clears all messages inside a conversation without removing the thread entry.
 */
export function clearSaathiConversation(applicationId, conversationId) {
  return saveSaathiConversationMessages({
    applicationId,
    conversationId,
    messages: [],
  })
}

/**
 * Permanently deletes a single conversation owned by `applicationId`.
 */
export function deleteSaathiConversation(applicationId, conversationId) {
  if (!applicationId || !conversationId) return []
  const remaining = readAllRawChats().filter(
    (c) => !(c.id === conversationId && c.applicationId === applicationId)
  )
  writeAllRawChats(remaining)
  return readSaathiConversationsForApp(applicationId)
}
