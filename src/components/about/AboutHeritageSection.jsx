import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ABOUT_HERITAGE_SHOWCASE } from '../../data/aboutData'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * Photographic showcase celebrating Odisha's traditional pithas, homemade foods,
 * handloom weaving, Pattachitra art, and natural hill produce.
 */
export function AboutHeritageSection() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface-container-low/70 border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('about_heritage_eyebrow')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('about_heritage_title')}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {t('about_heritage_subtitle')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {ABOUT_HERITAGE_SHOWCASE.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              className="group bg-surface border border-outline-variant rounded-2xl overflow-hidden flex flex-col hover:border-primary hover:shadow-tactile transition-all"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container">
                <SmartImage
                  src={item.image}
                  fallbackSrc={item.fallbackImage}
                  alt={item.title}
                  loading="eager"
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>

              <div className="p-gutter-md flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <h3 className="font-display font-bold text-2xl text-on-surface group-hover:text-primary transition-colors">
                    {isOr ? item.titleOr : item.title}
                  </h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {isOr ? item.subtitleOr : item.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary group-hover:text-secondary transition-colors">
                  {t('about_heritage_browse_cta')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
