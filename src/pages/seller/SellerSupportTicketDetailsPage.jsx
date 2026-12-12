import { useMemo, useState } from 'react'
import { ArrowLeft, Clock, FileText, Info, Paperclip, ShieldAlert } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  SellerTicketPriorityBadge,
  SellerTicketStatusBadge,
} from '../../components/seller/support/SellerTicketBadges'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import { resolveActiveSellerAppId } from '../../data/sellerSettingsData'
import { findSupportTicketById } from '../../data/sellerSupportData'
import { useLanguage } from '../../hooks/useLanguage'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'
import { getSupportCategoryLabel } from '../../utils/sellerSupportValidation'

/**
 * Seller Support Ticket Details (/seller/support/tickets/:id) strictly isolated by
 * active SHG application ID, showing honest status timeline and zero fake agent replies.
 */
export function SellerSupportTicketDetailsPage() {
  const { id } = useParams()
  const decodedId = id ? decodeURIComponent(id) : ''
  const { language, t } = useLanguage()

  const applications = useMemo(() => readSavedShgApplications(), [])
  const activeAppId = useMemo(() => resolveActiveSellerAppId(applications), [applications])
  const ticket = useMemo(
    () => findSupportTicketById(decodedId, activeAppId),
    [decodedId, activeAppId]
  )

  const [imgFailed, setImgFailed] = useState(false)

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
  const showImagePreview = Boolean(
    att?.previewUrl && att.type?.startsWith('image/') && !imgFailed
  )
  const historyList = Array.isArray(ticket.statusHistory) ? ticket.statusHistory : []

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
                    src={att.previewUrl}
                    alt={att.name}
                    onError={() => setImgFailed(true)}
                    className="w-16 h-16 rounded-lg object-cover border border-outline-variant shrink-0"
                  />
                ) : (
                  <span className="w-12 h-12 rounded-lg bg-surface-container text-primary inline-flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-on-surface truncate">{att.name}</p>
                  <p className="text-on-surface-variant">
                    {Math.max(1, Math.round((att.size || 0) / 1024))} KB • {t('ssup_att_local_tag')}
                  </p>
                </div>
              </div>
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
