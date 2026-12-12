import { ClipboardCheck, Compass, ShoppingBag, TrendingUp, UploadCloud } from 'lucide-react'
import { ABOUT_WORKFLOW_STEPS } from '../../data/aboutData'
import { useLanguage } from '../../hooks/useLanguage'

const STEP_ICONS = {
  ClipboardCheck,
  UploadCloud,
  Compass,
  ShoppingBag,
  TrendingUp,
}

/**
 * Five-step visual workflow showing how UDYAMINI connects Odisha SHGs and buyers.
 */
export function AboutHowItWorksSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('about_how_eyebrow')}
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('about_how_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {t('about_how_subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
          {ABOUT_WORKFLOW_STEPS.map((item) => {
            const Icon = STEP_ICONS[item.icon] || Compass

            return (
              <article
                key={item.step}
                className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-md flex flex-col justify-between gap-4 hover:border-primary/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-on-primary">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display font-bold text-2xl text-secondary/70 tabular-nums">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-xl text-on-surface leading-snug">
                    {isOr ? item.titleOr : item.title}
                  </h3>

                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {isOr ? item.descriptionOr : item.description}
                  </p>
                </div>

                <div className="h-1 w-12 rounded-full bg-mustard" />
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
