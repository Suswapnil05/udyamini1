import {
  Award,
  BadgeCheck,
  Calendar,
  Eye,
  MapPin,
  Package,
  ShieldAlert,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { getProductCategoryLabel } from '../../../services/adminProductsService'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { SmartImage } from '../../ui/SmartImage'
import { StorefrontLogoAvatar, StorefrontVisibilityBadge } from './StorefrontStatusBadges'

/**
 * Strictly read-only Customer-Facing Storefront Preview reusing UDYAMINI's public
 * SHG storytelling & marketplace aesthetic without cart/checkout/seller write side effects.
 */
export function AdminStorefrontCustomerPreview({ storefront, onExitPreview }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [selectedCategory, setSelectedCategory] = useState('all')

  const customerVisibleProducts = useMemo(
    () =>
      (storefront.publishedProducts || []).filter(
        (p) => p.moderationStatus !== 'removed' && p.moderationStatus !== 'rejected'
      ),
    [storefront.publishedProducts]
  )

  const categoryTabs = useMemo(() => {
    const keys = new Set()
    customerVisibleProducts.forEach((p) => {
      if (p.category) keys.add(p.category)
    })
    return Array.from(keys)
  }, [customerVisibleProducts])

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return customerVisibleProducts
    return customerVisibleProducts.filter((p) => p.category === selectedCategory)
  }, [customerVisibleProducts, selectedCategory])

  const sfName =
    isOr && storefront.storefrontNameOr ? storefront.storefrontNameOr : storefront.storefrontName
  const shgName = isOr && storefront.shgNameOr ? storefront.shgNameOr : storefront.shgName
  const sfDesc =
    isOr && storefront.descriptionOr ? storefront.descriptionOr : storefront.descriptionEn
  const sfStory =
    isOr && storefront.storyHighlightOr
      ? storefront.storyHighlightOr
      : storefront.storyHighlight

  return (
    <div className="space-y-gutter-lg" data-admsf-preview-mode>
      {/* Read-Only Preview Guard Banner */}
      <div
        data-admsf-preview-banner
        className="rounded-2xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-on-tertiary-container"
      >
        <div className="flex items-start gap-2.5">
          <Eye className="w-4 h-4 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
          <div>
            <p className="font-bold">{t('admsf_preview_banner_title')}</p>
            <p className="text-[11px] leading-relaxed">{t('admsf_preview_banner_desc')}</p>
          </div>
        </div>
        {onExitPreview ? (
          <button
            type="button"
            data-admsf-exit-preview-btn
            onClick={onExitPreview}
            className="px-3.5 py-1.5 rounded-lg bg-surface border border-outline-variant text-on-surface font-semibold hover:border-primary cursor-pointer"
          >
            {t('admsf_exit_preview_btn')}
          </button>
        ) : null}
      </div>

      {/* Storefront Visibility Warning when Inactive / Pending / Hidden */}
      {storefront.visibilityStatus !== 'active' ? (
        <div
          data-admsf-preview-hidden-warn
          className="rounded-xl border border-error/35 bg-secondary-container/45 px-4 py-2.5 text-xs text-on-surface flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
          <span>{t('admsf_preview_not_public_note')}</span>
        </div>
      ) : null}

      {/* Customer-Facing Storefront Surface (Warm Cream + Forest Green + Terracotta) */}
      <article className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
        {/* Cover Banner & Identity Hero */}
        <div className="relative h-52 sm:h-64 w-full bg-surface-container overflow-hidden">
          <SmartImage
            src={storefront.coverImage}
            fallbackSrc="/images/traditional-pitha-platter.jpg"
            alt={sfName}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4 text-white">
            <div className="flex items-end gap-3.5 min-w-0">
              <StorefrontLogoAvatar
                src={storefront.logoImage}
                name={sfName}
                sizeClass="w-16 h-16 sm:w-20 sm:h-20 ring-2 ring-surface"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {storefront.verificationStatus === 'approved' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-semibold">
                      <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                      <span>{t('admsf_verified_shg_tag')}</span>
                    </span>
                  ) : null}
                  <StorefrontVisibilityBadge status={storefront.visibilityStatus} />
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight truncate">
                  {sfName}
                </h2>
                <p className="text-xs text-white/90 truncate">
                  {shgName} • {storefront.district}, Odisha
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Public Stats Bar (matching FeaturedStorySpotlight pattern) */}
        <div className="bg-surface-container-low border-b border-outline-variant px-gutter-lg py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] text-on-surface-variant">{t('adma_col_district')}</p>
              <p className="font-semibold text-on-surface">
                {storefront.block ? `${storefront.block}, ${storefront.district}` : storefront.district}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] text-on-surface-variant">{t('stories_members_label')}</p>
              <p className="font-semibold text-on-surface tabular-nums">
                {storefront.memberCount > 0 ? storefront.memberCount : '—'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] text-on-surface-variant">{t('stories_founded_label')}</p>
              <p className="font-semibold text-on-surface tabular-nums">
                {storefront.establishedYear || '—'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[10px] text-on-surface-variant">{t('admsf_col_pub_prods')}</p>
              <p className="font-semibold text-on-surface tabular-nums">
                {customerVisibleProducts.length}
              </p>
            </div>
          </div>
        </div>

        {/* Storefront Intro, Story Highlight & Published Product Catalogue */}
        <div className="p-gutter-lg space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                {t('admsf_about_shg_heading')}
              </p>
              <p className="font-body text-sm sm:text-base text-on-surface leading-relaxed">
                {sfDesc || t('adma_not_provided')}
              </p>
            </div>

            {sfStory ? (
              <div className="lg:col-span-4 rounded-xl border border-outline-variant bg-surface-container p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-primary flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('admsf_story_highlight')}</span>
                </p>
                <p className="text-xs text-on-surface-variant leading-relaxed">{sfStory}</p>
              </div>
            ) : null}
          </div>

          {/* Category Filter Chips + Published Catalog */}
          <div className="space-y-4 pt-3 border-t border-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-headline font-semibold text-xl text-on-surface">
                {t('admsf_preview_catalog_title')} ({filteredProducts.length})
              </h3>

              {categoryTabs.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1 rounded-full border text-xs font-medium cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface border-outline-variant text-on-surface hover:border-primary'
                    }`}
                  >
                    {t('filter_all_categories')}
                  </button>
                  {categoryTabs.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-full border text-xs font-medium cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface border-outline-variant text-on-surface hover:border-primary'
                      }`}
                    >
                      {getProductCategoryLabel(cat, language)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {filteredProducts.length === 0 ? (
              <div
                data-admsf-preview-empty
                className="rounded-2xl border border-dashed border-outline bg-surface-container-low/60 p-gutter-xl text-center space-y-2"
              >
                <Package className="w-8 h-8 text-on-surface-variant mx-auto" aria-hidden="true" />
                <p className="font-title font-semibold text-base text-on-surface">
                  {t('admsf_preview_empty_title')}
                </p>
                <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                  {t('admsf_preview_empty_desc')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {filteredProducts.map((p) => (
                  <article
                    key={p.id}
                    data-admsf-preview-card={p.id}
                    className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface border border-outline-variant">
                        <SmartImage
                          src={p.images?.[0]?.src || ''}
                          fallbackSrc="/images/traditional-pitha-platter.jpg"
                          alt={p.nameEn}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="font-label text-[11px] font-semibold text-secondary block">
                        {getProductCategoryLabel(p.category, language)}
                      </span>
                      <h4 className="font-headline font-semibold text-base text-on-surface line-clamp-1">
                        {isOr && p.nameOr ? p.nameOr : p.nameEn}
                      </h4>
                      <p className="font-title font-bold text-base text-primary tabular-nums">
                        {formatInr(p.price)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled
                      className="w-full py-2 rounded-lg border border-outline-variant bg-surface text-[11px] font-semibold text-on-surface-variant opacity-70 cursor-not-allowed"
                    >
                      {t('admsf_preview_cart_disabled')}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  )
}
