import { X } from 'lucide-react'
import { getCategoryFallbackImage, SELLER_PRODUCT_CATEGORIES } from '../../../data/sellerProductsData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'
import { SmartImage } from '../../ui/SmartImage'

/**
 * Full details preview modal for a seller-owned product listing.
 */
export function SellerProductPreviewModal({ product, onClose }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  if (!product) return null

  const catObj = SELLER_PRODUCT_CATEGORIES.find((c) => c.value === product.category)
  const catLabel = catObj ? (isOr ? catObj.labelOr : catObj.label) : product.category
  const fallbackImg = getCategoryFallbackImage(product.category)
  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [{ id: 'fallback', name: product.nameEn, previewUrl: fallbackImg }]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-preview-title"
      data-sp-preview-modal
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-md"
    >
      <div className="bg-surface border border-outline-variant rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-gutter-lg space-y-gutter-md shadow-tactile">
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-3">
          <div className="space-y-1">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                product.status === 'published'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-tertiary-container text-on-tertiary-container'
              }`}
            >
              {product.status === 'published' ? t('sp_status_published') : t('sp_status_draft')}
            </span>
            <h2 id="sp-preview-title" className="font-display font-bold text-3xl text-on-surface">
              {product.nameEn}
            </h2>
            {product.nameOr ? (
              <p lang="or" className="text-odia-body text-primary font-semibold">
                {product.nameOr}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('sp_preview_close')}
            className="w-9 h-9 rounded-full border border-outline-variant inline-flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Images Gallery */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {images.map((img, index) => (
            <div
              key={img.id || index}
              className="aspect-square rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low"
            >
              <SmartImage
                src={img.previewUrl || fallbackImg}
                fallbackSrc={fallbackImg}
                alt={img.name || product.nameEn}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>

        {/* Pricing & Inventory */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-xs text-on-surface-variant block">{t('sp_price')}</span>
            <span className="font-title font-bold text-xl text-primary tabular-nums">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </span>
            {product.originalPrice ? (
              <span className="ml-2 text-xs text-on-surface-variant line-through tabular-nums">
                ₹{Number(product.originalPrice).toLocaleString('en-IN')}
              </span>
            ) : null}
          </div>

          <div>
            <span className="text-xs text-on-surface-variant block">{t('sp_stock')}</span>
            <span className="font-title font-semibold text-base text-on-surface tabular-nums">
              {product.stockQuantity}
            </span>
          </div>

          <div>
            <span className="text-xs text-on-surface-variant block">{t('sp_category')}</span>
            <span className="font-semibold text-on-surface">{catLabel}</span>
          </div>

          <div>
            <span className="text-xs text-on-surface-variant block">{t('sp_sku')}</span>
            <span className="font-semibold text-on-surface tabular-nums">
              {product.sku || '—'}
            </span>
          </div>
        </div>

        {/* Bilingual Descriptions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-1">
            <span className="text-xs font-semibold text-secondary">{t('sp_desc_en')}</span>
            <p className="text-on-surface leading-relaxed">{product.descriptionEn}</p>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 space-y-1">
            <span className="text-xs font-semibold text-secondary">{t('sp_desc_or')}</span>
            <p lang="or" className="text-odia-body text-on-surface leading-relaxed">
              {product.descriptionOr}
            </p>
          </div>
        </div>

        {/* Craft & Storage Details */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="border border-outline-variant rounded-xl p-3">
            <dt className="text-xs text-on-surface-variant">{t('sp_ingredients')}</dt>
            <dd className="font-medium text-on-surface">{product.ingredients}</dd>
          </div>
          <div className="border border-outline-variant rounded-xl p-3">
            <dt className="text-xs text-on-surface-variant">{t('sp_weight_size')}</dt>
            <dd className="font-medium text-on-surface">{product.weightSize}</dd>
          </div>
          <div className="border border-outline-variant rounded-xl p-3">
            <dt className="text-xs text-on-surface-variant">{t('sp_craft_details')}</dt>
            <dd className="font-medium text-on-surface">{product.craftDetails}</dd>
          </div>
          <div className="border border-outline-variant rounded-xl p-3">
            <dt className="text-xs text-on-surface-variant">
              {t('sp_shelf_life')} / {t('sp_packaging')}
            </dt>
            <dd className="font-medium text-on-surface">
              {product.shelfLife} • {product.packaging}
            </dd>
          </div>
        </dl>

        <div className="flex justify-end pt-2 border-t border-outline-variant">
          <Button type="button" variant="primary" size="md" onClick={onClose}>
            {t('sp_preview_close')}
          </Button>
        </div>
      </div>
    </div>
  )
}
