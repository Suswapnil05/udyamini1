import { AlertTriangle, CheckCircle2, FileEdit, Package } from 'lucide-react'
import { LOW_STOCK_THRESHOLD } from '../../../data/sellerProductsData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * 4 KPI summary cards for Seller My Products (/seller/products).
 */
export function SellerProductsStats({ products }) {
  const { t } = useLanguage()

  const totalCount = products.length
  const publishedCount = products.filter((p) => p.status === 'published').length
  const draftCount = products.filter((p) => p.status === 'draft').length
  const lowStockCount = products.filter((p) => Number(p.stockQuantity) <= LOW_STOCK_THRESHOLD).length

  const cards = [
    {
      id: 'total',
      label: t('sp_stat_total'),
      value: totalCount,
      icon: Package,
      className: 'bg-surface border-outline-variant text-on-surface',
    },
    {
      id: 'published',
      label: t('sp_stat_published'),
      value: publishedCount,
      icon: CheckCircle2,
      className: 'bg-surface-container border-primary/25 text-primary',
    },
    {
      id: 'draft',
      label: t('sp_stat_draft'),
      value: draftCount,
      icon: FileEdit,
      className: 'bg-tertiary-container/45 border-mustard/60 text-tertiary',
    },
    {
      id: 'low-stock',
      label: t('sp_stat_low_stock'),
      value: lowStockCount,
      icon: AlertTriangle,
      className: 'bg-secondary-container/45 border-secondary/30 text-secondary',
    },
  ]

  return (
    <section aria-label="Product statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.id}
            data-sp-stat={card.id}
            className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-2 ${card.className}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">{card.label}</span>
              <Icon className="w-4 h-4 shrink-0" />
            </div>
            <span className="font-headline font-bold text-3xl text-on-surface tabular-nums">
              {card.value}
            </span>
          </div>
        )
      })}
    </section>
  )
}
