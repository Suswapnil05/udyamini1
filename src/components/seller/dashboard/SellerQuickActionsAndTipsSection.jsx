import {
  ArrowRight,
  Camera,
  Clock,
  Languages,
  PackageCheck,
  PlusCircle,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  UserCog,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SHG_GROWTH_TIPS } from '../../../data/sellerDashboardData'
import { useLanguage } from '../../../hooks/useLanguage'

const TIP_ICONS = {
  Camera,
  Clock,
  Languages,
  ShieldCheck,
  PackageCheck,
  Sparkles,
}

const TIP_TONE_CLASSES = {
  primary: 'bg-primary-container text-primary border-primary/20',
  secondary: 'bg-secondary-container text-secondary border-secondary/20',
  tertiary: 'bg-tertiary-container text-on-tertiary-container border-mustard/40',
}

/**
 * Seller Quick Actions linking to active routes (/seller/products/new, /seller/orders, /seller/earnings, /seller/onboarding).
 */
export function SellerQuickActionsSection() {
  const { t } = useLanguage()

  const liveActions = [
    {
      id: 'add-product',
      to: '/seller/products/new',
      title: t('sd_qa_add_product'),
      desc: t('sd_qa_add_product_desc'),
      icon: PlusCircle,
      toneClass: 'bg-primary-container text-primary',
    },
    {
      id: 'manage-orders',
      to: '/seller/orders',
      title: t('sd_qa_manage_orders'),
      desc: t('sd_qa_manage_orders_desc'),
      icon: ReceiptText,
      toneClass: 'bg-secondary-container text-secondary',
    },
    {
      id: 'view-earnings',
      to: '/seller/earnings',
      title: t('sd_qa_view_earnings'),
      desc: t('sd_qa_view_earnings_desc'),
      icon: Wallet,
      toneClass: 'bg-tertiary-container text-on-tertiary-container',
    },
  ]

  return (
    <section data-seller-quick-actions className="space-y-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-headline font-semibold text-2xl text-on-surface">
          {t('sd_quick_actions_title')}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {liveActions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.id}
              to={action.to}
              data-sd-qa-link={action.id}
              className="bg-surface border border-outline-variant hover:border-primary rounded-2xl p-gutter-md text-left flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${action.toneClass}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
                  {t('sd_qa_active_route')}
                </span>
              </div>
              <div className="space-y-1">
                <h3 className="font-title font-semibold text-base text-primary flex items-center justify-between">
                  <span>{action.title}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">{action.desc}</p>
              </div>
            </Link>
          )
        })}

        <Link
          to="/seller/onboarding"
          className="bg-surface-container border border-primary/30 hover:border-primary rounded-2xl p-gutter-md text-left flex flex-col justify-between gap-3 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-on-primary">
              <UserCog className="w-5 h-5" />
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
              {t('sd_qa_active_route')}
            </span>
          </div>
          <div className="space-y-1">
            <h3 className="font-title font-semibold text-base text-primary flex items-center justify-between">
              <span>{t('sd_qa_edit_profile')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {t('sd_qa_edit_profile_desc')}
            </p>
          </div>
        </Link>
      </div>
    </section>
  )
}

/**
 * Practical Business Growth Tips tailored for Odisha SHG entrepreneurs.
 */
export function SellerGrowthTipsSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      data-seller-growth-tips
      className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md"
    >
      <div className="space-y-1 max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
          {t('sd_tips_eyebrow')}
        </span>
        <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-on-surface">
          {t('sd_tips_title')}
        </h2>
        <p className="text-sm text-on-surface-variant">{t('sd_tips_subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        {SHG_GROWTH_TIPS.map((tip) => {
          const Icon = TIP_ICONS[tip.icon] || Sparkles
          const toneClass = TIP_TONE_CLASSES[tip.tone] || TIP_TONE_CLASSES.primary

          return (
            <article
              key={tip.id}
              className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-2.5"
            >
              <div className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center ${toneClass}`}>
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="font-title font-semibold text-base text-on-surface">
                {isOr ? tip.titleOr : tip.title}
              </h3>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {isOr ? tip.descriptionOr : tip.description}
              </p>
            </article>
          )
        })}
      </div>
    </section>
  )
}
