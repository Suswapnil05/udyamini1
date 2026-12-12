import {
  ArrowLeft,
  BarChart3,
  Building2,
  Database,
  Eye,
  FileWarning,
  History,
  ImageOff,
  Package,
  Store,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AdminStorefrontCustomerPreview } from '../../components/admin/storefronts/AdminStorefrontCustomerPreview'
import { AdminStorefrontGovernancePanel } from '../../components/admin/storefronts/AdminStorefrontGovernancePanel'
import {
  StorefrontContentBadge,
  StorefrontLogoAvatar,
  StorefrontVisibilityBadge,
} from '../../components/admin/storefronts/StorefrontStatusBadges'
import {
  ApplicationStatusBadge,
  DataSourceBadge,
} from '../../components/admin/applications/ApplicationStatusBadge'
import {
  ModerationStatusBadge,
  PublishingStatusBadge,
  StockStatusBadge,
} from '../../components/admin/products/ProductStatusBadges'
import { useAdminDemoStorefronts } from '../../hooks/useAdminDemoStorefronts'
import { useLanguage } from '../../hooks/useLanguage'
import { getProductCategoryLabel } from '../../services/adminProductsService'
import {
  fetchAdminStorefrontById,
  STOREFRONT_DATA_SOURCE,
} from '../../services/adminStorefrontsService'
import { formatInr } from '../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'
import { SmartImage } from '../../components/ui/SmartImage'

function ProdThumb({ src, alt }) {
  if (!src) {
    return (
      <span className="w-10 h-10 rounded-lg border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0 text-on-surface-variant">
        <ImageOff className="w-4 h-4" aria-hidden="true" />
      </span>
    )
  }
  return (
    <SmartImage
      src={src}
      fallbackSrc="/images/traditional-pitha-platter.jpg"
      alt={alt}
      className="w-10 h-10 rounded-lg border border-outline-variant object-cover shrink-0 bg-surface"
    />
  )
}

/**
 * Super Admin — SHG Storefront Inspection, Content Review, Visibility & Preview Page
 * Handles `/admin/storefronts/:id` and `/admin/storefronts/:id/preview`.
 */
