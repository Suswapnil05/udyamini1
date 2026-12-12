import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { FEATURED_PRODUCTS } from '../../data/homeData'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchMarketplaceProducts } from '../../services/marketplaceService'
import { ProductCard } from '../ui/ProductCard'

const FILTER_OPTIONS = [
  { id: 'all', key: 'filter_all' },
  { id: 'food', key: 'filter_food' },
  { id: 'craft', key: 'filter_craft' },
]

/**
 * Stitch Featured Products grid powered by the reusable ProductCard component.
 */
export function FeaturedProductsSection({ searchQuery = '', onClearSearch }) {
  const { t } = useLanguage()
  const [activeGroup, setActiveGroup] = useState('all')
  const [products, setProducts] = useState(FEATURED_PRODUCTS)
  const normalizedQuery = searchQuery.trim().toLowerCase()

  useEffect(() => {
    let active = true
    fetchMarketplaceProducts({ featuredOnly: true }).then((res) => {
      if (active && res?.products?.length > 0) {
        setProducts(res.products)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesGroup = activeGroup === 'all' || product.group === activeGroup
      if (!matchesGroup) return false
      if (!normalizedQuery) return true

      const haystack = [
        product.name,
        product.nameOr,
        product.subtitle,
        product.shgName,
        product.district,
        product.category,
      ]
        .join(' ')
        .toLowerCase()

      return haystack.includes(normalizedQuery)
    })
  }, [products, activeGroup, normalizedQuery])

  return (
    <section
      id="featured"
      className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pb-gutter-xl lg:pb-section"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md lg:gap-gutter-lg mb-gutter-lg lg:mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
            {t('featured_eyebrow')}
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            {t('featured_title')}
          </h2>
          <span className="font-label text-label-sm text-on-surface-variant">
            {t('sample_catalog_note')}
          </span>
        </div>

        <div role="group" aria-label="Filter featured products" className="flex flex-wrap items-center gap-gutter-sm">
          {FILTER_OPTIONS.map((option) => {
            const isSelected = activeGroup === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setActiveGroup(option.id)}
                className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-lg transition-colors duration-state-change ${
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {t(option.key)}
              </button>
            )
          })}
        </div>
      </div>

      {normalizedQuery && (
        <div className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm">
          <span className="font-body text-body-md text-on-surface">
            {t('search_showing_for')} <strong>“{searchQuery}”</strong> ({filteredProducts.length})
          </span>
          {onClearSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-primary hover:underline"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('search_clear')}</span>
            </button>
          )}
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <p className="font-body text-body-lg text-on-surface-variant">{t('search_no_results')}</p>
          {onClearSearch && (
            <button
              type="button"
              onClick={() => {
                setActiveGroup('all')
                onClearSearch()
              }}
              className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg"
            >
              {t('search_reset_filters')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cardTone="tonal"
              showWishlist={false}
              showCategory={false}
              showOdiaSubline={false}
            />
          ))}
        </div>
      )}
    </section>
  )
}
