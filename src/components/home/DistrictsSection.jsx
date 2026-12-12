import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { ODISHA_DISTRICTS } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * 8-district Odisha discovery grid linking to district-filtered Explore pages.
 */
export function DistrictsSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section
      id="districts"
      className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section"
    >
      <div className="flex flex-col gap-gutter-xs mb-gutter-lg lg:mb-gutter-xl">
        <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
          {t('districts_eyebrow')}
        </span>
        <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
          {t('districts_title')}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-gutter-sm lg:gap-gutter-md">
        {ODISHA_DISTRICTS.map((district) => (
          <Link
            key={district.slug}
            to={`/explore?district=${district.slug}`}
            className="min-w-0 bg-surface-container border border-outline-variant rounded-lg p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-xs hover:border-primary transition-colors duration-state-change"
          >
            <MapPin className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span className="font-title text-label-lg 2xl:text-title-md text-on-surface truncate">
              {isOr ? district.nameOr : district.name}
            </span>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {district.shgCount} SHGs
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
