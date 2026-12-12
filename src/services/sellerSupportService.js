import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  createSignedPrivateFileUrl,
  STORAGE_BUCKETS,
  uploadSupportAttachment,
} from './storageService'

function mapDbSupportTicket(row) {
  const messages = Array.isArray(row.support_ticket_messages)
    ? [...row.support_ticket_messages]
        .filter((m) => !m.is_internal_note)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    : []

  return {
    id: row.id,
    dbId: row.id,
    ticketId: row.ticket_code,
    applicationId: row.shg_id,
    shgId: row.shg_id,
    category: row.category,
    priority: row.priority,
    subject: row.subject,
    description: row.description,
    relatedOrderId: row.related_order_id || '',
    relatedProductId: row.related_product_id || '',
    attachmentMeta: row.attachment_path
      ? {
          name: row.attachment_name || 'attachment',
          type: row.attachment_mime || '',
          size: Number(row.attachment_size) || 0,
          storagePath: row.attachment_path,
          isPrivateStorage: true,
        }
      : null,
    status: row.status,
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    messages: messages.map((m) => ({
      id: m.id,
      senderRole: m.sender_role,
      message: m.message,
      createdAt: m.created_at,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isPrototypeTicket: false,
    fromSupabase: true,
  }
}

export async function fetchSupportTicketsFromSupabase(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) return []
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*, support_ticket_messages (*)')
    .eq('shg_id', shgId)
    .order('created_at', { ascending: false })

  if (error || !Array.isArray(data)) return []
  return data.map(mapDbSupportTicket)
}

export async function findSupportTicketFromSupabase(ticketIdOrCode, shgId) {
  if (!isSupabaseConfigured || !supabase || !ticketIdOrCode || !shgId) return null
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ticketIdOrCode)
  let query = supabase
    .from('support_tickets')
    .select('*, support_ticket_messages (*)')
    .eq('shg_id', shgId)

  query = isUuid ? query.eq('id', ticketIdOrCode) : query.eq('ticket_code', ticketIdOrCode)
  const { data, error } = await query.maybeSingle()
  if (error || !data) return null
  return mapDbSupportTicket(data)
}

export async function createSupportTicketInSupabase({
  userId,
  shgId,
  form,
  attachmentFile = null,
}) {
  if (!isSupabaseConfigured || !supabase || !userId || !shgId) {
    return { ok: false, error: 'Verified SHG ownership and sign-in are required.' }
  }

  let attachmentPath = ''
  let attachmentName = ''
  let attachmentMime = ''
  let attachmentSize = 0

  if (attachmentFile) {
    const uploaded = await uploadSupportAttachment({ userId, file: attachmentFile })
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error || 'Attachment upload failed.' }
    }
    attachmentPath = uploaded.storagePath
    attachmentName = uploaded.fileName
    attachmentMime = uploaded.mimeType
    attachmentSize = uploaded.fileSizeBytes
  }

  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      shg_id: shgId,
      requester_user_id: userId,
      category: form.category,
      priority: form.priority || 'medium',
      subject: String(form.subject || '').trim(),
      description: String(form.description || '').trim(),
      related_order_id: String(form.relatedOrderId || '').trim(),
      related_product_id: String(form.relatedProductId || '').trim(),
      attachment_path: attachmentPath,
      attachment_name: attachmentName,
      attachment_mime: attachmentMime,
      attachment_size: attachmentSize,
      status: 'open',
      status_history: [{ status: 'open', updatedAt: nowIso, noteKey: 'ssup_hist_opened' }],
    })
    .select('*, support_ticket_messages (*)')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to submit support ticket.' }
  }
  return { ok: true, ticket: mapDbSupportTicket(data) }
}

export async function addSellerTicketReplyInSupabase({ userId, ticketDbId, message }) {
  if (!isSupabaseConfigured || !supabase || !userId || !ticketDbId) {
    return { ok: false, error: 'Authentication and ticket reference required.' }
  }
  const cleanMsg = String(message || '').trim()
  if (!cleanMsg) {
    return { ok: false, error: 'Reply message cannot be empty.' }
  }

  const { data, error } = await supabase
    .from('support_ticket_messages')
    .insert({
      ticket_id: ticketDbId,
      sender_user_id: userId,
      sender_role: 'seller',
      is_internal_note: false,
      message: cleanMsg,
    })
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to post reply.' }
  }
  return { ok: true, reply: data }
}

export async function getSupportAttachmentSignedUrl(storagePath) {
  return createSignedPrivateFileUrl(STORAGE_BUCKETS.SUPPORT_ATTACHMENTS, storagePath, 300)
}
