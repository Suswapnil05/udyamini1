import { Link } from 'react-router-dom'
import { BadgeCheck, ChevronRight, MapPin, Users } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { SearchBar } from '../ui/FormField'
import { SmartImage } from '../ui/SmartImage'

/**
 * Stitch Explore Products editorial hero with breadcrumb navigation, trust pills,
 * search bar, and SHG workshop photography.
 */
export function ExploreHeroSection({ searchQuery, onSearchChange, onSearchSubmit }) {
  const { t } = useLanguage()

  return (
    <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-14">
      <nav aria-label="Breadcrumb" className="mb-gutter-md flex items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant">
        <Link to="/" className="hover:text-primary transition-colors">
          {t('nav_home')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-outline" aria-hidden="true" />
        <span className="text-primary" aria-current="page">
          {t('nav_shop')}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-primary font-label text-label-sm">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('explore_pill_odisha')}</span>
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-primary font-label text-label-sm">
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('explore_pill_women')}</span>
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container text-primary font-label text-label-sm">
              <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('explore_pill_authentic')}</span>
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            {t('explore_hero_title')}
          </h1>

          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-2xl text-pretty">
            {t('explore_hero_subtitle')}
          </p>

          <SearchBar
            value={searchQuery}
            onChange={onSearchChange}
            onSubmit={onSearchSubmit}
            placeholder={t('explore_search_placeholder')}
            ariaLabel={t('explore_search_aria')}
            className="w-full max-w-2xl px-gutter-md py-gutter-xs"
          />
        </div>

        <div className="lg:col-span-5">
          <figure className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-sm shadow-[var(--shadow-tactile)]">
            <div className="w-full aspect-[16/10] lg:aspect-[16/11] overflow-hidden rounded-lg bg-surface">
              <SmartImage
                src="/images/hero-women-entrepreneurs.jpg"
                fallbackSrc="/images/traditional-pitha-platter.jpg"
                alt="Women entrepreneurs in Odisha displaying homemade pithas, pickles, and woven crafts"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-xs">
              <span className="font-body text-body-md text-on-surface">
                {t('explore_hero_caption')}
              </span>
              <span className="font-label text-label-sm text-secondary">
                {t('explore_hero_caption_tag')}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
