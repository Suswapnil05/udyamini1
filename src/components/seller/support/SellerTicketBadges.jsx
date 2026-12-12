import { useLanguage } from '../../../hooks/useLanguage'

export function SellerTicketStatusBadge({ status, ticketId }) {
  const { t } = useLanguage()

  let label = t('ssup_status_open')
  let badgeClass = 'bg-secondary-container text-on-secondary-container border border-secondary/35'

  if (status === 'in-progress') {
    label = t('ssup_status_in_progress')
    badgeClass = 'bg-tertiary-container text-on-tertiary-container border border-mustard/60'
  } else if (status === 'resolved') {
    label = t('ssup_status_resolved')
    badgeClass = 'bg-primary-container text-on-primary-container border border-primary/25'
  }

  return (
    <span
      data-ssup-ticket-status={ticketId || status}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${badgeClass}`}
    >
      {label}
    </span>
  )
}

export function SellerTicketPriorityBadge({ priority }) {
  const { t } = useLanguage()

  let label = t('ssup_priority_medium')
  let cls = 'bg-tertiary-container/60 text-on-tertiary-container border border-mustard/60'

  if (priority === 'low') {
    label = t('ssup_priority_low')
    cls = 'bg-surface-container-low text-on-surface-variant border border-outline-variant'
  } else if (priority === 'high') {
    label = t('ssup_priority_high')
    cls = 'bg-secondary-container/70 text-secondary border border-secondary/35'
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  )
}
