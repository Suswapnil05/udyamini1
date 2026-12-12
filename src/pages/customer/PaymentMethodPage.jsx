import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckoutOrderSidebar } from '../../components/checkout/CheckoutOrderSidebar'
import { CheckoutProgressHeader } from '../../components/checkout/CheckoutProgressHeader'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { isSupabaseConfigured } from '../../lib/supabase'
import { validateCheckoutDraft } from '../../utils/checkoutValidation'
import { useCart } from '../../hooks/useCart'
import { useCheckout } from '../../hooks/useCheckout'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Stage B (/checkout/payment): Simulated payment selection (UPI, Card Preview, COD)
 * without real payment gateway integration or sensitive card collection.
 */
export function PaymentMethodPage() {
  const { t } = useLanguage()
  const { isAuthenticated } = useAuth()
  const { items, subtotal, deliveryCharge, bundleDiscount, couponCode, couponDiscount, totalPayable, clearCart } =
    useCart()
  const { draft, confirmedOrder, updateDraftField, submitLiveOrder, confirmDemoOrder } = useCheckout()
  const [upiSampleRef, setUpiSampleRef] = useState('')
  const [isConfirming, setIsConfirming] = useState(false)
  const [orderError, setOrderError] = useState('')
  const navigate = useNavigate()

  const activeMethod = draft.paymentMethod || 'upi'
  const draftErrors = validateCheckoutDraft(draft)
  const isDraftValid = Object.keys(draftErrors).length === 0

  const handleConfirmOrder = async () => {
    if (isConfirming || items.length === 0 || !isDraftValid) return
    setOrderError('')

    if (isSupabaseConfigured) {
      if (!isAuthenticated) {
        navigate('/auth?redirect=/checkout/payment')
        return
      }
      setIsConfirming(true)
      const res = await submitLiveOrder({ items, couponCode, clearCart })
      if (res.ok && res.order) {
        navigate('/checkout/confirmation', { replace: true })
      } else {
        setOrderError(res.error || 'Could not place order.')
        setIsConfirming(false)
      }
      return
    }

    setIsConfirming(true)
    const created = confirmDemoOrder({
      items,
      subtotal,
      deliveryCharge,
      bundleDiscount,
      couponDiscount,
      totalPayable,
      clearCart,
    })
    if (created) {
      navigate('/checkout/confirmation', { replace: true })
    } else {
      setIsConfirming(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="bg-surface text-on-surface">
        <CheckoutProgressHeader
          activeStep={2}
          title={t('pay_heading')}
          subtitle={t('pay_subtitle')}
          badgeText={t('pay_sim_badge')}
        />
        <section className="max-w-2xl mx-auto px-gutter-md sm:px-gutter-lg py-section text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">
            {confirmedOrder ? t('pay_already_confirmed_title') : t('chk_empty_title')}
          </h2>
          <p className="text-base text-on-surface-variant">
            {confirmedOrder ? t('pay_already_confirmed_desc') : t('chk_empty_desc')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {confirmedOrder ? (
              <Button to="/checkout/confirmation" variant="primary" size="lg" className="gap-2">
                {t('pay_view_receipt')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : null}
            <Button to="/explore" variant={confirmedOrder ? 'outline' : 'primary'} size="lg">
              {t('chk_empty_explore')}
            </Button>
            <Button to="/cart" variant="outline" size="lg">
              {t('chk_empty_cart_link')}
            </Button>
          </div>
        </section>
      </div>
    )
  }

  if (!isDraftValid) {
    return (
      <div className="bg-surface text-on-surface">
        <CheckoutProgressHeader
          activeStep={2}
          title={t('pay_heading')}
          subtitle={t('pay_subtitle')}
          badgeText={t('pay_sim_badge')}
        />
        <section className="max-w-2xl mx-auto px-gutter-md sm:px-gutter-lg py-section text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-secondary-container text-secondary inline-flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">
            {t('pay_missing_details_title')}
          </h2>
          <p className="text-base text-on-surface-variant">{t('pay_missing_details_desc')}</p>
          <Button to="/checkout" variant="primary" size="lg" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            {t('pay_back_details')}
          </Button>
        </section>
      </div>
    )
  }

  const paymentOptions = [
    {
      id: 'upi',
      label: t('pay_opt_upi'),
      sub: t('pay_opt_upi_sub'),
      icon: QrCode,
    },
    {
      id: 'card',
      label: t('pay_opt_card'),
      sub: t('pay_opt_card_sub'),
      icon: CreditCard,
    },
    {
      id: 'cod',
      label: t('pay_opt_cod'),
      sub: t('pay_opt_cod_sub'),
      icon: Truck,
    },
  ]

  return (
    <div className="bg-surface text-on-surface">
      <CheckoutProgressHeader
        activeStep={2}
        title={t('pay_heading')}
        subtitle={t('pay_subtitle')}
        badgeText={t('pay_sim_badge')}
      />

      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        {/* Prominent Demo / No Real Payment Disclaimer */}
        <div className="rounded-xl border border-mustard bg-tertiary-container/70 px-4 py-3 flex items-start gap-3 text-sm text-on-tertiary-container">
          <ShieldCheck className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
          <p className="font-medium leading-relaxed">{t('pay_sim_warning')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left 8 Columns: Payment Option Cards + Active Method Instructions */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md" role="radiogroup" aria-label={t('pay_heading')}>
              {paymentOptions.map((option) => {
                const Icon = option.icon
                const isSelected = activeMethod === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-payment-option={option.id}
                    onClick={() => updateDraftField('paymentMethod', option.id)}
                    className={`rounded-2xl p-gutter-md text-left flex flex-col gap-2 border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-surface-container text-primary shadow-sm'
                        : 'border-outline-variant bg-surface text-on-surface hover:border-primary/50'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="font-title font-semibold text-base">{option.label}</span>
                    <span className="text-xs text-on-surface-variant">{option.sub}</span>
                  </button>
                )
              })}
            </div>

            {/* Payment Instructions Panel */}
            {activeMethod === 'upi' ? (
              <div
                data-payment-panel="upi"
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center shadow-sm"
              >
                <div className="md:col-span-7 flex flex-col gap-4">
                  <div className="space-y-1.5">
                    <h2 className="font-headline font-semibold text-2xl text-on-surface">
                      {t('pay_upi_title')}
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                      {t('pay_upi_desc')}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="pay-upi-sample" className="font-label text-label-sm text-on-surface">
                      {t('pay_upi_handle_label')}
                    </label>
                    <input
                      id="pay-upi-sample"
                      type="text"
                      value={upiSampleRef}
                      onChange={(e) => setUpiSampleRef(e.target.value)}
                      placeholder={t('pay_upi_handle_ph')}
                      className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-5 bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md flex flex-col items-center text-center gap-2">
                  <div className="w-36 h-36 rounded-xl border-2 border-dashed border-primary bg-surface flex flex-col items-center justify-center gap-1.5">
                    <QrCode className="w-16 h-16 text-primary" />
                    <span className="text-xs font-semibold text-on-surface-variant">Demo QR</span>
                  </div>
                  <span className="text-xs text-on-surface-variant">{t('pay_sim_badge')}</span>
                </div>
              </div>
            ) : null}

            {activeMethod === 'card' ? (
              <div
                data-payment-panel="card"
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
                  <h2 className="font-headline font-semibold text-2xl text-on-surface">
                    {t('pay_card_title')}
                  </h2>
                  <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold">
                    {t('pay_card_note')}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                  {t('pay_card_desc')}
                </p>
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-7 h-7 text-primary shrink-0" />
                    <div>
                      <p className="font-title font-semibold text-sm text-on-surface">
                        Simulated Card Placeholder (RuPay / Visa Demo)
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        •••• •••• •••• 0000 • Demo Preview Only
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-primary">No charge</span>
                </div>
              </div>
            ) : null}

            {activeMethod === 'cod' ? (
              <div
                data-payment-panel="cod"
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-3 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <Truck className="w-6 h-6 text-primary" />
                  <h2 className="font-headline font-semibold text-2xl text-on-surface">
                    {t('pay_cod_title')}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                  {t('pay_cod_desc')}
                </p>
              </div>
            ) : null}

            <div>
              <Link
                to="/checkout"
                className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t('pay_back_details')}</span>
              </Link>
            </div>
          </div>

          {/* Right 4 Columns: Payment Summary + Confirm Demo Order */}
          <CheckoutOrderSidebar
            draft={draft}
            showAddressPreview={true}
            actionSlot={
              <div className="flex flex-col gap-2">
                {orderError ? (
                  <p role="alert" className="text-xs font-medium text-error bg-secondary-container px-3 py-2 rounded-lg">
                    {orderError}
                  </p>
                ) : null}
                {isSupabaseConfigured && !isAuthenticated ? (
                  <Button
                    to="/auth?redirect=/checkout/payment"
                    variant="primary"
                    size="lg"
                    className="w-full justify-center gap-2"
                  >
                    <span>Sign In to Confirm Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={isConfirming}
                    onClick={handleConfirmOrder}
                    className="w-full justify-center gap-2"
                  >
                    <span>{isConfirming ? t('pay_confirm_submitting') : t('pay_confirm_cta')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            }
            footerSlot={
              <Link
                to="/checkout"
                className="inline-flex items-center justify-center gap-1.5 font-label text-label-lg text-primary hover:underline py-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t('pay_back_details')}</span>
              </Link>
            }
          />
        </div>
      </section>
    </div>
  )
}
