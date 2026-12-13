import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, X, ZoomIn } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { normalizeGalleryList } from '../../utils/productImageUtils'
import { SmartImage } from '../ui/SmartImage'

/**
 * Interactive product image gallery with thumbnail switching and zoom lightbox modal.
 * Strictly displays images belonging to the active product, always selecting the primary image first.
 */
export function ProductGallery({
  gallery = [],
  primaryImage = '',
  heritageTag,
  productName,
  fallbackImage = '',
}) {
  const { t } = useLanguage()
  const normalizedGallery = useMemo(
    () => normalizeGalleryList(gallery, productName, primaryImage),
    [gallery, productName, primaryImage]
  )
  const galleryKey = normalizedGallery.map((item) => item.src).join('|')

  const [selection, setSelection] = useState({ key: galleryKey, index: 0 })
  const [zoomOpen, setZoomOpen] = useState(false)

  const activeIndex = selection.key === galleryKey ? selection.index : 0
  const safeIndex = activeIndex < normalizedGallery.length ? activeIndex : 0
  const activeImage = normalizedGallery[safeIndex] || {
    src: primaryImage || '',
    alt: productName,
  }

  useEffect(() => {
    if (!zoomOpen) return undefined
    const handleKey = (event) => {
      if (event.key === 'Escape') setZoomOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [zoomOpen])

  return (
    <div className="lg:col-span-6 flex flex-col gap-gutter-md">
      <div className="relative bg-surface-container-low border border-outline-variant rounded-xl overflow-hidden shadow-[var(--shadow-tactile)]">
        <div className="w-full aspect-[4/3] lg:h-[460px] lg:aspect-auto bg-surface-container-low">
          <SmartImage
            key={activeImage.src || 'empty-hero'}
            src={activeImage.src}
            fallbackSrc={fallbackImage}
            alt={activeImage.alt || productName}
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>

        {heritageTag && (
          <span className="absolute top-gutter-md left-gutter-md inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard font-label text-label-sm">
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{heritageTag}</span>
          </span>
        )}

        {activeImage.src ? (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={t('pd_zoom_aria')}
            className="absolute bottom-gutter-md right-gutter-md inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container font-label text-label-sm transition-colors duration-state-change"
          >
            <ZoomIn className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('pd_click_zoom')}</span>
          </button>
        ) : null}
      </div>

      {normalizedGallery.length > 1 && (
        <div className="grid grid-cols-4 gap-gutter-sm">
          {normalizedGallery.map((item, idx) => {
            const isSelected = idx === safeIndex
            return (
              <button
                key={`${item.src}-${idx}`}
                type="button"
                onClick={() => setSelection({ key: galleryKey, index: idx })}
                aria-label={`${productName} view ${idx + 1}`}
                aria-pressed={isSelected}
                className={`rounded-lg overflow-hidden bg-surface-container-low transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'border-2 border-primary'
                    : 'border border-outline-variant hover:border-primary'
                }`}
              >
                <div className="w-full h-24">
                  <SmartImage
                    src={item.src}
                    fallbackSrc={fallbackImage}
                    alt={item.alt || productName}
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>
            )
          })}
        </div>
      )}

      {zoomOpen && activeImage.src && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} — ${t('pd_zoom_modal_title')}`}
          className="fixed inset-0 z-50 bg-on-surface/80 flex items-center justify-center p-gutter-lg"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full bg-surface border border-outline-variant rounded-xl overflow-hidden p-gutter-md flex flex-col gap-gutter-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-title text-title-md text-on-surface">
                {productName} — {t('pd_zoom_modal_title')}
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label={t('pd_zoom_close')}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="w-full max-h-[75vh] overflow-hidden rounded-lg bg-surface-container-low flex items-center justify-center">
              <SmartImage
                src={activeImage.src}
                fallbackSrc={fallbackImage}
                alt={activeImage.alt || productName}
                loading="eager"
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
