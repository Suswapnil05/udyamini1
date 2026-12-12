import { useState } from 'react'
import { ArrowRight, ChevronDown, ChevronUp, Info, MapPin, ReceiptText } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * Customer My Orders view rendering locally confirmed demo orders from CheckoutContext.
 */
export function AccountOrdersSection({ demoOrders }) {
  const { language, t } = useLanguage()
  const [expandedIds, setExpandedIds] = useState(() =>
    demoOrders?.[0]?.orderId ? { [demoOrders[0].orderId]: true } : {}
  )
  const isOr = language === 'or'

  const toggleExpand = (orderId) => {
    setExpandedIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }))
  }

  const paymentLabelMap = {
    upi: t('pay_opt_upi'),
    card: t('pay_opt_card'),
    cod: t('pay_opt_cod'),
  }

  return (
    <section data-account-section="orders" className="flex flex-col gap-gutter-lg">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-4xl text-on-surface">{t('acct_orders_title')}</h1>
        <p className="font-body text-base text-on-surface-variant">{t('acct_orders_sub')}</p>
      </div>

      {demoOrders.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
            <ReceiptText className="w-7 h-7" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">
            {t('acct_orders_empty_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto">
            {t('acct_orders_empty_desc')}
          </p>
          <div className="pt-2">
            <Button to="/explore" variant="primary" size="lg" className="gap-2">
              {t('acct_explore_cta')}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {demoOrders.map((order) => {
            const isExpanded = Boolean(expandedIds[order.orderId])
            const formattedDate = order.confirmedAt
              ? new Date(order.confirmedAt).toLocaleDateString(isOr ? 'or-IN' : 'en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '—'
            const itemSummary = (order.items || [])
              .map((item) => `${isOr && item.nameOr ? item.nameOr : item.name} × ${item.quantity}`)
              .join(', ')

            return (
              <article
                key={order.orderId}
                data-order-card={order.orderId}
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-3">
                  <div className="space-y-0.5">
                    <span className="font-title font-bold text-lg text-primary tabular-nums block">
                      {order.orderId}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {formattedDate} • {paymentLabelMap[order.paymentMethod] || t('pay_opt_upi')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard/60 text-xs font-semibold">
                      {t('acct_status_demo')}
                    </span>
                    <span className="font-title font-bold text-xl text-on-surface tabular-nums">
                      ₹{(Number(order.totalPayable) || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-on-surface font-medium">{itemSummary}</p>

                  <button
                    type="button"
                    onClick={() => toggleExpand(order.orderId)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm transition-colors cursor-pointer"
                  >
                    <span>{isExpanded ? t('acct_hide_details') : t('acct_view_details')}</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {isExpanded ? (
                  <div className="pt-3 border-t border-outline-variant/60 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(order.items || []).map((item) => {
                        const name = isOr && item.nameOr ? item.nameOr : item.name
                        const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1)
                        return (
                          <div
                            key={item.id}
                            className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <SmartImage
                                src={item.image}
                                fallbackSrc={item.fallbackImage || '/images/traditional-pitha-platter.jpg'}
                                alt={item.name}
                                loading="eager"
                                className="w-12 h-12 rounded-lg object-cover border border-outline-variant shrink-0"
                              />
                              <div className="flex flex-col">
                                <span className="font-title font-semibold text-sm text-on-surface">
                                  {name} (×{item.quantity})
                                </span>
                                <span className="text-xs text-on-surface-variant">
                                  {item.shgName || 'Odisha SHG'} • {item.district || 'Odisha'}
                                </span>
                              </div>
                            </div>
                            <span className="font-title font-semibold text-sm text-primary tabular-nums shrink-0">
                              ₹{lineTotal.toLocaleString('en-IN')}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                        {order.customer?.fullName}: {order.address?.addressLine}, {order.address?.district},{' '}
                        {order.address?.state} — {order.address?.pinCode}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-tertiary font-medium">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        {t('conf_demo_badge')}
                      </span>
                    </div>
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
