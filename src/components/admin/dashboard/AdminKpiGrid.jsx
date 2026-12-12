import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ClipboardClock,
  IndianRupee,
  Landmark,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

function AdminCompPill({ comparison, demo }) {
  const { t } = useLanguage()
  if (!comparison || comparison.status === 'no_window') {
    return (
      <span className="text-[11px] text-on-surface-variant">{t('adm_comp_period_full')}</span>
    )
  }
  if (comparison.status !== 'ok' || comparison.deltaPercent === null) {
    return (
      <span className="text-[11px] text-on-surface-variant">{t('adm_comp_no_baseline')}</span>
    )
  }
  const isUp = comparison.direction === 'up'
  const isDown = comparison.direction === 'down'
  return (
    <span
      data-adm-comp-badge
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
        isUp ? 'text-primary' : isDown ? 'text-error' : 'text-on-surface-variant'
      }`}
    >
      {isUp ? <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" /> : null}
      {isDown ? <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" /> : null}
      <span>
        {comparison.deltaPercent > 0 ? `+${comparison.deltaPercent}%` : `${comparison.deltaPercent}%`}{' '}
        {t('sa_comp_vs_prev')}
        {demo ? ` (${t('adm_demo_short')})` : ''}
      </span>
    </span>
  )
}

/**
 * Step 4 — Eight Super Admin KPI cards strictly separating Marketplace Sales from
 * Actual Platform Revenue and rendering "Unavailable" when backend metrics are absent.
 */
export function AdminKpiGrid({ kpis, comparisons, isIllustrativeDemo }) {
  const { t } = useLanguage()
  const unavail = t('sa_unavailable')

  const cards = [
    {
      id: 'total-shgs',
      label: t('adm_kpi_total_shgs'),
      value: kpis.totalShgs !== null ? kpis.totalShgs.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.totalShgs === null,
      hint: t('adm_kpi_total_shgs_hint'),
      comp: null,
      footerTag: t('adm_kpi_registry_tag'),
      icon: Building2,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'approved-shgs',
      label: t('adm_kpi_approved_shgs'),
      value: kpis.approvedShgs !== null ? kpis.approvedShgs.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.approvedShgs === null,
      hint: t('adm_kpi_approved_shgs_hint'),
      comp: null,
      footerTag: t('adm_kpi_verified_tag'),
      icon: BadgeCheck,
      tone:
        kpis.approvedShgs === null
          ? 'bg-surface-container-low border-outline-variant'
          : 'bg-primary-container/35 border-primary/25',
    },
    {
      id: 'pending-applications',
      label: t('adm_kpi_pending_apps'),
      value:
        kpis.pendingApplications !== null ? kpis.pendingApplications.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.pendingApplications === null,
      hint: t('adm_kpi_pending_apps_hint'),
      comp: null,
      footerTag: t('adm_kpi_review_tag'),
      icon: ClipboardClock,
      tone:
        kpis.pendingApplications === null
          ? 'bg-surface-container-low border-outline-variant'
          : 'bg-tertiary-container/45 border-mustard/60',
    },
    {
      id: 'total-customers',
      label: t('adm_kpi_customers'),
      value: kpis.totalCustomers !== null ? kpis.totalCustomers.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.totalCustomers === null,
      hint: t('adm_kpi_customers_hint'),
      comp: null,
      footerTag: t('adm_kpi_buyers_tag'),
      icon: Users,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'total-products',
      label: t('adm_kpi_products'),
      value: kpis.totalProducts !== null ? kpis.totalProducts.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.totalProducts === null,
      hint: t('adm_kpi_products_hint'),
      comp: null,
      footerTag: t('adm_kpi_catalog_tag'),
      icon: Package,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'total-orders',
      label: t('adm_kpi_orders'),
      value: kpis.totalOrders !== null ? kpis.totalOrders.toLocaleString('en-IN') : unavail,
      isUnavailable: kpis.totalOrders === null,
      hint: t('adm_kpi_orders_hint'),
      comp: null,
      footerTag: t('adm_kpi_all_states_tag'),
      icon: ShoppingBag,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'marketplace-sales',
      label: t('adm_kpi_mkt_sales'),
      value: kpis.marketplaceSales !== null ? formatInr(kpis.marketplaceSales) : unavail,
      isUnavailable: kpis.marketplaceSales === null,
      hint: t('adm_kpi_mkt_sales_hint'),
      comp: comparisons.marketplaceSales,
      icon: IndianRupee,
      tone: 'bg-surface border-outline-variant',
    },
    {
      id: 'platform-revenue',
      label: t('adm_kpi_platform_rev'),
      value: kpis.actualPlatformRevenue !== null ? formatInr(kpis.actualPlatformRevenue) : unavail,
      isUnavailable: kpis.actualPlatformRevenue === null,
      hint: t('adm_kpi_platform_rev_hint'),
      comp: comparisons.actualPlatformRevenue,
      icon: Landmark,
      tone:
        kpis.actualPlatformRevenue === null
          ? 'bg-surface-container-low border-outline-variant'
          : 'bg-primary-container/45 border-primary/35',
    },
  ]

  return (
    <section
      aria-label={t('adm_kpi_section_aria')}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"
    >
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <article
            key={card.id}
            data-adm-kpi={card.id}
            title={card.hint}
            className={`border rounded-2xl p-gutter-md flex flex-col justify-between gap-2 shadow-sm ${card.tone}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">{card.label}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {isIllustrativeDemo && !card.isUnavailable ? (
                  <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase tracking-wider border border-mustard/60">
                    {t('adm_demo_short')}
                  </span>
                ) : null}
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
            </div>

            <p
              data-adm-kpi-val={card.id}
              className={`font-headline font-bold tabular-nums leading-tight ${
                card.isUnavailable ? 'text-xl text-tertiary' : 'text-3xl text-on-surface'
              }`}
            >
              {card.value}
            </p>

            <div className="space-y-0.5 pt-1.5 border-t border-outline-variant/60">
              {card.comp ? (
                <AdminCompPill comparison={card.comp} demo={isIllustrativeDemo} />
              ) : (
                <p className="text-[11px] font-medium text-on-surface-variant">{card.footerTag}</p>
              )}
              <p className="text-[11px] text-on-surface-variant leading-snug">{card.hint}</p>
            </div>
          </article>
        )
      })}
    </section>
  )
}
