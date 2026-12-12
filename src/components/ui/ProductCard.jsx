import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Clock, CheckCircle2, Heart, Star } from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'
import { SmartImage } from './SmartImage'

/**
 * Reusable marketplace product card shared across Home and Explore pages.
 */
export function ProductCard({
  product,
  showWishlist = true,
  showCategory = true,
  showOdiaSubline = true,
  cardTone = 'surface',
}) {
  const { language, t } = useLanguage()
  const { addToCart } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [recentlyAdded, setRecentlyAdded] = useState(false)

  const isOr = language === 'or'
  const wishlisted = isWishlisted(product.id)
  const bgClass = cardTone === 'tonal' ? 'bg-surface-container-low' : 'bg-surface'
  const isOutOfStock = product.availability === 'out_of_stock'
  const isMadeToOrder =
    !isOutOfStock && (product.fulfillmentType === 'made_to_order' || product.availability === 'mto')
  const isCraftItem = ['artifacts', 'pattachitra', 'handicrafts', 'handloom'].includes(product.category)

  const badgeLabel = isOutOfStock
    ? isOr
      ? 'ଷ୍ଟକ୍ ନାହିଁ'
      : 'Out of Stock'
    : isMadeToOrder
      ? isOr
        ? 'ଅର୍ଡର ଅନୁଯାୟୀ (Made-to-Order)'
        : 'Made-to-Order'
      : isOr
        ? 'ଷ୍ଟକରେ ଅଛି (In-Stock)'
        : 'In-Stock'

  const badgeClass = isOutOfStock
    ? 'bg-surface-container text-on-surface-variant border border-outline-variant'
    : isMadeToOrder
      ? 'bg-tertiary-container text-on-tertiary-container'
      : 'bg-primary-container text-on-primary-container'

  const prepDays = Number(product.preparationTimeDays) || 1
  const dispatchDays = Number(product.dispatchTimeDays) || (isMadeToOrder ? 1 : 2)
  const shelfDays = product.shelfLifeDays ? Number(product.shelfLifeDays) : null
  const minOrderQty = Number(product.minOrderQuantity) || 1

  const handleAdd = () => {
    if (isOutOfStock) return
    addToCart(product, minOrderQty)
    setRecentlyAdded(true)
    window.setTimeout(() => setRecentlyAdded(false), 1500)
  }

  return (
    <article
      className={`h-full flex flex-col justify-between ${bgClass} border border-outline-variant rounded-xl p-gutter-md lg:p-5 gap-gutter-md hover:border-primary hover:shadow-[var(--shadow-tactile)] transition-all duration-state-change`}
    >
      <div className="flex flex-col gap-gutter-sm">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-container-low">
          <Link to={`/products/${product.slug}`} className="block w-full h-full">
            <SmartImage
              src={product.image}
              fallbackSrc={product.fallbackImage}
              alt={product.name}
              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-state-change"
            />
          </Link>

          <span
            className={`absolute top-gutter-xs left-gutter-xs inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${badgeClass}`}
          >
            {isMadeToOrder ? (
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{badgeLabel}</span>
          </span>

          {showWishlist && (
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? t('wishlist_remove') : t('wishlist_add')}
              aria-pressed={wishlisted}
              className={`absolute top-gutter-xs right-gutter-xs inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors duration-state-change ${
                wishlisted
                  ? 'bg-secondary-container border-secondary text-secondary'
                  : 'bg-surface border-outline-variant text-on-surface hover:text-secondary'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${wishlisted ? 'fill-secondary' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-gutter-xs">
          {showCategory ? (
            <span className="font-label text-label-sm text-secondary truncate">
              {isOr ? product.categoryLabelOr : product.categoryLabel}
            </span>
          ) : (
            <span className="font-label text-label-sm text-secondary truncate">
              {product.shgName}
            </span>
          )}
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-surface tabular-nums shrink-0">
            <Star className="w-4 h-4 text-tertiary fill-tertiary" aria-hidden="true" />
            {Number(product.rating).toFixed(1)}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <Link
            to={`/products/${product.slug}`}
            className="hover:text-primary transition-colors duration-state-change"
          >
            <h3 className="font-headline text-title-lg text-on-surface line-clamp-1">
              {isOr ? product.nameOr : product.name}
            </h3>
          </Link>
          {showOdiaSubline && !isOr && product.nameOr && (
            <span lang="or" className="text-odia-body text-secondary truncate">
              {product.nameOr}
            </span>
          )}
        </div>

        <span className="font-label text-label-sm text-on-surface-variant truncate">
          {product.shgName} • {product.district}
        </span>

        {isMadeToOrder ? (
          <p className="font-label text-label-sm text-tertiary">
            {isOr
              ? `ପ୍ରସ୍ତୁତି: ${prepDays} ଦିନ • ପ୍ରେରଣ: ${dispatchDays} ଦିନ${minOrderQty > 1 ? ` • ସର୍ବନିମ୍ନ ${minOrderQty}` : ''}`
              : `Prep: ${prepDays}d • Dispatch: ${dispatchDays}d${minOrderQty > 1 ? ` • Min ${minOrderQty}` : ''}`}
          </p>
        ) : isCraftItem && (product.craftDetails || product.subtitle) ? (
          <p className="font-body text-xs text-on-surface-variant line-clamp-2">
            {product.craftDetails || product.subtitle}
          </p>
        ) : null}

        {product.isPerishable && shelfDays ? (
          <span className="font-label text-[11px] text-secondary">
            {isOr ? `ତାଜା ସାମଗ୍ରୀ • ସେଲ୍ଫ ଲାଇଫ୍: ${shelfDays} ଦିନ` : `Perishable • Shelf life: ${shelfDays} days`}
          </span>
        ) : null}

        <span className="font-title text-title-md text-on-surface tabular-nums">
          ₹{product.price.toLocaleString('en-IN')}{' '}
          <span className="text-label-sm text-on-surface-variant">
            / {isOr ? product.unitOr : product.unit}
          </span>
        </span>
      </div>

      <footer className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock}
          className={`min-h-[40px] inline-flex items-center justify-center gap-gutter-xs px-gutter-xs sm:px-gutter-sm py-gutter-xs rounded font-label text-label-sm xl:text-label-lg whitespace-nowrap transition-all duration-state-change ${
            isOutOfStock
              ? 'bg-surface-container text-on-surface-variant border border-outline-variant cursor-not-allowed'
              : recentlyAdded
                ? 'bg-success text-on-success'
                : 'bg-primary text-on-primary hover:opacity-90'
          }`}
        >
          {isOutOfStock ? (
            <span>{isOr ? 'ଷ୍ଟକ୍ ନାହିଁ' : 'Out of Stock'}</span>
          ) : recentlyAdded ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('added_cart')}</span>
            </>
          ) : (
            <span>{t('add_cart')}</span>
          )}
        </button>

        <Link
          to={`/products/${product.slug}`}
          className="min-h-[40px] inline-flex items-center justify-center px-gutter-xs sm:px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface text-primary hover:bg-surface-container font-label text-label-sm xl:text-label-lg whitespace-nowrap transition-colors duration-state-change"
        >
          <span>{t('view_product')}</span>
        </Link>
      </footer>
    </article>
  )
}
