import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Database,
  FolderTree,
  Pencil,
  Power,
  RefreshCw,
  Tags,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { CATEGORY_STATUS } from '../../../services/adminCategoriesService'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import {
  AdminCategoryReviewBadge,
  AdminCategoryStatusBadge,
  AdminCategoryVisual,
} from './CategoryStatusBadge'

function flattenHierarchyRows(allCategories, filteredIds, collapsedIds) {
  const childrenByParent = new Map()
  const allIds = new Set(allCategories.map((c) => c.id))

  allCategories.forEach((cat) => {
    const pid = cat.parentId && allIds.has(cat.parentId) ? cat.parentId : '__root__'
    if (!childrenByParent.has(pid)) childrenByParent.set(pid, [])
    childrenByParent.get(pid).push(cat)
  })

  for (const [, list] of childrenByParent) {
    list.sort((a, b) => (a.displayOrder || 999) - (b.displayOrder || 999))
  }

  const result = []
  const visit = (parentKey, depth) => {
    const list = childrenByParent.get(parentKey) || []
    list.forEach((cat) => {
      const children = childrenByParent.get(cat.id) || []
      const matchesSelfOrDesc =
        filteredIds.has(cat.id) || children.some((ch) => filteredIds.has(ch.id))
      if (!matchesSelfOrDesc) return

      result.push({ category: cat, depth, hasChildren: children.length > 0 })
      if (children.length > 0 && !collapsedIds.has(cat.id)) {
        visit(cat.id, depth + 1)
      }
    })
  }
  visit('__root__', 0)
  return result
}

/**
 * Super Admin Categories Directory Table & Expandable Parent-Child Hierarchy Tree.
 */
