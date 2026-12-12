import { Clock, CheckCircle2, Heart, Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'
import { SmartImage } from '../ui/SmartImage'

/**
 * Horizontal Shopping Cart item row aligned with Stitch Shopping Cart desktop card.
 */
export function CartItemCard({ item, onUpdateQuantity, onRemove }) {
  const { language, t } = useLanguage()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const isOr = language === 'or'

  const catalogMatch =
    EXPLORE_PRODUCTS.find((p) => p.id === item.id || (item.slug && p.slug === item.slug)) || null

  const slug = item.slug || catalogMatch?.slug || 'arisa-pitha'
  const categoryLabel = isOr
    ? item.categoryLabelOr || catalogMatch?.categoryLabelOr || ''
    : item.categoryLabel || catalogMatch?.categoryLabel || ''
  const unit = isOr
    ? item.unitOr || catalogMatch?.unitOr || item.unit || ''
    : item.unit || catalogMatch?.unit || ''
  const availability = item.availability || catalogMatch?.availability || 'instock'
  const isMto = availability === 'mto'
  const statusLabel = isMto ? t('cart_mto_badge') : t('cart_instock_badge')
  const name = isOr && item.nameOr ? item.nameOr : item.name
  const fallbackImage = item.fallbackImage || catalogMatch?.fallbackImage || '/images/traditional-pitha-platter.jpg'
  const shgName = item.shgName || catalogMatch?.shgName || 'Odisha SHG'
  const district = item.district || catalogMatch?.district || 'Odisha'

  const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1)
  const wishlisted = isWishlisted(item.id)
  const canDecrement = (item.quantity || 1) > 1

  const handleToggleWishlist = () => {
    toggleWishlist(catalogMatch || item)
  }

  return (
    <article
      data-cart-item-id={item.id}
      className="bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col sm:flex-row gap-gutter-md items-start hover:border-primary/50 transition-colors"
    >
      {/* Product Photo */}
      <Link
        to={`/products/${slug}`}
        className="w-full sm:w-36 h-36 rounded-lg overflow-hidden border border-outline-variant bg-surface-container shrink-0 block"
      >
        <SmartImage
          src={item.image || catalogMatch?.image}
          fallbackSrc={fallbackImage}
          alt={item.name}
          loading="eager"
          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
        />
      </Link>

      {/* Item Content */}
      <div className="flex-1 w-full flex flex-col justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/products/${slug}`}
                className="font-headline font-semibold text-xl text-on-surface hover:text-primary transition-colors"
              >
                {name}
              </Link>
              {!isOr && item.nameOr ? (
                <span lang="or" className="text-odia-body text-secondary">
                  {item.nameOr}
                </span>
              ) : null}
              {categoryLabel ? (
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary border border-primary/20 text-[11px] font-semibold">
                  {categoryLabel}
                </span>
              ) : null}
            </div>

            <span className="font-label text-label-sm text-on-surface-variant">
              {shgName} • {district} {unit ? `• ${unit}` : ''}
            </span>
          </div>

          <div className="text-right flex flex-col items-end">
            <span className="font-title font-semibold text-xl text-primary tabular-nums">
              ₹{lineTotal.toLocaleString('en-IN')}
            </span>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              ₹{(Number(item.price) || 0).toLocaleString('en-IN')} {unit ? `/ ${unit}` : ''}
            </span>
          </div>
        </div>

        {/* Order Type Readiness Strip */}
        <div
          className={`rounded-lg px-gutter-sm py-gutter-xs flex flex-wrap items-center gap-2 border ${
            isMto
              ? 'bg-tertiary-container/50 border-mustard/60'
              : 'bg-surface-container border-primary/20'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              isMto
                ? 'bg-tertiary-container text-on-tertiary-container border-mustard'
                : 'bg-primary-container text-on-primary-container border-primary/25'
            }`}
          >
            {isMto ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
            {statusLabel}
          </span>
          <span className="font-label text-label-sm text-on-surface-variant">
            {isMto ? t('cart_mto_note') : t('cart_instock_note')}
          </span>
        </div>

        {/* Quantity Controls & Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2 border-t border-outline-variant/60">
          <div className="inline-flex items-center rounded-lg border border-outline-variant bg-surface-container-low">
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.id, Math.max(1, (item.quantity || 1) - 1))}
              disabled={!canDecrement}
              aria-label={`${t('cart_qty_decrease')} ${item.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-on-surface hover:bg-surface-container disabled:opacity-40 disabled:cursor-not-allowed rounded-l-lg transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span
              data-cart-qty={item.id}
              className="w-10 text-center font-label text-label-lg text-on-surface tabular-nums select-none"
            >
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.id, (item.quantity || 1) + 1)}
              aria-label={`${t('cart_qty_increase')} ${item.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-on-surface hover:bg-surface-container rounded-r-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={handleToggleWishlist}
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary hover:underline cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-secondary text-secondary' : ''}`} />
              <span>{wishlisted ? t('cart_saved_wishlist') : t('cart_save_wishlist')}</span>
            </button>

            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`${t('cart_remove')} ${item.name}`}
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-secondary hover:underline cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('cart_remove')}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
