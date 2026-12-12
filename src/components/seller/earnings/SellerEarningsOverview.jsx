import {
  CheckCircle2,
  Clock,
  HelpCircle,
  IndianRupee,
  PackageCheck,
  Wallet,
} from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

/**
 * Five summary cards + financial transparency breakdown explaining Gross Sales,
 * Commission, Deductions, Net Earnings, Received Payments, and Pending Payments.
 */
export function SellerEarningsOverview({ summary, commissionConfig }) {
  const { t } = useLanguage()

  const netValueDisplay =
    summary.netSellerEarnings !== null
      ? formatInr(summary.netSellerEarnings)
      : t('se_not_configured')

  const cards = [
    {
      id: 'gross-revenue',
      label: t('se_kpi_gross_revenue'),
      value: formatInr(summary.grossSalesRevenue),
      sub: t('se_kpi_gross_sub'),
      icon: IndianRupee,
      toneClass: 'bg-surface border-outline-variant',
    },
    {
      id: 'net-earnings',
      label: t('se_kpi_net_earnings'),
      value: netValueDisplay,
      sub: summary.hasCommissionConfigured
        ? `${commissionConfig.ratePercent}% ${t('se_kpi_net_configured_sub')}`
        : t('se_kpi_net_unconfigured_sub'),
      icon: Wallet,
      toneClass: 'bg-surface-container border-primary/25',
    },
    {
      id: 'pending-payments',
      label: t('se_kpi_pending_payments'),
      value: formatInr(summary.pendingPayments),
      sub: t('se_kpi_pending_sub'),
      icon: Clock,
      toneClass: 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'completed-payments',
      label: t('se_kpi_completed_payments'),
      value: formatInr(summary.completedPayments),
      sub: t('se_kpi_completed_sub'),
      icon: CheckCircle2,
      toneClass: 'bg-primary-container/45 border-primary/30',
    },
    {
      id: 'eligible-orders',
      label: t('se_kpi_eligible_orders'),
      value: String(summary.eligibleOrderCount),
      sub: t('se_kpi_eligible_sub'),
      icon: PackageCheck,
      toneClass: 'bg-surface border-outline-variant',
    },
  ]

  return (
    <section aria-label={t('se_overview_title')} className="space-y-gutter-md">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
        {cards.map((card) => {
          const Icon = card.icon
          const isUnconfiguredText = card.value === t('se_not_configured')
          return (
            <div
              key={card.id}
              data-se-kpi={card.id}
              className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-2 ${card.toneClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                className={`font-headline font-bold tabular-nums leading-tight ${
                  isUnconfiguredText
                    ? 'text-lg text-tertiary'
                    : 'text-2xl sm:text-3xl text-on-surface'
                }`}
              >
                {card.value}
              </p>
              <span className="text-[11px] text-on-surface-variant leading-snug">{card.sub}</span>
            </div>
          )
        })}
      </div>

      {/* Breakdown & Financial Transparency Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        <div
          data-se-breakdown
          className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3"
        >
          <h2 className="font-headline font-semibold text-xl text-on-surface border-b border-outline-variant pb-2">
            {t('se_breakdown_title')}
          </h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-on-surface-variant">{t('se_bd_gross')}</dt>
              <dd className="font-semibold tabular-nums text-on-surface">
                {formatInr(summary.grossSalesRevenue)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-on-surface-variant">{t('se_bd_commission')}</dt>
              <dd
                data-se-commission-display
                className={`font-semibold tabular-nums ${
                  summary.totalCommission === null ? 'text-tertiary' : 'text-on-surface'
                }`}
              >
                {summary.totalCommission !== null
                  ? `− ${formatInr(summary.totalCommission)}`
                  : t('se_not_configured')}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-on-surface-variant">{t('se_bd_other_deductions')}</dt>
              <dd className="font-semibold tabular-nums text-on-surface">
                {summary.totalOtherDeductions > 0
                  ? `− ${formatInr(summary.totalOtherDeductions)}`
                  : '₹0'}
              </dd>
            </div>
            <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
              <dt className="font-title font-semibold text-primary">{t('se_bd_net')}</dt>
              <dd
                data-se-net-display
                className={`font-headline font-bold text-lg tabular-nums ${
                  summary.netSellerEarnings === null ? 'text-tertiary' : 'text-primary'
                }`}
              >
                {summary.netSellerEarnings !== null
                  ? formatInr(summary.netSellerEarnings)
                  : t('se_not_configured')}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg space-y-3">
          <div className="flex items-center gap-2 border-b border-outline-variant pb-2">
            <HelpCircle className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline font-semibold text-xl text-on-surface">
              {t('se_guide_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            <p>
              <strong className="text-on-surface">{t('se_guide_gross_lbl')}:</strong>{' '}
              {t('se_guide_gross_desc')}
            </p>
            <p>
              <strong className="text-on-surface">{t('se_guide_comm_lbl')}:</strong>{' '}
              {t('se_guide_comm_desc')}
            </p>
            <p>
              <strong className="text-on-surface">{t('se_guide_ded_lbl')}:</strong>{' '}
              {t('se_guide_ded_desc')}
            </p>
            <p>
              <strong className="text-on-surface">{t('se_guide_net_lbl')}:</strong>{' '}
              {t('se_guide_net_desc')}
            </p>
            <p>
              <strong className="text-on-surface">{t('se_guide_paid_lbl')}:</strong>{' '}
              {t('se_guide_paid_desc')}
            </p>
            <p>
              <strong className="text-on-surface">{t('se_guide_pend_lbl')}:</strong>{' '}
              {t('se_guide_pend_desc')}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
