import { Link } from 'react-router-dom'
import { ArrowRight, Award, Star } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

const RATING_BARS = [
  { stars: '5', pct: '88%', widthClass: 'w-11/12 bg-primary' },
  { stars: '4', pct: '9%', widthClass: 'w-1/12 bg-primary' },
  { stars: '3', pct: '3%', widthClass: 'w-[4%] bg-mustard' },
  { stars: '2', pct: '0%', widthClass: 'w-0' },
  { stars: '1', pct: '0%', widthClass: 'w-0' },
]

/**
 * Dedicated SHG Seller Information card + Verified Buyer Reviews section matching Stitch.
 */
export function ProductMakerReviews({ product }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const { seller, reviews = [] } = product
  const maker = seller || {
    name: product.shgName || 'UDYAMINI SHG',
    nameOr: product.shgNameOr || product.shgName || 'UDYAMINI SHG',
    location: `${product.district || 'Odisha'} District, Odisha`,
    locationOr: `${product.district || 'ଓଡ଼ିଶା'} ଜିଲ୍ଲା, ଓଡ଼ିଶା`,
    districtSlug: product.districtSlug || '',
    membersCount: null,
    intro: '',
    introOr: '',
    image: '',
    fallbackImage: '',
  }

  return (
    <>
      {/* About the Maker */}
      <section id="about-maker" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="bg-surface-container border border-outline-variant rounded-xl p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-4">
            <div className="w-full h-72 overflow-hidden rounded-xl border border-outline-variant bg-surface">
              <SmartImage
                src={maker.image}
                fallbackSrc={maker.fallbackImage}
                alt={maker.name}
                loading="eager"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface text-primary border border-primary/20 font-label text-label-sm">
                {t('pd_about_maker')}
              </span>
              <span className="font-label text-label-sm text-secondary">
                {isOr ? maker.locationOr : maker.location}
                {maker.membersCount ? ` • ${maker.membersCount} ${t('pd_women_makers')}` : ''}
              </span>
              {maker.experienceYears && (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {maker.experienceYears}+ {t('pd_years_experience')} ({maker.foundedYear})
                  </span>
                </span>
              )}
            </div>

            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {isOr ? maker.nameOr : maker.name}
            </h2>

            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose">
              {isOr ? maker.introOr : maker.intro}
            </p>

            <div className="pt-gutter-xs flex flex-wrap gap-gutter-sm">
              <Link
                to={`/explore?district=${maker.districtSlug || ''}`}
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-primary text-on-primary hover:opacity-90 font-label text-label-lg transition-opacity duration-state-change"
              >
                <span>{t('pd_explore_seller_products')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/stories"
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[44px] rounded border border-primary text-primary hover:bg-surface font-label text-label-lg transition-colors duration-state-change"
              >
                <span>{t('nav_stories')}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section
        id="customer-reviews"
        className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
      >
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('pd_reviews_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('pd_reviews_heading')}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <div className="lg:col-span-4 bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-display text-display-lg text-primary tabular-nums">
                  {Number(product.rating).toFixed(1)}
                </span>
                <div className="flex flex-col">
                  <div className="flex items-center gap-gutter-xs text-tertiary">
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <Star key={starNum} className="w-4 h-4 fill-tertiary" aria-hidden="true" />
                    ))}
                  </div>
                  <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                    {t('pd_based_on')} {product.reviewCount} {t('pd_reviews_word')}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                {RATING_BARS.map((bar) => (
                  <div key={bar.stars} className="flex items-center gap-gutter-sm">
                    <span className="w-8 font-label text-label-sm text-on-surface tabular-nums">
                      {bar.stars} ★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden">
                      {bar.widthClass !== 'w-0' && (
                        <div className={`h-full rounded-full ${bar.widthClass}`} />
                      )}
                    </div>
                    <span className="w-8 text-right font-label text-label-sm text-on-surface-variant tabular-nums">
                      {bar.pct}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-title text-title-md text-on-surface">{review.author}</span>
                      <span className="font-label text-label-sm text-tertiary tabular-nums">
                        {review.rating} ★
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {isOr ? review.locationOr : review.location}
                    </span>
                    <p className="font-body text-body-md text-on-surface-variant">
                      “{isOr ? review.commentOr : review.comment}”
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
