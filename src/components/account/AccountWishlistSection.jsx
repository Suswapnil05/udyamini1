import { useEffect, useState } from 'react'
import { ArrowRight, Heart, Trash2 } from 'lucide-react'
import { EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'
import { fetchMarketplaceProducts } from '../../services/marketplaceService'
import { Button } from '../ui/Button'
import { ProductCard } from '../ui/ProductCard'

/**
 * Customer Dashboard Wishlist section displaying bookmarked products via shared ProductCard.
 */
export function AccountWishlistSection() {
  const { t } = useLanguage()
  const { wishlistIds, clearWishlist } = useWishlist()
  const [products, setProducts] = useState(EXPLORE_PRODUCTS)

  useEffect(() => {
    let active = true
    fetchMarketplaceProducts().then((res) => {
      if (active && res?.products?.length > 0) {
        setProducts(res.products)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const savedProducts = products.filter((item) => wishlistIds.includes(item.id))

  return (
    <section data-account-section="wishlist" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-4xl text-on-surface">
            {t('acct_wishlist_title')}
          </h1>
          <p className="font-body text-base text-on-surface-variant">{t('acct_wishlist_sub')}</p>
        </div>

        {savedProducts.length > 0 ? (
          <button
            type="button"
            onClick={clearWishlist}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 font-label text-label-sm transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('acct_wishlist_clear')}</span>
          </button>
        ) : null}
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-secondary-container text-secondary inline-flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">
            {t('acct_wishlist_empty_title')}
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-md mx-auto">
            {t('acct_wishlist_empty_desc')}
          </p>
          <div className="pt-2">
            <Button to="/explore" variant="primary" size="lg" className="gap-2">
              {t('acct_explore_cta')}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
          {savedProducts.map((product) => (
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
      )}
    </section>
  )
}
