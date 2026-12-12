import {
  ArrowLeft,
  Building2,
  Database,
  FileWarning,
  FolderTree,
  History,
  Info,
  Package,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AdminCategoryDependencyPanel } from '../../components/admin/categories/AdminCategoryDependencyPanel'
import {
  AdminCategoryReviewBadge,
  AdminCategoryStatusBadge,
  AdminCategoryVisual,
} from '../../components/admin/categories/CategoryStatusBadge'
import { DataSourceBadge } from '../../components/admin/applications/ApplicationStatusBadge'
import { useAdminDemoCategories } from '../../hooks/useAdminDemoCategories'
import { useLanguage } from '../../hooks/useLanguage'
import { CATEGORY_DATA_SOURCE, fetchAdminCategoryById } from '../../services/adminCategoriesService'
import { formatInr } from '../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'

/**
 * Super Admin — Category Detail, Hierarchy, Assigned Products & Safe Delete Page (/admin/categories/:id).
 */
export function AdminCategoryDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const demoCtx = useAdminDemoCategories()

  const sourceParam = searchParams.get('source') || CATEGORY_DATA_SOURCE.LIVE_BACKEND

  const result = useMemo(
    () =>
      fetchAdminCategoryById(id, {
        dataSource: sourceParam,
        demoCategories: demoCtx?.demoCategories,
        demoProductReassignments: demoCtx?.demoProductReassignments,
      }),
    [id, sourceParam, demoCtx?.demoCategories, demoCtx?.demoProductReassignments]
  )

  const cat = result.category
  const backUrl =
    sourceParam === CATEGORY_DATA_SOURCE.LIVE_BACKEND
      ? '/admin/categories'
      : `/admin/categories?source=${encodeURIComponent(sourceParam)}`

  const handleDeleteDemo = (catId) => {
    if (!result.canMutate) return
    demoCtx?.deleteDemoCategory(catId)
    navigate('/admin/categories?source=illustrative_demo')
  }

  return (
    <div className="space-y-gutter-lg" data-admc-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          data-admc-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('admc_back_directory')}</span>
        </Link>
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-admc-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admc_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admc_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admc_back_directory')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !cat ? (
        <section
          data-admc-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admc_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admc_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to={backUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admc_back_directory')}</span>
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Main Left Column */}
          <div className="lg:col-span-8 min-w-0 space-y-gutter-lg">
            {/* Overview Card */}
            <section
              data-admc-sec-overview
              className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
                <div className="flex items-start gap-3 min-w-0">
                  <AdminCategoryVisual image={cat.image} icon={cat.icon} alt={cat.nameEn} />
                  <div className="space-y-1 min-w-0">
                    <h1 className="font-headline font-semibold text-xl sm:text-2xl text-on-surface">
                      {cat.nameEn}
                    </h1>
                    {cat.nameOr ? (
                      <p lang="or" className="text-sm font-medium text-secondary">
                        {cat.nameOr}
                      </p>
                    ) : null}
                    <p className="text-[11px] font-mono text-on-surface-variant">
                      ID: {cat.id} • Slug: /{cat.slug} • {t('admc_order_short')} #{cat.displayOrder}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <DataSourceBadge dataSource={cat.dataSource} />
                  <AdminCategoryStatusBadge status={cat.status} />
                  <AdminCategoryReviewBadge reviewStatus={cat.reviewStatus} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    {t('admc_fld_desc_en')}
                  </p>
                  <p className="text-on-surface leading-relaxed">
                    {cat.descriptionEn || t('adma_not_provided')}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    {t('admc_fld_desc_or')}
                  </p>
                  <p lang="or" className="text-on-surface leading-relaxed">
                    {cat.descriptionOr || t('adma_not_provided')}
                  </p>
                </div>
              </div>

              {/* SEO Metadata & Inactive Behavior Notice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-outline-variant text-xs">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-on-surface-variant">
                    {t('admc_fld_seo_title')}
                  </p>
                  <p className="text-on-surface font-medium mt-0.5">
                    {cat.seoTitle || t('adma_not_provided')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-on-surface-variant">
                    {t('admc_fld_seo_desc')}
                  </p>
                  <p className="text-on-surface mt-0.5">
                    {cat.seoDescription || t('adma_not_provided')}
                  </p>
                </div>
              </div>

              {cat.status !== 'active' ? (
                <div
                  data-admc-inactive-policy
                  className="rounded-xl border border-mustard/60 bg-tertiary-container/45 px-3 py-2.5 text-[11px] text-on-tertiary-container flex items-start gap-2"
                >
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('admc_inactive_policy_note')}</span>
                </div>
              ) : null}
            </section>

            {/* Hierarchy (Parent & Child Subcategories) */}
            <section
              data-admc-sec-hierarchy
              className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
            >
              <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
                <FolderTree className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>{t('admc_sec_hierarchy')}</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 space-y-1">
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admc_col_parent')}
                  </p>
                  {result.parentCategory ? (
                    <Link
                      to={`/admin/categories/${encodeURIComponent(result.parentCategory.id)}?source=${encodeURIComponent(sourceParam)}`}
                      data-admc-parent-link={result.parentCategory.id}
                      className="font-semibold text-sm text-primary hover:underline block"
                    >
                      {language === 'or' && result.parentCategory.nameOr
                        ? result.parentCategory.nameOr
                        : result.parentCategory.nameEn}
                    </Link>
                  ) : (
                    <p className="text-on-surface-variant">{t('admc_top_level')}</p>
                  )}
                </div>

                <div className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase text-on-surface-variant">
                    {t('admc_child_subcats')} ({result.childCategories.length})
                  </p>
                  {result.childCategories.length === 0 ? (
                    <p className="text-on-surface-variant">{t('admc_no_children')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {result.childCategories.map((child) => (
                        <Link
                          key={child.id}
                          to={`/admin/categories/${encodeURIComponent(child.id)}?source=${encodeURIComponent(sourceParam)}`}
                          data-admc-child-link={child.id}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg border border-primary/35 bg-surface text-primary font-semibold text-[11px] hover:bg-primary hover:text-on-primary transition-colors"
                        >
                          {language === 'or' && child.nameOr ? child.nameOr : child.nameEn}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Assigned Products & Publication Status Breakdown */}
            <section
              data-admc-sec-products
              className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
            >
              <div className="p-gutter-lg border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admc_sec_products')}</span>
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface">
                    {t('admc_prod_total')}: {result.assignedProducts.length}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container border border-primary/35">
                    {t('admp_pub_published')}: {cat.publishedProductCount}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard/60">
                    {t('admp_pub_unpublished')}: {cat.unpublishedProductCount}
                  </span>
                </div>
              </div>

              {result.assignedProducts.length === 0 ? (
                <p className="p-gutter-lg text-xs text-on-surface-variant">
                  {t('admc_no_assigned_products')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[10px] uppercase text-on-surface-variant">
                        <th className="py-2.5 pl-4 pr-2 font-semibold">{t('admp_col_product')}</th>
                        <th className="py-2.5 px-2 font-semibold">{t('admc_col_shg')}</th>
                        <th className="py-2.5 px-2 font-semibold">{t('admp_col_pub')}</th>
                        <th className="py-2.5 pl-2 pr-4 font-semibold text-right">
                          {t('admc_col_price')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {result.assignedProducts.map((p) => (
                        <tr key={p.id} data-admc-prod-row={p.id}>
                          <td className="py-2.5 pl-4 pr-2">
                            <Link
                              to={`/admin/products/${encodeURIComponent(p.id)}?source=${encodeURIComponent(sourceParam)}`}
                              data-admc-prod-link={p.id}
                              className="font-semibold text-primary hover:underline block"
                            >
                              {language === 'or' && p.nameOr ? p.nameOr : p.nameEn}
                            </Link>
                            <span className="text-[10px] font-mono text-on-surface-variant">
                              {p.id}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-on-surface">{p.shgName}</td>
                          <td className="py-2.5 px-2">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                p.publishingStatus === 'published'
                                  ? 'bg-primary-container text-on-primary-container border-primary/35'
                                  : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
                              }`}
                            >
                              {t(`admp_pub_${p.publishingStatus}`)}
                            </span>
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right font-semibold tabular-nums text-on-surface">
                            {formatInr(p.price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* SHG Breakdown & Genuine History */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <section
                data-admc-sec-shgs
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
              >
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
                  <Building2 className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admc_sec_shgs')}</span>
                </h2>
                {result.shgBreakdown.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">{t('admc_no_shg_assigned')}</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {result.shgBreakdown.map((shg, i) => (
                      <li
                        key={`${shg.shgId}-${i}`}
                        className="rounded-lg border border-outline-variant bg-surface-container-low/60 px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          {shg.shgId ? (
                            <Link
                              to={`/admin/shgs/${encodeURIComponent(shg.shgId)}?source=${encodeURIComponent(sourceParam)}`}
                              className="font-semibold text-primary hover:underline block truncate"
                            >
                              {shg.shgName}
                            </Link>
                          ) : (
                            <span className="font-semibold text-on-surface block truncate">
                              {shg.shgName}
                            </span>
                          )}
                          <span className="text-[11px] text-on-surface-variant">
                            {shg.district}
                          </span>
                        </div>
                        <span className="font-bold text-on-surface tabular-nums shrink-0">
                          {shg.productCount} {t('admc_products_unit')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section
                data-admc-sec-history
                className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
              >
                <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
                  <History className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admc_sec_history')}</span>
                </h2>
                {!Array.isArray(cat.history) || cat.history.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">{t('admc_history_empty')}</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {cat.history.map((h) => (
                      <li
                        key={h.id}
                        className="rounded-lg border border-outline-variant bg-surface-container-low/60 px-3 py-2 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[10px] uppercase text-primary">
                            {h.action}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {formatOrderDate(h.timestamp, language, true)}
                          </span>
                        </div>
                        <p className="text-on-surface">
                          {h.noteKey ? t(h.noteKey) : h.note || '—'}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Right Governance, Reassignment & Delete Column */}
          <div className="lg:col-span-4 min-w-0">
            <AdminCategoryDependencyPanel
              key={cat.id}
              category={cat}
              allCategories={result.allCategories}
              assignedProducts={result.assignedProducts}
              dataSource={sourceParam}
              canMutate={result.canMutate}
              onToggleStatus={(cid) => demoCtx?.toggleDemoCategoryStatus(cid)}
              onReassignProducts={(pids, targetId) =>
                demoCtx?.reassignDemoCategoryProducts(pids, targetId)
              }
              onDeleteCategory={handleDeleteDemo}
            />
          </div>
        </div>
      )}
    </div>
  )
}
