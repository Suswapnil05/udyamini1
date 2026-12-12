import {
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  FileText,
  History,
  ImageOff,
  IndianRupee,
  ShieldAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { getProductCategoryLabel } from '../../../services/adminProductsService'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import {
  ApplicationStatusBadge,
  DataSourceBadge,
} from '../applications/ApplicationStatusBadge'
import {
  ModerationStatusBadge,
  PublishingStatusBadge,
  StockStatusBadge,
} from './ProductStatusBadges'

function InfoBlock({ label, value }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
        {label}
      </p>
      <p className="text-xs sm:text-sm font-medium text-on-surface break-words">{value || '—'}</p>
    </div>
  )
}

/**
 * Sections A through F of `/admin/products/:id`:
 * A. Product Overview & Gallery (graceful fallback on missing/expired images)
 * B. Pricing & Inventory
 * C. Bilingual Product Description & Craft Specifications
 * D. SHG / Seller Information (deep-linked to `/admin/shgs/:id`)
 * E. Product Performance (clearly distinguishing Orders vs Units Sold; Delivered != Paid)
 * F. Genuine Moderation History
 */
export function AdminProductDetailSections({
  product,
  dataSource,
  moderationStatus,
  extraHistory,
}) {
  const { language, t } = useLanguage()
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [failedUrls, setFailedUrls] = useState({})

  const images = product.images || []
  const selectedImg = images[activeImgIdx] || null
  const canRenderImg = Boolean(
    selectedImg &&
      selectedImg.src &&
      selectedImg.availability !== 'expired_blob' &&
      !failedUrls[selectedImg.src]
  )

  const perf = product.performance
  const allHistory = [...(product.moderationHistory || []), ...(extraHistory || [])]
  const unavail = t('sa_unavailable')

  return (
    <div className="space-y-gutter-lg">
      {/* SECTION A — PRODUCT OVERVIEW */}
      <section
        data-admp-sec-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                {product.id}
              </span>
              {product.sku ? (
                <span className="font-mono text-[11px] text-on-surface-variant">
                  SKU: {product.sku}
                </span>
              ) : null}
              <DataSourceBadge dataSource={product.dataSource} />
            </div>

            <h1 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">
              {product.nameEn}
            </h1>
            {product.nameOr ? (
              <p className="font-odia text-base text-primary font-medium">{product.nameOr}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PublishingStatusBadge status={product.publishingStatus} />
            <ModerationStatusBadge status={moderationStatus} />
            <StockStatusBadge status={product.stockStatus} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Genuine Product Gallery with Graceful Fallback */}
          <div className="md:col-span-5 space-y-2.5" data-admp-gallery>
            {images.length === 0 ? (
              <div
                data-admp-img-fallback="none"
                className="aspect-[4/3] rounded-xl border border-dashed border-outline bg-surface-container-low flex flex-col items-center justify-center p-4 text-center gap-2 text-xs text-on-surface-variant"
              >
                <ImageOff className="w-6 h-6 text-on-surface-variant" aria-hidden="true" />
                <span>{t('admp_img_none')}</span>
              </div>
            ) : canRenderImg ? (
              <div className="aspect-[4/3] rounded-xl border border-outline-variant overflow-hidden bg-surface-container-low">
                <img
                  src={selectedImg.src}
                  alt={product.nameEn}
                  onError={() =>
                    setFailedUrls((prev) => ({ ...prev, [selectedImg.src]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div
                data-admp-img-fallback="expired_blob"
                className="aspect-[4/3] rounded-xl border border-dashed border-mustard bg-tertiary-container/30 flex flex-col items-center justify-center p-4 text-center gap-2 text-xs text-on-tertiary-container"
              >
                <ShieldAlert className="w-6 h-6 text-tertiary" aria-hidden="true" />
                <span className="font-semibold">{selectedImg?.name}</span>
                <span>{t('admp_img_expired_msg')}</span>
              </div>
            )}

            {images.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`w-14 h-12 rounded-lg border overflow-hidden cursor-pointer ${
                      idx === activeImgIdx
                        ? 'border-primary ring-2 ring-primary/25'
                        : 'border-outline-variant'
                    }`}
                  >
                    {img.src && img.availability !== 'expired_blob' && !failedUrls[img.src] ? (
                      <img src={img.src} alt={img.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="w-full h-full flex items-center justify-center bg-surface-container-low text-on-surface-variant">
                        <ImageOff className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Category & Timeline Metadata */}
          <div className="md:col-span-7 grid grid-cols-2 gap-4">
            <InfoBlock
              label={t('admp_col_cat')}
              value={getProductCategoryLabel(product.category, language)}
            />
            <InfoBlock
              label={t('admp_fld_subcat')}
              value={product.subcategory || t('adma_not_provided')}
            />
            <InfoBlock
              label={t('admp_col_created')}
              value={
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  {product.createdAt ? formatOrderDate(product.createdAt, language) : '—'}
                </span>
              }
            />
            <InfoBlock
              label={t('admp_fld_updated')}
              value={product.updatedAt ? formatOrderDate(product.updatedAt, language) : '—'}
            />
          </div>
        </div>
      </section>

      {/* SECTION B — PRICING & INVENTORY */}
      <section
        data-admp-sec-pricing
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <IndianRupee className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admp_sec_pricing')}</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <InfoBlock label={t('admp_fld_sell_price')} value={formatInr(product.price)} />
          <InfoBlock
            label={t('admp_fld_orig_price')}
            value={product.originalPrice ? formatInr(product.originalPrice) : t('adma_not_provided')}
          />
          <InfoBlock label={t('admp_col_stock')} value={String(product.stockQuantity)} />
          <InfoBlock
            label={t('admp_fld_weight')}
            value={product.weightSize || t('adma_not_provided')}
          />
          <InfoBlock
            label={t('admp_fld_packaging')}
            value={product.packaging || t('adma_not_provided')}
          />
          <InfoBlock
            label={t('admp_fld_shipping')}
            value={product.shippingInfo || t('adma_not_provided')}
          />
        </div>
      </section>

      {/* SECTION C — PRODUCT DESCRIPTION & SPECIFICATIONS */}
      <section
        data-admp-sec-description
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <FileText className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admp_sec_desc')}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoBlock
            label={t('admp_fld_desc_en')}
            value={product.descriptionEn || t('adma_not_provided')}
          />
          <InfoBlock
            label={t('admp_fld_desc_or')}
            value={product.descriptionOr || t('adma_not_provided')}
          />
          <InfoBlock
            label={t('bs_dw_ingredients')}
            value={product.ingredients || t('adma_not_provided')}
          />
          <InfoBlock
            label={t('admp_fld_craft')}
            value={product.craftDetails || t('adma_not_provided')}
          />
          <div className="sm:col-span-2">
            <InfoBlock
              label={t('admp_fld_shelf')}
              value={product.shelfLife || t('adma_not_provided')}
            />
          </div>
        </div>
      </section>

      {/* SECTION D — SHG / SELLER INFORMATION */}
      <section
        data-admp-sec-seller
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admp_sec_seller')}</span>
          </h2>
          {product.shgId ? (
            <Link
              to={`/admin/shgs/${encodeURIComponent(product.shgId)}?source=${encodeURIComponent(dataSource)}`}
              data-admp-detail-shg-link={product.shgId}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>{t('admp_open_shg_profile')}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <InfoBlock label={t('adms_col_shg_name')} value={product.shgName} />
          <InfoBlock label={t('adms_col_ids')} value={product.shgId || product.applicationId || '—'} />
          <InfoBlock label={t('adms_col_district')} value={product.district} />
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
              {t('adms_col_verif')}
            </p>
            <ApplicationStatusBadge status={product.sellerVerificationStatus} />
          </div>
        </div>
      </section>

      {/* SECTION E — PRODUCT PERFORMANCE */}
      <section
        data-admp-sec-performance
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="pb-2 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admp_sec_perf')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('admp_sec_perf_note')}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { id: 'orders', label: t('admp_perf_orders'), val: String(perf.totalOrders) },
            { id: 'units', label: t('admp_perf_units'), val: String(perf.unitsSold) },
            { id: 'delivered', label: t('admp_perf_deliv'), val: String(perf.deliveredUnits) },
            { id: 'cancelled', label: t('admp_perf_canc'), val: String(perf.cancelledUnits) },
            { id: 'sales', label: t('admp_perf_sales'), val: formatInr(perf.grossSales) },
            {
              id: 'rating',
              label: t('admp_perf_rating'),
              val: perf.rating !== null ? `${perf.rating} (${perf.reviewCount})` : unavail,
              muted: perf.rating === null,
            },
          ].map((m) => (
            <div
              key={m.id}
              data-admp-perf={m.id}
              className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 space-y-1"
            >
              <p className="text-[11px] font-semibold text-on-surface-variant leading-tight">
                {m.label}
              </p>
              <p
                className={`font-headline font-bold tabular-nums ${
                  m.muted ? 'text-base text-tertiary' : 'text-xl text-on-surface'
                }`}
              >
                {m.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION F — GENUINE MODERATION HISTORY */}
      <section
        data-admp-sec-history
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <History className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('admp_sec_history')}</span>
        </h2>

        {allHistory.length === 0 ? (
          <div
            data-admp-history-empty
            className="rounded-xl border border-dashed border-outline bg-surface-container-low p-4 text-xs text-on-surface-variant"
          >
            {t('admp_history_empty')}
          </div>
        ) : (
          <ul className="space-y-2">
            {allHistory.map((evt) => (
              <li
                key={evt.id}
                data-admp-history-item={evt.id}
                className="rounded-xl border border-outline-variant bg-surface-container-low/60 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <ModerationStatusBadge status={evt.status} />
                    {evt.isDemoData ? (
                      <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                        {t('adm_demo_short')}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-medium text-on-surface pt-0.5">
                    {evt.noteKey ? t(evt.noteKey) : evt.noteText}
                  </p>
                  {evt.reasonText ? (
                    <p className="text-[11px] text-secondary">{evt.reasonText}</p>
                  ) : null}
                </div>
                <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                  {evt.timestamp ? formatOrderDate(evt.timestamp, language) : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
