import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  RefreshCw,
  Store,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { ApplicationStatusBadge } from '../applications/ApplicationStatusBadge'
import { StorefrontLogoAvatar, StorefrontVisibilityBadge } from './StorefrontStatusBadges'

/**
 * Super Admin Storefronts Directory Table (`/admin/storefronts`) with pagination,
 * preview quick-action, SHG association badges, and Unavailable/Empty/Error states.
 */
export function AdminStorefrontsTable({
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
}) {
  const { language, t } = useLanguage()

  if (status === 'loading') {
    return (
      <section
        data-admsf-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('admsf_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-admsf-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('admsf_error_title')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-admsf-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admsf_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('admsf_unavail_desc')}
          </p>
        </div>
        <button
          type="button"
          data-admsf-try-demo-btn
          onClick={onSwitchToDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
        >
          <span>{t('admsf_switch_demo_cta')}</span>
        </button>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-admsf-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <Store className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('admsf_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('admsf_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-admsf-clear-filters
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
      data-admsf-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table data-admsf-table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low/70 text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-3 pl-3 pr-2 font-semibold">{t('admsf_col_storefront')}</th>
              <th className="py-3 px-2 font-semibold">{t('admsf_col_shg_app')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_district')}</th>
              <th className="py-3 px-2 font-semibold">{t('admsf_col_verification')}</th>
              <th className="py-3 px-2 font-semibold">{t('admsf_col_visibility')}</th>
              <th className="py-3 px-2 font-semibold text-right">{t('admsf_col_pub_prods')}</th>
              <th className="py-3 px-2 font-semibold">{t('admsf_col_created')}</th>
              <th className="py-3 pl-2 pr-3 font-semibold text-right">{t('adma_col_action')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {rows.map((sf) => (
              <tr
                key={sf.id}
                data-admsf-row={sf.id}
                className="hover:bg-surface-container-low/40 transition-colors"
              >
                <td className="py-2.5 pl-3 pr-2 max-w-[240px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StorefrontLogoAvatar
                      src={sf.logoImage}
                      name={language === 'or' && sf.storefrontNameOr ? sf.storefrontNameOr : sf.storefrontName}
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/admin/storefronts/${encodeURIComponent(sf.id)}?source=${encodeURIComponent(dataSource)}`}
                        className="font-semibold text-on-surface hover:text-primary block truncate"
                      >
                        {language === 'or' && sf.storefrontNameOr
                          ? sf.storefrontNameOr
                          : sf.storefrontName}
                      </Link>
                      {sf.isDemoData ? (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-tertiary-container text-on-tertiary-container border border-mustard/60 text-[9px] font-bold uppercase">
                          {t('admc_demo_row_tag')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </td>

                <td className="py-2.5 px-2 max-w-[190px]">
                  <Link
                    to={`/admin/shgs/${encodeURIComponent(sf.shgId)}?source=${encodeURIComponent(dataSource)}`}
                    data-admsf-shg-link={sf.shgId}
                    className="font-medium text-primary hover:underline block truncate"
                  >
                    {language === 'or' && sf.shgNameOr ? sf.shgNameOr : sf.shgName}
                  </Link>
                  <p className="text-[10px] font-mono text-on-surface-variant">{sf.applicationId}</p>
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap text-on-surface">{sf.district}</td>

                <td className="py-2.5 px-2 whitespace-nowrap">
                  <ApplicationStatusBadge status={sf.verificationStatus} />
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap">
                  <StorefrontVisibilityBadge status={sf.visibilityStatus} />
                </td>

                <td className="py-2.5 px-2 text-right font-semibold tabular-nums text-on-surface">
                  {sf.publishedProductCount}
                </td>

                <td className="py-2.5 px-2 whitespace-nowrap text-on-surface-variant">
                  {sf.createdAt ? formatOrderDate(sf.createdAt, language) : t('sa_unavailable')}
                </td>

                <td className="py-2.5 pl-2 pr-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      to={`/admin/storefronts/${encodeURIComponent(sf.id)}/preview?source=${encodeURIComponent(dataSource)}`}
                      data-admsf-preview-link={sf.id}
                      title={t('admsf_preview_btn')}
                      aria-label={t('admsf_preview_btn')}
                      className="p-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <Link
                      to={`/admin/storefronts/${encodeURIComponent(sf.id)}?source=${encodeURIComponent(dataSource)}`}
                      data-admsf-view-link={sf.id}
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
        data-admsf-pagination
        className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-3 text-on-surface-variant">
          <span>
            {t('admsf_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>{t('admp_rows_label')}</span>
            <select
              data-admsf-page-size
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
              data-admsf-page-prev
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
                data-admsf-page-num={num}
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
              data-admsf-page-next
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
