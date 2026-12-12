import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { X } from 'lucide-react'
import { ExploreCategoriesSection } from '../../components/explore/ExploreCategoriesSection'
import { ExploreCollectionsSection } from '../../components/explore/ExploreCollectionsSection'
import { ExploreDiscoverySections } from '../../components/explore/ExploreDiscoverySections'
import { ExploreFiltersSidebar } from '../../components/explore/ExploreFiltersSidebar'
import { ExploreHeroSection } from '../../components/explore/ExploreHeroSection'
import { ProductCard } from '../../components/ui/ProductCard'
import { EXPLORE_CATEGORIES, EXPLORE_DISTRICTS, EXPLORE_PRODUCTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchMarketplaceProducts } from '../../services/marketplaceService'

const PAGE_SIZE = 9

function matchesPriceRange(price, range) {
  if (range === 'under300') return price < 300
  if (range === '300to700') return price >= 300 && price <= 700
  if (range === 'above700') return price > 700
  return true
}

/**
 * UDYAMINI Explore Products marketplace page aligned with Stitch Main Marketplace desktop layout.
 */
export function ExplorePage() {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const isOr = language === 'or'

  const searchQuery = searchParams.get('q') || ''
  const selectedCategory = searchParams.get('category') || 'all'
  const selectedDistrict = searchParams.get('district') || 'all'

  const [priceRange, setPriceRange] = useState('all')
  const [availability, setAvailability] = useState({ mto: true, instock: true })
  const [minRating, setMinRating] = useState('0')
  const [sortBy, setSortBy] = useState('featured')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [catalogProducts, setCatalogProducts] = useState(EXPLORE_PRODUCTS)

  useEffect(() => {
    let active = true
    fetchMarketplaceProducts().then((res) => {
      if (active && res?.products?.length > 0) {
        setCatalogProducts(res.products)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const updateUrlParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next, { replace: true })
    setVisibleCount(PAGE_SIZE)
  }

  const handleSearchChange = (event) => {
    updateUrlParam('q', event.target.value)
  }

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      document.getElementById('explore-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 40)
  }

  const handleSelectCategoryAndScroll = (categoryId) => {
    updateUrlParam('category', categoryId)
    scrollToCatalog()
  }

  const handleSelectDistrictAndScroll = (districtSlug) => {
    updateUrlParam('district', districtSlug)
    scrollToCatalog()
  }

  const handleResetAll = () => {
    setSearchParams({}, { replace: true })
    setPriceRange('all')
    setAvailability({ mto: true, instock: true })
    setMinRating('0')
    setSortBy('featured')
    setVisibleCount(PAGE_SIZE)
  }

  const filteredAndSortedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const ratingThreshold = Number(minRating) || 0

    const filtered = catalogProducts.filter((product) => {
      if (selectedCategory !== 'all' && product.category !== selectedCategory) return false
      if (selectedDistrict !== 'all' && product.districtSlug !== selectedDistrict) return false
      if (!matchesPriceRange(product.price, priceRange)) return false
      if (product.availability === 'mto' && !availability.mto) return false
      if (product.availability === 'instock' && !availability.instock) return false
      if (product.rating < ratingThreshold) return false

      if (q) {
        const haystack = [
          product.name,
          product.nameOr,
          product.subtitle,
          product.categoryLabel,
          product.shgName,
          product.district,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price
      if (sortBy === 'price-desc') return b.price - a.price
      if (sortBy === 'newest') return b.newestOrder - a.newestOrder
      return a.featuredOrder - b.featuredOrder
    })

    return sorted
  }, [catalogProducts, searchQuery, selectedCategory, selectedDistrict, priceRange, availability, minRating, sortBy])

  const visibleProducts = filteredAndSortedProducts.slice(0, visibleCount)
  const hasMore = visibleCount < filteredAndSortedProducts.length

  const activeFilters = []
  if (searchQuery.trim()) {
    activeFilters.push({
      id: 'q',
      label: `${t('filter_chip_search')}: "${searchQuery.trim()}"`,
      onRemove: () => updateUrlParam('q', ''),
    })
  }
  if (selectedCategory !== 'all') {
    const cat = EXPLORE_CATEGORIES.find((c) => c.id === selectedCategory)
    activeFilters.push({
      id: 'category',
      label: cat ? (isOr ? cat.titleOr : cat.title) : selectedCategory,
      onRemove: () => updateUrlParam('category', 'all'),
    })
  }
  if (selectedDistrict !== 'all') {
    const dist = EXPLORE_DISTRICTS.find((d) => d.slug === selectedDistrict)
    activeFilters.push({
      id: 'district',
      label: dist ? (isOr ? dist.nameOr : dist.name) : selectedDistrict,
      onRemove: () => updateUrlParam('district', 'all'),
    })
  }
  if (priceRange !== 'all') {
    const priceKeyMap = {
      under300: 'filter_price_under300',
      '300to700': 'filter_price_300to700',
      above700: 'filter_price_above700',
    }
    activeFilters.push({
      id: 'price',
      label: t(priceKeyMap[priceRange]),
      onRemove: () => setPriceRange('all'),
    })
  }
  if (!availability.mto || !availability.instock) {
    const label = availability.mto
      ? t('filter_avail_mto')
      : availability.instock
        ? t('filter_avail_instock')
        : t('filter_avail_none')
    activeFilters.push({
      id: 'availability',
      label,
      onRemove: () => setAvailability({ mto: true, instock: true }),
    })
  }
  if (minRating !== '0') {
    activeFilters.push({
      id: 'rating',
      label: `${minRating}★+`,
      onRemove: () => setMinRating('0'),
    })
  }

  return (
    <div className="flex flex-col">
      <ExploreHeroSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchSubmit={scrollToCatalog}
      />

      <ExploreCategoriesSection
        activeCategory={selectedCategory}
        onSelectCategory={handleSelectCategoryAndScroll}
      />

      <ExploreCollectionsSection onSelectCategory={handleSelectCategoryAndScroll} />

      {/* Main Product Marketplace */}
      <section
        id="explore-products"
        className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section"
      >
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <ExploreFiltersSidebar
            selectedCategory={selectedCategory}
            onCategoryChange={(val) => updateUrlParam('category', val)}
            selectedDistrict={selectedDistrict}
            onDistrictChange={(val) => updateUrlParam('district', val)}
            priceRange={priceRange}
            onPriceRangeChange={(val) => {
              setPriceRange(val)
              setVisibleCount(PAGE_SIZE)
            }}
            availability={availability}
            onAvailabilityChange={(nextAvail) => {
              setAvailability(nextAvail)
              setVisibleCount(PAGE_SIZE)
            }}
            minRating={minRating}
            onMinRatingChange={(val) => {
              setMinRating(val)
              setVisibleCount(PAGE_SIZE)
            }}
            onResetAll={handleResetAll}
          />

          <div className="lg:col-span-9 flex flex-col gap-gutter-lg min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  {t('explore_list_heading')}
                </h2>
                <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {isOr
                    ? `${EXPLORE_PRODUCTS.length} ନମୁନା ସାମଗ୍ରୀ ମଧ୍ୟରୁ ${filteredAndSortedProducts.length}ଟି ଦେଖାଯାଉଛି`
                    : `Showing ${visibleProducts.length} of ${filteredAndSortedProducts.length} matching products (${EXPLORE_PRODUCTS.length} total sample items)`}
                </span>
              </div>

              <div className="flex items-center gap-gutter-sm shrink-0">
                <label htmlFor="explore-sort" className="font-label text-label-lg text-on-surface-variant">
                  {t('sort_label')}:
                </label>
                <select
                  id="explore-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="min-h-[40px] rounded border border-outline-variant bg-surface text-label-lg text-on-surface py-gutter-xs px-gutter-sm focus:border-primary focus:outline-none"
                >
                  <option value="featured">{t('sort_featured')}</option>
                  <option value="price-asc">{t('sort_price_asc')}</option>
                  <option value="price-desc">{t('sort_price_desc')}</option>
                  <option value="newest">{t('sort_newest')}</option>
                </select>
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-secondary">{t('active_filters')}:</span>
                {activeFilters.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface transition-colors duration-state-change"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="font-label text-label-sm text-primary hover:underline ml-gutter-xs"
                >
                  {t('filter_reset_all')}
                </button>
              </div>
            )}

            {visibleProducts.length === 0 ? (
              <div className="bg-surface border border-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <p className="font-body text-body-lg text-on-surface-variant">
                  {t('explore_no_results')}
                </p>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
                >
                  {t('filter_reset_all')}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-md lg:gap-gutter-lg items-stretch">
                  {visibleProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm">
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {isOr
                      ? `${visibleProducts.length} / ${filteredAndSortedProducts.length} ସାମଗ୍ରୀ ପ୍ରଦର୍ଶିତ`
                      : `Displaying ${visibleProducts.length} of ${filteredAndSortedProducts.length} products`}
                  </span>

                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="px-gutter-xl py-gutter-sm min-h-[44px] rounded border border-primary bg-surface text-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change"
                    >
                      {t('load_more_products')}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <ExploreDiscoverySections onSelectDistrict={handleSelectDistrictAndScroll} />
    </div>
  )
}
