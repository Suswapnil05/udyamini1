import { HeartHandshake, Landmark, Leaf, Scale, Sparkles, Users } from 'lucide-react'
import { ABOUT_CORE_VALUES } from '../../data/aboutData'
import { useLanguage } from '../../hooks/useLanguage'

const VALUE_ICONS = {
  HeartHandshake,
  Sparkles,
  Landmark,
  Scale,
  Users,
  Leaf,
}

const VALUE_TONE_CLASSES = {
  primary: 'bg-primary-container text-primary border-primary/20',
  secondary: 'bg-secondary-container text-secondary border-secondary/20',
  tertiary: 'bg-tertiary-container text-on-tertiary-container border-mustard/40',
}

/**
 * Six Core Values cards in a balanced 3x2 desktop grid.
 */
export function AboutValuesSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface-container-low/70 border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('about_values_eyebrow')}
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('about_values_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {t('about_values_subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {ABOUT_CORE_VALUES.map((item) => {
            const Icon = VALUE_ICONS[item.icon] || Sparkles
            const iconBoxClass = VALUE_TONE_CLASSES[item.tone] || VALUE_TONE_CLASSES.primary

            return (
              <article
                key={item.id}
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 hover:border-primary/60 hover:shadow-tactile transition-all"
              >
                <div
                  className={`w-11 h-11 rounded-xl border inline-flex items-center justify-center ${iconBoxClass}`}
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
