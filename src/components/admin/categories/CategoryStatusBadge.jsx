import {
  Cookie,
  Flame,
  Layers,
  Package,
  Palette,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Tag,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { CATEGORY_REVIEW_STATUS, CATEGORY_STATUS } from '../../../services/adminCategoriesService'

const ICON_COMPONENTS = {
  UtensilsCrossed,
  Cookie,
  Flame,
  Wheat,
  Sprout,
  Sparkles,
  Palette,
  ShoppingBasket,
  Layers,
  Package,
  Tag,
}

export function AdminCategoryIcon({ iconName, className = 'w-4 h-4' }) {
  const IconComp = ICON_COMPONENTS[iconName] || Tag
  return <IconComp className={className} aria-hidden="true" />
}

export function AdminCategoryVisual({ image, icon, alt }) {
  const [failed, setFailed] = useState(false)
  const isSafe =
    typeof image === 'string' &&
    (image.startsWith('/images/') || image.startsWith('data:image/') || image.startsWith('blob:'))

  if (isSafe && !failed) {
    return (
      <img
        src={image}
        alt={alt}
        onError={() => setFailed(true)}
        className="w-10 h-10 rounded-lg border border-outline-variant object-cover shrink-0 bg-surface"
      />
    )
  }

  return (
    <span className="w-10 h-10 rounded-lg border border-outline-variant bg-surface-container flex items-center justify-center shrink-0 text-primary">
      <AdminCategoryIcon iconName={icon} className="w-4 h-4" />
    </span>
  )
}

export function AdminCategoryStatusBadge({ status }) {
  const { t } = useLanguage()
  const active = status === CATEGORY_STATUS.ACTIVE
  return (
    <span
      data-admc-status-badge={status}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
        active
          ? 'bg-primary-container text-on-primary-container border border-primary/35'
          : 'bg-surface-container-highest text-on-surface-variant border border-outline-variant'
      }`}
    >
      {active ? t('admc_st_active') : t('admc_st_inactive')}
    </span>
  )
}

export function AdminCategoryReviewBadge({ reviewStatus }) {
  const { t } = useLanguage()
  if (reviewStatus !== CATEGORY_REVIEW_STATUS.PENDING_REVIEW) return null
  return (
    <span
      data-admc-review-badge={reviewStatus}
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-tertiary-container text-on-tertiary-container border border-mustard/60 whitespace-nowrap"
    >
      {t('admc_st_pending_review')}
    </span>
  )
}
