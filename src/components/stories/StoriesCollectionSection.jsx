import { ArrowRight, CheckCircle2, MapPin, RotateCcw, ShoppingBag, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * District filter bar and responsive grid of women-led SHG stories across Odisha.
 */
export function StoriesCollectionSection({
  stories,
  allStoriesCount,
  districts,
  selectedDistrict,
  activeStoryId,
  onSelectDistrict,
  onSelectStory,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section id="stories-collection" className="bg-surface border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        {/* Heading & Story Counter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('stories_collection_eyebrow')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('stories_collection_title')}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {t('stories_collection_subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-end">
            <span className="text-xs font-medium text-on-surface-variant bg-surface-container-low border border-outline-variant rounded-full px-3.5 py-1.5 tabular-nums">
              {t('stories_showing_count')}{' '}
              <strong className="text-primary font-semibold">{stories.length}</strong>{' '}
              {t('stories_of_label')}{' '}
              <strong className="text-on-surface font-semibold">{allStoriesCount}</strong>{' '}
              {t('stories_stories_word')}
            </span>
            {selectedDistrict !== 'all' ? (
              <button
                type="button"
                onClick={() => onSelectDistrict('all')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary px-3 py-1.5 rounded-full border border-outline-variant bg-surface-container-low transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('stories_clear_filter')}
              </button>
            ) : null}
          </div>
        </div>

        {/* Explore by District Filter Bar */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <MapPin className="w-3.5 h-3.5" />
            <span>{t('stories_district_filter_label')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {districts.map((district) => {
              const isSelected = selectedDistrict === district.slug
              const label = isOr ? district.nameOr : district.name
              return (
                <button
                  key={district.slug}
                  type="button"
                  onClick={() => onSelectDistrict(district.slug)}
                  aria-pressed={isSelected}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-primary text-on-primary border-primary shadow-sm'
                      : 'bg-surface text-on-surface border-outline-variant hover:border-primary hover:bg-primary-container/35'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Story Cards Grid or Empty State */}
        {stories.length === 0 ? (
          <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3">
            <p className="font-display font-bold text-2xl text-on-surface">{t('stories_empty_title')}</p>
            <p className="text-sm text-on-surface-variant max-w-lg mx-auto">{t('stories_empty_desc')}</p>
            <div className="pt-2">
              <Button type="button" variant="primary" size="md" onClick={() => onSelectDistrict('all')}>
                {t('stories_clear_filter')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {stories.map((story) => {
              const isActive = story.id === activeStoryId
              const name = isOr ? story.nameOr : story.name
              const shgName = isOr ? story.shgNameOr : story.shgName
              const district = isOr ? story.districtOr : story.district
              const shortStory = isOr ? story.shortStoryOr : story.shortStory

              return (
                <article
                  key={story.id}
                  className={`bg-surface rounded-2xl border transition-all flex flex-col overflow-hidden ${
                    isActive
                      ? 'border-primary ring-2 ring-primary/20 shadow-tactile'
                      : 'border-outline-variant hover:border-primary/60 shadow-sm hover:shadow-tactile'
                  }`}
                >
                  {/* Documentary Portrait */}
                  <div className="relative h-64 w-full overflow-hidden bg-surface-container">
                    <SmartImage
                      src={story.image}
                      fallbackSrc={story.fallbackImage}
                      alt={`${story.name} — ${story.shgName}, ${story.district}`}
                      loading="eager"
                      className={`w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03] ${
                        story.isPortrait ? 'object-top' : 'object-center'
                      }`}
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface/95 text-on-surface text-xs font-semibold border border-outline-variant/80">
                        <MapPin className="w-3 h-3 text-secondary" />
                        {district}
                      </span>
                    </div>
                    {isActive ? (
                      <div className="absolute top-3 right-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          {t('stories_currently_featured')}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* Card Body */}
                  <div className="p-gutter-md flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
                        <span className="font-semibold text-primary">{shgName}</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-primary/80" />
                          {story.membersCount}
                        </span>
                      </div>

                      <h3 className="font-display font-bold text-2xl text-on-surface leading-tight">
                        {name}
                      </h3>

                      <p className="text-sm text-on-surface-variant leading-relaxed">
                        {shortStory}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-3">
                      <Button
                        type="button"
                        variant={isActive ? 'secondary' : 'primary'}
                        size="sm"
                        onClick={() => onSelectStory(story.id)}
                        className="gap-1.5"
                      >
                        {t('stories_explore_story_cta')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>

                      <Link
                        to={`/explore?district=${story.districtSlug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-secondary transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {t('stories_view_her_products')}
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
