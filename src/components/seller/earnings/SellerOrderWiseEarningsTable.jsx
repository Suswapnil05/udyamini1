import { useMemo, useState } from 'react'
import { PackageOpen, RotateCcw, Search, SearchX } from 'lucide-react'
import { PAYMENT_STATUS } from '../../../data/sellerEarningsData'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  filterAndSortEarningsRows,
  formatInr,
  getPaymentStatusMeta,
} from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'

const DEFAULT_FILTERS = {
  search: '',
  paymentStatus: 'all',
  dateFrom: '',
  dateTo: '',
  sortBy: 'newest',
}

/**
 * Order-wise earnings breakdown for eligible Delivered orders with search, payment status
 * filter, date range filter, and newest/oldest sorting.
 */
export function SellerOrderWiseEarningsTable({ rows }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleClear = () => setFilters(DEFAULT_FILTERS)

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.paymentStatus !== 'all' || filters.dateFrom || filters.dateTo
  )

  const filteredRows = useMemo(() => filterAndSortEarningsRows(rows, filters), [rows, filters])

  return (
    <section
      data-se-order-earnings
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('se_ow_title')}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('se_ow_subtitle')}</p>
        </div>
        <span className="text-xs font-medium text-on-surface-variant tabular-nums">
          {filteredRows.length} {t('se_ow_rows_count')}
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="p-4 border-b border-outline-variant bg-surface space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4 flex flex-col gap-1">
            <label htmlFor="se-ow-search" className="text-xs font-semibold text-on-surface-variant">
              {t('se_ow_search_label')}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="se-ow-search"
                type="search"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder={t('se_ow_search_ph')}
                className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="se-ow-status" className="text-xs font-semibold text-on-surface-variant">
              {t('se_ow_status_filter')}
            </label>
            <select
              id="se-ow-status"
              value={filters.paymentStatus}
              onChange={(e) => handleFilterChange('paymentStatus', e.target.value)}
              className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">{t('se_pay_status_all')}</option>
              <option value={PAYMENT_STATUS.PENDING}>{t('se_pay_status_pending')}</option>
              <option value={PAYMENT_STATUS.PROCESSING}>{t('se_pay_status_processing')}</option>
              <option value={PAYMENT_STATUS.PAID}>{t('se_pay_status_paid')}</option>
              <option value={PAYMENT_STATUS.FAILED}>{t('se_pay_status_failed')}</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="se-ow-from" className="text-xs font-semibold text-on-surface-variant">
              {t('so_date_from')}
            </label>
            <input
              id="se-ow-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="min-h-[40px] px-2 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="se-ow-to" className="text-xs font-semibold text-on-surface-variant">
              {t('so_date_to')}
            </label>
            <input
              id="se-ow-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="min-h-[40px] px-2 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="se-ow-sort" className="text-xs font-semibold text-on-surface-variant">
              {t('so_sort_label')}
            </label>
            <select
              id="se-ow-sort"
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="newest">{t('so_sort_newest')}</option>
              <option value="oldest">{t('so_sort_oldest')}</option>
            </select>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleClear}
              data-se-ow-clear
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-primary cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('so_clear_filters')}</span>
            </button>
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <div data-se-ow-empty className="p-gutter-xl text-center flex flex-col items-center gap-2.5">
          <span className="w-12 h-12 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <PackageOpen className="w-6 h-6" aria-hidden="true" />
          </span>
          <p className="font-title font-semibold text-lg text-on-surface">
            {t('se_ow_empty_title')}
          </p>
          <p className="text-sm text-on-surface-variant max-w-lg">{t('se_ow_empty_desc')}</p>
        </div>
      ) : filteredRows.length === 0 ? (
        <div data-se-ow-no-match className="p-gutter-xl text-center flex flex-col items-center gap-2.5">
          <span className="w-11 h-11 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
            <SearchX className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="font-title font-semibold text-base text-on-surface">
            {t('se_ow_no_match_title')}
          </p>
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 rounded-lg border border-primary text-primary text-xs font-semibold cursor-pointer"
          >
            {t('so_clear_filters')}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs uppercase tracking-wide text-on-surface-variant">
                <th className="py-3 pl-3 pr-1.5 font-semibold">{t('so_th_order_id')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('so_th_date')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('so_th_products')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_th_gross')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_th_commission')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_th_deductions')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_th_net')}</th>
                <th className="py-3 pl-1.5 pr-3 font-semibold text-right">{t('se_th_pay_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredRows.map((row) => {
                const firstItem = row.items[0]
                const itemLabel = firstItem
                  ? (isOr && firstItem.nameOr ? firstItem.nameOr : firstItem.nameEn || firstItem.name)
                  : '—'
                const payMeta = getPaymentStatusMeta(row.paymentStatus, t)

                return (
                  <tr
                    key={row.orderId}
                    data-se-order-row={row.orderId}
                    className="hover:bg-surface-container-low/40 align-middle"
                  >
                    <td className="py-3 pl-3 pr-1.5 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label font-semibold text-xs text-primary tabular-nums">
                          #{row.orderId}
                        </span>
                        {row.isDemoData ? (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-tertiary">
                            {t('so_demo_badge')}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatOrderDate(row.orderDate, language)}
                    </td>
                    <td className="py-3 px-1.5 max-w-[165px]">
                      <p className="font-medium text-on-surface truncate">{itemLabel}</p>
                      <p className="text-[11px] text-on-surface-variant tabular-nums">
                        {row.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)}{' '}
                        {t('so_units_label')}
                      </p>
                    </td>
                    <td className="py-3 px-1.5 font-semibold text-on-surface tabular-nums whitespace-nowrap">
                      {formatInr(row.grossAmount)}
                    </td>
                    <td className="py-3 px-1.5 text-xs tabular-nums whitespace-nowrap">
                      {row.platformCommission !== null ? (
                        <span className="text-on-surface-variant">
                          − {formatInr(row.platformCommission)}
                        </span>
                      ) : (
                        <span className="text-tertiary font-medium">{t('se_not_configured')}</span>
                      )}
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {row.otherDeductions > 0 ? `− ${formatInr(row.otherDeductions)}` : '₹0'}
                    </td>
                    <td className="py-3 px-1.5 font-semibold tabular-nums whitespace-nowrap">
                      {row.netEarnings !== null ? (
                        <span className="text-primary">{formatInr(row.netEarnings)}</span>
                      ) : (
                        <span className="text-xs text-tertiary font-medium">
                          {t('se_not_configured')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pl-1.5 pr-3 text-right whitespace-nowrap">
                      <span
                        data-se-row-pay-status={row.orderId}
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${payMeta.badgeClass}`}
                      >
                        {payMeta.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
