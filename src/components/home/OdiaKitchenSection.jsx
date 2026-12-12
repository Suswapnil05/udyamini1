import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ODIA_KITCHEN_SPOTLIGHT } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * Editorial "Our Odia Kitchen — ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର" band matching Stitch desktop & mobile spotlight.
 */
export function OdiaKitchenSection() {
  const { language, t } = useLanguage()
  const { pithaPlatter, cards, sweetsBanner } = ODIA_KITCHEN_SPOTLIGHT
  const isOr = language === 'or'

  return (
    <section
      id="odia-kitchen"
      className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span lang="or" className="text-odia-headline text-primary">
              ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('kitchen_title')}
            </h2>
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-2xl">
              {t('kitchen_subtitle')}
            </p>
          </div>
          <Button to="/odia-kitchen" variant="primary" className="shrink-0 self-start md:self-auto">
            <span>{t('cta_kitchen')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {/* Pitha Spotlight Card */}
          <article className="lg:col-span-6 bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <Link
                to={`/explore?collection=${pithaPlatter.collectionSlug}`}
                className="block aspect-[16/10] w-full overflow-hidden rounded-lg bg-surface-container-low"
              >
                <SmartImage
                  src={pithaPlatter.image}
                  fallbackSrc={pithaPlatter.fallbackImage}
                  alt={pithaPlatter.alt}
                  className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-state-change"
                />
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm">
                  {isOr ? pithaPlatter.badgeOr : pithaPlatter.badge}
                </span>
                <span className="font-label text-label-sm text-secondary">
                  {isOr ? pithaPlatter.dispatchNoteOr : pithaPlatter.dispatchNote}
                </span>
              </div>
              <Link
                to={`/explore?collection=${pithaPlatter.collectionSlug}`}
                className="hover:text-primary transition-colors"
              >
                <h3 className="font-headline text-headline-md text-on-surface">
                  {isOr ? pithaPlatter.titleOr : pithaPlatter.title}
                </h3>
              </Link>
              <p className="font-body text-body-md text-on-surface-variant">
                {isOr ? pithaPlatter.descriptionOr : pithaPlatter.description}
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
              {pithaPlatter.tags.map((tag) => (
                <Link
                  key={tag.label}
                  to={`/explore?collection=${tag.collectionSlug}`}
                  className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface font-label text-label-sm transition-colors duration-state-change"
                >
                  {isOr ? tag.labelOr : tag.label}
                </Link>
              ))}
            </div>
          </article>

          {/* Pickles, Badi & Papad, Sweets */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md lg:gap-gutter-lg">
            {cards.map((card) => (
              <Link
                key={card.id}
                to={`/explore?collection=${card.collectionSlug}&category=${card.categorySlug}`}
                className="group bg-surface border border-outline-variant hover:border-primary rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-surface-container-low">
                    <SmartImage
                      src={card.image}
                      fallbackSrc={card.fallbackImage}
                      alt={card.alt}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-state-change"
                    />
                  </div>
                  <span className="self-start px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                    {isOr ? card.badgeOr : card.badge}
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    {isOr ? card.titleOr : card.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {isOr ? card.descriptionOr : card.description}
                  </p>
                </div>
                <span className="font-label text-label-lg text-primary tabular-nums">
                  {isOr ? card.priceTextOr : card.priceText}
                </span>
              </Link>
            ))}

            <Link
              to={`/explore?collection=${sweetsBanner.collectionSlug}&category=${sweetsBanner.categorySlug}`}
              className="group sm:col-span-2 bg-surface border border-outline-variant hover:border-primary rounded-xl p-gutter-md flex flex-col sm:flex-row items-center gap-gutter-md transition-colors duration-state-change"
            >
              <div className="w-full sm:w-48 aspect-[4/3] sm:aspect-[16/11] overflow-hidden rounded-md bg-surface-container-low shrink-0">
                <SmartImage
                  src={sweetsBanner.image}
                  fallbackSrc={sweetsBanner.fallbackImage}
                  alt={sweetsBanner.alt}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-state-change"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm">
                    {isOr ? sweetsBanner.badgeOr : sweetsBanner.badge}
                  </span>
                  <span className="font-label text-label-sm text-secondary">
                    {isOr ? sweetsBanner.locationOr : sweetsBanner.location}
                  </span>
                </div>
                <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                  {isOr ? sweetsBanner.titleOr : sweetsBanner.title}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {isOr ? sweetsBanner.descriptionOr : sweetsBanner.description}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
