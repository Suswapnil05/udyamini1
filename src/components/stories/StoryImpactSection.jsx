import { ArrowRight, Info, MapPin, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Community impact statistics banner (clearly marked illustrative demo data)
 * paired with clickable Odisha district story discovery cards.
 */
export function StoryImpactSection({ stats, districts, selectedDistrict, onSelectDistrict }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const districtCards = districts.filter((district) => district.slug !== 'all')

  return (
    <section className="bg-surface">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-xl">
        {/* Community Impact Banner */}
        <div className="bg-primary text-on-primary rounded-2xl p-gutter-lg lg:p-gutter-2xl space-y-gutter-lg shadow-tactile">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mustard/20 border border-mustard/40 text-mustard text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {t('stories_impact_badge')}
              </span>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-primary">
                {t('stories_impact_title')}
              </h2>
              <p className="text-sm sm:text-base text-on-primary/85 leading-relaxed">
                {t('stories_impact_subtitle')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {stats.map((stat) => (
              <div
                key={stat.id}
                className="bg-surface/10 border border-on-primary/20 rounded-xl p-gutter-md space-y-1.5"
              >
                <p className="font-display font-bold text-3xl sm:text-4xl text-mustard tabular-nums">
                  {stat.value}
                </p>
                <p className="text-sm font-medium text-on-primary">
                  {isOr ? stat.labelOr : stat.label}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 text-xs text-on-primary/85 bg-surface/10 border border-on-primary/15 rounded-xl px-4 py-3">
            <Info className="w-4 h-4 text-mustard shrink-0 mt-0.5" />
            <p>{t('stories_impact_disclaimer')}</p>
          </div>
        </div>

        {/* Explore by District Directory */}
        <div className="space-y-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-on-surface">
              {t('stories_districts_title')}
            </h2>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-secondary transition-colors"
            >
              {t('stories_browse_all_products')}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {districtCards.map((district) => {
              const isSelected = selectedDistrict === district.slug
              const name = isOr ? district.nameOr : district.name
              const specialty = isOr ? district.specialtyOr : district.specialty

              return (
                <div
                  key={district.slug}
                  className={`rounded-xl border p-gutter-md flex flex-col justify-between gap-4 transition-all ${
                    isSelected
                      ? 'bg-primary-container/40 border-primary shadow-sm'
                      : 'bg-surface-container-low border-outline-variant hover:border-primary/60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-display font-bold text-xl text-on-surface">
                        <MapPin className="w-4 h-4 text-secondary shrink-0" />
                        {name}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-outline-variant text-primary tabular-nums">
                        {district.shgCount} {t('stories_shg_count_suffix')}
                      </span>
                    </div>
                    {specialty ? (
                      <p className="text-xs text-on-surface-variant leading-relaxed">{specialty}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => onSelectDistrict(district.slug, true)}
                      className="text-xs font-semibold text-primary hover:text-secondary transition-colors cursor-pointer"
                    >
                      {t('stories_filter_district_cta')}
                    </button>
                    <Link
                      to={`/explore?district=${district.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors"
                    >
                      {t('stories_hero_cta')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
