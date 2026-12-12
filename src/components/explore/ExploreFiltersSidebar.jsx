import { EXPLORE_CATEGORIES, EXPLORE_DISTRICTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'

const PRICE_OPTIONS = [
  { id: 'all', key: 'filter_price_all' },
  { id: 'under300', key: 'filter_price_under300' },
  { id: '300to700', key: 'filter_price_300to700' },
  { id: 'above700', key: 'filter_price_above700' },
]

const RATING_OPTIONS = [
  { id: '0', key: 'filter_rating_all' },
  { id: '4.8', key: 'filter_rating_48' },
  { id: '4.9', key: 'filter_rating_49' },
]

/**
 * Sticky left filter sidebar matching Stitch Main Marketplace desktop filters.
 */
export function ExploreFiltersSidebar({
  categories = EXPLORE_CATEGORIES,
  selectedCategory,
  onCategoryChange,
  selectedDistrict,
  onDistrictChange,
  fulfillmentFilter = 'all',
  onFulfillmentFilterChange,
  perishableFilter = 'all',
  onPerishableFilterChange,
  priceRange,
  onPriceRangeChange,
  availability,
  onAvailabilityChange,
  minRating,
  onMinRatingChange,
  onResetAll,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  return (
    <aside
      aria-label={t('filter_heading')}
      className="lg:col-span-3 bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg lg:sticky lg:top-24"
    >
      <div className="flex items-center justify-between pb-gutter-sm border-b border-outline-variant">
        <h2 className="font-headline text-title-lg text-on-surface">{t('filter_heading')}</h2>
        <button
          type="button"
          onClick={onResetAll}
          className="font-label text-label-sm text-primary hover:underline"
        >
          {t('filter_reset_all')}
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-col gap-gutter-xs">
        <label htmlFor="explore-filter-category" className="font-title text-title-md text-on-surface">
          {t('filter_category_label')}
        </label>
        <select
          id="explore-filter-category"
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="min-h-[42px] rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-xs text-body-md text-on-surface focus:border-primary focus:outline-none"
        >
          <option value="all">{t('filter_all_categories')}</option>
          <option value="traditional-food">
            {isOr ? 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ଖାଦ୍ୟ (ସମସ୍ତ)' : 'Traditional Food (All)'}
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {isOr ? category.titleOr : category.title}
            </option>
          ))}
        </select>
      </div>

      {/* District Filter */}
      <div className="flex flex-col gap-gutter-xs">
        <label htmlFor="explore-filter-district" className="font-title text-title-md text-on-surface">
          {t('filter_district_label')}
        </label>
        <select
          id="explore-filter-district"
          value={selectedDistrict}
          onChange={(e) => onDistrictChange(e.target.value)}
          className="min-h-[42px] rounded border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-xs text-body-md text-on-surface focus:border-primary focus:outline-none"
        >
          <option value="all">{t('filter_all_districts')}</option>
          {EXPLORE_DISTRICTS.map((district) => (
            <option key={district.slug} value={district.slug}>
              {isOr ? district.nameOr : district.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range Filter */}
      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="font-title text-title-md text-on-surface mb-gutter-xs">
          {t('filter_price_label')}
        </legend>
        {PRICE_OPTIONS.map((option) => (
          <label
            key={option.id}
            className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer"
          >
            <input
              type="radio"
              name="explore-price"
              value={option.id}
              checked={priceRange === option.id}
              onChange={(e) => onPriceRangeChange(e.target.value)}
              className="accent-primary w-4 h-4"
            />
            <span>{t(option.key)}</span>
          </label>
        ))}
      </fieldset>

      {/* Fulfilment Type Filter */}
      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="font-title text-title-md text-on-surface mb-gutter-xs">
          {isOr ? 'ପ୍ରେରଣ ପ୍ରକାର' : 'Fulfilment Type'}
        </legend>
        {[
          { id: 'all', label: isOr ? 'ସମସ୍ତ ସାମଗ୍ରୀ' : 'All Products' },
          { id: 'made_to_order', label: t('filter_avail_mto') },
          { id: 'in_stock', label: t('filter_avail_instock') },
        ].map((option) => (
          <label
            key={option.id}
            className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer"
          >
            <input
              type="radio"
              name="explore-fulfillment"
              value={option.id}
              checked={fulfillmentFilter === option.id}
              onChange={(e) =>
                onFulfillmentFilterChange
                  ? onFulfillmentFilterChange(e.target.value)
                  : onAvailabilityChange({
                      mto: e.target.value !== 'in_stock',
                      instock: e.target.value !== 'made_to_order',
                    })
              }
              className="accent-primary w-4 h-4"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Perishability Filter */}
      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="font-title text-title-md text-on-surface mb-gutter-xs">
          {isOr ? 'ସାମଗ୍ରୀ ପ୍ରକୃତି' : 'Product Type'}
        </legend>
        {[
          { id: 'all', label: isOr ? 'ସମସ୍ତ' : 'All' },
          { id: 'true', label: isOr ? 'ପଚନଶୀଳ / ତାଜା' : 'Perishable' },
          { id: 'false', label: isOr ? 'ଅପଚନଶୀଳ' : 'Non-Perishable' },
        ].map((option) => (
          <label
            key={option.id}
            className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer"
          >
            <input
              type="radio"
              name="explore-perishable"
              value={option.id}
              checked={perishableFilter === option.id}
              onChange={(e) => onPerishableFilterChange?.(e.target.value)}
              className="accent-primary w-4 h-4"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Availability Filter */}
      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="font-title text-title-md text-on-surface mb-gutter-xs">
          {t('filter_avail_label')}
        </legend>
        <label className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer">
          <input
            type="checkbox"
            checked={availability.mto}
            onChange={(e) =>
              onAvailabilityChange({ ...availability, mto: e.target.checked })
            }
            className="accent-primary w-4 h-4 rounded"
          />
          <span>{t('filter_avail_mto')}</span>
        </label>
        <label className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer">
          <input
            type="checkbox"
            checked={availability.instock}
            onChange={(e) =>
              onAvailabilityChange({ ...availability, instock: e.target.checked })
            }
            className="accent-primary w-4 h-4 rounded"
          />
          <span>{t('filter_avail_instock')}</span>
        </label>
      </fieldset>

      {/* Customer Rating Filter */}
      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="font-title text-title-md text-on-surface mb-gutter-xs">
          {t('filter_rating_label')}
        </legend>
        {RATING_OPTIONS.map((option) => (
          <label
            key={option.id}
            className="inline-flex items-center gap-gutter-sm text-body-md text-on-surface-variant cursor-pointer"
          >
            <input
              type="radio"
              name="explore-rating"
              value={option.id}
              checked={minRating === option.id}
              onChange={(e) => onMinRatingChange(e.target.value)}
              className="accent-primary w-4 h-4"
            />
            <span>{t(option.key)}</span>
          </label>
        ))}
      </fieldset>
    </aside>
  )
}
