import { ArrowRight } from 'lucide-react'
import { EXPLORE_COLLECTIONS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * 5 balanced horizontal curated collection banners matching Stitch Explore Products.
 */
export function ExploreCollectionsSection({ onSelectCategory, onSelectCollection }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const heroCollection = EXPLORE_COLLECTIONS.find((item) => item.featured)
  const secondaryCollections = EXPLORE_COLLECTIONS.filter((item) => !item.featured)

  return (
    <section
      id="featured-collections"
      className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section"
    >
      <div className="flex flex-col gap-gutter-xs mb-gutter-lg lg:mb-gutter-xl">
        <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
          {t('explore_collections_eyebrow')}
        </span>
        <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
          {t('explore_collections_heading')}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {heroCollection && (
          <article
            className={`lg:col-span-2 ${heroCollection.toneClass} border border-outline-variant rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch`}
          >
            <div className="md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[260px]">
              <SmartImage
                src={heroCollection.image}
                fallbackSrc="/images/pattachitra-art.jpg"
                alt={heroCollection.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase tracking-wider">
                  {isOr ? heroCollection.eyebrowOr : heroCollection.eyebrow}
                </span>
                <h3 className="font-headline text-headline-md">
                  {isOr ? heroCollection.titleOr : heroCollection.title}
                </h3>
                <p className="font-body text-body-md max-w-prose">
                  {isOr ? heroCollection.descriptionOr : heroCollection.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSelectCollection
                    ? onSelectCollection(heroCollection)
                    : onSelectCategory(heroCollection.category)
                }
                className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-sm min-h-[40px] rounded bg-primary text-on-primary hover:opacity-90 font-label text-label-lg transition-opacity duration-state-change"
              >
                <span>{isOr ? heroCollection.ctaOr : heroCollection.cta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        )}

        {secondaryCollections.map((collection) => (
          <article
            key={collection.id}
            className={`${collection.toneClass} border border-outline-variant rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch`}
          >
            <div className="sm:col-span-5 aspect-[16/10] sm:aspect-auto sm:min-h-[190px]">
              <SmartImage
                src={collection.image}
                fallbackSrc="/images/traditional-pitha-platter.jpg"
                alt={collection.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 p-gutter-md lg:p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg">
                  {isOr ? collection.titleOr : collection.title}
                </h3>
                <p className="font-body text-body-md">
                  {isOr ? collection.descriptionOr : collection.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSelectCollection
                    ? onSelectCollection(collection)
                    : onSelectCategory(collection.category)
                }
                className="inline-flex items-center gap-gutter-xs self-start font-label text-label-lg hover:underline"
              >
                <span>{isOr ? collection.ctaOr : collection.cta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
