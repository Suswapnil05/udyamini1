import { useEffect, useState } from 'react'
import { ArrowRight, ShoppingBag } from 'lucide-react'
import { EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchMarketplaceProducts } from '../../services/marketplaceService'
import { Button } from '../ui/Button'
import { ProductCard } from '../ui/ProductCard'

/**
 * Product showcase linking SHG stories directly to purchasable items and /products/:slug.
 */
export function StoryProductsSection({ activeStory }) {
  const { language, t } = useLanguage()
  const [catalogProducts, setCatalogProducts] = useState(EXPLORE_PRODUCTS)
  const isOr = language === 'or'

  useEffect(() => {
    let active = true
    fetchMarketplaceProducts().then((res) => {
      if (active && Array.isArray(res?.products) && res.products.length > 0) {
        setCatalogProducts(res.products)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const storyProducts = (activeStory?.productSlugs || [])
    .map((slug) => catalogProducts.find((item) => item.slug === slug))
    .filter(Boolean)

  const seenIds = new Set(storyProducts.map((item) => item.id))

  const districtProducts = catalogProducts.filter(
    (item) => item.districtSlug === activeStory?.districtSlug && !seenIds.has(item.id)
  )
  districtProducts.forEach((item) => seenIds.add(item.id))

  const remainingFeatured = catalogProducts
    .filter((item) => !seenIds.has(item.id))
    .sort((a, b) => a.featuredOrder - b.featuredOrder)

  const showcaseProducts = [...storyProducts, ...districtProducts, ...remainingFeatured].slice(0, 4)

  const shgDisplayName = activeStory ? (isOr ? activeStory.shgNameOr : activeStory.shgName) : ''

  return (
    <section className="bg-surface-container-low/70 border-b border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-secondary">
              <ShoppingBag className="w-3.5 h-3.5" />
              {t('stories_connected_eyebrow')}
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('stories_connected_title')}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant">
              {shgDisplayName ? `${shgDisplayName} — ` : ''}
              {t('stories_connected_subtitle')}
            </p>
          </div>

          <Button to="/explore" variant="outline" size="md" className="shrink-0 gap-2">
            {t('stories_browse_all_products')}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {showcaseProducts.map((product) => (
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
