import { useLanguage } from '../../../hooks/useLanguage'
import { MODERATION_STATUS, STOCK_STATUS } from '../../../services/adminProductsService'

const PUB_STYLE = {
  published: 'bg-primary-container text-on-primary-container border border-primary/30',
  unpublished: 'bg-surface-container-low text-on-surface-variant border border-outline-variant',
}

const MOD_STYLE = {
  [MODERATION_STATUS.APPROVED]:
    'bg-primary-container/70 text-on-primary-container border border-primary/35',
  [MODERATION_STATUS.PENDING_REVIEW]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [MODERATION_STATUS.CORRECTION_REQUESTED]:
    'bg-secondary-container/60 text-secondary border border-secondary/40',
  [MODERATION_STATUS.FLAGGED]:
    'bg-tertiary-container/80 text-error border border-mustard',
  [MODERATION_STATUS.REJECTED]:
    'bg-secondary-container text-error border border-error/40',
  [MODERATION_STATUS.REMOVED]:
    'bg-secondary-container text-error border border-error/50',
  [MODERATION_STATUS.NOT_RECORDED]:
    'bg-surface-container-highest text-on-surface-variant border border-outline-variant',
}

const STOCK_STYLE = {
  [STOCK_STATUS.IN_STOCK]: 'bg-surface-container text-primary border border-primary/25',
  [STOCK_STATUS.LOW_STOCK]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [STOCK_STATUS.OUT_OF_STOCK]: 'bg-secondary-container text-error border border-error/35',
}

export function PublishingStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status === 'published' ? 'published' : 'unpublished'
  return (
    <span
      data-admp-pub-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        PUB_STYLE[key]
      }`}
    >
      {t(`admp_pub_${key}`)}
    </span>
  )
}

export function ModerationStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || MODERATION_STATUS.NOT_RECORDED
  return (
    <span
      data-admp-mod-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        MOD_STYLE[key] || MOD_STYLE[MODERATION_STATUS.NOT_RECORDED]
      }`}
    >
      {t(`admp_mod_${key}`)}
    </span>
  )
}

export function StockStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || STOCK_STATUS.IN_STOCK
  return (
    <span
      data-admp-stock-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        STOCK_STYLE[key] || STOCK_STYLE[STOCK_STATUS.IN_STOCK]
      }`}
    >
      {t(`admp_stk_${key}`)}
    </span>
  )
}
