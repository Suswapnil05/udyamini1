import {
  Activity,
  ArrowRight,
  ClipboardCheck,
  LifeBuoy,
  Package,
  ShoppingBag,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

const HEALTH_STYLE = {
  good: 'bg-primary-container/45 border-primary/30 text-primary',
  warn: 'bg-tertiary-container/45 border-mustard/60 text-on-tertiary-container',
  danger: 'bg-secondary-container/50 border-error/40 text-error',
  muted: 'bg-surface-container-low border-outline-variant text-on-surface-variant',
}

/**
 * Step 7 (4 Recent Platform Activity feeds linking to future admin modules) &
 * Step 8 (6 Platform Health operational indicators strictly showing Unavailable when missing).
 */
export function AdminActivityAndHealth({
  recentActivity,
  healthIndicators,
  isIllustrativeDemo,
}) {
  const { t } = useLanguage()

  const feedConfigs = [
    {
      id: 'applications',
      title: t('adm_act_recent_apps'),
      link: '/admin/applications',
      icon: ClipboardCheck,
      items: recentActivity.applications,
      renderRow: (item) => (
        <li key={item.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-outline-variant/60 last:border-none">
          <div className="min-w-0">
            <p className="font-medium text-on-surface truncate">{item.shgName}</p>
            <p className="text-[11px] text-on-surface-variant">{item.district} • {item.id}</p>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-surface-container text-[10px] font-semibold text-on-surface">
            {t(`adm_app_${item.status}`)}
          </span>
        </li>
      ),
    },
    {
      id: 'orders',
      title: t('adm_act_recent_orders'),
      link: '/admin/orders',
      icon: ShoppingBag,
      items: recentActivity.orders,
      renderRow: (item) => (
        <li key={item.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-outline-variant/60 last:border-none">
          <div className="min-w-0">
            <p className="font-medium text-on-surface truncate">{item.id} • {item.customer}</p>
            <p className="text-[11px] text-on-surface-variant truncate">{item.shgName}</p>
          </div>
          <div className="text-right shrink-0 tabular-nums">
            <p className="font-semibold text-primary">{formatInr(item.amount)}</p>
            <p className="text-[10px] text-on-surface-variant">{t(`adm_ord_${item.status}`)}</p>
          </div>
        </li>
      ),
    },
    {
      id: 'products',
      title: t('adm_act_recent_products'),
      link: '/admin/products',
      icon: Package,
      items: recentActivity.products,
      renderRow: (item) => (
        <li key={item.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-outline-variant/60 last:border-none">
          <div className="min-w-0">
            <p className="font-medium text-on-surface truncate">{item.nameEn}</p>
            <p className="text-[11px] text-on-surface-variant truncate">{item.shgName}</p>
          </div>
          <span className="shrink-0 font-semibold tabular-nums text-on-surface">
            {formatInr(item.price)}
          </span>
        </li>
      ),
    },
    {
      id: 'tickets',
      title: t('adm_act_recent_tickets'),
      link: '/admin/support',
      icon: LifeBuoy,
      items: recentActivity.tickets,
      renderRow: (item) => (
        <li key={item.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-outline-variant/60 last:border-none">
          <div className="min-w-0">
            <p className="font-medium text-on-surface truncate">{item.subject}</p>
            <p className="text-[11px] text-on-surface-variant truncate">{item.shgName} • {item.id}</p>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-semibold uppercase">
            {item.priority}
          </span>
        </li>
      ),
    },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* STEP 7 — RECENT PLATFORM ACTIVITY */}
      <section
        data-adm-recent-activity
        className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
      >
        {feedConfigs.map((feed) => {
          const Icon = feed.icon
          return (
            <article
              key={feed.id}
              data-adm-activity-card={feed.id}
              className="bg-surface border border-outline-variant rounded-2xl p-gutter-md flex flex-col justify-between gap-3 shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                  <h3 className="font-headline font-semibold text-base text-on-surface flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{feed.title}</span>
                  </h3>
                  {isIllustrativeDemo ? (
                    <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                      {t('adm_demo_short')}
                    </span>
                  ) : null}
                </div>

                {feed.items.length === 0 ? (
                  <p className="text-xs text-on-surface-variant py-4 text-center">
                    {t('adm_act_empty')}
                  </p>
                ) : (
                  <ul>{feed.items.map(feed.renderRow)}</ul>
                )}
              </div>

              <Link
                to={feed.link}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline pt-1"
              >
                <span>{t('adm_view_module')}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </article>
          )
        })}
      </section>

      {/* STEP 8 — PLATFORM HEALTH */}
      <section
        data-adm-platform-health
        className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="pb-2 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adm_health_title')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adm_health_sub')}</p>
        </div>

        <ul className="space-y-2">
          {healthIndicators.map((ind) => {
            const valText = ind.value !== null ? ind.value.toLocaleString('en-IN') : t('sa_unavailable')
            return (
              <li
                key={ind.id}
                data-adm-health-item={ind.id}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                  HEALTH_STYLE[ind.tone] || HEALTH_STYLE.muted
                }`}
              >
                <span className="font-medium text-on-surface">{t(`adm_h_${ind.id}`)}</span>
                {ind.to ? (
                  <Link
                    to={ind.to}
                    className="font-headline font-bold text-sm tabular-nums hover:underline shrink-0"
                  >
                    {valText}
                  </Link>
                ) : (
                  <span className="font-semibold text-tertiary shrink-0">{valText}</span>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
