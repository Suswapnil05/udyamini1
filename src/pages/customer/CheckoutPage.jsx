import { useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, ShoppingBag, Sparkles, Truck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckoutOrderSidebar } from '../../components/checkout/CheckoutOrderSidebar'
import { CheckoutProgressHeader } from '../../components/checkout/CheckoutProgressHeader'
import { Button } from '../../components/ui/Button'
import { SmartImage } from '../../components/ui/SmartImage'
import { normalizeIndianMobile, validateCheckoutDraft } from '../../utils/checkoutValidation'
import { useCart } from '../../hooks/useCart'
import { useCheckout } from '../../hooks/useCheckout'
import { useLanguage } from '../../hooks/useLanguage'

const ODISHA_DISTRICTS = [
  'Khordha',
  'Puri',
  'Cuttack',
  'Sambalpur',
  'Balasore',
  'Nayagarh',
  'Koraput',
  'Ganjam',
  'Mayurbhanj',
  'Keonjhar',
  'Sundargarh',
]

/**
 * Stage A (/checkout): Customer contact info, Odisha delivery address,
 * validation, and Order Summary before continuing to payment selection.
 */
export function CheckoutPage() {
  const { language, t } = useLanguage()
  const { items } = useCart()
  const { draft, updateDraftField, updateDraft, fillSampleAddress } = useCheckout()
  const [errors, setErrors] = useState({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const navigate = useNavigate()
  const isOr = language === 'or'

  const handleFieldChange = (field, value) => {
    updateDraftField(field, value)
    if (submitAttempted) {
      const nextDraft = { ...draft, [field]: value }
      setErrors(validateCheckoutDraft(nextDraft))
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (items.length === 0) return

    setSubmitAttempted(true)
    const validationErrors = validateCheckoutDraft(draft)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    updateDraft({
      fullName: draft.fullName.trim(),
      mobile: normalizeIndianMobile(draft.mobile),
      email: draft.email.trim(),
      addressLine: draft.addressLine.trim(),
      landmark: draft.landmark.trim(),
      state: draft.state.trim() || 'Odisha',
      pinCode: draft.pinCode.trim(),
    })

    navigate('/checkout/payment')
  }

  if (items.length === 0) {
    return (
      <div className="bg-surface text-on-surface">
        <CheckoutProgressHeader
          activeStep={1}
          title={t('chk_heading')}
          subtitle={t('chk_subtitle')}
          badgeText={t('chk_demo_banner')}
        />
        <section className="max-w-2xl mx-auto px-gutter-md sm:px-gutter-lg py-section text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">{t('chk_empty_title')}</h2>
          <p className="text-base text-on-surface-variant">{t('chk_empty_desc')}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button to="/explore" variant="primary" size="lg" className="gap-2">
              {t('chk_empty_explore')}
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button to="/cart" variant="outline" size="lg">
              {t('chk_empty_cart_link')}
            </Button>
          </div>
        </section>
      </div>
    )
  }

  const hasErrors = submitAttempted && Object.keys(errors).length > 0

  return (
    <div className="bg-surface text-on-surface">
      <CheckoutProgressHeader
        activeStep={1}
        title={t('chk_heading')}
        subtitle={t('chk_subtitle')}
        badgeText={t('chk_demo_banner')}
      />

      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        {hasErrors ? (
          <div
            role="alert"
            className="mb-gutter-lg rounded-xl border border-secondary bg-secondary-container/60 px-4 py-3 flex items-center gap-3 text-sm font-medium text-on-secondary-container"
          >
            <AlertCircle className="w-5 h-5 text-secondary shrink-0" />
            <span>{t('chk_err_banner')}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left 8 Columns: Customer Information, Delivery Address, Dispatch Preview */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            {/* Section A: Customer Information */}
            <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline font-semibold text-2xl text-on-surface">
                  {t('chk_sec_customer')}
                </h2>
                <span className="font-label text-label-sm text-primary">
                  {t('chk_sec_customer_req')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="chk-full-name" className="font-label text-label-lg text-on-surface">
                    {t('chk_full_name')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-full-name"
                    name="fullName"
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    placeholder={t('chk_full_name_ph')}
                    aria-invalid={Boolean(errors.fullName)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                      errors.fullName ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.fullName ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.fullName)}</span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-mobile" className="font-label text-label-lg text-on-surface">
                    {t('chk_mobile')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-mobile"
                    name="mobile"
                    type="tel"
                    value={draft.mobile}
                    onChange={(e) => handleFieldChange('mobile', e.target.value)}
                    placeholder={t('chk_mobile_ph')}
                    aria-invalid={Boolean(errors.mobile)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                      errors.mobile ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.mobile ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.mobile)}</span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-email" className="font-label text-label-lg text-on-surface">
                    {t('chk_email')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-email"
                    name="email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    placeholder={t('chk_email_ph')}
                    aria-invalid={Boolean(errors.email)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                      errors.email ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.email ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.email)}</span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Section B: Delivery Address */}
            <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline font-semibold text-2xl text-on-surface">
                  {t('chk_sec_address')}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    fillSampleAddress()
                    setErrors({})
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('chk_fill_sample')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="chk-address" className="font-label text-label-lg text-on-surface">
                    {t('chk_address_line')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-address"
                    name="addressLine"
                    type="text"
                    value={draft.addressLine}
                    onChange={(e) => handleFieldChange('addressLine', e.target.value)}
                    placeholder={t('chk_address_line_ph')}
                    aria-invalid={Boolean(errors.addressLine)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                      errors.addressLine
                        ? 'border-secondary'
                        : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.addressLine ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.addressLine)}</span>
                  ) : null}
                </div>

                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="chk-landmark" className="font-label text-label-lg text-on-surface">
                    {t('chk_landmark')}
                  </label>
                  <input
                    id="chk-landmark"
                    name="landmark"
                    type="text"
                    value={draft.landmark}
                    onChange={(e) => handleFieldChange('landmark', e.target.value)}
                    placeholder={t('chk_landmark_ph')}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-district" className="font-label text-label-lg text-on-surface">
                    {t('chk_district')} <span className="text-secondary">*</span>
                  </label>
                  <select
                    id="chk-district"
                    name="district"
                    value={draft.district}
                    onChange={(e) => handleFieldChange('district', e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  >
                    {ODISHA_DISTRICTS.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-state" className="font-label text-label-lg text-on-surface">
                    {t('chk_state')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-state"
                    name="state"
                    type="text"
                    value={draft.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    aria-invalid={Boolean(errors.state)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                      errors.state ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.state ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.state)}</span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-pin" className="font-label text-label-lg text-on-surface">
                    {t('chk_pin')} <span className="text-secondary">*</span>
                  </label>
                  <input
                    id="chk-pin"
                    name="pinCode"
                    type="text"
                    maxLength={6}
                    value={draft.pinCode}
                    onChange={(e) => handleFieldChange('pinCode', e.target.value)}
                    placeholder={t('chk_pin_ph')}
                    aria-invalid={Boolean(errors.pinCode)}
                    className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                      errors.pinCode ? 'border-secondary' : 'border-outline-variant focus:border-primary'
                    }`}
                  />
                  {errors.pinCode ? (
                    <span className="text-xs font-medium text-secondary">{t(errors.pinCode)}</span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Section C: SHG Dispatch Breakdown */}
            <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
              <div className="border-b border-outline-variant pb-gutter-sm space-y-1">
                <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
                  <Truck className="w-5 h-5 text-primary" />
                  {t('chk_sec_items')}
                </h2>
                <p className="text-sm text-on-surface-variant">{t('chk_sec_items_desc')}</p>
              </div>

              <div className="flex flex-col gap-3">
                {items.map((item) => {
                  const isMto = item.availability === 'mto'
                  const name = isOr && item.nameOr ? item.nameOr : item.name
                  return (
                    <div
                      key={item.id}
                      className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={item.image}
                          fallbackSrc={item.fallbackImage || '/images/traditional-pitha-platter.jpg'}
                          alt={item.name}
                          loading="eager"
                          className="w-14 h-14 rounded-lg object-cover border border-outline-variant shrink-0"
                        />
                        <div className="flex flex-col gap-0.5">
                          <span className="font-title font-semibold text-sm text-on-surface">
                            {name} (×{item.quantity})
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant">
                            {item.shgName || 'Odisha SHG'} • {item.district || 'Odisha'}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border self-start sm:self-center ${
                          isMto
                            ? 'bg-tertiary-container text-on-tertiary-container border-mustard'
                            : 'bg-primary-container text-on-primary-container border-primary/25'
                        }`}
                      >
                        {isMto ? t('cart_mto_badge') : t('cart_instock_badge')}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Sticky Summary + Submit */}
          <CheckoutOrderSidebar
            draft={draft}
            actionSlot={
              <Button type="submit" variant="primary" size="lg" className="w-full justify-center gap-2">
                <span>{t('chk_continue_payment')}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            }
            footerSlot={
              <Link
                to="/cart"
                className="inline-flex items-center justify-center gap-1.5 font-label text-label-lg text-primary hover:underline py-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t('chk_back_to_cart')}</span>
              </Link>
            }
          />
        </form>
      </section>
    </div>
  )
}
