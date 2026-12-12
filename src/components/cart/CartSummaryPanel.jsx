import { useState } from 'react'
import { ArrowRight, Info, Tag, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'

/**
 * Sticky Order Summary card for /cart showing totals, delivery charge,
 * SHG collective & coupon discounts, and Proceed to Checkout CTA.
 */
export function CartSummaryPanel({
  cartCount,
  subtotal,
  deliveryCharge,
  bundleDiscount,
  couponCode,
  couponDiscount,
  totalPayable,
  onApplyCoupon,
  onRemoveCoupon,
}) {
  const { t } = useLanguage()
  const [couponInput, setCouponInput] = useState('')
  const [couponMessage, setCouponMessage] = useState('')
  const [couponError, setCouponError] = useState(false)

  const handleCouponSubmit = (event) => {
    event.preventDefault()
    if (subtotal < 300) {
      setCouponError(true)
      setCouponMessage(t('cart_coupon_min_error'))
      return
    }
    const ok = onApplyCoupon(couponInput)
    if (ok) {
      setCouponError(false)
      setCouponMessage(t('cart_coupon_applied'))
      setCouponInput('')
    } else {
      setCouponError(true)
      setCouponMessage(t('cart_coupon_invalid'))
    }
  }

  const handleRemove = () => {
    onRemoveCoupon()
    setCouponMessage('')
    setCouponError(false)
  }

  return (
    <aside className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md sticky top-24 shadow-tactile">
      <h2 className="font-headline font-semibold text-2xl text-on-surface border-b border-outline-variant pb-gutter-sm">
        {t('cart_summary_heading')}
      </h2>

      <dl className="flex flex-col gap-gutter-sm text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="font-body text-body-md text-on-surface-variant">
            {t('cart_subtotal')} (<span className="tabular-nums font-semibold">{cartCount}</span>{' '}
            {cartCount === 1 ? t('cart_item_singular') : t('cart_items_plural')})
          </dt>
          <dd className="font-title font-semibold text-base text-on-surface tabular-nums">
            ₹{subtotal.toLocaleString('en-IN')}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="font-body text-body-md text-on-surface-variant">{t('cart_delivery_charge')}</dt>
          <dd className="font-title font-semibold text-base tabular-nums">
            {deliveryCharge === 0 ? (
              <span className="text-primary font-semibold">{t('cart_free_delivery')}</span>
            ) : (
              <span className="text-on-surface">₹{deliveryCharge.toLocaleString('en-IN')}</span>
            )}
          </dd>
        </div>

        {bundleDiscount > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <dt className="font-body text-body-md text-primary font-medium">{t('cart_bundle_discount')}</dt>
            <dd className="font-title font-semibold text-base text-primary tabular-nums">
              -₹{bundleDiscount.toLocaleString('en-IN')}
            </dd>
          </div>
        ) : null}

        {couponDiscount > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <dt className="font-body text-body-md text-secondary font-medium">{t('cart_coupon_discount')}</dt>
            <dd className="font-title font-semibold text-base text-secondary tabular-nums">
              -₹{couponDiscount.toLocaleString('en-IN')}
            </dd>
          </div>
        ) : null}
      </dl>

      <p className="text-xs text-on-surface-variant bg-surface border border-outline-variant/80 rounded-lg px-3 py-2 leading-relaxed">
        {t('cart_free_delivery_hint')}
      </p>

      {/* Coupon Form */}
      <form onSubmit={handleCouponSubmit} className="flex flex-col gap-2 pt-gutter-sm border-t border-outline-variant">
        <label htmlFor="cart-coupon-input" className="font-label text-label-sm text-on-surface-variant flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-primary" />
          {t('cart_coupon_label')}
        </label>

        {couponCode ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary-container/50 px-3 py-2">
            <span className="text-xs font-semibold text-primary">{couponCode} (-₹100)</span>
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {t('cart_coupon_remove')}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              id="cart-coupon-input"
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder={t('cart_coupon_placeholder')}
              className="flex-1 min-w-0 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] rounded-lg border border-primary text-primary hover:bg-primary hover:text-on-primary font-label text-label-lg shrink-0 transition-colors cursor-pointer"
            >
              {t('cart_coupon_apply')}
            </button>
          </div>
        )}

        {couponMessage ? (
          <span className={`font-label text-label-sm ${couponError ? 'text-secondary' : 'text-primary'}`}>
            {couponMessage}
          </span>
        ) : null}
      </form>

      {/* Total Payable */}
      <div className="flex items-center justify-between pt-gutter-md border-t border-outline-variant">
        <span className="font-headline font-semibold text-xl text-on-surface">
          {t('cart_total_payable')}
        </span>
        <span
          data-cart-total-payable
          className="font-headline font-bold text-3xl text-primary tabular-nums"
        >
          ₹{totalPayable.toLocaleString('en-IN')}
        </span>
      </div>

      <Button to="/checkout" variant="primary" size="lg" className="w-full justify-center gap-2">
        <span>{t('cart_proceed_checkout')}</span>
        <ArrowRight className="w-4 h-4" />
      </Button>

      <Link
        to="/explore"
        className="text-center font-label text-label-lg text-primary hover:underline py-1"
      >
        {t('cart_continue_shopping')}
      </Link>

      <div className="flex items-start gap-2 text-xs text-on-surface-variant pt-1">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p>{t('cart_checkout_notice')}</p>
      </div>
    </aside>
  )
}
