import { ArrowLeft, ChevronRight, Trash2, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CartItemCard } from '../../components/cart/CartItemCard'
import { CartRecommendationsSection } from '../../components/cart/CartRecommendationsSection'
import { CartSummaryPanel } from '../../components/cart/CartSummaryPanel'
import { EmptyCartSection } from '../../components/cart/EmptyCartSection'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * UDYAMINI Shopping Cart Page (/cart) aligned with Stitch desktop references
 * for both active cart items and empty cart state.
 */
export function CartPage() {
  const { t } = useLanguage()
  const {
    items,
    cartCount,
    subtotal,
    deliveryCharge,
    bundleDiscount,
    couponCode,
    couponDiscount,
    totalPayable,
    uniqueShgCount,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart()

  const hasItems = items.length > 0

  const shgBannerHeading =
    uniqueShgCount <= 1
      ? t('cart_multi_shg_single')
      : `${t('cart_multi_shg_plural_prefix')} ${uniqueShgCount} ${t('cart_multi_shg_plural_suffix')}`

  return (
    <div className="bg-surface text-on-surface">
      {hasItems ? (
        <>
          {/* Page Header & Breadcrumb */}
          <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm border-b border-outline-variant">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                <li>
                  <Link to="/" className="hover:text-primary transition-colors">
                    {t('nav_home')}
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="w-3.5 h-3.5 text-outline" />
                </li>
                <li aria-current="page">
                  <span className="text-primary font-semibold">{t('cart_breadcrumb')}</span>
                </li>
              </ol>
            </nav>

            <div className="flex flex-wrap items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <h1 className="font-display font-bold text-4xl sm:text-5xl text-on-surface leading-tight">
                  {t('cart_heading')}
                </h1>
                <p className="font-body text-base sm:text-lg text-on-surface-variant">
                  {t('cart_subtitle')}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 font-label text-label-sm transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t('cart_clear_all')}</span>
                </button>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 min-h-[40px] rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-lg transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('cart_continue_shopping')}</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Active Cart Content & Sticky Order Summary */}
          <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left Column: Multi-SHG Dispatch Notice + Cart Items */}
              <div className="lg:col-span-8 flex flex-col gap-gutter-md">
                <div className="bg-surface-container border border-outline-variant rounded-xl p-gutter-md flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary shrink-0">
                    <Truck className="w-5 h-5" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-title font-semibold text-base text-on-surface">
                      {shgBannerHeading}
                    </span>
                    <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                      {t('cart_multi_shg_desc')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  {items.map((item) => (
                    <CartItemCard
                      key={item.id}
                      item={item}
                      onUpdateQuantity={updateQuantity}
                      onRemove={removeFromCart}
                    />
                  ))}
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <CartSummaryPanel
                cartCount={cartCount}
                subtotal={subtotal}
                deliveryCharge={deliveryCharge}
                bundleDiscount={bundleDiscount}
                couponCode={couponCode}
                couponDiscount={couponDiscount}
                totalPayable={totalPayable}
                onApplyCoupon={applyCoupon}
                onRemoveCoupon={removeCoupon}
              />
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                <li>
                  <Link to="/" className="hover:text-primary transition-colors">
                    {t('nav_home')}
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="w-3.5 h-3.5 text-outline" />
                </li>
                <li aria-current="page">
                  <span className="text-primary font-semibold">{t('cart_breadcrumb')}</span>
                </li>
              </ol>
            </nav>
          </section>

          <EmptyCartSection />
        </>
      )}

      {/* Recommended Odisha Products ("You May Also Like") */}
      <CartRecommendationsSection cartItems={items} />
    </div>
  )
}
