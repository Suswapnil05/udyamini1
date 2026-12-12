import { RotateCcw, Search } from 'lucide-react'
import { ORDER_STATUS } from '../../../data/sellerOrdersData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Search, status filter, date range filter, sort order, and clear filters toolbar.
 */
export function SellerOrdersToolbar({ filters, onFilterChange, onClearFilters, hasActiveFilters }) {
  const { t } = useLanguage()

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-3 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4 flex flex-col gap-1">
          <label htmlFor="so-search-input" className="text-xs font-semibold text-on-surface-variant">
            {t('so_search_label')}
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="so-search-input"
              type="search"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder={t('so_search_placeholder')}
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-1">
          <label htmlFor="so-status-filter" className="text-xs font-semibold text-on-surface-variant">
            {t('so_filter_status')}
          </label>
          <select
            id="so-status-filter"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">{t('so_status_all')}</option>
            <option value={ORDER_STATUS.NEW}>{t('so_status_new')}</option>
            <option value={ORDER_STATUS.PROCESSING}>{t('so_status_processing')}</option>
            <option value={ORDER_STATUS.SHIPPED}>{t('so_status_shipped')}</option>
            <option value={ORDER_STATUS.DELIVERED}>{t('so_status_delivered')}</option>
            <option value={ORDER_STATUS.CANCELLED}>{t('so_status_cancelled')}</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-1">
          <label htmlFor="so-date-from" className="text-xs font-semibold text-on-surface-variant">
            {t('so_date_from')}
          </label>
          <input
            id="so-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onFilterChange('dateFrom', e.target.value)}
            className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2 flex flex-col gap-1">
          <label htmlFor="so-date-to" className="text-xs font-semibold text-on-surface-variant">
            {t('so_date_to')}
          </label>
          <input
            id="so-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onFilterChange('dateTo', e.target.value)}
            className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2 flex flex-col gap-1">
          <label htmlFor="so-sort-select" className="text-xs font-semibold text-on-surface-variant">
            {t('so_sort_label')}
          </label>
          <select
            id="so-sort-select"
            value={filters.sortBy}
            onChange={(e) => onFilterChange('sortBy', e.target.value)}
            className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="newest">{t('so_sort_newest')}</option>
            <option value="oldest">{t('so_sort_oldest')}</option>
          </select>
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClearFilters}
            data-so-clear-filters
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-primary cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('so_clear_filters')}</span>
          </button>
        </div>
      ) : null}
    </section>
  )
}
