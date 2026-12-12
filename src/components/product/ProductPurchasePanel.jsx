import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  CheckCircle2,
  Circle,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Store,
  Zap,
} from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'

/**
 * Right-hand purchase column: bilingual product title, SHG attribution, availability mode,
 * pack variation, quantity stepper, Add to Cart, Buy Now, and Wishlist actions.
 */
export function ProductPurchasePanel({ product }) {
  const { language, t } = useLanguage()
  const { addToCart } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const navigate = useNavigate()

  const isOr = language === 'or'
  const [availabilityMode, setAvailabilityMode] = useState(
    product.availability === 'instock' ? 'instock' : 'mto'
  )
  const [selectedPackIndex, setSelectedPackIndex] = useState(
    product.packs.length > 1 && product.packs[1].price === product.price ? 1 : 0
  )
  const [quantity, setQuantity] = useState(1)
  const [feedback, setFeedback] = useState('')

  const activePack = product.packs[selectedPackIndex] || product.packs[0]
  const activePrice = activePack?.price ?? product.price
  const activePackLabel = isOr ? activePack?.labelOr || product.unitOr : activePack?.label || product.unit
  const wishlisted = isWishlisted(product.id)

  const handleAddToCart = () => {
    addToCart(
      {
        ...product,
        price: activePrice,
        unit: activePackLabel,
        unitOr: activePack?.labelOr || product.unitOr,
      },
      quantity
    )
    setFeedback(
      isOr
        ? `${quantity} × ${product.nameOr} (${activePackLabel}) କାର୍ଟରେ ଯୋଡ଼ାଗଲା।`
        : `Added ${quantity} × ${product.name} (${activePackLabel}) to your cart.`
    )
  }

  const handleBuyNow = () => {
    addToCart(
      {
        ...product,
        price: activePrice,
        unit: activePackLabel,
        unitOr: activePack?.labelOr || product.unitOr,
      },
      quantity
    )
    navigate('/checkout')
  }

  const handleWishlist = () => {
    toggleWishlist(product)
    setFeedback(wishlisted ? t('pd_wishlist_removed') : t('pd_wishlist_added'))
  }

  return (
    <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
      {/* Header & Maker Attribution */}
      <div className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-primary font-label text-label-sm">
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('seller_verified')}</span>
          </span>

          <div className="inline-flex items-center gap-gutter-xs">
            <Star className="w-4 h-4 text-tertiary fill-tertiary" aria-hidden="true" />
            <span className="font-label text-label-lg text-on-surface tabular-nums">
              {Number(product.rating).toFixed(1)}
            </span>
            <a
              href="#customer-reviews"
              className="font-body text-body-md text-on-surface-variant hover:text-primary underline tabular-nums"
            >
              ({product.reviewCount} {t('pd_reviews_word')})
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            {isOr ? product.nameOr : product.name}
          </h1>
          <p lang="or" className="text-odia-headline text-secondary">
            {isOr ? product.name : product.nameOr}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md text-on-surface-variant">
          <span className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-on-surface">
            <Store className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>{isOr ? product.seller.nameOr : product.shgName}</span>
          </span>
          <span aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-gutter-xs font-body text-body-md">
            <MapPin className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <span>{isOr ? product.locationOr : product.location}</span>
          </span>
        </div>

        <p className="font-body text-body-lg text-on-surface-variant text-pretty">
          {isOr ? product.shortDescOr : product.shortDesc}
        </p>

        <div className="flex flex-wrap items-baseline gap-gutter-sm pt-gutter-xs">
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            ₹{activePrice.toLocaleString('en-IN')}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            {t('pd_for_unit')} {activePackLabel} • {t('pd_taxes_included')}
          </span>
        </div>
      </div>

      {/* Availability Selector (Made-to-Order vs In-Stock) */}
      <div className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-lg text-on-surface">{t('pd_availability_heading')}</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm items-stretch">
          <button
            type="button"
            onClick={() => setAvailabilityMode('mto')}
            aria-pressed={availabilityMode === 'mto'}
            className={`text-left rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-xs transition-colors duration-state-change ${
              availabilityMode === 'mto'
                ? 'border-2 border-primary bg-tertiary-container/40'
                : 'border border-outline-variant bg-surface hover:border-primary'
            }`}
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard font-label text-label-sm">
                {t('filter_avail_mto')}
              </span>
              {availabilityMode === 'mto' ? (
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">{t('pd_mto_title')}</span>
              <span className="font-label text-label-sm text-on-surface-variant">{t('pd_mto_prep')}</span>
              <span className="font-label text-label-sm text-primary">{t('pd_mto_delivery')}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setAvailabilityMode('instock')}
            aria-pressed={availabilityMode === 'instock'}
            className={`text-left rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-xs transition-colors duration-state-change ${
              availabilityMode === 'instock'
                ? 'border-2 border-primary bg-surface-container/60'
                : 'border border-outline-variant bg-surface hover:border-primary'
            }`}
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container border border-primary/20 font-label text-label-sm">
                {t('filter_avail_instock')}
              </span>
              {availabilityMode === 'instock' ? (
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">{t('pd_instock_title')}</span>
              <span className="font-label text-label-sm text-on-surface-variant">{t('pd_instock_batch')}</span>
              <span className="font-label text-label-sm text-primary">{t('pd_instock_delivery')}</span>
            </div>
          </button>
        </div>
      </div>

      {/* Pack Size + Quantity + Purchase Buttons */}
      <div className="flex flex-col gap-gutter-md bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">{t('pd_pack_size')}</span>
          <div className="flex flex-wrap gap-gutter-sm">
            {product.packs.map((pack, idx) => {
              const isSelected = idx === selectedPackIndex
              return (
                <button
                  key={pack.label}
                  type="button"
                  onClick={() => setSelectedPackIndex(idx)}
                  aria-pressed={isSelected}
                  className={`px-gutter-md py-gutter-xs rounded-lg font-label text-label-lg tabular-nums transition-colors duration-state-change ${
                    isSelected
                      ? 'border-2 border-primary bg-surface-container text-primary'
                      : 'border border-outline-variant bg-surface text-on-surface hover:border-primary'
                  }`}
                >
                  {isOr ? pack.labelOr : pack.label} • ₹{pack.price.toLocaleString('en-IN')}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center rounded border border-outline-variant bg-surface">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label={t('pd_qty_decrease')}
              className="w-10 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <span
              data-testid="product-qty"
              className="w-10 text-center font-title text-title-md text-on-surface tabular-nums"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label={t('pd_qty_increase')}
              className="w-10 h-11 inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-primary text-on-primary hover:opacity-90 font-label text-label-lg transition-opacity duration-state-change"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span>{t('add_cart')}</span>
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-lg transition-opacity duration-state-change"
          >
            <Zap className="w-4 h-4" aria-hidden="true" />
            <span>{t('pd_buy_now')}</span>
          </button>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? t('wishlist_remove') : t('wishlist_add')}
            aria-pressed={wishlisted}
            className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md min-h-[44px] rounded border font-label text-label-lg transition-colors duration-state-change ${
              wishlisted
                ? 'border-secondary bg-secondary-container text-secondary'
                : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
            }`}
          >
            <Heart className={`w-4 h-4 text-secondary ${wishlisted ? 'fill-secondary' : ''}`} aria-hidden="true" />
            <span className="hidden xl:inline">{t('pd_wishlist_btn')}</span>
          </button>
        </div>

        {feedback && (
          <p role="status" className="font-label text-label-sm text-primary">
            {feedback}
          </p>
        )}
      </div>
    </div>
  )
}
