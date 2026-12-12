import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { ProductCard } from '../ui/ProductCard'

/**
 * Handpicked Odisha recommendations ("You May Also Like") reusing shared ProductCard.
 */
export function CartRecommendationsSection({ cartItems }) {
  const { t } = useLanguage()

  const inCartIds = new Set((cartItems || []).map((item) => item.id))
  const candidates = EXPLORE_PRODUCTS.filter((p) => !inCartIds.has(p.id))
  const recommendations = (candidates.length >= 4 ? candidates : EXPLORE_PRODUCTS).slice(0, 4)

  return (
    <section className="bg-surface-container-low border-t border-outline-variant py-gutter-xl">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider font-semibold">
              {t('cart_rec_eyebrow')}
            </span>
            <h2 className="font-headline font-bold text-3xl text-on-surface">
              {t('cart_rec_heading')}
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline"
          >
            <span>{t('cart_rec_explore_all')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          {recommendations.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cardTone="surface"
              showWishlist={true}
              showCategory={true}
              showOdiaSubline={true}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
