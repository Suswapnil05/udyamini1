import {
  ArrowDown,
  ChevronRight,
  Globe2,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { HERO_HIGHLIGHTS } from '../../../data/sellerOnboardingData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'
import { SmartImage } from '../../ui/SmartImage'

const HIGHLIGHT_ICONS = {
  Globe2,
  Sparkles,
  TrendingUp,
  Smartphone,
}

/**
 * Welcoming Hero section for SHG Seller Onboarding (/seller/onboarding).
 */
export function OnboardingHeroSection({ onStartRegistration, onSeeBenefits }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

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
          <span className="text-primary font-semibold">{t('onb_breadcrumb')}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
          <div className="lg:col-span-6 space-y-gutter-md">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
              <Store className="w-3.5 h-3.5 text-primary" />
              {t('onb_hero_badge')}
            </span>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.25rem] leading-[1.08] tracking-tight text-on-surface">
              {t('onb_hero_title')}
            </h1>

            <p className="text-base sm:text-lg text-on-surface-variant leading-relaxed max-w-xl">
              {t('onb_hero_subtitle')}
            </p>

            {/* Four Benefit Highlights */}
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {HERO_HIGHLIGHTS.map((item) => {
                const Icon = HIGHLIGHT_ICONS[item.icon] || Sparkles
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-2.5 bg-surface-container-low border border-outline-variant rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-on-surface"
                  >
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                    <span>{isOr ? item.textOr : item.text}</span>
                  </li>
                )
              })}
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="button" variant="primary" size="lg" onClick={onStartRegistration} className="gap-2">
                <span>{t('onb_hero_cta')}</span>
                <ArrowDown className="w-4 h-4" />
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={onSeeBenefits}>
                {t('onb_hero_benefits_cta')}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden shadow-tactile">
              <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container">
                <SmartImage
                  src="/images/hero-women-entrepreneurs.jpg"
                  fallbackSrc="/images/shg-pratima-devi.jpg"
                  alt="Women entrepreneurs from Odisha Self-Help Groups preparing homemade food products together"
                  loading="eager"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="px-gutter-md py-3 bg-surface-container-low border-t border-outline-variant/70 flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-on-surface-variant">{t('onb_hero_caption')}</p>
                <span className="shrink-0 text-[11px] font-semibold text-primary bg-primary-container/70 px-2.5 py-0.5 rounded-full">
                  Odisha SHG Network
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
