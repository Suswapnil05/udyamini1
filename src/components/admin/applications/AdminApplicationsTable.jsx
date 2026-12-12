import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSearch,
  RefreshCw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { ApplicationStatusBadge, DataSourceBadge } from './ApplicationStatusBadge'

/**
 * Clean Admin SHG Applications table with loading, unavailable backend, error,
 * empty search/filter, and pagination states.
 */
export function AdminApplicationsTable({
  status,
  dataSource,
  rows,
  totalFiltered,
  page,
  totalPages,
  onPageChange,
  onClearFilters,
  onSwitchToDemo,
  errorMessage,
}) {
  const { language, t } = useLanguage()

  if (status === 'loading') {
    return (
      <section
        data-adma-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('adma_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-adma-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('adma_error_title')}</p>
        <p className="text-xs text-on-surface-variant">{errorMessage || t('adma_error_desc')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-adma-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adma_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('adma_unavail_desc')}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            data-adma-try-demo-btn
            onClick={onSwitchToDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
          >
            <span>{t('adma_switch_demo_cta')}</span>
          </button>
        </div>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-adma-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <FileSearch className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('adma_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('adma_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-adma-clear-filters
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
      data-adma-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low text-[11px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-3 pl-4 pr-2 font-semibold">{t('adma_col_app_id')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_shg_name')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_contact')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_district')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_submitted')}</th>
              <th className="py-3 px-2 font-semibold">{t('adma_col_status')}</th>
              <th className="py-3 pl-2 pr-4 font-semibold text-right">{t('adma_col_action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((app) => (
              <tr
                key={app.applicationId}
                data-adma-row={app.applicationId}
                className="hover:bg-surface-container-low/45"
              >
                <td className="py-3 pl-4 pr-2 whitespace-nowrap">
                  <div className="space-y-1">
                    <p className="font-mono font-semibold text-on-surface">{app.applicationId}</p>
                    <DataSourceBadge dataSource={app.dataSource} />
                  </div>
                </td>
                <td className="py-3 px-2 max-w-[230px]">
                  <p className="font-semibold text-on-surface truncate">{app.shgName}</p>
                  <p className="text-[11px] text-on-surface-variant truncate">
                    {app.memberCount ? `${app.memberCount} ${t('adma_members_unit')}` : ''}{' '}
                    {app.registrationNumber ? `• ${app.registrationNumber}` : ''}
                  </p>
                </td>
                <td className="py-3 px-2 whitespace-nowrap">
                  <p className="font-medium text-on-surface">{app.contactName}</p>
                  <p className="text-[11px] text-on-surface-variant tabular-nums">
                    {app.mobile || '—'}
                  </p>
                </td>
                <td className="py-3 px-2 whitespace-nowrap text-on-surface">
                  <p>{app.district}</p>
                  {app.block ? (
                    <p className="text-[11px] text-on-surface-variant">{app.block}</p>
                  ) : null}
                </td>
                <td className="py-3 px-2 whitespace-nowrap text-on-surface-variant tabular-nums">
                  {app.submittedAt ? formatOrderDate(app.submittedAt, language) : '—'}
                </td>
                <td className="py-3 px-2 whitespace-nowrap">
                  <ApplicationStatusBadge status={app.status} />
                </td>
                <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                  <Link
                    to={`/admin/applications/${encodeURIComponent(app.applicationId)}?source=${encodeURIComponent(dataSource)}`}
                    data-adma-view-link={app.applicationId}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary font-semibold transition-colors"
                  >
                    <span>{t('adma_view_btn')}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 ? (
        <div
          data-adma-pagination
          className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="text-on-surface-variant">
            {t('adma_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-adma-page-prev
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
                data-adma-page-num={num}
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
              data-adma-page-next
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant bg-surface text-on-surface disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed hover:border-primary"
            >
              <span>{t('adma_next_page')}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
