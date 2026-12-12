import { IMPACT_STATS } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Forest-green Community Impact showcase banner with Mustard tabular statistics.
 */
export function ImpactSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="impact"
      className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section"
    >
      <div className="bg-primary text-on-primary rounded-xl p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-prose">
          <span className="font-label text-label-sm text-mustard uppercase tracking-wider">
            {t('impact_eyebrow')}
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary">
            {t('impact_title')}
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
          {IMPACT_STATS.map((stat) => (
            <div
              key={stat.id}
              className="flex flex-col gap-gutter-xs border-t border-outline-variant/60 pt-gutter-md"
            >
              <span className="font-display text-headline-lg-mobile lg:text-display-lg text-mustard tabular-nums">
                {stat.value}
              </span>
              <span className="font-title text-label-sm lg:text-title-md text-on-primary">
                {isOr ? stat.labelOr : stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
