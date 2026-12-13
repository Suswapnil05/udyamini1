import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  CheckCircle2,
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
import { formatDurationLabel } from '../../services/mtoFulfilmentService'
import { MtoFulfilmentModal } from './MtoFulfilmentModal'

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
  const isMadeToOrder =
    product.fulfillmentType === 'made_to_order' || product.availability === 'mto'
  const isOutOfStock = product.availability === 'out_of_stock'
  const prepDays = Number(product.preparationTimeDays) || 1
  const prepMinutes = Number(product.preparationTimeMinutes) || prepDays * 180
  const dispatchDays = Number(product.dispatchTimeDays) || (isMadeToOrder ? 1 : 2)
  const shelfDays = product.shelfLifeDays ? Number(product.shelfLifeDays) : null
  const shelfHours = product.shelfLifeHours ? Number(product.shelfLifeHours) : null
  const minOrderQty = Math.max(1, Number(product.minimumOrderQuantity ?? product.minOrderQuantity) || 1)
  const maxOrderQty = Math.max(minOrderQty, Number(product.maximumOrderQuantity) || 25)
  const quantityUnit = product.quantityUnit || product.unit || 'pack'
  const dailyCapacity = Number(product.dailyProductionCapacity ?? product.stockQuantity ?? 25)
  const isPerishableMto = isMadeToOrder && Boolean(product.isPerishable)
  const [selectedPackIndex, setSelectedPackIndex] = useState(
    product.packs.length > 1 && product.packs[1].price === product.price ? 1 : 0
  )
  const [quantity, setQuantity] = useState(minOrderQty)
  const [feedback, setFeedback] = useState('')
  const [showMtoModal, setShowMtoModal] = useState(false)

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
    if (isPerishableMto) {
      setShowMtoModal(true)
      return
    }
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
            <span>{isOr ? product.seller?.nameOr || product.shgNameOr || product.shgName : product.shgName}</span>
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

      {/* Fulfilment & Freshness Details */}
      <div className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-lg text-on-surface">
          {isOr ? 'ଉପଲବ୍ଧତା ଓ ପ୍ରେରଣ ବିବରଣୀ' : 'Fulfilment & Availability'}
        </span>
        <div
          className={`rounded-xl p-gutter-md flex flex-col gap-gutter-xs border-2 ${
            isOutOfStock
              ? 'border-outline-variant bg-surface-container-low'
              : isMadeToOrder
                ? 'border-primary bg-tertiary-container/40'
                : 'border-primary bg-surface-container/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span
                className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                  isOutOfStock
                    ? 'bg-surface-container text-on-surface-variant border border-outline-variant'
                    : isMadeToOrder
                      ? 'bg-tertiary-container text-on-tertiary-container border border-mustard'
                      : 'bg-primary-container text-on-primary-container border border-primary/20'
                }`}
              >
                {isOutOfStock
                  ? isOr
                    ? 'ଷ୍ଟକ୍ ନାହିଁ'
                    : 'Out of Stock'
                  : isMadeToOrder
                    ? t('filter_avail_mto')
                    : t('filter_avail_instock')}
              </span>
              {product.isPerishable ? (
                <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">
                  {isOr ? 'ତାଜା / ପଚନଶୀଳ ସାମଗ୍ରୀ' : 'Perishable'}
                </span>
              ) : (
                <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface border border-outline-variant text-on-surface-variant font-label text-label-sm">
                  {isOr ? 'ଅପଚନଶୀଳ' : 'Non-Perishable'}
                </span>
              )}
            </div>
            {!isOutOfStock && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />}
          </div>

          {isMadeToOrder ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs pt-gutter-xs font-label text-label-sm">
              <span className="text-on-surface font-semibold sm:col-span-2">
                {isOr
                  ? 'ଅର୍ଡର ନିଶ୍ଚିତ ହେବା ପରେ SHG ଦ୍ୱାରା ତାଜା ପ୍ରସ୍ତୁତ ହେବ।'
                  : `${t('pd_mto_title')} — Prepared freshly after order confirmation.`}
              </span>
              <span className="text-on-surface-variant">
                {isOr
                  ? `ପ୍ରସ୍ତୁତି ସମୟ: ${formatDurationLabel(prepMinutes, 'or')}`
                  : `Prep time: ${formatDurationLabel(prepMinutes, 'en')}`}
              </span>
              <span className="text-primary">
                {isOr
                  ? `ଉପଲବ୍ଧ ଦୈନିକ କ୍ଷମତା: ${dailyCapacity} ${quantityUnit}`
                  : `Daily capacity: ${dailyCapacity} ${quantityUnit}`}
              </span>
              <span className="text-on-surface-variant">
                {isOr
                  ? `ସର୍ବନିମ୍ନ / ସର୍ବାଧିକ: ${minOrderQty} – ${maxOrderQty} ${quantityUnit}`
                  : `Order qty: ${minOrderQty}–${maxOrderQty} ${quantityUnit}`}
              </span>
              <span className="text-on-surface-variant">
                {[
                  product.supportsDelivery !== false ? (isOr ? 'ଡେଲିଭରି' : 'Delivery') : '',
                  product.supportsPickup !== false ? (isOr ? 'ପିକଅପ୍' : 'Pickup') : '',
                ]
                  .filter(Boolean)
                  .join(' & ')}{' '}
                • Cutoff {String(product.orderCutoffTime || '18:00').slice(0, 5)}
              </span>
              {product.isPerishable && (shelfHours || shelfDays) ? (
                <span className="text-secondary sm:col-span-2">
                  {isOr
                    ? `ତାଜା ଗୁଣବତ୍ତା • ସେଲ୍ଫ ଲାଇଫ୍: ${shelfDays || Math.round((shelfHours || 24) / 24)} ଦିନ`
                    : `Freshness window • Shelf life: ${shelfDays ? `${shelfDays} day(s)` : `${shelfHours} hrs`}`}
                </span>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs pt-gutter-xs font-label text-label-sm">
              <span className="text-on-surface">
                {isOutOfStock
                  ? isOr
                    ? 'ବର୍ତ୍ତମାନ ଷ୍ଟକରେ ଉପଲବ୍ଧ ନାହିଁ'
                    : 'Currently out of stock'
                  : t('pd_instock_title')}
              </span>
              {typeof product.stockQuantity === 'number' && product.stockQuantity > 0 ? (
                <span className="text-on-surface-variant tabular-nums">
                  {isOr
                    ? `ଉପଲବ୍ଧ ଷ୍ଟକ୍: ${product.stockQuantity}`
                    : `Available inventory: ${product.stockQuantity} units`}
                </span>
              ) : null}
              <span className="text-primary">
                {isOr
                  ? `ପ୍ରେରଣ ସମୟ: ${dispatchDays} ଦିନ ମଧ୍ୟରେ`
                  : `Dispatch within ${dispatchDays} day(s)`}
              </span>
              {product.isPerishable && shelfDays ? (
                <span className="text-secondary">
                  {isOr ? `ସେଲ୍ଫ ଲାଇଫ୍: ${shelfDays} ଦିନ` : `Shelf life: ${shelfDays} days`}
                </span>
              ) : null}
            </div>
          )}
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
              onClick={() => setQuantity((q) => Math.max(minOrderQty, q - 1))}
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
            disabled={isOutOfStock}
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-lg transition-opacity duration-state-change"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span>{isOutOfStock ? (isOr ? 'ଷ୍ଟକ୍ ନାହିଁ' : 'Out of Stock') : t('add_cart')}</span>
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-secondary text-on-secondary hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-lg transition-opacity duration-state-change"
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

      {showMtoModal ? (
        <MtoFulfilmentModal
          product={product}
          activePrice={activePrice}
          activePackLabel={activePackLabel}
          initialQty={quantity}
          onClose={() => setShowMtoModal(false)}
        />
      ) : null}
    </div>
  )
}
