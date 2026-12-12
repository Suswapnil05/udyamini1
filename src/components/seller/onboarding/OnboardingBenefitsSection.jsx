import { ClipboardCheck, Landmark, Store, TrendingUp, Users, Wallet } from 'lucide-react'
import { ONBOARDING_BENEFITS } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'

const BENEFIT_ICONS = {
  Store,
  Users,
  ClipboardCheck,
  TrendingUp,
  Landmark,
  Wallet,
}

const BENEFIT_TONE_CLASSES = {
  primary: 'bg-primary-container text-primary border-primary/20',
  secondary: 'bg-secondary-container text-secondary border-secondary/20',
  tertiary: 'bg-tertiary-container text-on-tertiary-container border-mustard/40',
}

/**
 * Six SHG Seller Benefit highlights matching the onboarding reference grid.
 */
export function OnboardingBenefitsSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section id="onboarding-benefits" className="bg-surface border-t border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('onb_benefits_eyebrow')}
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('onb_benefits_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {t('onb_benefits_subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {ONBOARDING_BENEFITS.map((item) => {
            const Icon = BENEFIT_ICONS[item.icon] || Store
            const toneClass = BENEFIT_TONE_CLASSES[item.tone] || BENEFIT_TONE_CLASSES.primary

            return (
              <article
                key={item.id}
                className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg space-y-3 hover:border-primary/60 transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-xl border inline-flex items-center justify-center ${toneClass}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-2xl text-on-surface">
                  {isOr ? item.titleOr : item.title}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {isOr ? item.descriptionOr : item.description}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
