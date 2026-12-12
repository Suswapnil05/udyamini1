import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Package,
  PlusCircle,
  ReceiptText,
  Truck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Seller Order Overview (4 status buckets + link to /seller/orders + honest empty state)
 * and Seller Product Overview (displays seller-specific listings only, never global catalog items).
 */
export function SellerOrdersAndProductsSection({ orders, products }) {
  const { t } = useLanguage()
  const [showProductComingSoon, setShowProductComingSoon] = useState(false)

  const newCount = orders.filter((o) => o.status === 'new').length
  const processingCount = orders.filter((o) => o.status === 'processing').length
  const shippedCount = orders.filter((o) => o.status === 'shipped').length
  const completedCount = orders.filter(
    (o) => o.status === 'delivered' || o.status === 'completed'
  ).length

  const orderBuckets = [
    { id: 'new', label: t('sd_ord_new'), count: newCount, icon: ReceiptText },
    { id: 'processing', label: t('sd_ord_processing'), count: processingCount, icon: Clock },
    { id: 'shipped', label: t('sd_ord_shipped'), count: shippedCount, icon: Truck },
    {
      id: 'completed',
      label: t('sd_ord_completed'),
      sub: t('so_stat_completed_hint'),
      count: completedCount,
      icon: CheckCircle2,
    },
  ]

  return (
    <div className="space-y-gutter-lg">
      {/* Order Overview */}
      <section
        data-seller-orders-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-gutter-sm">
          <div className="space-y-1">
            <h2 className="font-headline font-semibold text-2xl text-on-surface">
              {t('sd_orders_title')}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_orders_sub')}</p>
          </div>
          <Link
            to="/seller/orders"
            data-sd-manage-orders-link
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold shrink-0"
          >
            <span>{t('sd_qa_manage_orders')}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {orderBuckets.map((bucket) => {
            const Icon = bucket.icon
            return (
              <div
                key={bucket.id}
                data-sd-order-bucket={bucket.id}
                className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>{bucket.label}</span>
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                </div>
                <p className="font-headline font-bold text-2xl text-on-surface tabular-nums">
                  {bucket.count}
                </p>
                {bucket.sub ? (
                  <p className="text-[11px] text-primary font-medium">{bucket.sub}</p>
                ) : null}
              </div>
            )
          })}
        </div>

        {orders.length === 0 ? (
          <div
            data-seller-orders-empty
            className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-lg text-center space-y-2"
          >
            <p className="font-display font-bold text-2xl text-on-surface">
              {t('sd_orders_empty_title')}
            </p>
            <p className="text-sm text-on-surface-variant max-w-xl mx-auto leading-relaxed">
              {t('sd_orders_empty_desc')}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 pt-1 text-xs text-on-surface-variant">
            <span>
              {orders.length} {t('so_orders_count_label')}
            </span>
            <Link to="/seller/orders" className="font-semibold text-primary hover:underline">
              {t('so_view_all_orders_link')}
            </Link>
          </div>
        )}
      </section>

      {/* Product Overview (Seller-Specific Only) */}
      <section
        data-seller-products-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-gutter-sm">
          <div className="space-y-1">
            <h2 className="font-headline font-semibold text-2xl text-on-surface">
              {t('sd_products_title')}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_products_sub')}</p>
          </div>
          <span className="text-xs font-semibold text-primary tabular-nums">
            {products.length} {t('sd_kpi_products')}
          </span>
        </div>

        {products.length === 0 ? (
          <div
            data-seller-products-empty
            className="bg-surface-container-low border border-dashed border-outline rounded-xl p-gutter-lg text-center flex flex-col items-center gap-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-2xl text-on-surface">
              {t('sd_products_empty_title')}
            </h3>
            <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
              {t('sd_products_empty_desc')}
            </p>

            <button
              type="button"
              onClick={() => setShowProductComingSoon((prev) => !prev)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-lg cursor-pointer transition-opacity"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('sd_add_first_product')}</span>
              <span className="ml-1 px-2 py-0.5 rounded-full bg-mustard/25 text-mustard text-[11px] font-semibold">
                {t('sd_coming_soon_pill')}
              </span>
            </button>

            {showProductComingSoon ? (
              <div
                role="status"
                className="w-full max-w-lg rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-medium text-on-tertiary-container"
              >
                <Info className="w-4 h-4 text-tertiary shrink-0" />
                <span>{t('sd_coming_soon_note')}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  )
}
