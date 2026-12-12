import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, X } from 'lucide-react'
import { ExploreCategoriesSection } from '../../components/explore/ExploreCategoriesSection'
import { ExploreCollectionsSection } from '../../components/explore/ExploreCollectionsSection'
import { ExploreDiscoverySections } from '../../components/explore/ExploreDiscoverySections'
import { ExploreFiltersSidebar } from '../../components/explore/ExploreFiltersSidebar'
import { ExploreHeroSection } from '../../components/explore/ExploreHeroSection'
import { SearchBar } from '../../components/ui/FormField'
import { ProductCard } from '../../components/ui/ProductCard'
import { getCollectionBySlug, matchesSearchTokens } from '../../data/collectionsData'
import {
  EXPLORE_CATEGORIES,
  EXPLORE_DISTRICTS,
  EXPLORE_PRODUCTS,
  TRADITIONAL_FOOD_CATEGORY_IDS,
} from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchMarketplaceCategories,
  fetchMarketplaceProducts,
} from '../../services/marketplaceService'

const PAGE_SIZE = 9

function matchesPriceRange(price, range) {
  if (range === 'under300') return price < 300
  if (range === '300to700') return price >= 300 && price <= 700
  if (range === 'above700') return price > 700
  return true
}

/**
 * UDYAMINI Explore Products & Collection marketplace page.
 * When a collection, category, district, or search filter is active,
 * displays matching products first at the top of the page (without the hero banner),
 * followed by Browse by Category and Curated Showcases.
 */
