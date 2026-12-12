import { CURRENT_YEAR } from '../utils/sellerOnboardingValidation'

export const SELLER_SUPPORT_TICKETS_KEY = 'udyamini_seller_support_tickets'

export const SUPPORT_CATEGORIES = [
  { id: 'getting-started', labelKey: 'ssup_cat_getting_started', icon: 'Compass' },
  { id: 'product-management', labelKey: 'ssup_cat_products', icon: 'Package' },
  { id: 'orders-delivery', labelKey: 'ssup_cat_orders', icon: 'Truck' },
  { id: 'earnings-payments', labelKey: 'ssup_cat_earnings', icon: 'Wallet' },
  { id: 'account-settings', labelKey: 'ssup_cat_settings', icon: 'Settings' },
  { id: 'technical-issues', labelKey: 'ssup_cat_technical', icon: 'Wrench' },
]

export const TICKET_PRIORITIES = ['low', 'medium', 'high']
export const TICKET_STATUSES = ['open', 'in-progress', 'resolved']

/**
 * Reads all raw support tickets across all SHGs (internal storage helper).
 */
export function readAllRawSupportTickets() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SELLER_SUPPORT_TICKETS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeAllSupportTickets(tickets) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SELLER_SUPPORT_TICKETS_KEY, JSON.stringify(tickets))
  } catch {
    // Ignore quota issues gracefully
  }
}

/**
 * Strictly reads support tickets owned by `applicationId`, newest first.
 */
