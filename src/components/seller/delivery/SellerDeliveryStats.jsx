import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  Truck,
} from 'lucide-react'
import { summarizeSellerShipments } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Six Delivery Management summary KPI cards derived strictly from seller-owned records:
 * Total Shipments, Ready to Dispatch, Packed, In Transit, Delivered, Delivery Exceptions.
 */
export function SellerDeliveryStats({ shipments }) {
  const { t } = useLanguage()
  const summary = summarizeSellerShipments(shipments)

  const cards = [
    {
      id: 'total',
      label: t('sd_stat_total'),
      value: summary.total,
      sub:
        summary.newOrder > 0
          ? `${summary.newOrder} ${t('sd_stat_new_hint')}`
          : '',
      icon: ClipboardList,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'ready_to_dispatch',
      label: t('sd_stat_ready_dispatch'),
      value: summary.readyToDispatch,
      sub: t('sd_stat_ready_hint'),
      icon: Box,
      toneClass: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'packed',
      label: t('sd_stat_packed'),
      value: summary.packed,
      sub: t('sd_stat_packed_hint'),
      icon: PackageCheck,
      toneClass: 'bg-surface-container border-primary/25',
    },
    {
      id: 'in_transit',
      label: t('sd_stat_in_transit'),
      value: summary.inTransit,
      sub:
        summary.dispatched > 0
          ? `+ ${summary.dispatched} ${t('sd_stat_dispatched_hint')}`
          : '',
      icon: Truck,
      toneClass: 'bg-primary/5 border-primary/30',
    },
    {
      id: 'delivered',
      label: t('sd_stat_delivered'),
      value: summary.delivered,
      sub: '',
      icon: CheckCircle2,
      toneClass: 'bg-primary-container/50 border-primary/30',
    },
    {
      id: 'exceptions',
      label: t('sd_stat_exceptions'),
      value: summary.exceptions,
      sub: t('sd_stat_exceptions_hint'),
      icon: AlertTriangle,
      toneClass:
        summary.exceptions > 0
          ? 'bg-secondary-container/45 border-error/35'
          : 'bg-surface border-outline-variant',
    },
  ]

  return (
    <section
      aria-label={t('sd_page_title')}
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter-sm"
    >
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.id}
            data-sd-stat={card.id}
            className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-1.5 ${card.toneClass}`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-label text-label-sm text-on-surface-variant leading-tight">
                {card.label}
              </span>
              <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </div>
            <p className="font-headline font-bold text-3xl text-on-surface tabular-nums">
              {card.value}
            </p>
            {card.sub ? (
              <span className="text-[11px] text-on-surface-variant font-medium leading-tight">
                {card.sub}
              </span>
            ) : null}
          </div>
        )
      })}
    </section>
  )
}
