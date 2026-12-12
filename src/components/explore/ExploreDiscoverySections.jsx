import { ArrowRight, BadgeCheck, ClipboardCheck, MapPin, Store, Users } from 'lucide-react'
import { EXPLORE_DISTRICTS, EXPLORE_MAKERS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * District discovery, Meet the Makers, and Trust Banner sections from Stitch Explore Products.
 */
export function ExploreDiscoverySections({ onSelectDistrict }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <>
      {/* Local Discovery ("Discover Products from Your District") */}
      <section id="districts" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="flex flex-col gap-gutter-xs mb-gutter-lg lg:mb-gutter-xl">
          <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
            {t('explore_districts_eyebrow')}
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            {t('explore_districts_heading')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          {EXPLORE_DISTRICTS.map((district) => (
            <article
              key={district.slug}
              className="bg-surface-container border border-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-sm"
            >
              <div className="flex flex-col gap-gutter-xs">
                <MapPin className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <h3 className="font-headline text-title-lg text-on-surface">
                  {isOr ? district.nameOr : district.name}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {isOr ? district.descriptionOr : district.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectDistrict(district.slug)}
                className="inline-flex items-center gap-gutter-xs self-start font-label text-label-lg text-primary hover:underline"
              >
                <span>{t('explore_district_cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Women-Led Brands ("Meet the Makers") */}
      <section
        id="makers"
        className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
      >
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('explore_makers_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('explore_makers_heading')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {EXPLORE_MAKERS.map((maker) => (
              <article
                key={maker.id}
                className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="w-full h-52 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                    <SmartImage
                      src={maker.image}
                      fallbackSrc={maker.fallbackImage}
                      alt={maker.name}
                      loading="eager"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-lg text-on-surface">
                      {isOr ? maker.nameOr : maker.name}
                    </h3>
                    <span className="font-label text-label-sm text-secondary">
                      {isOr ? maker.metaOr : maker.meta}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {isOr ? maker.specialtiesOr : maker.specialties}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDistrict(maker.districtSlug)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded border border-primary text-primary hover:bg-surface-container font-label text-label-lg transition-colors duration-state-change"
                >
                  <span>{t('explore_view_store')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section id="trust" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="bg-primary text-on-primary rounded-xl p-gutter-lg lg:p-gutter-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <div className="flex items-start gap-gutter-md">
            <Store className="w-7 h-7 text-mustard shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-primary">{t('trust_direct_title')}</span>
              <span className="font-body text-body-md text-on-primary/90">{t('trust_direct_desc')}</span>
            </div>
          </div>

          <div className="flex items-start gap-gutter-md">
            <Users className="w-7 h-7 text-mustard shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-primary">{t('trust_women_title')}</span>
              <span className="font-body text-body-md text-on-primary/90">{t('trust_women_desc')}</span>
            </div>
          </div>

          <div className="flex items-start gap-gutter-md">
            <BadgeCheck className="w-7 h-7 text-mustard shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-primary">{t('trust_authentic_title')}</span>
              <span className="font-body text-body-md text-on-primary/90">{t('trust_authentic_desc')}</span>
            </div>
          </div>

          <div className="flex items-start gap-gutter-md">
            <ClipboardCheck className="w-7 h-7 text-mustard shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-primary">{t('trust_transparent_title')}</span>
              <span className="font-body text-body-md text-on-primary/90">{t('trust_transparent_desc')}</span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
