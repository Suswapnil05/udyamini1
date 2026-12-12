import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { DataSourceBadge } from '../applications/ApplicationStatusBadge'
import {
  AdminDeliveryStatusBadge,
  AdminOrderStatusBadge,
  AdminPaymentStatusBadge,
} from './OrderStatusBadges'

function summarizeItemsText(items, language) {
  const arr = Array.isArray(items) ? items : []
  if (arr.length === 0) return '—'
  const first = language === 'or' && arr[0].nameOr ? arr[0].nameOr : arr[0].nameEn
  return arr.length > 1 ? `${first} (+${arr.length - 1})` : first
}

/**
 * Platform Orders Directory table (`/admin/orders`) omitting private customer phone/email/address
 * from table columns while linking to SHG profiles and full order details.
 */
export function AdminOrdersDirectoryTable({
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
        data-admo-loading
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">
          {t('admo_loading_title')}
        </p>
      </section>
    )
  }

  if (status === 'error') {
    return (
      <section
        data-admo-error
        role="alert"
        className="bg-secondary-container/40 border border-error/40 rounded-2xl p-gutter-xl text-center space-y-2"
      >
        <AlertTriangle className="w-6 h-6 text-error mx-auto" aria-hidden="true" />
        <p className="font-title font-semibold text-base text-on-surface">{t('admo_error_title')}</p>
        <p className="text-xs text-on-surface-variant">{errorMessage || t('adma_error_desc')}</p>
      </section>
    )
  }

  if (status === 'unavailable') {
    return (
      <section
        data-admo-unavailable
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4 shadow-sm"
      >
        <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center mx-auto">
          <Database className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admo_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {t('admo_unavail_desc')}
          </p>
        </div>
        <button
          type="button"
          data-admo-try-demo-btn
          onClick={onSwitchToDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary-container border border-mustard/70 text-on-tertiary-container font-semibold text-xs hover:opacity-90 cursor-pointer"
        >
          <span>{t('admo_switch_demo_cta')}</span>
        </button>
      </section>
    )
  }

  if (totalFiltered === 0) {
    return (
      <section
        data-admo-empty
        className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-3"
      >
        <span className="w-11 h-11 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center mx-auto">
          <ShoppingBag className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="font-title font-semibold text-base text-on-surface">
            {t('admo_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('admo_empty_desc')}</p>
        </div>
        {onClearFilters ? (
          <button
            type="button"
            data-admo-clear-filters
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
      data-admo-table-wrap
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low text-[10px] uppercase tracking-wide text-on-surface-variant">
              <th className="py-2.5 pl-3 pr-1.5 font-semibold">{t('adms_col_order_id')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('adms_col_order_date')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admo_col_customer')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admo_col_products')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admp_col_shg_dist')}</th>
              <th className="py-2.5 px-1.5 font-semibold text-right">{t('admo_col_amount')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admo_col_payment')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admo_col_order_st')}</th>
              <th className="py-2.5 px-1.5 font-semibold">{t('admo_col_deliv_st')}</th>
              <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right">{t('adma_col_action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.map((ord) => (
              <tr
                key={ord.orderId}
                data-admo-row={ord.orderId}
                className="hover:bg-surface-container-low/45"
              >
                <td className="py-2.5 pl-3 pr-1.5 whitespace-nowrap">
                  <p className="font-mono font-semibold text-on-surface">{ord.orderId}</p>
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <DataSourceBadge dataSource={ord.dataSource} />
                    {ord.isMultiShg ? (
                      <span
                        data-admo-multi-badge={ord.orderId}
                        className="px-1.5 py-0.5 rounded bg-surface-container text-primary border border-primary/30 text-[9px] font-bold uppercase"
                      >
                        {t('admo_multi_shg_tag')} ({ord.shgAllocations.length})
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap text-[11px] text-on-surface-variant tabular-nums">
                  {ord.orderDate ? formatOrderDate(ord.orderDate, language) : '—'}
                </td>
                <td className="py-2.5 px-1.5 max-w-[130px] font-medium text-on-surface truncate">
                  {ord.customer.fullName}
                </td>
                <td className="py-2.5 px-1.5 max-w-[165px] text-on-surface-variant truncate">
                  {summarizeItemsText(ord.items, language)}
                </td>
                <td className="py-2.5 px-1.5 max-w-[155px]">
                  {ord.isMultiShg ? (
                    <span className="font-medium text-primary block truncate">
                      {t('admo_multi_sellers').replace('{count}', String(ord.shgAllocations.length))}
                    </span>
                  ) : ord.primaryShgId ? (
                    <Link
                      to={`/admin/shgs/${encodeURIComponent(ord.primaryShgId)}?source=${encodeURIComponent(dataSource)}`}
                      data-admo-shg-link={ord.primaryShgId}
                      className="font-medium text-primary hover:underline block truncate"
                    >
                      {ord.primaryShgName}
                    </Link>
                  ) : (
                    <span className="font-medium text-on-surface block truncate">
                      {ord.primaryShgName}
                    </span>
                  )}
                  <span className="text-[10px] text-on-surface-variant">{ord.primaryDistrict}</span>
                </td>
                <td className="py-2.5 px-1.5 text-right whitespace-nowrap font-semibold text-primary tabular-nums">
                  {formatInr(ord.financials.totalAmount)}
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <AdminPaymentStatusBadge status={ord.paymentStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <AdminOrderStatusBadge status={ord.orderStatus} />
                </td>
                <td className="py-2.5 px-1.5 whitespace-nowrap">
                  <AdminDeliveryStatusBadge status={ord.deliveryStatus} />
                </td>
                <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">
                  <Link
                    to={`/admin/orders/${encodeURIComponent(ord.orderId)}?source=${encodeURIComponent(dataSource)}`}
                    data-admo-view-link={ord.orderId}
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

      {/* Pagination Footer */}
      <div
        data-admo-pagination
        className="px-4 py-3 border-t border-outline-variant bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-3 text-on-surface-variant">
          <span>
            {t('admo_page_info')
              .replace('{page}', String(page))
              .replace('{totalPages}', String(totalPages))
              .replace('{count}', String(totalFiltered))}
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>{t('admp_rows_label')}</span>
            <select
              data-admo-page-size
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
              data-admo-page-prev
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
                data-admo-page-num={num}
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
              data-admo-page-next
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
