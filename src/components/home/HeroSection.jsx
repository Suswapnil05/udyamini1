import { BadgeCheck, Leaf, Award, Users } from 'lucide-react'
import { HERO_MEDIA } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SearchBar } from '../ui/FormField'
import { SmartImage } from '../ui/SmartImage'

/**
 * Stitch Marketplace Home Hero section with balanced 12-column desktop proportions,
 * bilingual messaging, mobile search bar, and resilient Stitch/local imagery.
 */
export function HeroSection({ searchQuery, onSearchChange, onSearchSubmit }) {
  const { language, t } = useLanguage()

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-xl lg:py-14">
      {/* Mobile Search Bar (shown below lg, matching Stitch mobile reference) */}
      <div className="lg:hidden mb-gutter-md">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          onSubmit={onSearchSubmit}
          placeholder={t('nav_search_placeholder')}
          ariaLabel={t('nav_search_aria')}
          className="w-full"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-md lg:gap-gutter-lg">
          <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container">
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-sm">{t('hero_badge')}</span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            {t('hero_title')}
          </h1>

          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-xl text-pretty">
            {t('hero_subtitle')}
          </p>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-gutter-sm sm:gap-gutter-md">
            <Button to="/explore" variant="primary" size="md" className="w-full sm:w-auto px-gutter-sm sm:px-gutter-lg">
              <span>{t('cta_explore')}</span>
            </Button>
            <Button to="/seller/onboarding" variant="secondary" size="md" className="w-full sm:w-auto px-gutter-sm sm:px-gutter-lg">
              <span>{t('cta_seller')}</span>
            </Button>
          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap items-center gap-gutter-md lg:gap-gutter-lg pt-gutter-sm border-t border-outline-variant">
            <div className="flex items-center gap-gutter-xs">
              <Users className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm lg:text-label-lg text-on-surface">
                {t('trust_women')}
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <Leaf className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm lg:text-label-lg text-on-surface">
                {t('trust_local')}
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <Award className="w-4 h-4 text-tertiary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm lg:text-label-lg text-on-surface">
                {t('trust_odisha')}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <figure className="flex flex-col gap-gutter-xs lg:gap-gutter-sm bg-surface-container-low border border-outline-variant rounded-xl p-gutter-sm lg:p-gutter-md shadow-[var(--shadow-tactile)]">
            <div className="w-full aspect-[16/10] lg:aspect-[16/11] overflow-hidden rounded-lg bg-surface">
              <SmartImage
                src={HERO_MEDIA.image}
                fallbackSrc={HERO_MEDIA.fallbackImage}
                alt={HERO_MEDIA.alt}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-xs pt-gutter-xs">
              <span className="font-body text-label-sm lg:text-body-md text-on-surface">
                {language === 'or' ? HERO_MEDIA.captionOr : HERO_MEDIA.caption}
              </span>
              <span className="font-label text-label-sm text-secondary">
                {language === 'or' ? HERO_MEDIA.locationOr : HERO_MEDIA.location}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
