import { ArrowRight, ChevronRight, Sparkles, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * Editorial hero section for About UDYAMINI (/about).
 */
export function AboutHeroSection() {
  const { t } = useLanguage()

  return (
    <section className="bg-surface border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg lg:py-gutter-xl">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-medium text-on-surface-variant mb-gutter-md"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            {t('nav_home')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-outline" />
          <span className="text-primary font-semibold">{t('about_breadcrumb')}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
          <div className="lg:col-span-6 space-y-gutter-md">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              {t('about_hero_badge')}
            </span>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.06] tracking-tight text-on-surface">
              {t('about_hero_title')}
            </h1>

            <p className="text-base sm:text-lg text-on-surface-variant leading-relaxed max-w-xl">
              {t('about_hero_subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button to="/explore" variant="primary" size="lg" className="gap-2">
                {t('about_hero_cta')}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button to="/stories" variant="outline" size="lg" className="gap-2">
                <Users className="w-4 h-4" />
                {t('about_hero_secondary_cta')}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden shadow-tactile">
              <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container">
                <SmartImage
                  src="/images/hero-women-entrepreneurs.jpg"
                  fallbackSrc="/images/shg-pratima-devi.jpg"
                  alt="Odisha women Self-Help Group entrepreneurs preparing traditional foods together in a community kitchen"
                  loading="eager"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="px-gutter-md py-3 bg-surface-container-low border-t border-outline-variant/70 flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-on-surface-variant">{t('about_hero_caption')}</p>
                <span className="shrink-0 text-[11px] font-semibold text-primary bg-primary-container/70 px-2.5 py-0.5 rounded-full">
                  Made in Odisha
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
