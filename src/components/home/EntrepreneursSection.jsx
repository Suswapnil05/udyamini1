import { ArrowRight } from 'lucide-react'
import { WOMEN_ENTREPRENEURS } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * "Meet Our Women Entrepreneurs" SHG stories showcase matching Stitch desktop & mobile layout.
 */
export function EntrepreneursSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="entrepreneurs"
      className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('entrepreneurs_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('entrepreneurs_title')}
            </h2>
          </div>

          <Button to="/stories" variant="secondary" className="shrink-0 self-start md:self-auto">
            <span>{t('cta_shgs')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {WOMEN_ENTREPRENEURS.map((maker) => (
            <article
              key={maker.id}
              className="bg-surface border border-outline-variant rounded-xl p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md">
                <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full overflow-hidden border border-outline-variant bg-surface-container shrink-0">
                  <SmartImage
                    src={maker.image}
                    fallbackSrc={maker.fallbackImage}
                    alt={`${maker.name}, ${maker.shg}`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex flex-col">
                  <h3 className="font-headline text-title-md lg:text-title-lg text-on-surface">
                    {isOr ? maker.nameOr : maker.name}
                  </h3>
                  <span className="font-label text-label-sm text-secondary">
                    {isOr ? maker.shgOr : maker.shg}
                  </span>
                </div>
              </div>

              <p className="font-body text-body-md text-on-surface-variant">
                {isOr ? maker.quoteOr : maker.quote}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
