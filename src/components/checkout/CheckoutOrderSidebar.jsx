import { MapPin } from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Shared checkout Order Summary sidebar backed directly by CartContext calculations.
 */
export function CheckoutOrderSidebar({
  draft,
  showAddressPreview = false,
  actionSlot,
  footerSlot,
}) {
  const { language, t } = useLanguage()
  const { items, cartCount, subtotal, deliveryCharge, bundleDiscount, couponDiscount, totalPayable } =
    useCart()
  const isOr = language === 'or'
  const totalDiscount = bundleDiscount + couponDiscount

  return (
    <aside className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md sticky top-24 shadow-tactile">
      <h2 className="font-headline font-semibold text-2xl text-on-surface border-b border-outline-variant pb-gutter-sm">
        {t('chk_summary_title')}
      </h2>

      {showAddressPreview && draft ? (
        <div className="bg-surface border border-outline-variant rounded-xl p-3 space-y-1">
          <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {t('pay_delivering_to')}
          </p>
          <p className="font-title font-semibold text-sm text-on-surface">{draft.fullName}</p>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            {draft.addressLine}
            {draft.landmark ? `, ${draft.landmark}` : ''}, {draft.district}, {draft.state} —{' '}
            {draft.pinCode}
          </p>
          <p className="text-xs text-on-surface-variant tabular-nums">+91 {draft.mobile}</p>
        </div>
      ) : null}

      {/* Compact Item List */}
      <ul className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1">
        {items.map((item) => {
          const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1)
          const itemName = isOr && item.nameOr ? item.nameOr : item.name
          return (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 text-sm pb-2 border-b border-outline-variant/50 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="font-medium text-on-surface truncate">
                  {itemName}{' '}
                  <span className="text-on-surface-variant font-normal tabular-nums">
                    × {item.quantity}
                  </span>
                </p>
                <p className="text-xs text-on-surface-variant truncate">
                  {item.shgName || 'Odisha SHG'}
                </p>
              </div>
              <span className="font-title font-semibold text-on-surface tabular-nums shrink-0">
                ₹{lineTotal.toLocaleString('en-IN')}
              </span>
            </li>
          )
        })}
      </ul>

      {/* Totals Breakdown */}
      <dl className="flex flex-col gap-2 pt-gutter-sm border-t border-outline-variant text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-on-surface-variant">
            {t('cart_subtotal')} (<span className="tabular-nums font-semibold">{cartCount}</span>{' '}
            {cartCount === 1 ? t('cart_item_singular') : t('cart_items_plural')})
          </dt>
          <dd className="font-title font-semibold text-on-surface tabular-nums">
            ₹{subtotal.toLocaleString('en-IN')}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-on-surface-variant">{t('cart_delivery_charge')}</dt>
          <dd className="font-title font-semibold tabular-nums">
            {deliveryCharge === 0 ? (
              <span className="text-primary">{t('cart_free_delivery')}</span>
            ) : (
              <span className="text-on-surface">₹{deliveryCharge.toLocaleString('en-IN')}</span>
            )}
          </dd>
        </div>

        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-primary font-medium">{t('chk_discounts_total')}</dt>
            <dd className="font-title font-semibold text-primary tabular-nums">
              -₹{totalDiscount.toLocaleString('en-IN')}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="flex items-center justify-between pt-gutter-md border-t border-outline-variant">
        <span className="font-headline font-semibold text-xl text-on-surface">
          {t('cart_total_payable')}
        </span>
        <span
          data-checkout-total
          className="font-headline font-bold text-3xl text-primary tabular-nums"
        >
          ₹{totalPayable.toLocaleString('en-IN')}
        </span>
      </div>

      {actionSlot}
      {footerSlot}
    </aside>
  )
}
