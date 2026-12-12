import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HOME_CATEGORIES } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchMarketplaceCategories } from '../../services/marketplaceService'
import { SmartImage } from '../ui/SmartImage'

/**
 * 8-category Odisha marketplace grid pairing photorealistic category thumbnails
 * with direct Explore filters.
 */
export function CategoriesSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [categories, setCategories] = useState(HOME_CATEGORIES)

  useEffect(() => {
    let active = true
    fetchMarketplaceCategories().then((res) => {
      if (active && res?.categories?.length > 0) {
        setCategories(res.categories)
      }
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <section
      id="categories"
      className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section"
    >
      <div className="flex flex-col gap-gutter-xs mb-gutter-lg lg:mb-gutter-xl">
        <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
          {t('cat_eyebrow')}
        </span>
        <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
          {t('cat_heading')}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm md:gap-gutter-md">
        {categories.map((category) => (
          <Link
            key={category.id}
            to={`/explore?category=${category.id}`}
            className="min-w-0 group bg-surface-container-low border border-outline-variant rounded-lg p-gutter-sm sm:p-gutter-md flex items-center gap-gutter-sm sm:gap-gutter-md hover:border-primary hover:shadow-[var(--shadow-tactile)] transition-all duration-state-change"
          >
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg overflow-hidden border border-outline-variant bg-surface shrink-0">
              <SmartImage
                src={category.image}
                fallbackSrc="/images/traditional-pitha-platter.jpg"
                alt={isOr ? category.titleOr : category.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-state-change"
              />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-title text-label-sm sm:text-title-md text-on-surface group-hover:text-primary truncate transition-colors">
                {isOr ? category.titleOr : category.title}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">
                {isOr ? category.subtitleOr : category.subtitle}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
