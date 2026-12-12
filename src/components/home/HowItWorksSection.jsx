import { ChefHat, Compass, ShoppingBag, Truck } from 'lucide-react'
import { HOW_IT_WORKS_STEPS } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'

const STEP_ICONS = {
  Compass,
  ShoppingBag,
  ChefHat,
  Truck,
}

const STEP_TONES = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
}

/**
 * 4-step "How UDYAMINI Works" transparent order & SHG fulfillment band.
 */
export function HowItWorksSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="how-it-works"
      className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
            {t('how_eyebrow')}
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            {t('how_title')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
          {HOW_IT_WORKS_STEPS.map((step) => {
            const IconComponent = STEP_ICONS[step.icon] || Compass
            const toneClass = STEP_TONES[step.tone] || STEP_TONES.primary

            return (
              <div
                key={step.id}
                className="bg-surface border border-outline-variant rounded-lg p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <span
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-full ${toneClass}`}
                >
                  <IconComponent className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-headline text-title-md lg:text-title-lg text-on-surface">
                  {step.stepNumber}. {isOr ? step.titleOr : step.title}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {isOr ? step.descriptionOr : step.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
