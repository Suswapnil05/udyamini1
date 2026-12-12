import { Globe2, Mountain, Sparkles } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * Editorial "Our Story" section explaining why UDYAMINI exists,
 * SHG challenges, and how digital commerce helps rural women collectives scale.
 */
export function AboutStorySection() {
  const { t } = useLanguage()

  return (
    <section className="bg-surface-container-low/70 border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-stretch">
          {/* Portrait & Editorial Pull-Quote Column */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-tactile">
            <div className="aspect-[4/3] lg:aspect-auto lg:flex-1 min-h-[300px] overflow-hidden bg-surface-container">
              <SmartImage
                src="/images/shg-pratima-devi.jpg"
                fallbackSrc="/images/shg-mamata-majhi.jpg"
                alt="Odisha woman SHG entrepreneur packing homemade jars in a community workspace"
                loading="eager"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-gutter-md lg:p-gutter-lg bg-primary-container/35 border-t border-outline-variant/70">
              <blockquote className="font-display font-semibold text-xl leading-snug text-primary">
                {t('about_story_quote')}
              </blockquote>
            </div>
          </div>

          {/* Structured Story Narrative Column */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-gutter-md">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('about_story_eyebrow')}
              </span>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface mt-1">
                {t('about_story_title')}
              </h2>
            </div>

            <div className="space-y-4">
              <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1.5">
                <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  {t('about_story_why_title')}
                </h3>
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                  {t('about_story_why_body')}
                </p>
              </div>

              <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1.5">
                <h3 className="text-sm font-bold text-secondary flex items-center gap-2">
                  <Mountain className="w-4 h-4 shrink-0" />
                  {t('about_story_challenges_title')}
                </h3>
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                  {t('about_story_challenges_body')}
                </p>
              </div>

              <div className="bg-primary-container/30 border border-primary/25 rounded-xl p-gutter-md space-y-1.5">
                <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Globe2 className="w-4 h-4 shrink-0" />
                  {t('about_story_digital_title')}
                </h3>
                <p className="text-sm sm:text-base text-on-surface leading-relaxed">
                  {t('about_story_digital_body')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
