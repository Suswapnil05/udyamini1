import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  IndianRupee,
  Package,
  Percent,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

function ComparisonBadge({ comparison, label }) {
  const { t } = useLanguage()
  if (!comparison || comparison.status === 'no_window') {
    return <span className="text-[11px] text-on-surface-variant">{label || t('sa_comp_all_time')}</span>
  }
  if (comparison.status !== 'ok' || comparison.deltaPercent === null) {
    return <span className="text-[11px] text-on-surface-variant">{t('sa_comp_insufficient')}</span>
  }
  const pct = comparison.deltaPercent
  const isUp = comparison.direction === 'up'
  const isDown = comparison.direction === 'down'

  return (
    <span
      data-sa-comp-badge
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
        isUp ? 'text-primary' : isDown ? 'text-error' : 'text-on-surface-variant'
      }`}
    >
      {isUp ? <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" /> : null}
      {isDown ? <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" /> : null}
      <span>
        {pct > 0 ? `+${pct}%` : `${pct}%`} {t('sa_comp_vs_prev')}
      </span>
    </span>
  )
}

/**
 * Eight Financial & Business Health KPI Cards strictly reflecting available
 * active-SHG data with explicit "Unavailable" states when expenses/COGS are missing.
 */
export function SellerAnalyticsKpiGrid({ kpis, comparisons }) {
  const { t } = useLanguage()
  const unavailable = t('sa_unavailable')

  const cards = [
    {
      id: 'revenue',
      label: t('sa_kpi_revenue'),
      value: kpis.revenue !== null ? formatInr(kpis.revenue) : unavailable,
      isUnavailable: kpis.revenue === null,
      comp: comparisons.revenue,
      hint: t('sa_kpi_rev_hint'),
      icon: IndianRupee,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'expenses',
      label: t('sa_kpi_expenses'),
      value: kpis.expenses !== null ? formatInr(kpis.expenses) : unavailable,
      isUnavailable: kpis.expenses === null,
      comp: comparisons.expenses,
      hint: kpis.expenses === null ? t('sa_kpi_exp_missing_hint') : t('sa_kpi_exp_hint'),
      icon: Wallet,
      toneClass:
        kpis.expenses === null
          ? 'bg-surface-container-low border-outline-variant'
          : 'bg-secondary-container/35 border-secondary/35',
    },
    {
      id: 'net-profit',
      label: t('sa_kpi_net_profit'),
      value: kpis.netProfit !== null ? formatInr(kpis.netProfit) : unavailable,
      isUnavailable: kpis.netProfit === null,
      comp: comparisons.netProfit,
      hint: kpis.netProfit === null ? t('sa_kpi_profit_missing_hint') : t('sa_kpi_profit_hint'),
      icon: TrendingUp,
      toneClass:
        kpis.netProfit === null
          ? 'bg-surface-container-low border-outline-variant'
          : kpis.netProfit >= 0
            ? 'bg-primary-container/45 border-primary/30'
            : 'bg-secondary-container/50 border-error/40',
    },
    {
      id: 'profit-margin',
      label: t('sa_kpi_margin'),
      value: kpis.profitMargin !== null ? `${kpis.profitMargin}%` : unavailable,
      isUnavailable: kpis.profitMargin === null,
      comp: null,
      compText: t('sa_kpi_margin_rule'),
      hint: kpis.profitMargin === null ? t('sa_kpi_margin_missing_hint') : t('sa_kpi_margin_hint'),
      icon: Percent,
      toneClass: 'bg-surface-container-low border-outline-variant',
    },
    {
      id: 'total-orders',
      label: t('sa_kpi_orders'),
      value: String(kpis.totalOrders),
      isUnavailable: false,
      comp: comparisons.totalOrders,
      hint: t('sa_kpi_orders_hint'),
      icon: ReceiptText,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'aov',
      label: t('sa_kpi_aov'),
      value: kpis.aov !== null ? formatInr(kpis.aov) : unavailable,
      isUnavailable: kpis.aov === null,
      comp: comparisons.aov,
      hint: kpis.aov === null ? t('sa_kpi_aov_missing_hint') : t('sa_kpi_aov_hint'),
      icon: ShoppingBag,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'pending-payments',
      label: t('sa_kpi_pending_pay'),
      value: kpis.pendingPayments !== null ? formatInr(kpis.pendingPayments) : unavailable,
      isUnavailable: kpis.pendingPayments === null,
      comp: null,
      compText: t('sa_kpi_delivered_not_paid'),
      hint: t('sa_kpi_pending_hint'),
      icon: Clock,
      toneClass: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'units-sold',
      label: t('sa_kpi_units'),
      value: String(kpis.unitsSold),
      isUnavailable: false,
      comp: comparisons.unitsSold,
      hint: t('sa_kpi_units_hint'),
      icon: Package,
      toneClass: 'bg-surface border-outline-variant',
    },
  ]

  return (
    <section aria-label={t('sa_kpi_section_aria')} className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <article
            key={card.id}
            data-sa-kpi={card.id}
            title={card.hint}
            className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-2 ${card.toneClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">
                {card.label}
              </span>
              <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </div>

            <p
              data-sa-kpi-val={card.id}
              className={`font-headline font-bold tabular-nums leading-tight ${
                card.isUnavailable ? 'text-xl text-tertiary' : 'text-3xl text-on-surface'
              }`}
            >
              {card.value}
            </p>

            <div className="space-y-0.5 pt-1 border-t border-outline-variant/60">
              {card.comp ? (
                <ComparisonBadge comparison={card.comp} />
              ) : (
                <p className="text-[11px] font-medium text-on-surface-variant">{card.compText}</p>
              )}
              <p className="text-[11px] text-on-surface-variant leading-snug">{card.hint}</p>
            </div>
          </article>
        )
      })}
    </section>
  )
}
