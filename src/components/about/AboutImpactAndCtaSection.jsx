import { ArrowRight, BookOpen, Info, Sparkles, Store } from 'lucide-react'
import { ABOUT_DEMO_IMPACT } from '../../data/aboutData'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'

/**
 * Clearly flagged illustrative/demo community impact banner followed by the final multi-action CTA.
 */
export function AboutImpactAndCtaSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-xl">
        {/* Clearly Labeled Illustrative / Demo Impact Block */}
        <div className="bg-primary text-on-primary rounded-2xl p-gutter-lg lg:p-gutter-2xl space-y-gutter-lg shadow-tactile">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mustard/20 border border-mustard/40 text-mustard text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {t('about_impact_badge')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-primary">
              {t('about_impact_title')}
            </h2>
            <p className="text-sm sm:text-base text-on-primary/85 leading-relaxed">
              {t('about_impact_subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {ABOUT_DEMO_IMPACT.map((stat) => (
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

          <div className="flex items-start gap-2.5 text-xs text-on-primary/90 bg-surface/10 border border-on-primary/20 rounded-xl px-4 py-3">
            <Info className="w-4 h-4 text-mustard shrink-0 mt-0.5" />
            <p>{t('about_impact_disclaimer')}</p>
          </div>
        </div>

        {/* Multi-Path Call To Action */}
        <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('about_cta_eyebrow')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('about_cta_title')}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {t('about_cta_subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button to="/explore" variant="primary" size="lg" className="gap-2">
              {t('about_cta_discover')}
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button to="/seller/onboarding" variant="secondary" size="lg" className="gap-2">
              <Store className="w-4 h-4" />
              {t('about_cta_seller')}
            </Button>
            <Button to="/stories" variant="outline" size="lg" className="gap-2">
              <BookOpen className="w-4 h-4" />
              {t('about_cta_stories')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
