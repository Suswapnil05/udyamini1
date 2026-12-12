import { SUPPORT_CATEGORIES, TICKET_PRIORITIES } from '../data/sellerSupportData'

export const SUPPORT_ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024 // 2 MB
export const ACCEPTED_SUPPORT_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]

/**
 * Validates optional support ticket attachment (JPG, PNG, WEBP, or PDF up to 2 MB).
 * Used purely for local browser previews without uploading files externally.
 */
export function validateSupportAttachment(file) {
  if (!file) return { valid: false, errorKey: 'val_ssup_att_invalid' }
  if (!ACCEPTED_SUPPORT_ATTACHMENT_TYPES.includes(file.type)) {
    return { valid: false, errorKey: 'val_ssup_att_type' }
  }
  if (file.size <= 0 || file.size > SUPPORT_ATTACHMENT_MAX_BYTES) {
    return { valid: false, errorKey: 'val_ssup_att_size' }
  }
  return { valid: true, errorKey: '' }
}

/**
 * Validates Support Ticket creation fields.
 */
export function validateSupportTicketForm(form) {
  const errors = {}

  if (String(form?.subject || '').trim().length < 5) {
    errors.subject = 'val_ssup_subject'
  }

  if (!String(form?.category || '').trim()) {
    errors.category = 'val_ssup_category'
  }

  if (String(form?.description || '').trim().length < 15) {
    errors.description = 'val_ssup_description'
  }

  if (!TICKET_PRIORITIES.includes(form?.priority)) {
    errors.priority = 'val_ssup_priority'
  }

  return errors
}

/**
 * Filters and sorts support tickets by search query, status, category, and date order.
 */
export function filterAndSortSupportTickets(tickets, filters) {
  const { search = '', status = 'all', category = 'all', sortBy = 'newest' } = filters || {}
  const q = search.trim().toLowerCase()

  const filtered = (Array.isArray(tickets) ? tickets : []).filter((tkt) => {
    if (status !== 'all' && tkt.status !== status) return false
    if (category !== 'all' && tkt.category !== category) return false
    if (q) {
      const idHit = (tkt.ticketId || '').toLowerCase().includes(q)
      const subjHit = (tkt.subject || '').toLowerCase().includes(q)
      const descHit = (tkt.description || '').toLowerCase().includes(q)
      if (!idHit && !subjHit && !descHit) return false
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    const tA = new Date(a.createdAt).getTime() || 0
    const tB = new Date(b.createdAt).getTime() || 0
    return sortBy === 'oldest' ? tA - tB : tB - tA
  })
}

/**
 * Resolves a localized support category label from a category ID.
 */
export function getSupportCategoryLabel(categoryId, t) {
  const cat = SUPPORT_CATEGORIES.find((c) => c.id === categoryId)
  return cat ? t(cat.labelKey) : categoryId || '—'
}