export function AdminCategoriesTable({
  status,
  dataSource,
  viewMode,
  rows,
  allCategories,
  filteredCategories,
  totalFiltered,
  page,
  pageSize,
  totalPages,
  canMutate,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onSwitchToDemo,
  onToggleDemoStatus,
  onMoveDemoOrder,
}) {
  const { language, t } = useLanguage()
  const [collapsedIds, setCollapsedIds] = useState(() => new Set())

  const toggleExpand = (catId) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(catId)) next.delete(catId)
      else next.add(catId)
      return next
    })
  }

  if (status === 'loading') {
    return (
      <section
        data-admc-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('admc_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-admc-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('admc_error_title')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-admc-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admc_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('admc_unavail_desc')}
          </p>
        </div>
        <button
          type="button"
          data-admc-try-demo-btn
          onClick={onSwitchToDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
        >
          <span>{t('admc_switch_demo_cta')}</span>
        </button>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-admc-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <Tags className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('admc_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('admc_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-admc-clear-filters
            onClick={onClearFilters}
            className="inline-flex items-center px-3.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-medium text-on-surface hover:border-primary hover:text-primary cursor-pointer"
          >
            {t('adma_clear_filters')}
          </button>
        ) : null}
      </section>
    )
  }

  if (viewMode === 'tree') {
    const filteredIds = new Set(filteredCategories.map((c) => c.id))
    const treeNodes = flattenHierarchyRows(allCategories, filteredIds, collapsedIds)

    return (
      <section
        data-admc-tree-wrap
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-2 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <p className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
            <FolderTree className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admc_tree_heading')}</span>
          </p>
          <span className="text-[11px] text-on-surface-variant">
            {t('admc_tree_count').replace('{count}', String(treeNodes.length))}
          </span>
        </div>

        <ul className="divide-y divide-outline-variant">
          {treeNodes.map(({ category: cat, depth, hasChildren }) => {
            const collapsed = collapsedIds.has(cat.id)
            return (
              <li
                key={cat.id}
                data-admc-tree-node={cat.id}
                data-admc-depth={depth}
                style={{ paddingLeft: `${depth * 24 + 8}px` }}
                className="py-2.5 pr-2 flex flex-wrap items-center justify-between gap-3 hover:bg-surface-container-low/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {hasChildren ? (
                    <button
                      type="button"
                      data-admc-tree-toggle={cat.id}
                      onClick={() => toggleExpand(cat.id)}
                      aria-label={t('admc_toggle_children_aria')}
                      className="w-6 h-6 rounded border border-outline-variant bg-surface flex items-center justify-center text-on-surface hover:border-primary cursor-pointer shrink-0"
                    >
                      {collapsed ? (
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  ) : depth > 0 ? (
                    <CornerDownRight className="w-4 h-4 text-on-surface-variant shrink-0 ml-1" aria-hidden="true" />
                  ) : (
                    <span className="w-6 shrink-0" />
                  )}

                  <AdminCategoryVisual
                    image={cat.image}
                    icon={cat.icon}
                    alt={language === 'or' && cat.nameOr ? cat.nameOr : cat.nameEn}
                  />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        to={`/admin/categories/${encodeURIComponent(cat.id)}?source=${encodeURIComponent(dataSource)}`}
                        className="font-semibold text-xs sm:text-sm text-primary hover:underline truncate"
                      >
                        {cat.nameEn}
                      </Link>
                      {cat.nameOr ? (
                        <span lang="or" className="text-xs text-on-surface-variant">
                          ({cat.nameOr})
                        </span>
                      ) : null}
                      {depth === 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-surface-container text-[9px] font-bold uppercase text-primary border border-primary/25">
                          {t('admc_root_badge')}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-tertiary-container/60 text-[9px] font-bold uppercase text-on-tertiary-container border border-mustard/50">
                          {t('admc_subcat_badge')}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-on-surface-variant">
                      /{cat.slug} • {t('admc_order_short')} #{cat.displayOrder} •{' '}
                      {cat.assignedProductCount} {t('admc_products_unit')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <AdminCategoryStatusBadge status={cat.status} />
                  <AdminCategoryReviewBadge reviewStatus={cat.reviewStatus} />
                  <Link
                    to={`/admin/categories/${encodeURIComponent(cat.id)}?source=${encodeURIComponent(dataSource)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant bg-surface text-[11px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                  >
                    <span>{t('adma_view_btn')}</span>
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    )
  }

  return (
    <section
      data-admc-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table data-admc-table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low/70 text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-3 pl-3 pr-2 font-semibold">{t('admc_col_category')}</th>
              <th className="py-3 px-2 font-semibold">{t('admc_col_odia')}</th>
              <th className="py-3 px-2 font-semibold">{t('admc_col_slug')}</th>
              <th className="py-3 px-2 font-semibold">{t('admc_col_parent')}</th>
              <th className="py-3 px-2 font-semibold text-right">{t('admc_col_products')}</th>
              <th className="py-3 px-2 font-semibold">{t('admc_col_status')}</th>
              <th className="py-3 px-2 font-semibold text-center">{t('admc_col_order')}</th>
              <th className="py-3 px-2 font-semibold">{t('admc_col_updated')}</th>
              <th className="py-3 pl-2 pr-3 font-semibold text-right">{t('adma_col_action')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {rows.map((cat) => (
              <tr
                key={cat.id}
                data-admc-row={cat.id}
                className="hover:bg-surface-container-low/40 transition-colors"
              >
                <td className="py-2.5 pl-3 pr-2 max-w-[230px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AdminCategoryVisual image={cat.image} icon={cat.icon} alt={cat.nameEn} />
                    <div className="min-w-0">
                      <Link
                        to={`/admin/categories/${encodeURIComponent(cat.id)}?source=${encodeURIComponent(dataSource)}`}
                        className="font-semibold text-on-surface hover:text-primary block truncate"
                      >
                        {cat.nameEn}
                      </Link>
                      {cat.isDemoData ? (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-tertiary-container text-on-tertiary-container border border-mustard/60 text-[9px] font-bold uppercase">
                          {t('admc_demo_row_tag')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </td>

                <td lang="or" className="py-2.5 px-2 max-w-[160px] truncate text-on-surface">
                  {cat.nameOr || '—'}
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap font-mono text-[11px] text-on-surface-variant">
                  {cat.slug}
                </td>

                <td className="py-2.5 px-2 max-w-[150px] truncate">
                  {cat.parentId ? (
                    <Link
                      to={`/admin/categories/${encodeURIComponent(cat.parentId)}?source=${encodeURIComponent(dataSource)}`}
                      className="text-primary font-medium hover:underline"
                    >
                      {language === 'or' && cat.parentNameOr ? cat.parentNameOr : cat.parentNameEn || cat.parentId}
                    </Link>
                  ) : (
                    <span className="text-[11px] text-on-surface-variant">{t('admc_top_level')}</span>
                  )}
                </td>

                <td className="py-2.5 px-2 text-right font-semibold tabular-nums text-on-surface">
                  {cat.assignedProductCount}
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap">
                  <div className="flex flex-col items-start gap-1">
                    <AdminCategoryStatusBadge status={cat.status} />
                    <AdminCategoryReviewBadge reviewStatus={cat.reviewStatus} />
                  </div>
                </td>

                <td className="py-2.5 px-2 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span className="font-mono font-semibold tabular-nums text-on-surface">
                      {cat.displayOrder}
                    </span>
                    {canMutate ? (
                      <span className="inline-flex items-center gap-0.5 ml-1">
                        <button
                          type="button"
                          data-admc-order-up={cat.id}
                          disabled={cat.displayOrder <= 1}
                          onClick={() => onMoveDemoOrder(cat.id, cat.displayOrder - 1)}
                          aria-label={t('admc_order_up_aria')}
                          className="p-0.5 rounded border border-outline-variant hover:border-primary disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-admc-order-down={cat.id}
                          onClick={() => onMoveDemoOrder(cat.id, cat.displayOrder + 1)}
                          aria-label={t('admc_order_down_aria')}
                          className="p-0.5 rounded border border-outline-variant hover:border-primary cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    ) : null}
                  </div>
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap text-on-surface-variant">
                  {cat.updatedAt ? formatOrderDate(cat.updatedAt, language) : t('sa_unavailable')}
                </td>

                <td className="py-2.5 pl-2 pr-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    {canMutate ? (
                      <button
                        type="button"
                        data-admc-toggle-status={cat.id}
                        onClick={() => onToggleDemoStatus(cat.id)}
                        title={
                          cat.status === CATEGORY_STATUS.ACTIVE
                            ? t('admc_deactivate_btn')
                            : t('admc_activate_btn')
                        }
                        aria-label={
                          cat.status === CATEGORY_STATUS.ACTIVE
                            ? t('admc_deactivate_btn')
                            : t('admc_activate_btn')
                        }
                        className="p-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : null}

                    <Link
                      to={`/admin/categories/${encodeURIComponent(cat.id)}/edit?source=${encodeURIComponent(dataSource)}`}
                      data-admc-edit-link={cat.id}
                      aria-label={t('admc_edit_btn')}
                      className="p-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <Link
                      to={`/admin/categories/${encodeURIComponent(cat.id)}?source=${encodeURIComponent(dataSource)}`}
                      data-admc-view-link={cat.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary text-[11px] font-semibold transition-colors"
                    >
                      <span>{t('adma_view_btn')}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        data-admc-pagination
        className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-3 text-on-surface-variant">
          <span>
            {t('admc_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>{t('admp_rows_label')}</span>
            <select
              data-admc-page-size
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value) || 5)}
              className="rounded border border-outline-variant bg-surface px-2 py-0.5 text-xs text-on-surface"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </label>
        </div>

        {totalPages > 1 ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-admc-page-prev
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant bg-surface text-on-surface disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed hover:border-primary"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('adma_prev_page')}</span>
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                data-admc-page-num={num}
                onClick={() => onPageChange(num)}
                className={`min-w-[30px] h-[28px] px-2 rounded-lg border font-semibold tabular-nums cursor-pointer ${
                  page === num
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              data-admc-page-next
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant bg-surface text-on-surface disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed hover:border-primary"
            >
              <span>{t('adma_next_page')}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
