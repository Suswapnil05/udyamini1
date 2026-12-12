import { ArrowRight, Award, Calendar, HeartHandshake, MapPin, Mountain, ShoppingBag, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * Editorial featured spotlight highlighting one selected SHG woman entrepreneur story.
 */
export function FeaturedStorySpotlight({ story }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  if (!story) return null

  const linkedProducts = (story.productSlugs || [])
    .map((slug) => EXPLORE_PRODUCTS.find((item) => item.slug === slug))
    .filter(Boolean)

  const name = isOr ? story.nameOr : story.name
  const role = isOr ? story.roleOr : story.role
  const shgName = isOr ? story.shgNameOr : story.shgName
  const district = isOr ? story.districtOr : story.district
  const village = isOr ? story.villageOr : story.village
  const headline = isOr ? story.headlineOr : story.headline
  const background = isOr ? story.backgroundOr : story.background
  const challenges = isOr ? story.challengesOr : story.challenges
  const shgHelp = isOr ? story.shgHelpOr : story.shgHelp
  const achievements = isOr ? story.achievementsOr : story.achievements

  return (
    <section id="featured-story" className="bg-surface-container-low/70 border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        {/* Section Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-gutter-md">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-secondary">
              <Award className="w-3.5 h-3.5" />
              {t('stories_featured_badge')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface mt-1">
              {name} — {shgName}
            </h2>
          </div>

          <Button to={`/explore?district=${story.districtSlug}`} variant="outline" size="md" className="gap-2">
            <ShoppingBag className="w-4 h-4" />
            {t('stories_explore_district_shop')}
          </Button>
        </div>

        {/* Main Editorial Spotlight Card */}
        <article className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-tactile grid grid-cols-1 lg:grid-cols-12">
          {/* Portrait & Facts Column */}
          <div className="lg:col-span-5 bg-surface-container flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-outline-variant/80">
            <div className="aspect-[4/3] lg:aspect-auto lg:flex-1 min-h-[340px] max-h-[540px] w-full overflow-hidden bg-surface-container-high">
              <SmartImage
                src={story.image}
                fallbackSrc={story.fallbackImage}
                alt={`${story.name} of ${story.shgName} in ${story.district}, Odisha`}
                loading="eager"
                className={`w-full h-full object-cover ${story.isPortrait ? 'object-top' : 'object-center'}`}
              />
            </div>

            <div className="p-gutter-md bg-surface-container-low border-t border-outline-variant/70 grid grid-cols-3 gap-3 text-center">
              <div className="bg-surface border border-outline-variant/70 rounded-lg p-2.5">
                <Calendar className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-[11px] text-on-surface-variant">{t('stories_founded_label')}</p>
                <p className="font-semibold text-sm text-on-surface tabular-nums">{story.foundedYear}</p>
              </div>
              <div className="bg-surface border border-outline-variant/70 rounded-lg p-2.5">
                <Users className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-[11px] text-on-surface-variant">{t('stories_members_label')}</p>
                <p className="font-semibold text-sm text-on-surface tabular-nums">{story.membersCount}</p>
              </div>
              <div className="bg-surface border border-outline-variant/70 rounded-lg p-2.5">
                <MapPin className="w-4 h-4 text-secondary mx-auto mb-1" />
                <p className="text-[11px] text-on-surface-variant">{district}</p>
                <p className="font-semibold text-xs text-on-surface truncate">Odisha</p>
              </div>
            </div>
          </div>

          {/* Narrative Details Column */}
          <div className="lg:col-span-7 p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-md">
            <div className="space-y-gutter-md">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="px-3 py-1 rounded-full bg-primary text-on-primary font-semibold">
                  {shgName}
                </span>
                <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-secondary" />
                  {village}
                </span>
                <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container">
                  {role}
                </span>
              </div>

              <p className="font-display font-semibold text-2xl sm:text-[1.75rem] leading-snug text-primary">
                “{headline}”
              </p>

              {/* Four Editorial Story Pillars */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-surface-container-low/80 border border-outline-variant/70 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-primary flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {t('stories_section_journey')}
                  </h3>
                  <p className="text-sm text-on-surface leading-relaxed">{background}</p>
                </div>

                <div className="bg-surface-container-low/80 border border-outline-variant/70 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-secondary flex items-center gap-1.5">
                    <Mountain className="w-3.5 h-3.5" />
                    {t('stories_section_challenges')}
                  </h3>
                  <p className="text-sm text-on-surface leading-relaxed">{challenges}</p>
                </div>

                <div className="bg-primary-container/35 border border-primary/20 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-primary flex items-center gap-1.5">
                    <HeartHandshake className="w-3.5 h-3.5" />
                    {t('stories_section_shg')}
                  </h3>
                  <p className="text-sm text-on-surface leading-relaxed">{shgHelp}</p>
                </div>

                <div className="bg-tertiary-container/35 border border-mustard/40 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-on-tertiary-container flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    {t('stories_section_impact')}
                  </h3>
                  <p className="text-sm text-on-surface leading-relaxed">{achievements}</p>
                </div>
              </div>
            </div>

            {/* Products Crafted & CTA Footer */}
            <div className="pt-4 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                  {t('stories_products_made_label')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {linkedProducts.map((product) => (
                    <Link
                      key={product.slug}
                      to={`/products/${product.slug}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant hover:border-primary hover:bg-primary-container/40 text-xs font-semibold text-on-surface transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-primary" />
                      {isOr ? product.nameOr : product.name}
                    </Link>
                  ))}
                </div>
              </div>

              <Button to={`/explore?district=${story.districtSlug}`} variant="primary" size="md" className="shrink-0 gap-2">
                {t('stories_view_her_products')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}