export function ExplorePage({ defaultCollection = '' }) {
  const { language, t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const isOr = language === 'or'

  const searchQuery = searchParams.get('q') || ''
  const selectedCategory = searchParams.get('category') || 'all'
  const selectedDistrict = searchParams.get('district') || 'all'
  const fulfillmentFilter = searchParams.get('fulfillment') || 'all'
  const perishableFilter = searchParams.get('perishable') || 'all'
  const collectionSlug = searchParams.get('collection') || defaultCollection || ''

  const activeCollection = useMemo(() => getCollectionBySlug(collectionSlug), [collectionSlug])

  const hasActiveSelection = Boolean(
    activeCollection ||
      selectedCategory !== 'all' ||
      selectedDistrict !== 'all' ||
      fulfillmentFilter !== 'all' ||
      perishableFilter !== 'all' ||
      searchQuery.trim()
  )

  const [priceRange, setPriceRange] = useState('all')
  const [availability, setAvailability] = useState({ mto: true, instock: true })
  const [minRating, setMinRating] = useState('0')
  const [sortBy, setSortBy] = useState('featured')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [categories, setCategories] = useState(EXPLORE_CATEGORIES)
  const [catalogProducts, setCatalogProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [dataSource, setDataSource] = useState('loading')

  const isFirstMountRef = useRef(true)

  useEffect(() => {
    let active = true
    Promise.all([fetchMarketplaceProducts(), fetchMarketplaceCategories()])
      .then(([prodRes, catRes]) => {
        if (!active) return
        if (Array.isArray(prodRes?.products)) {
          setCatalogProducts(prodRes.products)
          setDataSource(prodRes.source || 'static')
        } else {
          setCatalogProducts(EXPLORE_PRODUCTS)
          setDataSource('static')
        }
        if (Array.isArray(catRes?.categories) && catRes.categories.length > 0) {
          setCategories(catRes.categories)
        }
      })
      .catch(() => {
        if (!active) return
        setCatalogProducts(EXPLORE_PRODUCTS)
        setDataSource('static')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Scroll to top of the product collection area on navigation or collection/category changes.
  useEffect(() => {
    if (!hasActiveSelection) {
      if (isFirstMountRef.current) {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      isFirstMountRef.current = false
      return
    }

    if (isFirstMountRef.current) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      isFirstMountRef.current = false
      return
    }

    const timer = window.setTimeout(() => {
      const target = document.getElementById('explore-products')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }, 40)

    return () => window.clearTimeout(timer)
  }, [
    hasActiveSelection,
    collectionSlug,
    selectedCategory,
    selectedDistrict,
    fulfillmentFilter,
    perishableFilter,
    location.pathname,
  ])

  const commitParams = (nextParams, { replace = false } = {}) => {
    setVisibleCount(PAGE_SIZE)
    if (location.pathname !== '/explore') {
      const query = nextParams.toString()
      navigate(query ? `/explore?${query}` : '/explore', { replace })
      return
    }
    setSearchParams(nextParams, { replace })
  }

  const updateUrlParam = (key, value, { replace = false, clearCollection = false } = {}) => {
    const next = new URLSearchParams(searchParams)
    if (clearCollection) {
      next.delete('collection')
    }
    if (!value || value === 'all') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    commitParams(next, { replace })
  }

  const handleSearchChange = (event) => {
    updateUrlParam('q', event.target.value, { replace: true })
  }

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      document.getElementById('explore-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 40)
  }

  const handleSelectCategory = (categoryId) => {
    const next = new URLSearchParams(searchParams)
    next.delete('collection')
    if (!categoryId || categoryId === 'all') {
      next.delete('category')
    } else {
      next.set('category', categoryId)
    }
    commitParams(next)
  }

  const handleSelectCollection = (collection) => {
    const next = new URLSearchParams(searchParams)
    next.set('collection', collection.id)
    if (collection.category) {
      next.set('category', collection.category)
    } else {
      next.delete('category')
    }
    commitParams(next)
  }

  const handleSelectDistrict = (districtSlug) => {
    updateUrlParam('district', districtSlug)
  }

  const handleFulfillmentChange = (val) => {
    updateUrlParam('fulfillment', val)
  }

  const handlePerishableChange = (val) => {
    updateUrlParam('perishable', val)
  }

  const handleResetAll = () => {
    setPriceRange('all')
    setAvailability({ mto: true, instock: true })
    setMinRating('0')
    setSortBy('featured')
    setVisibleCount(PAGE_SIZE)
    if (location.pathname !== '/explore') {
      navigate('/explore')
    } else {
      setSearchParams(new URLSearchParams())
    }
  }

  const filteredAndSortedProducts = useMemo(() => {
    const ratingThreshold = Number(minRating) || 0

    const filtered = catalogProducts.filter((product) => {
      if (activeCollection && !activeCollection.matches(product)) return false
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'traditional-food') {
          if (!TRADITIONAL_FOOD_CATEGORY_IDS.has(product.category)) return false
        } else if (product.category !== selectedCategory) {
          return false
        }
      }
      if (selectedDistrict !== 'all' && product.districtSlug !== selectedDistrict) return false
      if (fulfillmentFilter !== 'all') {
        const prodFulfillment =
          product.fulfillmentType || (product.availability === 'mto' ? 'made_to_order' : 'in_stock')
        if (prodFulfillment !== fulfillmentFilter) return false
      }
      if (perishableFilter !== 'all') {
        const wantPerishable = perishableFilter === 'true'
        if (Boolean(product.isPerishable) !== wantPerishable) return false
      }
      if (!matchesPriceRange(product.price, priceRange)) return false

      if (!availability.mto && !availability.instock) return false
      if (product.availability === 'mto' && !availability.mto) return false
      if (product.availability === 'instock' && !availability.instock) return false
      if (product.availability === 'out_of_stock' && !(availability.mto && availability.instock)) {
        return false
      }

      if (Number(product.rating || 0) < ratingThreshold) return false
      if (searchQuery.trim() && !matchesSearchTokens(product, searchQuery)) return false

      return true
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      if (activeCollection?.rankScore && sortBy === 'featured') {
        const scoreDiff = activeCollection.rankScore(a) - activeCollection.rankScore(b)
        if (scoreDiff !== 0) return scoreDiff
      }
      if (sortBy === 'price-asc') return a.price - b.price
      if (sortBy === 'price-desc') return b.price - a.price
      if (sortBy === 'newest') return b.newestOrder - a.newestOrder
      return a.featuredOrder - b.featuredOrder
    })

    return sorted
  }, [
    catalogProducts,
    activeCollection,
    searchQuery,
    selectedCategory,
    selectedDistrict,
    fulfillmentFilter,
    perishableFilter,
    priceRange,
    availability,
    minRating,
    sortBy,
  ])

  const visibleProducts = filteredAndSortedProducts.slice(0, visibleCount)
  const hasMore = visibleCount < filteredAndSortedProducts.length

  const highlightedCategoryId =
    selectedCategory !== 'all' ? selectedCategory : activeCollection?.categorySlug || 'all'
  const activeCategoryObj = categories.find((c) => c.id === highlightedCategoryId)
  const activeDistrictObj = EXPLORE_DISTRICTS.find((d) => d.slug === selectedDistrict)

  const headerContext = useMemo(() => {
    if (activeCollection) {
      return {
        eyebrow: isOr ? activeCollection.eyebrowOr : activeCollection.eyebrow,
        badge: isOr ? activeCollection.badgeOr : activeCollection.badge,
        title: isOr ? activeCollection.titleOr : activeCollection.title,
        description: isOr ? activeCollection.descriptionOr : activeCollection.description,
      }
    }
    if (selectedCategory === 'traditional-food') {
      return {
        eyebrow: isOr ? 'ଓଡ଼ିଆ ଖାଦ୍ୟ ପରମ୍ପରା' : 'Odisha Culinary Heritage',
        badge: isOr ? 'ପାରମ୍ପରିକ ଖାଦ୍ୟ' : 'Traditional Food',
        title: isOr ? 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ଖାଦ୍ୟ' : 'Traditional Food',
        description: isOr
          ? 'ପିଠା, ଆଚାର, ବଡ଼ି ଓ ପାମ୍ପଡ଼, ଜଳଖିଆ, ମିଠା ଏବଂ ଜୈବିକ ସାମଗ୍ରୀ।'
          : 'Pithas, pickles & ambula, badi & papad, traditional snacks, sweets, and organic harvests.',
      }
    }
    if (selectedCategory !== 'all' && activeCategoryObj) {
      return {
        eyebrow: t('explore_cat_eyebrow'),
        badge: null,
        title: isOr ? activeCategoryObj.titleOr : activeCategoryObj.title,
        description: isOr ? activeCategoryObj.subtitleOr : activeCategoryObj.subtitle,
      }
    }
    if (fulfillmentFilter !== 'all' || perishableFilter !== 'all') {
      const titleParts = []
      if (fulfillmentFilter === 'made_to_order') {
        titleParts.push(isOr ? 'ତାଜା ଅର୍ଡର ଅନୁଯାୟୀ (Made-to-Order)' : 'Made-to-Order Products')
      } else if (fulfillmentFilter === 'in_stock') {
        titleParts.push(isOr ? 'ଷ୍ଟକରେ ଉପଲବ୍ଧ (In-Stock)' : 'In-Stock Ready-to-Ship Products')
      }
      if (perishableFilter === 'true') {
        titleParts.push(isOr ? 'ପଚନଶୀଳ ସାମଗ୍ରୀ' : 'Perishable')
      } else if (perishableFilter === 'false') {
        titleParts.push(isOr ? 'ଅପଚନଶୀଳ ସାମଗ୍ରୀ' : 'Non-Perishable')
      }
      return {
        eyebrow: isOr ? 'ଫିଲ୍ଟର ଫଳାଫଳ' : 'Filtered Collection',
        badge: null,
        title: titleParts.join(' • '),
        description: null,
      }
    }
    if (selectedDistrict !== 'all' && activeDistrictObj) {
      return {
        eyebrow: t('explore_districts_eyebrow'),
        badge: null,
        title: isOr ? activeDistrictObj.nameOr : activeDistrictObj.name,
        description: isOr ? activeDistrictObj.descriptionOr : activeDistrictObj.description,
      }
    }
    if (searchQuery.trim()) {
      return {
        eyebrow: t('filter_chip_search'),
        badge: null,
        title: `"${searchQuery.trim()}"`,
        description: null,
      }
    }
    return {
      eyebrow: null,
      badge: null,
      title: t('explore_list_heading'),
      description: null,
    }
  }, [
    activeCollection,
    selectedCategory,
    activeCategoryObj,
    selectedDistrict,
    activeDistrictObj,
    fulfillmentFilter,
    perishableFilter,
    searchQuery,
    isOr,
    t,
  ])

  const activeFilters = []
  if (activeCollection) {
    activeFilters.push({
      id: 'collection',
      label: isOr ? activeCollection.titleOr : activeCollection.title,
      onRemove: () => {
        const next = new URLSearchParams(searchParams)
        next.delete('collection')
        if (activeCollection.categorySlug && selectedCategory === activeCollection.categorySlug) {
          next.delete('category')
        }
        commitParams(next)
      },
    })
  }
  if (searchQuery.trim()) {
    activeFilters.push({
      id: 'q',
      label: `${t('filter_chip_search')}: "${searchQuery.trim()}"`,
      onRemove: () => updateUrlParam('q', ''),
    })
  }
  if (selectedCategory !== 'all' && (!activeCollection || activeCollection.categorySlug !== selectedCategory)) {
    activeFilters.push({
      id: 'category',
      label:
        selectedCategory === 'traditional-food'
          ? isOr
            ? 'ପାରମ୍ପରିକ ଖାଦ୍ୟ'
            : 'Traditional Food'
          : activeCategoryObj
            ? isOr
              ? activeCategoryObj.titleOr
              : activeCategoryObj.title
            : selectedCategory,
      onRemove: () => updateUrlParam('category', 'all'),
    })
  }
  if (fulfillmentFilter !== 'all') {
    activeFilters.push({
      id: 'fulfillment',
      label:
        fulfillmentFilter === 'made_to_order'
          ? t('filter_avail_mto')
          : t('filter_avail_instock'),
      onRemove: () => handleFulfillmentChange('all'),
    })
  }
  if (perishableFilter !== 'all') {
    activeFilters.push({
      id: 'perishable',
      label:
        perishableFilter === 'true'
          ? isOr
            ? 'ପଚନଶୀଳ'
            : 'Perishable'
          : isOr
            ? 'ଅପଚନଶୀଳ'
            : 'Non-Perishable',
      onRemove: () => handlePerishableChange('all'),
    })
  }
  if (selectedDistrict !== 'all') {
    activeFilters.push({
      id: 'district',
      label: activeDistrictObj ? (isOr ? activeDistrictObj.nameOr : activeDistrictObj.name) : selectedDistrict,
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

  const totalCount = catalogProducts.length
  const countSummary = isLoading
    ? t('explore_loading_products')
    : isOr
      ? `${totalCount} ସାମଗ୍ରୀ ମଧ୍ୟରୁ ${filteredAndSortedProducts.length}ଟି ଦେଖାଯାଉଛି`
      : `Showing ${visibleProducts.length} of ${filteredAndSortedProducts.length} matching products (${totalCount} total${dataSource === 'static' ? ' sample items' : ''})`

  const productsSection = (
    <section
      id="explore-products"
      className="scroll-mt-24 bg-surface-container-low border-y border-outline-variant py-gutter-lg lg:py-gutter-xl"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-lg">
        {hasActiveSelection && (
          <div className="flex flex-col gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <nav
                aria-label="Breadcrumb"
                className="flex flex-wrap items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant"
              >
                <Link to="/" className="hover:text-primary transition-colors">
                  {t('nav_home')}
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-outline" aria-hidden="true" />
                <Link to="/explore" className="hover:text-primary transition-colors">
                  {t('nav_shop')}
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-outline" aria-hidden="true" />
                <span className="text-primary" aria-current="page">
                  {headerContext.title}
                </span>
              </nav>

              <button
                type="button"
                onClick={handleResetAll}
                className="font-label text-label-sm text-primary hover:underline"
              >
                {t('explore_back_all_products')}
              </button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs max-w-3xl">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {headerContext.eyebrow && (
                    <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                      {headerContext.eyebrow}
                    </span>
                  )}
                  {headerContext.badge && (
                    <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm">
                      {headerContext.badge}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                  {headerContext.title}
                </h1>
                {headerContext.description && (
                  <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant text-pretty">
                    {headerContext.description}
                  </p>
                )}
              </div>

              <SearchBar
                value={searchQuery}
                onChange={handleSearchChange}
                onSubmit={scrollToCatalog}
                placeholder={t('explore_search_placeholder')}
                ariaLabel={t('explore_search_aria')}
                className="w-full lg:w-80 px-gutter-md py-gutter-xs shrink-0"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <ExploreFiltersSidebar
            categories={categories}
            selectedCategory={highlightedCategoryId}
            onCategoryChange={handleSelectCategory}
            selectedDistrict={selectedDistrict}
            onDistrictChange={handleSelectDistrict}
            fulfillmentFilter={fulfillmentFilter}
            onFulfillmentFilterChange={handleFulfillmentChange}
            perishableFilter={perishableFilter}
            onPerishableFilterChange={handlePerishableChange}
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
            {/* Quick Marketplace Classification & Category Pills */}
            <div
              role="group"
              aria-label={isOr ? 'ଶୀଘ୍ର ଫିଲ୍ଟର' : 'Quick marketplace filters'}
              className="flex flex-wrap items-center gap-gutter-xs"
            >
              {[
                {
                  id: 'all',
                  label: isOr ? 'ସମସ୍ତ ସାମଗ୍ରୀ' : 'All Products',
                  active:
                    selectedCategory === 'all' &&
                    !activeCollection &&
                    fulfillmentFilter === 'all' &&
                    perishableFilter === 'all',
                  onClick: handleResetAll,
                },
                {
                  id: 'mto',
                  label: t('filter_avail_mto'),
                  active: fulfillmentFilter === 'made_to_order',
                  onClick: () =>
                    handleFulfillmentChange(
                      fulfillmentFilter === 'made_to_order' ? 'all' : 'made_to_order'
                    ),
                },
                {
                  id: 'instock',
                  label: t('filter_avail_instock'),
                  active: fulfillmentFilter === 'in_stock',
                  onClick: () =>
                    handleFulfillmentChange(fulfillmentFilter === 'in_stock' ? 'all' : 'in_stock'),
                },
                {
                  id: 'perishable',
                  label: isOr ? 'ପଚନଶୀଳ' : 'Perishable',
                  active: perishableFilter === 'true',
                  onClick: () =>
                    handlePerishableChange(perishableFilter === 'true' ? 'all' : 'true'),
                },
                {
                  id: 'non-perishable',
                  label: isOr ? 'ଅପଚନଶୀଳ' : 'Non-Perishable',
                  active: perishableFilter === 'false',
                  onClick: () =>
                    handlePerishableChange(perishableFilter === 'false' ? 'all' : 'false'),
                },
                {
                  id: 'artifacts',
                  label: isOr ? 'ଓଡ଼ିଶା କଳାକୃତି' : 'Artifacts',
                  active: highlightedCategoryId === 'artifacts',
                  onClick: () =>
                    handleSelectCategory(highlightedCategoryId === 'artifacts' ? 'all' : 'artifacts'),
                },
                {
                  id: 'pattachitra',
                  label: isOr ? 'ପଟ୍ଟଚିତ୍ର' : 'Pattachitra',
                  active: highlightedCategoryId === 'pattachitra',
                  onClick: () =>
                    handleSelectCategory(
                      highlightedCategoryId === 'pattachitra' ? 'all' : 'pattachitra'
                    ),
                },
                {
                  id: 'handicrafts',
                  label: isOr ? 'ହସ୍ତଶିଳ୍ପ' : 'Handicrafts',
                  active: highlightedCategoryId === 'handicrafts',
                  onClick: () =>
                    handleSelectCategory(
                      highlightedCategoryId === 'handicrafts' ? 'all' : 'handicrafts'
                    ),
                },
                {
                  id: 'handloom',
                  label: isOr ? 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର' : 'Handloom & Textiles',
                  active: highlightedCategoryId === 'handloom',
                  onClick: () =>
                    handleSelectCategory(highlightedCategoryId === 'handloom' ? 'all' : 'handloom'),
                },
                {
                  id: 'traditional-food',
                  label: isOr ? 'ପାରମ୍ପରିକ ଖାଦ୍ୟ' : 'Traditional Food',
                  active: highlightedCategoryId === 'traditional-food',
                  onClick: () =>
                    handleSelectCategory(
                      highlightedCategoryId === 'traditional-food' ? 'all' : 'traditional-food'
                    ),
                },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={pill.onClick}
                  aria-pressed={pill.active}
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm border transition-colors duration-state-change ${
                    pill.active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                {!hasActiveSelection && (
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                    {t('explore_list_heading')}
                  </h2>
                )}
                <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {countSummary}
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

            {isLoading ? (
              <div
                aria-busy="true"
                aria-label={t('explore_loading_products')}
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-md lg:gap-gutter-lg"
              >
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-sm animate-pulse"
                  >
                    <div className="aspect-[4/3] w-full rounded-lg bg-surface-container" />
                    <div className="h-4 w-1/3 rounded bg-surface-container" />
                    <div className="h-5 w-3/4 rounded bg-surface-container" />
                    <div className="h-4 w-1/2 rounded bg-surface-container" />
                    <div className="h-10 w-full rounded bg-surface-container mt-gutter-sm" />
                  </div>
                ))}
              </div>
            ) : visibleProducts.length === 0 ? (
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
      </div>
    </section>
  )

  const categoriesSection = (
    <ExploreCategoriesSection
      categories={categories}
      activeCategory={highlightedCategoryId}
      onSelectCategory={handleSelectCategory}
    />
  )

  const collectionsSection = (
    <ExploreCollectionsSection
      onSelectCategory={handleSelectCategory}
      onSelectCollection={handleSelectCollection}
    />
  )

  return (
    <div className="flex flex-col">
      {hasActiveSelection ? (
        <>
          {productsSection}
          {categoriesSection}
          {collectionsSection}
        </>
      ) : (
        <>
          <ExploreHeroSection
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            onSearchSubmit={scrollToCatalog}
          />
          {categoriesSection}
          {collectionsSection}
          {productsSection}
        </>
      )}

      <ExploreDiscoverySections onSelectDistrict={handleSelectDistrict} />
    </div>
  )
}