export function AdminStorefrontDetailsPage({ initialPreview = false }) {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const demoCtx = useAdminDemoStorefronts()

  const sourceParam = searchParams.get('source') || STOREFRONT_DATA_SOURCE.LIVE_BACKEND
  const [previewMode, setPreviewMode] = useState(
    Boolean(initialPreview || searchParams.get('preview') === '1')
  )

  const result = useMemo(
    () =>
      fetchAdminStorefrontById(id, {
        dataSource: sourceParam,
        demoOverrides: demoCtx?.demoOverrides,
      }),
    [id, sourceParam, demoCtx?.demoOverrides]
  )

  const sf = result.storefront
  const backUrl =
    sourceParam === STOREFRONT_DATA_SOURCE.LIVE_BACKEND
      ? '/admin/storefronts'
      : `/admin/storefronts?source=${encodeURIComponent(sourceParam)}`
  const unavail = t('sa_unavailable')

  const handleExitPreview = () => {
    if (initialPreview) {
      navigate(
        `/admin/storefronts/${encodeURIComponent(id || '')}?source=${encodeURIComponent(sourceParam)}`
      )
    } else {
      setPreviewMode(false)
    }
  }

  return (
    <div className="space-y-gutter-lg" data-admsf-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          data-admsf-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('admsf_back_directory')}</span>
        </Link>

        {result.status === 'ok' && sf ? (
          <button
            type="button"
            data-admsf-preview-toggle
            onClick={() => (previewMode ? handleExitPreview() : setPreviewMode(true))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{previewMode ? t('admsf_exit_preview_btn') : t('admsf_preview_btn')}</span>
          </button>
        ) : null}
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-admsf-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admsf_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admsf_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/storefronts"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admsf_back_directory')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !sf ? (
        <section
          data-admsf-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admsf_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admsf_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to={backUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admsf_back_directory')}</span>
          </Link>
        </section>
      ) : previewMode ? (
        <AdminStorefrontCustomerPreview storefront={sf} onExitPreview={handleExitPreview} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Inspection Sections A-E */}
          <div className="lg:col-span-8 min-w-0 space-y-gutter-lg">
            {/* Section A: Storefront Identity */}
            <section
              data-admsf-sec-identity
              className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
            >
              <div className="h-36 w-full bg-surface-container-low relative overflow-hidden border-b border-outline-variant">
                <SmartImage
                  src={sf.coverImage}
                  fallbackSrc="/images/traditional-pitha-platter.jpg"
                  alt={sf.storefrontName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-gutter-lg space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
                  <div className="flex items-start gap-3 min-w-0">
                    <StorefrontLogoAvatar
                      src={sf.logoImage}
                      name={sf.storefrontName}
                      sizeClass="w-14 h-14"
                    />
                    <div className="space-y-1 min-w-0">
                      <h1 className="font-headline font-semibold text-xl sm:text-2xl text-on-surface">
                        {sf.storefrontName}
                      </h1>
                      {sf.storefrontNameOr ? (
                        <p lang="or" className="text-sm font-medium text-secondary">
                          {sf.storefrontNameOr}
                        </p>
                      ) : null}
                      <p className="text-xs text-on-surface-variant">
                        {t('admo_fld_shg')}:{' '}
                        <Link
                          to={`/admin/shgs/${encodeURIComponent(sf.shgId)}?source=${encodeURIComponent(sourceParam)}`}
                          data-admsf-detail-shg-link={sf.shgId}
                          className="font-semibold text-primary hover:underline"
                        >
                          {sf.shgName}
                        </Link>{' '}
                        • <span className="font-mono">{sf.applicationId}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <DataSourceBadge dataSource={sf.dataSource} />
                    <ApplicationStatusBadge status={sf.verificationStatus} />
                    <StorefrontVisibilityBadge status={sf.visibilityStatus} />
                    <StorefrontContentBadge status={sf.contentReviewStatus} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase text-on-surface-variant">
                      {t('admsf_fld_desc_en')}
                    </p>
                    <p className="text-on-surface leading-relaxed">
                      {sf.descriptionEn || t('adma_not_provided')}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase text-on-surface-variant">
                      {t('admsf_fld_desc_or')}
                    </p>
                    <p lang="or" className="text-on-surface leading-relaxed">
                      {sf.descriptionOr || t('adma_not_provided')}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section B & C: SHG Info + Presentation Link */}
            <section
              data-admsf-sec-shg-info
              className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admsf_sec_shg_info')}</span>
                </h2>
                <button
                  type="button"
                  data-admsf-open-preview-btn
                  onClick={() => setPreviewMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/40 bg-surface-container text-primary text-xs font-semibold hover:bg-primary hover:text-on-primary cursor-pointer transition-colors"
                >
                  <Store className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('admsf_open_cust_preview')}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('adma_col_district')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5">
                    {sf.block ? `${sf.district} (${sf.block})` : sf.district}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admsf_col_members')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5 tabular-nums">
                    {sf.memberCount > 0 ? sf.memberCount : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('adma_fld_est_year')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5 tabular-nums">
                    {sf.establishedYear || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admsf_fld_shg_type')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5">{sf.shgCategoryLabel}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admsf_fld_pub_email')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5 truncate">
                    {sf.publicEmail || t('adma_not_provided')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admsf_fld_cats')}
                  </p>
                  <p className="font-medium text-on-surface mt-0.5 truncate">
                    {sf.categories.length > 0
                      ? sf.categories.map((c) => getProductCategoryLabel(c, language)).join(', ')
                      : '—'}
                  </p>
                </div>
              </div>
            </section>

            {/* Section D: Storefront Product Catalogue (Strict Ownership) */}
            <section
              data-admsf-sec-products
              className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
            >
              <div className="p-gutter-lg border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admsf_sec_products')}</span>
                </h2>
                <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                  {t('admsf_prod_counts_chip')
                    .replace('{pub}', String(sf.publishedProductCount))
                    .replace('{total}', String(sf.totalProductCount))}
                </span>
              </div>

              {sf.products.length === 0 ? (
                <p data-admsf-prods-empty className="p-gutter-lg text-xs text-on-surface-variant">
                  {t('admsf_no_products')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[10px] uppercase text-on-surface-variant">
                        <th className="py-2.5 pl-4 pr-2 font-semibold">{t('admp_col_product')}</th>
                        <th className="py-2.5 px-2 font-semibold">{t('admsf_col_category')}</th>
                        <th className="py-2.5 px-2 font-semibold text-right">{t('admc_col_price')}</th>
                        <th className="py-2.5 px-2 font-semibold">{t('admp_col_stock')}</th>
                        <th className="py-2.5 px-2 font-semibold">{t('admp_col_pub')}</th>
                        <th className="py-2.5 pl-2 pr-4 font-semibold">{t('admp_col_mod')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {sf.products.map((p) => (
                        <tr key={p.id} data-admsf-prod-row={p.id}>
                          <td className="py-2.5 pl-4 pr-2 max-w-[210px]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ProdThumb src={p.images?.[0]?.src || ''} alt={p.nameEn} />
                              <div className="min-w-0">
                                <Link
                                  to={`/admin/products/${encodeURIComponent(p.id)}?source=${encodeURIComponent(sourceParam)}`}
                                  data-admsf-prod-link={p.id}
                                  className="font-semibold text-primary hover:underline block truncate"
                                >
                                  {language === 'or' && p.nameOr ? p.nameOr : p.nameEn}
                                </Link>
                                <span className="text-[10px] font-mono text-on-surface-variant">
                                  {p.id}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {getProductCategoryLabel(p.category, language)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold tabular-nums">
                            {formatInr(p.price)}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <StockStatusBadge status={p.stockStatus} />
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <PublishingStatusBadge status={p.publishingStatus} />
                          </td>
                          <td className="py-2.5 pl-2 pr-4 whitespace-nowrap">
                            <ModerationStatusBadge status={p.moderationStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Section E: Honest Performance & Reviews + Audit History */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <section
                data-admsf-sec-perf
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
              >
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
                  <BarChart3 className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admsf_sec_perf')}</span>
                </h2>
                <dl className="space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admsf_col_pub_prods')}</dt>
                    <dd className="font-semibold text-on-surface">
                      {sf.performance.publishedProducts}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('adms_col_orders')}</dt>
                    <dd className="font-semibold text-on-surface">
                      {sf.performance.totalOrders !== null ? sf.performance.totalOrders : unavail}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admo_kpi_delivered')}</dt>
                    <dd className="font-semibold text-on-surface">
                      {sf.performance.deliveredOrders !== null
                        ? sf.performance.deliveredOrders
                        : unavail}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admsf_perf_gross_sales')}</dt>
                    <dd className="font-semibold text-on-surface">
                      {sf.performance.grossMarketplaceSales !== null
                        ? formatInr(sf.performance.grossMarketplaceSales)
                        : unavail}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admo_kpi_paid_settle')}</dt>
                    <dd className="font-semibold text-primary">
                      {sf.performance.actualPaidSettlements !== null
                        ? formatInr(sf.performance.actualPaidSettlements)
                        : unavail}
                    </dd>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-outline-variant">
                    <dt className="text-on-surface-variant">{t('admsf_perf_reviews')}</dt>
                    <dd data-admsf-reviews-val className="font-semibold text-tertiary">
                      {sf.performance.customerRating !== null
                        ? `${sf.performance.customerRating} (${sf.performance.reviewCount})`
                        : unavail}
                    </dd>
                  </div>
                </dl>
                <p className="text-[11px] text-on-surface-variant pt-1">
                  {t('admo_fin_honest_note')}
                </p>
              </section>

              <section
                data-admsf-sec-history
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
              >
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
                  <History className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admsf_sec_history')}</span>
                </h2>
                {sf.history.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">{t('admsf_history_empty')}</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {sf.history.map((h) => (
                      <li
                        key={h.id}
                        className="rounded-lg border border-outline-variant bg-surface-container-low/60 px-3 py-2 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[10px] uppercase text-primary">
                            {h.action || h.type}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {h.timestamp ? formatOrderDate(h.timestamp, language, true) : ''}
                          </span>
                        </div>
                        <p className="text-on-surface">
                          {h.noteText || (h.labelKey ? t(h.labelKey) : '') || h.reasonText || '—'}
                        </p>
                        {h.reasonText && (h.noteText || h.labelKey) ? (
                          <p className="text-[11px] text-secondary">{h.reasonText}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Right Visibility & Content Review Sidebar */}
          <div className="lg:col-span-4 min-w-0">
            <AdminStorefrontGovernancePanel
              key={sf.id}
              storefront={sf}
              canMutate={result.canMutate}
              onDemoVisibilityChange={(sfId, vis, reason) =>
                demoCtx?.recordDemoVisibilityChange(sfId, vis, reason)
              }
              onDemoContentReview={(sfId, dec, reason, note) =>
                demoCtx?.recordDemoContentReview(sfId, dec, reason, note)
              }
            />
          </div>
        </div>
      )}
    </div>
  )
}