export function readSupportTicketsForApplication(applicationId) {
  if (!applicationId) return []
  return readAllRawSupportTickets()
    .filter((tkt) => tkt.applicationId === applicationId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

/**
 * Finds a single support ticket strictly owned by `applicationId`.
 */
export function findSupportTicketById(ticketId, applicationId) {
  if (!ticketId || !applicationId) return null
  return (
    readSupportTicketsForApplication(applicationId).find((tkt) => tkt.ticketId === ticketId) || null
  )
}

export function generateSupportTicketId() {
  const digits = Math.floor(100000 + Math.random() * 900000)
  return `TKT-DEMO-${CURRENT_YEAR}-${digits}`
}

/**
 * Creates a prototype local support ticket strictly under `applicationId`.
 * Always starts with status 'open' and never fabricates agent replies or personal PII.
 */
export function createLocalSupportTicket({
  applicationId,
  subject,
  category,
  description,
  priority,
  relatedOrderId = '',
  relatedProductId = '',
  attachment = null,
}) {
  if (!applicationId) return null

  const cleanSubject = String(subject || '').trim()
  const cleanDesc = String(description || '').trim()
  const all = readAllRawSupportTickets()

  // Prevent accidental duplicate identical open submissions within the last 10 seconds
  const nowMs = Date.now()
  const duplicateRecent = all.find(
    (item) =>
      item.applicationId === applicationId &&
      item.subject === cleanSubject &&
      item.description === cleanDesc &&
      nowMs - new Date(item.createdAt).getTime() < 10000
  )
  if (duplicateRecent) return duplicateRecent

  const nowIso = new Date(nowMs).toISOString()
  const ticketRecord = {
    ticketId: generateSupportTicketId(),
    applicationId,
    subject: cleanSubject,
    category,
    description: cleanDesc,
    priority: TICKET_PRIORITIES.includes(priority) ? priority : 'medium',
    status: 'open',
    relatedOrderId: String(relatedOrderId || '').trim(),
    relatedProductId: String(relatedProductId || '').trim(),
    attachmentMeta: attachment
      ? {
          name: attachment.name,
          type: attachment.type,
          size: attachment.size,
          previewUrl: attachment.previewUrl || '',
          isLocalObjectUrl: true,
        }
      : null,
    isPrototype: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    statusHistory: [
      {
        status: 'open',
        updatedAt: nowIso,
        noteKey: 'ssup_hist_created',
      },
    ],
  }

  writeAllSupportTickets([ticketRecord, ...all])
  return ticketRecord
}

/**
 * 20 bilingual FAQs covering all 6 Seller Support categories with honest prototype explanations
 * and direct links to live Seller Portal pages.
 */
export const SELLER_SUPPORT_FAQS = [
  // 1. Getting Started (4)
  {
    id: 'faq-gs-1',
    category: 'getting-started',
    questionKey: 'ssup_faq_gs1_q',
    answerKey: 'ssup_faq_gs1_a',
    actionTo: '/seller/onboarding',
    actionLabelKey: 'sb_onboarding',
  },
  {
    id: 'faq-gs-2',
    category: 'getting-started',
    questionKey: 'ssup_faq_gs2_q',
    answerKey: 'ssup_faq_gs2_a',
    actionTo: '/seller/dashboard',
    actionLabelKey: 'sb_overview',
  },
  {
    id: 'faq-gs-3',
    category: 'getting-started',
    questionKey: 'ssup_faq_gs3_q',
    answerKey: 'ssup_faq_gs3_a',
    actionTo: '/seller/settings',
    actionLabelKey: 'sb_settings',
  },
  {
    id: 'faq-gs-4',
    category: 'getting-started',
    questionKey: 'ssup_faq_gs4_q',
    answerKey: 'ssup_faq_gs4_a',
    actionTo: '/seller/onboarding',
    actionLabelKey: 'sb_onboarding',
  },

  // 2. Product Management (4)
  {
    id: 'faq-pm-1',
    category: 'product-management',
    questionKey: 'ssup_faq_pm1_q',
    answerKey: 'ssup_faq_pm1_a',
    actionTo: '/seller/products/new',
    actionLabelKey: 'sb_add_product',
  },
  {
    id: 'faq-pm-2',
    category: 'product-management',
    questionKey: 'ssup_faq_pm2_q',
    answerKey: 'ssup_faq_pm2_a',
    actionTo: '/seller/products/new',
    actionLabelKey: 'sb_add_product',
  },
  {
    id: 'faq-pm-3',
    category: 'product-management',
    questionKey: 'ssup_faq_pm3_q',
    answerKey: 'ssup_faq_pm3_a',
    actionTo: '/seller/products',
    actionLabelKey: 'sb_products',
  },
  {
    id: 'faq-pm-4',
    category: 'product-management',
    questionKey: 'ssup_faq_pm4_q',
    answerKey: 'ssup_faq_pm4_a',
    actionTo: '/seller/products',
    actionLabelKey: 'sb_products',
  },

  // 3. Orders & Delivery (3)
  {
    id: 'faq-od-1',
    category: 'orders-delivery',
    questionKey: 'ssup_faq_od1_q',
    answerKey: 'ssup_faq_od1_a',
    actionTo: '/seller/orders',
    actionLabelKey: 'sb_orders',
  },
  {
    id: 'faq-od-2',
    category: 'orders-delivery',
    questionKey: 'ssup_faq_od2_q',
    answerKey: 'ssup_faq_od2_a',
    actionTo: '/seller/orders',
    actionLabelKey: 'sb_orders',
  },
  {
    id: 'faq-od-3',
    category: 'orders-delivery',
    questionKey: 'ssup_faq_od3_q',
    answerKey: 'ssup_faq_od3_a',
    actionTo: '/seller/orders',
    actionLabelKey: 'sb_orders',
  },

  // 4. Earnings & Payments (3)
  {
    id: 'faq-ep-1',
    category: 'earnings-payments',
    questionKey: 'ssup_faq_ep1_q',
    answerKey: 'ssup_faq_ep1_a',
    actionTo: '/seller/earnings',
    actionLabelKey: 'sb_earnings',
  },
  {
    id: 'faq-ep-2',
    category: 'earnings-payments',
    questionKey: 'ssup_faq_ep2_q',
    answerKey: 'ssup_faq_ep2_a',
    actionTo: '/seller/earnings',
    actionLabelKey: 'sb_earnings',
  },
  {
    id: 'faq-ep-3',
    category: 'earnings-payments',
    questionKey: 'ssup_faq_ep3_q',
    answerKey: 'ssup_faq_ep3_a',
    actionTo: '/seller/earnings',
    actionLabelKey: 'sb_earnings',
  },

  // 5. Account & Settings (3)
  {
    id: 'faq-as-1',
    category: 'account-settings',
    questionKey: 'ssup_faq_as1_q',
    answerKey: 'ssup_faq_as1_a',
    actionTo: '/seller/settings',
    actionLabelKey: 'sb_settings',
  },
  {
    id: 'faq-as-2',
    category: 'account-settings',
    questionKey: 'ssup_faq_as2_q',
    answerKey: 'ssup_faq_as2_a',
    actionTo: '/seller/settings',
    actionLabelKey: 'sb_settings',
  },
  {
    id: 'faq-as-3',
    category: 'account-settings',
    questionKey: 'ssup_faq_as3_q',
    answerKey: 'ssup_faq_as3_a',
    actionTo: '/seller/notifications',
    actionLabelKey: 'sb_notifications',
  },

  // 6. Platform & Technical Issues (3)
  {
    id: 'faq-ti-1',
    category: 'technical-issues',
    questionKey: 'ssup_faq_ti1_q',
    answerKey: 'ssup_faq_ti1_a',
    actionTo: '/seller/onboarding',
    actionLabelKey: 'sb_onboarding',
  },
  {
    id: 'faq-ti-2',
    category: 'technical-issues',
    questionKey: 'ssup_faq_ti2_q',
    answerKey: 'ssup_faq_ti2_a',
    actionTo: '/seller/support/new',
    actionLabelKey: 'ssup_raise_ticket_btn',
  },
  {
    id: 'faq-ti-3',
    category: 'technical-issues',
    questionKey: 'ssup_faq_ti3_q',
    answerKey: 'ssup_faq_ti3_a',
    actionTo: '/seller/support/new',
    actionLabelKey: 'ssup_raise_ticket_btn',
  },
]
