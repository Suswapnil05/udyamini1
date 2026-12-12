import { RotateCcw, Search } from 'lucide-react'
import { SHIPMENT_STATUS_LIST } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'
import { getShipmentStatusMeta } from '../../../utils/sellerDeliveryHelpers'

/**
 * Search, shipment status filter, date range filter, sorting, and clear filters bar.
 */
export function SellerDeliveryToolbar({
  filters,
  onFilterChange,
  onClearFilters,
  hasActiveFilters,
}) {
  const { t } = useLanguage()

  return (
    <section
      aria-label={t('sd_filter_aria')}
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-3"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-sm items-end">
        <div className="lg:col-span-3 space-y-1">
          <label htmlFor="sd-search-input" className="block font-label text-label-sm text-on-surface">
            {t('sd_search_label')}
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="sd-search-input"
              type="search"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder={t('sd_search_placeholder')}
              data-sd-search-input
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1">
          <label htmlFor="sd-status-select" className="block font-label text-label-sm text-on-surface">
            {t('sd_status_filter_label')}
          </label>
          <select
            id="sd-status-select"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            data-sd-status-filter
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">{t('sd_status_all')}</option>
            {SHIPMENT_STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {getShipmentStatusMeta(st, t).label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 space-y-1">
          <label htmlFor="sd-date-from" className="block font-label text-label-sm text-on-surface">
            {t('sd_date_from_label')}
          </label>
          <input
            id="sd-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onFilterChange('dateFrom', e.target.value)}
            data-sd-date-from
            className="w-full min-h-[40px] px-2 rounded-lg border border-outline bg-surface text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2 space-y-1">
          <label htmlFor="sd-date-to" className="block font-label text-label-sm text-on-surface">
            {t('sd_date_to_label')}
          </label>
          <input
            id="sd-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onFilterChange('dateTo', e.target.value)}
            data-sd-date-to
            className="w-full min-h-[40px] px-2 rounded-lg border border-outline bg-surface text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2 space-y-1">
          <label htmlFor="sd-sort-select" className="block font-label text-label-sm text-on-surface">
            {t('so_sort_label')}
          </label>
          <select
            id="sd-sort-select"
            value={filters.sortBy}
            onChange={(e) => onFilterChange('sortBy', e.target.value)}
            data-sd-sort-select
            className="w-full min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="newest">{t('so_sort_newest')}</option>
            <option value="oldest">{t('so_sort_oldest')}</option>
          </select>
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="pt-2 border-t border-outline-variant flex items-center justify-end">
          <button
            type="button"
            onClick={onClearFilters}
            data-sd-clear-filters
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sd_clear_filters')}</span>
          </button>
        </div>
      ) : null}
    </section>
  )
}
