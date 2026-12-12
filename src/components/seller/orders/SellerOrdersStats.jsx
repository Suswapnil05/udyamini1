import { CheckCircle2, Clock, PackageCheck, ReceiptText, Truck } from 'lucide-react'
import { summarizeSellerOrders } from '../../../data/sellerOrdersData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Five summary cards matching Seller Order Management metrics:
 * Total, New, Processing, Shipped, and Completed (Delivered).
 */
export function SellerOrdersStats({ orders }) {
  const { t } = useLanguage()
  const summary = summarizeSellerOrders(orders)

  const cards = [
    {
      id: 'total',
      label: t('so_stat_total'),
      value: summary.total,
      icon: ReceiptText,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'new',
      label: t('so_stat_new'),
      value: summary.newCount,
      icon: PackageCheck,
      toneClass: 'bg-secondary-container/40 border-secondary/35',
    },
    {
      id: 'processing',
      label: t('so_stat_processing'),
      value: summary.processingCount,
      icon: Clock,
      toneClass: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'shipped',
      label: t('so_stat_shipped'),
      value: summary.shippedCount,
      icon: Truck,
      toneClass: 'bg-surface-container border-primary/25',
    },
    {
      id: 'completed',
      label: t('so_stat_completed'),
      value: summary.deliveredCount,
      sub: t('so_stat_completed_hint'),
      icon: CheckCircle2,
      toneClass: 'bg-primary-container/50 border-primary/30',
    },
  ]

  return (
    <section aria-label={t('so_page_title')} className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.id}
            data-so-stat={card.id}
            className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-1.5 ${card.toneClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">
                {card.label}
              </span>
              <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline font-bold text-3xl text-on-surface tabular-nums">
              {card.value}
            </p>
            {card.sub ? (
              <span className="text-[11px] text-primary font-medium leading-tight">{card.sub}</span>
            ) : null}
          </div>
        )
      })}
    </section>
  )
}
