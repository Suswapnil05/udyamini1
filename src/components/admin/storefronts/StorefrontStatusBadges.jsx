import { useState } from 'react'
import { getShgInitials } from '../../../data/sellerSettingsData'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  CONTENT_REVIEW_STATUS,
  STOREFRONT_VISIBILITY,
} from '../../../services/adminStorefrontsService'

const VISIBILITY_BADGE_MAP = {
  [STOREFRONT_VISIBILITY.ACTIVE]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [STOREFRONT_VISIBILITY.INACTIVE]:
    'bg-surface-container-highest text-on-surface-variant border border-outline-variant',
  [STOREFRONT_VISIBILITY.TEMPORARILY_HIDDEN]:
    'bg-secondary-container text-secondary border border-secondary/40',
  [STOREFRONT_VISIBILITY.PENDING_REVIEW]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
}

const CONTENT_BADGE_MAP = {
  [CONTENT_REVIEW_STATUS.APPROVED]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [CONTENT_REVIEW_STATUS.PENDING_REVIEW]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [CONTENT_REVIEW_STATUS.CORRECTION_REQUESTED]:
    'bg-secondary-container/70 text-secondary border border-secondary/40',
  [CONTENT_REVIEW_STATUS.REJECTED]:
    'bg-secondary-container text-error border border-error/40',
  [CONTENT_REVIEW_STATUS.FLAGGED]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard',
}

export function StorefrontVisibilityBadge({ status }) {
  const { t } = useLanguage()
  const key = status || STOREFRONT_VISIBILITY.PENDING_REVIEW
  return (
    <span
      data-admsf-vis-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        VISIBILITY_BADGE_MAP[key] || VISIBILITY_BADGE_MAP[STOREFRONT_VISIBILITY.PENDING_REVIEW]
      }`}
    >
      {t(`admsf_vis_${key}`)}
    </span>
  )
}

export function StorefrontContentBadge({ status }) {
  const { t } = useLanguage()
  const key = status || CONTENT_REVIEW_STATUS.PENDING_REVIEW
  return (
    <span
      data-admsf-content-badge={key}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        CONTENT_BADGE_MAP[key] || CONTENT_BADGE_MAP[CONTENT_REVIEW_STATUS.PENDING_REVIEW]
      }`}
    >
      {t(`admsf_cnt_${key}`)}
    </span>
  )
}

export function StorefrontLogoAvatar({ src, name, sizeClass = 'w-10 h-10' }) {
  const [failed, setFailed] = useState(false)
  const isSafe =
    typeof src === 'string' &&
    (src.startsWith('/images/') || src.startsWith('data:image/') || src.startsWith('blob:'))

  if (isSafe && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-xl border border-outline-variant object-cover shrink-0 bg-surface`}
      />
    )
  }

  return (
    <span
      className={`${sizeClass} rounded-xl border border-outline-variant bg-primary-container text-primary font-headline font-bold text-xs flex items-center justify-center shrink-0`}
    >
      {getShgInitials(name)}
    </span>
  )
}
