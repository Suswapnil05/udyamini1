import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { ProductGallery } from '../../components/product/ProductGallery'
import { ProductInfoTabs } from '../../components/product/ProductInfoTabs'
import { ProductMakerReviews } from '../../components/product/ProductMakerReviews'
import { ProductPurchasePanel } from '../../components/product/ProductPurchasePanel'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ProductCard } from '../../components/ui/ProductCard'
import { getProductDetailBySlug } from '../../data/productDetailsData'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchMarketplaceProductBySlug } from '../../services/marketplaceService'

/**
 * UDYAMINI Product Details page dynamically driven by `/products/:slug`.
 */
export function ProductDetailsPage() {
  const { slug } = useParams()
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [liveResult, setLiveResult] = useState(() =>
    isSupabaseConfigured
      ? { slug: null, loading: true, product: null }
      : { slug, loading: false, product: getProductDetailBySlug(slug) }
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    let active = true
    fetchMarketplaceProductBySlug(slug)
      .then((res) => {
        if (active) {
          setLiveResult({
            slug,
            loading: false,
            product: res?.product || null,
          })
        }
      })
      .catch(() => {
        if (active) {
          setLiveResult({
            slug,
            loading: false,
            product: getProductDetailBySlug(slug),
          })
        }
      })
    return () => {
      active = false
    }
  }, [slug])

  const isLoadingProduct = isSupabaseConfigured && (liveResult.slug !== slug || liveResult.loading)
  const product =
    liveResult.slug === slug ? liveResult.product : isSupabaseConfigured ? null : getProductDetailBySlug(slug)

  if (isLoadingProduct) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading product details"
        className="max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] lg:h-[460px] rounded-xl bg-surface-container-low border border-outline-variant" />
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <div className="h-6 w-36 rounded bg-surface-container-low" />
            <div className="h-10 w-3/4 rounded bg-surface-container-low" />
            <div className="h-5 w-1/2 rounded bg-surface-container-low" />
            <div className="h-24 w-full rounded bg-surface-container-low" />
          </div>
        </div>
      </section>
    )
  }

  if (!product) {
    return (
      <section className="max-w-3xl mx-auto px-gutter-md py-section">
        <Card variant="tonal" padding="xl" className="flex flex-col items-start gap-gutter-md">
          <span className="font-label text-label-sm text-secondary uppercase">
            {t('pd_not_found_badge')}
          </span>
          <h1 className="font-display text-headline-lg text-on-surface">
            {t('pd_not_found_title')}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {t('pd_not_found_desc')}
          </p>
          <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
            <Button to="/explore" variant="primary">
              {t('nav_shop')}
            </Button>
            <Button to="/" variant="outline">
              {t('nav_home')}
            </Button>
          </div>
        </Card>
      </section>
    )
  }

  const productTitle = isOr ? product.nameOr : product.name
  const categoryTitle = isOr ? product.categoryLabelOr : product.categoryLabel
  const heritageTag = isOr ? product.heritageTagOr : product.heritageTag

  return (
    <div className="flex flex-col">
      {/* 1. Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-sm"
      >
        <ol className="flex flex-wrap items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant">
          <li>
            <Link to="/" className="hover:text-primary transition-colors duration-state-change">
              {t('nav_home')}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-outline" />
          </li>
          <li>
            <Link to="/explore" className="hover:text-primary transition-colors duration-state-change">
              {t('nav_shop')}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-outline" />
          </li>
          <li>
            <Link
              to={`/explore?category=${product.category}`}
              className="hover:text-primary transition-colors duration-state-change"
            >
              {categoryTitle}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-outline" />
          </li>
          <li aria-current="page">
            <span className="text-primary font-semibold">{productTitle}</span>
          </li>
        </ol>
      </nav>

      {/* 2. Primary Product Showcase */}
      <section className="max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg pb-gutter-xl lg:pb-section pt-gutter-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <ProductGallery
            key={`${product.id || product.slug}-gallery`}
            gallery={product.gallery}
            primaryImage={product.image}
            heritageTag={heritageTag}
            productName={productTitle}
            fallbackImage={product.fallbackImage}
          />
          <ProductPurchasePanel key={`${product.id || product.slug}-purchase`} product={product} />
        </div>
      </section>

      {/* 3. Tabbed Info + Specifications */}
      <ProductInfoTabs key={`${product.id || product.slug}-tabs`} product={product} />

      {/* 4. About the Maker + Customer Reviews */}
      <ProductMakerReviews key={`${product.id || product.slug}-maker`} product={product} />

      {/* 5. More Products from This SHG / District */}
      {product.sameSellerProducts.length > 0 && (
        <section
          id="same-seller-products"
          className="max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-xl lg:pt-section"
        >
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg lg:mb-gutter-xl">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                {isOr ? product.seller?.nameOr || product.shgName : product.shgName} • {product.district}
              </span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                {t('pd_more_from_seller')}
              </h2>
            </div>
            <Link
              to={`/explore?district=${product.districtSlug}`}
              className="font-label text-label-lg text-primary hover:underline"
            >
              {t('pd_explore_seller_products')} →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
            {product.sameSellerProducts.map((item) => (
              <ProductCard key={item.id} product={item} cardTone="tonal" />
            ))}
          </div>
        </section>
      )}

      {/* 6. Related Products */}
      <section className="max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg lg:mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('pd_related_eyebrow')}
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              {t('pd_related_heading')}
            </h2>
          </div>
          <Link to="/explore" className="font-label text-label-lg text-primary hover:underline">
            {t('pd_view_all_products')} →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {product.relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} cardTone="surface" />
          ))}
        </div>
      </section>
    </div>
  )
}
