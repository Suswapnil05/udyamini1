import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileWarning,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Displays the authenticated user's database-backed SHG Seller verification state
 * (pending review, correction requested, rejected, suspended, or customer-only).
 */
export function SellerStatusCard({ sellerStatusInfo, onSignOut, compact = false }) {
  const { language, t } = useLanguage()
  const state = sellerStatusInfo?.state || 'none'
  const app = sellerStatusInfo?.application || null
  const shg = sellerStatusInfo?.shg || null

  const configMap = {
    pending: {
      icon: Clock,
      badgeClass: 'bg-tertiary-container text-on-tertiary-container border-mustard/60',
      title: t('auth_seller_pending_title'),
      desc: t('auth_seller_pending_desc'),
      ctaLabel: t('auth_seller_btn_onboarding'),
      ctaTo: '/seller/onboarding',
    },
    correction_requested: {
      icon: FileWarning,
      badgeClass: 'bg-secondary-container text-on-secondary-container border-secondary/40',
      title: t('auth_seller_correction_title'),
      desc: t('auth_seller_correction_desc'),
      ctaLabel: t('auth_seller_btn_resubmit'),
      ctaTo: '/seller/onboarding',
    },
    rejected: {
      icon: XCircle,
      badgeClass: 'bg-secondary-container text-error border-error/40',
      title: t('auth_seller_rejected_title'),
      desc: t('auth_seller_rejected_desc'),
      ctaLabel: t('auth_seller_btn_resubmit'),
      ctaTo: '/seller/onboarding',
    },
    suspended: {
      icon: AlertTriangle,
      badgeClass: 'bg-secondary-container text-error border-error/40',
      title: t('auth_seller_suspended_title'),
      desc: t('auth_seller_suspended_desc'),
      ctaLabel: t('auth_btn_explore'),
      ctaTo: '/explore',
    },
    none: {
      icon: ShieldAlert,
      badgeClass: 'bg-primary-container text-on-primary-container border-primary/30',
      title: t('auth_seller_none_title'),
      desc: t('auth_seller_none_desc'),
      ctaLabel: t('auth_seller_btn_onboarding'),
      ctaTo: '/seller/onboarding',
    },
  }

  const cfg = configMap[state] || configMap.none
  const StatusIcon = cfg.icon

  const formattedDate = app?.submitted_at
    ? new Date(app.submitted_at).toLocaleDateString(language === 'or' ? 'or-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''

  return (
    <div
      data-seller-status-card={state}
      className={`rounded-2xl border border-outline-variant bg-surface ${
        compact ? 'p-5 space-y-4' : 'p-6 sm:p-8 space-y-5 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${cfg.badgeClass}`}
        >
          <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('auth_seller_status_badge')}</span>
        </span>
        {state === 'pending' ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{app?.status?.replace('_', ' ') || 'pending review'}</span>
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        <h2 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">{cfg.title}</h2>
        <p className="text-sm text-on-surface-variant leading-relaxed">{cfg.desc}</p>
      </div>

      {app || shg ? (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-4 text-sm">
          {app?.application_code || shg?.shg_code ? (
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">
                {t('auth_seller_app_id_lbl')}
              </dt>
              <dd className="font-semibold text-primary tabular-nums">
                {app?.application_code || shg?.shg_code}
              </dd>
            </div>
          ) : null}
          {app?.shg_name || shg?.name_en ? (
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">
                {t('auth_seller_shg_lbl')}
              </dt>
              <dd className="font-semibold text-on-surface">{app?.shg_name || shg?.name_en}</dd>
            </div>
          ) : null}
          {app?.district || shg?.district ? (
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">
                {t('auth_seller_district_lbl')}
              </dt>
              <dd className="text-on-surface">{app?.district || shg?.district}</dd>
            </div>
          ) : null}
          {formattedDate ? (
            <div>
              <dt className="text-xs font-semibold text-on-surface-variant">
                {t('auth_seller_submitted_lbl')}
              </dt>
              <dd className="text-on-surface tabular-nums">{formattedDate}</dd>
            </div>
          ) : null}
          {app?.decision_reason ? (
            <div className="sm:col-span-2 pt-2 border-t border-outline-variant">
              <dt className="text-xs font-semibold text-error">{t('auth_seller_reason_lbl')}</dt>
              <dd className="text-sm text-on-surface mt-0.5">{app.decision_reason}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          to={cfg.ctaTo}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dim transition-colors"
        >
          <Store className="w-4 h-4" aria-hidden="true" />
          <span>{cfg.ctaLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface text-sm font-semibold hover:bg-surface-container-low transition-colors"
        >
          <span>{t('auth_seller_btn_customer_home')}</span>
        </Link>

        {onSignOut ? (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-outline-variant text-error text-sm font-semibold hover:bg-secondary-container/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t('auth_seller_btn_signout')}</span>
          </button>
        ) : null}
      </div>
    </div>
  )
}
