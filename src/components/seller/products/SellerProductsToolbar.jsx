import { Search } from 'lucide-react'
import { SELLER_PRODUCT_CATEGORIES } from '../../../data/sellerProductsData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Search, Category filter, Status filter, and Sort toolbar for Seller Product Management.
 */
export function SellerProductsToolbar({
  searchQuery,
  categoryFilter,
  statusFilter,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onSortChange,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="sp-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('sp_search_ph')}
            aria-label={t('sp_search_ph')}
            className="w-full min-h-[42px] pl-10 pr-3 rounded-lg border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            id="sp-category-filter"
            aria-label={t('sp_category')}
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">{t('sp_filter_all_cat')}</option>
            {SELLER_PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {isOr ? cat.labelOr : cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            id="sp-status-filter"
            aria-label={t('sp_th_status')}
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">{t('sp_filter_all_status')}</option>
            <option value="published">{t('sp_status_published')}</option>
            <option value="draft">{t('sp_status_draft')}</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            id="sp-sort-select"
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="newest">{t('sp_sort_newest')}</option>
            <option value="oldest">{t('sp_sort_oldest')}</option>
            <option value="price-asc">{t('sp_sort_price_asc')}</option>
            <option value="price-desc">{t('sp_sort_price_desc')}</option>
          </select>
        </div>
      </div>
    </section>
  )
}
