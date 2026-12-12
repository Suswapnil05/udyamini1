import { ArrowRight, ShoppingBag } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'
import { SmartImage } from '../ui/SmartImage'

/**
 * Empty Shopping Cart state aligned with Stitch Empty Shopping Cart desktop layout.
 */
export function EmptyCartSection() {
  const { t } = useLanguage()

  return (
    <section className="max-w-3xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section text-center flex flex-col items-center gap-gutter-md">
      <div className="w-80 h-60 rounded-2xl overflow-hidden border border-outline-variant bg-surface-container shadow-tactile">
        <SmartImage
          src="/images/traditional-pitha-platter.jpg"
          fallbackSrc="/images/arisa-pitha.jpg"
          alt="Traditional Odisha homemade pitha platter waiting to be added to your cart"
          loading="eager"
          className="w-full h-full object-cover"
        />
      </div>

      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
        <ShoppingBag className="w-3.5 h-3.5 text-primary" />
        {t('cart_empty_badge')}
      </span>

      <h1 className="font-display font-bold text-4xl sm:text-5xl text-on-surface leading-tight">
        {t('cart_empty_heading')}
      </h1>

      <p className="font-body text-base sm:text-lg text-on-surface-variant max-w-lg leading-relaxed">
        {t('cart_empty_desc')}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button to="/explore" variant="primary" size="lg" className="gap-2">
          <span>{t('cart_empty_cta')}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
        <Button to="/odia-kitchen" variant="outline" size="lg">
          {t('cart_empty_kitchen_cta')}
        </Button>
      </div>
    </section>
  )
}
