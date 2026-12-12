import { Clock, IndianRupee, Package, ShoppingBag } from 'lucide-react'
import { computeOrderItemsGross, getEligibleDeliveredOrders } from '../../../data/sellerEarningsData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Business Overview KPI cards rendering ONLY genuine seller-specific local records (0 when empty).
 * Completed sales revenue counts Delivered orders' gross item revenue only.
 */
export function SellerOverviewKpis({ products, orders }) {
  const { t } = useLanguage()

  const totalProducts = products.length
  const totalOrders = orders.length
  const deliveredOrders = getEligibleDeliveredOrders(orders)
  const totalSales = deliveredOrders.reduce((sum, ord) => sum + computeOrderItemsGross(ord), 0)
  const hasDemoOrders = orders.some((ord) => ord.isDemoData)
  const pendingOrders = orders.filter(
    (ord) => ord.status === 'new' || ord.status === 'processing' || ord.status === 'pending'
  ).length

  const kpis = [
    {
      id: 'products',
      label: t('sd_kpi_products'),
      value: String(totalProducts),
      sub: totalProducts === 0 ? t('sd_kpi_products_empty') : `${totalProducts} active`,
      icon: Package,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'orders',
      label: t('sd_kpi_orders'),
      value: String(totalOrders),
      sub:
        totalOrders === 0
          ? t('sd_kpi_orders_empty')
          : hasDemoOrders
            ? `${totalOrders} recorded (incl. DEMO)`
            : `${totalOrders} recorded`,
      icon: ShoppingBag,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'sales',
      label: t('sd_kpi_sales'),
      value: `₹${totalSales.toLocaleString('en-IN')}`,
      sub:
        totalSales === 0
          ? t('sd_kpi_sales_empty')
          : hasDemoOrders
            ? `${deliveredOrders.length} Delivered (incl. DEMO)`
            : `${deliveredOrders.length} Delivered orders`,
      icon: IndianRupee,
      toneClass: 'bg-surface-container border-primary/25',
    },
    {
      id: 'pending',
      label: t('sd_kpi_pending'),
      value: String(pendingOrders),
      sub: pendingOrders === 0 ? t('sd_kpi_pending_empty') : `${pendingOrders} pending`,
      icon: Clock,
      toneClass: 'bg-tertiary-container/40 border-mustard/60',
    },
  ]

  return (
    <section aria-label={t('sd_overview_title')} className="space-y-gutter-md">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('sd_overview_title')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('sd_overview_sub')}</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
          {t('sd_kpi_real_tag')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.id}
              data-seller-kpi={item.id}
              className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-2 ${item.toneClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {item.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" />
              </div>
              <span className="font-headline font-bold text-3xl text-on-surface tabular-nums">
                {item.value}
              </span>
              <span className="text-xs text-on-surface-variant">{item.sub}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
