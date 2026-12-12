import { EXPLORE_CATEGORIES } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * Bilingual 8-category visual browse grid matching Stitch Explore Products category strip.
 */
export function ExploreCategoriesSection({
  activeCategory,
  onSelectCategory,
  categories = EXPLORE_CATEGORIES,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="categories"
      className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('explore_cat_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('explore_cat_heading')}
            </h2>
          </div>

          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="font-label text-label-lg text-primary hover:underline"
            >
              {t('explore_view_all_categories')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-gutter-sm lg:gap-gutter-md items-stretch">
          {categories.map((category) => {
            const isActive = activeCategory === category.id
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(isActive ? 'all' : category.id)}
                aria-pressed={isActive}
                className={`min-w-0 text-left rounded-xl p-gutter-sm flex flex-col gap-gutter-xs border transition-all duration-state-change ${
                  isActive
                    ? 'bg-surface-container border-primary shadow-[var(--shadow-tactile)]'
                    : 'bg-surface border-outline-variant hover:border-primary'
                }`}
              >
                <div className="w-full aspect-[4/3] overflow-hidden rounded-lg bg-surface-container-low">
                  <SmartImage
                    src={category.image}
                    fallbackSrc="/images/traditional-pitha-platter.jpg"
                    alt={isOr ? category.titleOr : category.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-title text-label-lg text-on-surface leading-snug">
                  {isOr ? category.titleOr : category.title}
                </span>
                <span lang="or" className="text-odia-body text-secondary leading-snug">
                  {isOr ? category.subtitleOr : category.titleOr}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
