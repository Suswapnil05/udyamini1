import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  SearchX,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { SHG_ACCOUNT_STATUS } from '../../../services/adminShgsService'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import {
  ApplicationStatusBadge,
  DataSourceBadge,
} from '../applications/ApplicationStatusBadge'

const ACCOUNT_STATUS_STYLE = {
  [SHG_ACCOUNT_STATUS.ACTIVE]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [SHG_ACCOUNT_STATUS.SUSPENDED]:
    'bg-secondary-container text-error border border-error/40',
  [SHG_ACCOUNT_STATUS.PENDING_ACTIVATION]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [SHG_ACCOUNT_STATUS.INACTIVE]:
    'bg-surface-container-highest text-on-surface-variant border border-outline-variant',
}

export function ShgAccountStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || SHG_ACCOUNT_STATUS.PENDING_ACTIVATION
  return (
    <span
      data-adms-account-badge={key}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
        ACCOUNT_STATUS_STYLE[key] || ACCOUNT_STATUS_STYLE[SHG_ACCOUNT_STATUS.PENDING_ACTIVATION]
      }`}
    >
      {t(`adms_acc_${key}`)}
    </span>
  )
}

/**
 * Searchable, sortable, and paginated All SHGs Directory table with loading,
 * unavailable backend, error, and empty states.
 */
export function AdminShgsDirectoryTable({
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
        data-adms-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('adms_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-adms-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('adms_error_title')}</p>
        <p className="text-xs text-on-surface-variant">{errorMessage || t('adma_error_desc')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-adms-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adms_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('adms_unavail_desc')}
          </p>
        </div>
        <button
          type="button"
          data-adms-try-demo-btn
          onClick={onSwitchToDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
        >
          <span>{t('adms_switch_demo_cta')}</span>
        </button>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-adms-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <SearchX className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('adms_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('adms_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-adms-clear-filters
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
      data-adms-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-2.5 pl-3 pr-1.5 font-semibold">{t('adms_col_shg_name')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_ids')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_district')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_contact')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('adms_col_members')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('adms_col_products')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('adms_col_orders')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_verif')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_account')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_reg_date')}</th>
              <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right">{t('adms_col_action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((shg) => (
              <tr
                key={shg.shgId}
                data-adms-row={shg.shgId}
                className="hover:bg-surface-container-low/45"
              >
                <td className="py-2.5 pl-3 pr-1.5 max-w-[165px]">
                  <p className="font-semibold text-on-surface truncate">{shg.shgName}</p>
                  <div className="pt-0.5">
                    <DataSourceBadge dataSource={shg.dataSource} />
                  </div>
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap font-mono text-[11px]">
                  <p className="font-semibold text-on-surface">{shg.shgId}</p>
                  {shg.applicationId !== shg.shgId ? (
                    <p className="text-[10px] text-on-surface-variant">{shg.applicationId}</p>
                  ) : null}
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap text-on-surface">
                  <p>{shg.district}</p>
                  {shg.block ? (
                    <p className="text-[10px] text-on-surface-variant">{shg.block}</p>
                  ) : null}
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <p className="font-medium text-on-surface">{shg.contactName}</p>
                  <p className="text-[10px] text-on-surface-variant tabular-nums">
                    {shg.mobile || '—'}
                  </p>
                </td>
                <td className="py-2.5 px-1.5 text-right tabular-nums text-on-surface">
                  {shg.memberCount || '—'}
                </td>
                <td className="py-2.5 px-1.5 text-right tabular-nums font-medium text-on-surface">
                  {shg.productCount}
                </td>
                <td className="py-2.5 px-1.5 text-right tabular-nums font-medium text-on-surface">
                  {shg.totalOrders}
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <ApplicationStatusBadge status={shg.verificationStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <ShgAccountStatusBadge status={shg.accountStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap text-[11px] text-on-surface-variant tabular-nums">
                  {shg.registeredAt ? formatOrderDate(shg.registeredAt, language) : '—'}
                </td>
                <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                  <Link
                    to={`/admin/shgs/${encodeURIComponent(shg.shgId)}?source=${encodeURIComponent(dataSource)}`}
                    data-adms-view-link={shg.shgId}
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

      {/* Pagination */}
      {totalPages > 1 ? (
        <div
          data-adms-pagination
          className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="text-on-surface-variant">
            {t('adms_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-adms-page-prev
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
                data-adms-page-num={num}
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
              data-adms-page-next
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
