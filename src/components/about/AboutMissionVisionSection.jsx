import { Compass, Target } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Two visually distinct Mission and Vision editorial blocks.
 */
export function AboutMissionVisionSection() {
  const { t } = useLanguage()

  return (
    <section className="bg-surface border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {/* Mission Card — Forest Green Editorial Panel */}
          <article className="bg-primary text-on-primary rounded-2xl p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-md shadow-tactile">
            <div className="space-y-gutter-sm">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-mustard/20 border border-mustard/40 text-mustard text-xs font-semibold uppercase tracking-wide">
                <Target className="w-3.5 h-3.5" />
                {t('about_mission_badge')}
              </span>
              <h2 className="font-display font-bold text-3xl text-on-primary leading-tight">
                {t('about_mission_title')}
              </h2>
              <p className="text-base text-on-primary/90 leading-relaxed">
                {t('about_mission_body')}
              </p>
            </div>
            <div className="pt-4 border-t border-on-primary/20 flex flex-wrap gap-2 text-xs font-semibold text-mustard">
              <span className="px-3 py-1 rounded-full bg-surface/10">Women Entrepreneurship</span>
              <span className="px-3 py-1 rounded-full bg-surface/10">Direct Pricing</span>
              <span className="px-3 py-1 rounded-full bg-surface/10">SHG Ownership</span>
            </div>
          </article>

          {/* Vision Card — Terracotta-Tinted Warm Cream Editorial Panel */}
          <article className="bg-secondary-container/60 border border-secondary/30 text-on-surface rounded-2xl p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-md shadow-sm">
            <div className="space-y-gutter-sm">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-on-secondary text-xs font-semibold uppercase tracking-wide">
                <Compass className="w-3.5 h-3.5" />
                {t('about_vision_badge')}
              </span>
              <h2 className="font-display font-bold text-3xl text-on-surface leading-tight">
                {t('about_vision_title')}
              </h2>
              <p className="text-base text-on-surface-variant leading-relaxed">
                {t('about_vision_body')}
              </p>
            </div>
            <div className="pt-4 border-t border-secondary/20 flex flex-wrap gap-2 text-xs font-semibold text-secondary">
              <span className="px-3 py-1 rounded-full bg-surface border border-outline-variant">
                Cultural Preservation
              </span>
              <span className="px-3 py-1 rounded-full bg-surface border border-outline-variant">
                Sustainable Livelihoods
              </span>
              <span className="px-3 py-1 rounded-full bg-surface border border-outline-variant">
                Odisha Pride
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
