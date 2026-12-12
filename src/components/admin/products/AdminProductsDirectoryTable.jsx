import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  ImageOff,
  PackageSearch,
  RefreshCw,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { getProductCategoryLabel } from '../../../services/adminProductsService'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { DataSourceBadge } from '../applications/ApplicationStatusBadge'
import {
  ModerationStatusBadge,
  PublishingStatusBadge,
  StockStatusBadge,
} from './ProductStatusBadges'

function ProductThumb({ product }) {
  const [failed, setFailed] = useState(false)
  const firstValid = (product.images || []).find((img) => img.src)
  if (!firstValid || failed) {
    return (
      <div
        data-admp-thumb-fallback
        className="w-11 h-11 rounded-lg border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0 text-on-surface-variant"
      >
        <ImageOff className="w-4 h-4" aria-hidden="true" />
      </div>
    )
  }
  return (
    <img
      src={firstValid.src}
      alt={product.nameEn}
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-lg border border-outline-variant object-cover shrink-0 bg-surface"
    />
  )
}

/**
 * Searchable, sortable, paginated Super Admin All Products Directory table.
 */
export function AdminProductsDirectoryTable({
  status,
  dataSource,
  rows,
  totalFiltered,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onSwitchToDemo,
  errorMessage,
}) {
  const { language, t } = useLanguage()

  if (status === 'loading') {
    return (
      <section
        data-admp-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('admp_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-admp-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('admp_error_title')}</p>
        <p className="text-xs text-on-surface-variant">{errorMessage || t('adma_error_desc')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-admp-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admp_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('admp_unavail_desc')}
          </p>
        </div>
        <button
          type="button"
          data-admp-try-demo-btn
          onClick={onSwitchToDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
        >
          <span>{t('admp_switch_demo_cta')}</span>
        </button>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-admp-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <PackageSearch className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('admp_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('admp_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-admp-clear-filters
            onClick={onClearFilters}
            className="inline-flex items-center px-3.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-medium text-on-surface hover:border-primary hover:text-primary cursor-pointer"
          >
            {t('adma_clear_filters')}
          </button>
        ) : null}
      </section>
    )
  }

  return (
    <section
      data-admp-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-2.5 pl-3 pr-1.5 font-semibold">{t('admp_col_product')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_id_sku')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_cat')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_shg_dist')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('adms_col_price')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('admp_col_stock')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_pub')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_mod')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_created')}</th>
              <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right">{t('adma_col_action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((prod) => (
              <tr
                key={prod.id}
                data-admp-row={prod.id}
                className="hover:bg-surface-container-low/45"
              >
                <td className="py-2.5 pl-3 pr-1.5 max-w-[205px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb product={prod} />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-on-surface truncate">
                        {language === 'or' && prod.nameOr ? prod.nameOr : prod.nameEn}
                      </p>
                      <DataSourceBadge dataSource={prod.dataSource} />
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap font-mono text-[11px]">
                  <p className="font-semibold text-on-surface">{prod.id}</p>
                  <p className="text-[10px] text-on-surface-variant">{prod.sku || '—'}</p>
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap text-on-surface-variant">
                  {getProductCategoryLabel(prod.category, language)}
                </td>
                <td className="py-2.5 px-1.5 max-w-[155px]">
                  {prod.shgId ? (
                    <Link
                      to={`/admin/shgs/${encodeURIComponent(prod.shgId)}?source=${encodeURIComponent(dataSource)}`}
                      data-admp-shg-link={prod.shgId}
                      className="font-medium text-primary hover:underline block truncate"
                    >
                      {prod.shgName}
                    </Link>
                  ) : (
                    <p className="font-medium text-on-surface truncate">{prod.shgName}</p>
                  )}
                  <p className="text-[10px] text-on-surface-variant">{prod.district}</p>
                </td>
                <td className="py-2.5 px-1.5 text-right whitespace-nowrap font-semibold text-primary tabular-nums">
                  {formatInr(prod.price)}
                </td>
                <td className="py-2.5 px-1.5 text-right whitespace-nowrap">
                  <div className="inline-flex flex-col items-end gap-0.5">
                    <span className="font-semibold tabular-nums text-on-surface">
                      {prod.stockQuantity}
                    </span>
                    <StockStatusBadge status={prod.stockStatus} />
                  </div>
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <PublishingStatusBadge status={prod.publishingStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <ModerationStatusBadge status={prod.moderationStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap text-[11px] text-on-surface-variant tabular-nums">
                  {prod.createdAt ? formatOrderDate(prod.createdAt, language) : '—'}
                </td>
                <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                  <Link
                    to={`/admin/products/${encodeURIComponent(prod.id)}?source=${encodeURIComponent(dataSource)}`}
                    data-admp-view-link={prod.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary text-[11px] font-semibold transition-colors"
                  >
                    <span>{t('adma_view_btn')}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination + Page Size */}
      <div
        data-admp-pagination
        className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-3 text-on-surface-variant">
          <span>
            {t('admp_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>{t('admp_rows_label')}</span>
            <select
              data-admp-page-size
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
              data-admp-page-prev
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
                data-admp-page-num={num}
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
              data-admp-page-next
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
