import { Archive, ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  formatNotificationCopy,
  getNotificationCategoryMeta,
} from '../../../utils/sellerNotificationHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'

/**
 * Compact bilingual notification card displaying category icon, unread highlight,
 * DEMO label when sourced from demo events, timestamp, action link, mark-read, and archive controls.
 */
export function SellerNotificationCard({ notif, onMarkRead, onArchive }) {
  const { language, t } = useLanguage()
  const { Icon, label: categoryLabel, iconBoxClass } = getNotificationCategoryMeta(notif.category, t)
  const { title, description, actionLabel } = formatNotificationCopy(notif, language, t)
  const isUnread = !notif.isRead

  return (
    <article
      data-sn-card={notif.id}
      data-sn-category={notif.category}
      data-sn-unread={isUnread ? 'true' : 'false'}
      className={`rounded-2xl border p-gutter-md flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
        isUnread
          ? 'bg-surface-container/65 border-primary/40 border-l-4 border-l-primary shadow-sm'
          : 'bg-surface border-outline-variant'
      }`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <span
          className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5 ${iconBoxClass}`}
        >
          <Icon className="w-5 h-5" aria-hidden="true" />
        </span>

        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
              {categoryLabel}
            </span>

            {isUnread ? (
              <span
                data-sn-unread-pill={notif.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-on-primary" aria-hidden="true" />
                {t('sn_status_unread')}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t('sn_status_read')}
              </span>
            )}

            {notif.isDemoData ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[10px] font-bold uppercase tracking-wider text-on-tertiary-container">
                {t('sn_demo_tag')}
              </span>
            ) : null}

            <span className="text-xs text-on-surface-variant tabular-nums">
              • {formatOrderDate(notif.createdAt, language, true)}
            </span>
          </div>

          <h2 className={`font-title text-base text-on-surface ${isUnread ? 'font-bold' : 'font-semibold'}`}>
            {title}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>
        </div>
      </div>

      <div className="flex flex-wrap sm:flex-col items-end justify-end gap-2 shrink-0">
        {notif.actionTo && actionLabel ? (
          <Link
            to={notif.actionTo}
            onClick={() => {
              if (isUnread) onMarkRead(notif.id)
            }}
            data-sn-action-link={notif.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold whitespace-nowrap"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        ) : null}

        <div className="flex items-center gap-1.5">
          {isUnread ? (
            <button
              type="button"
              onClick={() => onMarkRead(notif.id)}
              data-sn-mark-read={notif.id}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-outline-variant hover:border-primary text-xs font-semibold text-on-surface cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('sn_mark_read_btn')}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onArchive(notif.id)}
            aria-label={`${t('sn_archive_btn')} ${title}`}
            data-sn-archive-btn={notif.id}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant text-on-surface-variant hover:text-secondary hover:bg-secondary-container/25 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sn_archive_btn')}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
