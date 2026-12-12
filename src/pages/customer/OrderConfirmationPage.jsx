import { ArrowRight, CheckCircle2, Info, MapPin, PackageCheck, ShoppingBag } from 'lucide-react'
import { CheckoutProgressHeader } from '../../components/checkout/CheckoutProgressHeader'
import { Button } from '../../components/ui/Button'
import { SmartImage } from '../../components/ui/SmartImage'
import { useCheckout } from '../../hooks/useCheckout'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Stage C (/checkout/confirmation): Demo order confirmation receipt persisted locally.
 * Clearly labeled as a prototype demonstration, omitting View Orders until a customer orders page exists.
 */
export function OrderConfirmationPage() {
  const { language, t } = useLanguage()
  const { confirmedOrder } = useCheckout()
  const isOr = language === 'or'

  if (!confirmedOrder) {
    return (
      <div className="bg-surface text-on-surface">
        <CheckoutProgressHeader
          activeStep={3}
          title={t('conf_empty_title')}
          subtitle={t('conf_empty_desc')}
          badgeText={t('conf_demo_badge')}
        />
        <section className="max-w-2xl mx-auto px-gutter-md sm:px-gutter-lg py-section text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button to="/explore" variant="primary" size="lg" className="gap-2">
              {t('conf_continue_shopping')}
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

  const paymentLabelMap = {
    upi: t('pay_opt_upi'),
    card: t('pay_opt_card'),
    cod: t('pay_opt_cod'),
  }
  const paymentDisplay = paymentLabelMap[confirmedOrder.paymentMethod] || t('pay_opt_upi')
  const shgList =
    confirmedOrder.shgNames && confirmedOrder.shgNames.length > 0
      ? confirmedOrder.shgNames.join(', ')
      : 'Odisha SHG Collectives'

  const heroImage = confirmedOrder.items?.[0]?.image || '/images/traditional-pitha-platter.jpg'

  return (
    <div className="bg-surface text-on-surface">
      <CheckoutProgressHeader
        activeStep={3}
        title={t('conf_heading')}
        subtitle={`${t('conf_subtitle')} ${shgList}.`}
        badgeText={t('conf_demo_badge')}
      />

      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-xl">
        {/* Top Demo Disclaimer Banner */}
        <div className="rounded-xl border border-mustard bg-tertiary-container/70 px-4 py-3 flex items-start gap-3 text-sm text-on-tertiary-container">
          <Info className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
          <p className="font-medium leading-relaxed">{t('conf_disclaimer')}</p>
        </div>

        {/* Success Hero Card */}
        <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center shadow-tactile">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-outline-variant bg-surface">
              <SmartImage
                src={heroImage}
                fallbackSrc="/images/traditional-pitha-platter.jpg"
                alt="Odisha SHG handcrafted order confirmation showcase"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold border border-primary/25">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              {t('conf_demo_badge')}
            </span>

            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('conf_heading')}
            </h2>

            <p className="text-base text-on-surface-variant leading-relaxed">
              {t('conf_subtitle')} <strong className="text-on-surface">{shgList}</strong>.
            </p>

            {/* Primary CTAs — omits View Orders because no Customer Orders route is implemented yet */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button to="/explore" variant="primary" size="lg" className="gap-2">
                <span>{t('conf_continue_shopping')}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button to="/" variant="outline" size="lg">
                {t('conf_back_home')}
              </Button>
            </div>
          </div>
        </div>

        {/* 4-Column Order Key Facts */}
        <dl className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <dt className="font-label text-label-sm text-on-surface-variant">{t('conf_order_id')}</dt>
            <dd data-demo-order-id className="font-title font-bold text-xl text-primary tabular-nums">
              {confirmedOrder.orderId}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="font-label text-label-sm text-on-surface-variant">
              {t('conf_payment_mode')}
            </dt>
            <dd className="font-title font-semibold text-lg text-on-surface">{paymentDisplay}</dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="font-label text-label-sm text-on-surface-variant">
              {t('conf_total_amount')}
            </dt>
            <dd className="font-title font-bold text-xl text-on-surface tabular-nums">
              ₹{(Number(confirmedOrder.totalPayable) || 0).toLocaleString('en-IN')}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="font-label text-label-sm text-on-surface-variant">
              {t('conf_est_window_label')}
            </dt>
            <dd className="font-title font-semibold text-base text-primary">
              {t('conf_est_window_val')}
            </dd>
          </div>
        </dl>

        {/* Delivery Address + Illustrative Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-3">
            <h3 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
              <MapPin className="w-5 h-5 text-secondary" />
              {t('conf_delivery_addr')}
            </h3>
            <div className="text-sm text-on-surface space-y-1">
              <p className="font-semibold text-base">{confirmedOrder.customer?.fullName}</p>
              <p className="text-on-surface-variant leading-relaxed">
                {confirmedOrder.address?.addressLine}
                {confirmedOrder.address?.landmark ? `, ${confirmedOrder.address.landmark}` : ''}
                <br />
                {confirmedOrder.address?.district}, {confirmedOrder.address?.state} —{' '}
                {confirmedOrder.address?.pinCode}
              </p>
              <p className="text-on-surface-variant tabular-nums pt-1">
                +91 {confirmedOrder.customer?.mobile} • {confirmedOrder.customer?.email}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4">
            <h3 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-primary" />
              {t('conf_timeline_title')}
            </h3>
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <li className="bg-surface-container border border-primary/30 rounded-xl p-3 flex flex-col gap-1">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-bold tabular-nums">
                  1
                </span>
                <span className="font-title font-semibold text-sm text-primary">{t('conf_step1')}</span>
                <span className="text-xs text-on-surface-variant">{t('conf_step1_sub')}</span>
              </li>
              <li className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col gap-1">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-container-highest text-on-surface text-xs font-bold tabular-nums">
                  2
                </span>
                <span className="font-title font-semibold text-sm text-on-surface">{t('conf_step2')}</span>
                <span className="text-xs text-on-surface-variant">{t('conf_step2_sub')}</span>
              </li>
              <li className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col gap-1">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-container-highest text-on-surface text-xs font-bold tabular-nums">
                  3
                </span>
                <span className="font-title font-semibold text-sm text-on-surface">{t('conf_step3')}</span>
                <span className="text-xs text-on-surface-variant">{t('conf_step3_sub')}</span>
              </li>
              <li className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col gap-1">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-container-highest text-on-surface text-xs font-bold tabular-nums">
                  4
                </span>
                <span className="font-title font-semibold text-sm text-on-surface">{t('conf_step4')}</span>
                <span className="text-xs text-on-surface-variant">{t('conf_step4_sub')}</span>
              </li>
            </ol>
          </div>
        </div>

        {/* Ordered Products Grid */}
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
          <h3 className="font-headline font-semibold text-2xl text-on-surface">
            {t('conf_ordered_items')}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {(confirmedOrder.items || []).map((item) => {
              const name = isOr && item.nameOr ? item.nameOr : item.name
              const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1)
              return (
                <div
                  key={item.id}
                  data-confirmed-item={item.id}
                  className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={item.image}
                      fallbackSrc={item.fallbackImage || '/images/traditional-pitha-platter.jpg'}
                      alt={item.name}
                      loading="eager"
                      className="w-16 h-16 rounded-lg object-cover border border-outline-variant shrink-0"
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
                  <span className="font-title font-bold text-base text-primary tabular-nums shrink-0">
                    ₹{lineTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
