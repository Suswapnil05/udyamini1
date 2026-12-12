import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  SellerTicketPriorityBadge,
  SellerTicketStatusBadge,
} from '../../components/seller/support/SellerTicketBadges'
import { findSupportTicketById } from '../../data/sellerSupportData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  addSellerTicketReplyInSupabase,
  findSupportTicketFromSupabase,
  getSupportAttachmentSignedUrl,
} from '../../services/sellerSupportService'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'
import { getSupportCategoryLabel } from '../../utils/sellerSupportValidation'

/**
 * Seller Support Ticket Details (/seller/support/tickets/:id) strictly isolated by
 * active SHG, displaying signed private attachment links, status timeline, and live reply thread.
 */
export function SellerSupportTicketDetailsPage() {
  const { id } = useParams()
  const decodedId = id ? decodeURIComponent(id) : ''
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const { useBackend, user, activeAppId, activeShgId } = useActiveSellerWorkspace()

  const [backendTicket, setBackendTicket] = useState(null)
  const [loading, setLoading] = useState(Boolean(useBackend && activeShgId && decodedId))
  const [imgFailed, setImgFailed] = useState(false)
  const [signedAttachmentUrl, setSignedAttachmentUrl] = useState('')
  const [openingAtt, setOpeningAtt] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replySending, setReplySending] = useState(false)
  const [replyError, setReplyError] = useState('')

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId || !decodedId) {
      queueMicrotask(() => {
        if (!ignore) {
          setBackendTicket(null)
          setLoading(false)
        }
      })
      return () => {
        ignore = true
      }
    }
    queueMicrotask(() => {
      if (!ignore) setLoading(true)
    })
    findSupportTicketFromSupabase(decodedId, activeShgId)
      .then(async (found) => {
        if (ignore) return
        setBackendTicket(found)
        if (found?.attachmentMeta?.storagePath) {
          const url = await getSupportAttachmentSignedUrl(found.attachmentMeta.storagePath)
          if (!ignore && url) setSignedAttachmentUrl(url)
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId, decodedId])

  const localTicket = useMemo(
    () => (!useBackend ? findSupportTicketById(decodedId, activeAppId) : null),
    [useBackend, decodedId, activeAppId]
  )

  const ticket = useBackend ? backendTicket : localTicket

  if (loading && !ticket) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-7 h-7 animate-spin text-primary" aria-hidden="true" />
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Link
          to="/seller/support/tickets"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_back_to_tickets')}</span>
        </Link>

        <section
          data-ssup-ticket-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-secondary-container text-secondary inline-flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </span>
          <h1 className="font-headline font-bold text-2xl text-on-surface">
            {t('ssup_tkt_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('ssup_tkt_not_found_desc')}
          </p>
          <Link
            to="/seller/support/tickets"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            {t('ssup_back_to_tickets')}
          </Link>
        </section>
      </div>
    )
  }

  const att = ticket.attachmentMeta
  const previewSource = att?.previewUrl || (att?.type?.startsWith('image/') ? signedAttachmentUrl : '')
  const showImagePreview = Boolean(previewSource && !imgFailed)
  const historyList = Array.isArray(ticket.statusHistory) ? ticket.statusHistory : []
  const threadMessages = Array.isArray(ticket.messages) ? ticket.messages : []

  const handleOpenAttachment = async () => {
    if (!att?.storagePath) return
    setOpeningAtt(true)
    try {
      const freshUrl = signedAttachmentUrl || (await getSupportAttachmentSignedUrl(att.storagePath))
      if (freshUrl) {
        setSignedAttachmentUrl(freshUrl)
        window.open(freshUrl, '_blank', 'noopener,noreferrer')
      }
    } finally {
      setOpeningAtt(false)
    }
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!useBackend || !ticket.dbId || !user?.id) return
    const clean = replyText.trim()
    if (!clean) return
    setReplySending(true)
    setReplyError('')
    try {
      const res = await addSellerTicketReplyInSupabase({
        userId: user.id,
        ticketDbId: ticket.dbId,
        message: clean,
      })
      if (!res.ok) {
        setReplyError(res.error || (isOr ? 'ବାର୍ତ୍ତା ପଠାଯାଇପାରିଲା ନାହିଁ।' : 'Could not send reply.'))
        return
      }
      setReplyText('')
      const refreshed = await findSupportTicketFromSupabase(ticket.dbId || ticket.ticketId, activeShgId)
      if (refreshed) setBackendTicket(refreshed)
    } finally {
      setReplySending(false)
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col gap-2 pb-gutter-md border-b border-outline-variant">
        <Link
          to="/seller/support/tickets"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_back_to_tickets')}</span>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline font-bold text-3xl text-on-surface">
              {t('ssup_details_title')}
            </h1>
            <span className="font-label text-label-lg text-primary tabular-nums">
              #{ticket.ticketId}
            </span>
            <SellerTicketStatusBadge status={ticket.status} ticketId={ticket.ticketId} />
            <SellerTicketPriorityBadge priority={ticket.priority} />
          </div>
          <span className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
            {t('ssup_th_created')}: {formatOrderDate(ticket.createdAt, language, true)}
          </span>
        </div>
      </section>

      <div
        role="note"
        data-ssup-detail-proto-notice
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('ssup_ticket_detail_proto_notice')}</span>
      </div>

      {/* Ticket Body & Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
          <div className="space-y-1 border-b border-outline-variant pb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              {getSupportCategoryLabel(ticket.category, t)}
            </span>
            <h2 className="font-headline font-semibold text-2xl text-on-surface">
              {ticket.subject}
            </h2>
          </div>

          <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
            {ticket.description}
          </p>

          {(ticket.relatedOrderId || ticket.relatedProductId) ? (
            <div className="pt-3 border-t border-outline-variant flex flex-wrap gap-3 text-xs">
              {ticket.relatedOrderId ? (
                <Link
                  to={`/seller/orders/${encodeURIComponent(ticket.relatedOrderId)}`}
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant text-primary font-semibold hover:border-primary"
                >
                  {t('ssup_field_rel_order')}: #{ticket.relatedOrderId}
                </Link>
              ) : null}
              {ticket.relatedProductId ? (
                <Link
                  to={`/seller/products/${encodeURIComponent(ticket.relatedProductId)}/edit`}
                  className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant text-primary font-semibold hover:border-primary"
                >
                  {t('ssup_field_rel_product')}: {ticket.relatedProductId}
                </Link>
              ) : null}
            </div>
          ) : null}

          {att ? (
            <div className="pt-3 border-t border-outline-variant space-y-2">
              <p className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('ssup_field_attachment')}</span>
              </p>
              <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3 flex items-center gap-3">
                {showImagePreview ? (
                  <img
                    src={previewSource}
                    alt={att.name}
                    onError={() => setImgFailed(true)}
                    className="w-16 h-16 rounded-lg object-cover border border-outline-variant shrink-0"
                  />
                ) : (
                  <span className="w-12 h-12 rounded-lg bg-surface-container text-primary inline-flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-semibold text-on-surface truncate">{att.name}</p>
                  <p className="text-on-surface-variant">
                    {Math.max(1, Math.round((att.size || 0) / 1024))} KB •{' '}
                    {att.isPrivateStorage
                      ? isOr
                        ? 'ସୁରକ୍ଷିତ Supabase ଷ୍ଟୋରେଜ୍'
                        : 'Private Supabase Attachment'
                      : t('ssup_att_local_tag')}
                  </p>
                </div>
                {att.storagePath ? (
                  <button
                    type="button"
                    onClick={handleOpenAttachment}
                    disabled={openingAtt}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-surface-container cursor-pointer shrink-0"
                  >
                    <span>{isOr ? 'ଖୋଲନ୍ତୁ' : 'Open'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Conversation Messages & Seller Reply Box */}
          {useBackend ? (
            <div className="pt-4 border-t border-outline-variant space-y-3">
              <h3 className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>{isOr ? 'ଟିକେଟ୍ ବାର୍ତ୍ତାଳାପ' : 'Ticket Conversation'}</span>
              </h3>

              {threadMessages.length === 0 ? (
                <p className="text-xs text-on-surface-variant">{t('ssup_no_agent_replies_note')}</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {threadMessages.map((msg) => {
                    const isSellerMsg = msg.senderRole === 'seller'
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                          isSellerMsg
                            ? 'border-primary/25 bg-primary-container/35'
                            : 'border-mustard/50 bg-tertiary-container/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-on-surface-variant mb-1">
                          <span>
                            {isSellerMsg
                              ? isOr
                                ? 'ଆପଣ (SHG)'
                                : 'You (SHG)'
                              : isOr
                                ? 'UDYAMINI ସହାୟତା ଦଳ'
                                : 'UDYAMINI Support Team'}
                          </span>
                          <span className="tabular-nums font-normal">
                            {formatOrderDate(msg.createdAt, language, true)}
                          </span>
                        </div>
                        <p className="text-on-surface whitespace-pre-wrap">{msg.message}</p>
                      </div>
                    )
                  })}
                </div>
              )}

              <form onSubmit={handleSendReply} className="space-y-2 pt-1">
                <textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={isOr ? 'ଅଧିକ ସୂଚନା ବା ଉତ୍ତର ଲେଖନ୍ତୁ...' : 'Add a follow-up message to support...'}
                  className="w-full rounded-xl border border-outline bg-surface p-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                {replyError ? <p className="text-xs text-error">{replyError}</p> : null}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={replySending || !replyText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-55 cursor-pointer"
                  >
                    {replySending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{isOr ? 'ଉତ୍ତର ପଠାନ୍ତୁ' : 'Send Follow-up'}</span>
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </section>

        {/* Status Timeline */}
        <section
          data-ssup-status-timeline
          className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface pb-2 border-b border-outline-variant flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('ssup_timeline_title')}</span>
          </h2>

          <ol className="space-y-3">
            {historyList.map((entry, idx) => (
              <li
                key={`${entry.status}-${idx}`}
                data-ssup-timeline-entry={entry.status}
                className="flex items-start justify-between gap-3 pb-3 last:pb-0 border-b last:border-b-0 border-outline-variant"
              >
                <div className="space-y-1">
                  <SellerTicketStatusBadge status={entry.status} />
                  <p className="text-xs text-on-surface-variant">
                    {entry.noteKey ? t(entry.noteKey) : ''}
                  </p>
                </div>
                <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                  {formatOrderDate(entry.updatedAt, language, true)}
                </span>
              </li>
            ))}
          </ol>

          <div className="pt-3 border-t border-outline-variant text-xs text-on-surface-variant">
            {t('ssup_no_agent_replies_note')}
          </div>
        </section>
      </div>
    </div>
  )
}
