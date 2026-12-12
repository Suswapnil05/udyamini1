import { CheckCircle2, HeartHandshake, ShoppingBag, Sparkles, Store } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

/**
 * Left-hand editorial Odisha showcase column for the UDYAMINI Authentication portal.
 */
export function AuthShowcasePanel({ accountType = 'customer' }) {
  const { language, t } = useLanguage()
  const isSellerType = accountType === 'seller'

  const highlights = [
    {
      icon: ShoppingBag,
      title: t('auth_hl_1_title'),
      desc: t('auth_hl_1_desc'),
    },
    {
      icon: HeartHandshake,
      title: t('auth_hl_2_title'),
      desc: t('auth_hl_2_desc'),
    },
    {
      icon: Store,
      title: t('auth_hl_3_title'),
      desc: t('auth_hl_3_desc'),
    },
  ]

  return (
    <div className="flex flex-col justify-between gap-gutter-lg rounded-3xl border border-outline-variant bg-surface-container-low/90 p-6 sm:p-8 lg:p-10 shadow-sm relative overflow-hidden">
      {/* Subtle Odisha Sambalpuri geometric top accent bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#6D2E23] via-[#B96F50] to-[#234B38]"
      />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <img
            src="/images/udyamini-logo.png"
            alt={t('brand_name')}
            className="h-11 w-auto object-contain dark:bg-[#FAF8F2] dark:px-2.5 dark:py-1 dark:rounded-xl"
          />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-container border border-mustard/60 font-label text-label-sm text-on-tertiary-container">
            <Sparkles className="w-3.5 h-3.5 text-tertiary" aria-hidden="true" />
            <span>{t('auth_badge_portal')}</span>
          </span>
        </div>

        <div className="space-y-2.5">
          <h1
            className={`font-display text-3xl sm:text-4xl lg:text-[40px] leading-tight text-on-surface ${
              language === 'or' ? 'font-odia' : ''
            }`}
          >
            {t('auth_hero_heading')}
          </h1>
          <p className="font-body text-sm sm:text-base text-on-surface-variant leading-relaxed">
            {t('auth_hero_subtitle')}
          </p>
        </div>

        {/* Documentary Odisha Women Entrepreneurship Photograph */}
        <figure className="relative rounded-2xl overflow-hidden border border-outline-variant bg-surface aspect-[16/10] shadow-xs">
          <SmartImage
            src={
              isSellerType
                ? '/images/shg-pratima-devi.jpg'
                : '/images/hero-women-entrepreneurs.jpg'
            }
            fallbackSrc="/images/traditional-pitha-platter.jpg"
            alt={t('auth_photo_caption_title')}
            loading="eager"
            className="w-full h-full object-cover object-center"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#292B27]/90 via-[#292B27]/55 to-transparent px-4 py-3 text-white">
            <p className="font-title text-sm font-semibold">{t('auth_photo_caption_title')}</p>
            <p className="text-xs text-white/85">{t('auth_photo_caption_sub')}</p>
          </figcaption>
        </figure>
      </div>

      {/* Three Key Marketplace Highlights */}
      <ul className="space-y-3 pt-2 border-t border-outline-variant/70">
        {highlights.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.title} className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-title text-sm font-semibold text-on-surface flex items-center gap-1.5">
                  <span>{item.title}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                </p>
                <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
