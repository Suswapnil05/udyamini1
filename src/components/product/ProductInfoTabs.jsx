import { useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'

const TABS = [
  { id: 'description', key: 'pd_tab_description' },
  { id: 'ingredients', key: 'pd_tab_ingredients' },
  { id: 'preparation', key: 'pd_tab_preparation' },
  { id: 'storage', key: 'pd_tab_storage' },
  { id: 'shipping', key: 'pd_tab_shipping' },
]

/**
 * Tabbed product information (description, ingredients/materials, craftsmanship,
 * storage/shelf life, shipping) plus category-specific specification grid.
 */
export function ProductInfoTabs({ product }) {
  const { language, t } = useLanguage()
  const [activeTab, setActiveTab] = useState('description')
  const isOr = language === 'or'
  const ingredientsList = isOr ? product.ingredientsOr : product.ingredients
  const isMadeToOrder =
    product.fulfillmentType === 'made_to_order' || product.availability === 'mto'
  const visibleTabs = product.isPerishable === false
    ? TABS.filter((tab) => tab.id !== 'storage' || Boolean(product.storage))
    : TABS
  const dynamicSpecs = [
    ...(Array.isArray(product.specs) ? product.specs : []),
    {
      label: 'Fulfilment',
      labelOr: 'ପ୍ରେରଣ ପ୍ରକାର',
      value: isMadeToOrder ? 'Made-to-Order' : 'In-Stock',
      valueOr: isMadeToOrder ? 'ଅର୍ଡର ଅନୁଯାୟୀ' : 'ଷ୍ଟକରେ ଅଛି',
    },
    {
      label: 'Classification',
      labelOr: 'ସାମଗ୍ରୀ ଶ୍ରେଣୀ',
      value: product.isPerishable ? 'Perishable' : 'Non-Perishable',
      valueOr: product.isPerishable ? 'ପଚନଶୀଳ' : 'ଅପଚନଶୀଳ',
    },
  ]

  return (
    <section className="bg-surface-container-low border-y border-outline-variant py-gutter-xl lg:py-section">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-xl">
        {/* Tabbed Details */}
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg">
          <div
            role="tablist"
            aria-label={t('pd_tabs_aria')}
            className="flex flex-wrap items-center gap-gutter-sm border-b border-outline-variant pb-gutter-md"
          >
            {visibleTabs.map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {t(tab.key)}
                </button>
              )
            })}
          </div>

          {activeTab === 'description' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('pd_desc_heading')}
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-3xl">
                {isOr ? product.longDescOr : product.longDesc}
              </p>
            </div>
          )}

          {activeTab === 'ingredients' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('pd_ingredients_heading')}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm font-body text-body-md text-on-surface-variant">
                {ingredientsList.map((entry) => (
                  <li key={entry}>• {entry}</li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === 'preparation' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('pd_prep_heading')}
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-3xl">
                {isOr ? product.preparationOr : product.preparation}
              </p>
            </div>
          )}

          {activeTab === 'storage' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('pd_storage_heading')}
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-3xl">
                {isOr ? product.storageOr : product.storage}
              </p>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t('pd_shipping_heading')}
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-3xl">
                {isOr ? product.shippingOr : product.shipping}
              </p>
            </div>
          )}
        </div>

        {/* Specifications Card */}
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              {t('pd_specs_eyebrow')}
            </span>
            <h3 className="font-headline text-title-lg text-on-surface">{t('pd_specs_heading')}</h3>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md pt-gutter-sm border-t border-outline-variant">
            {dynamicSpecs.map((spec) => (
              <div key={spec.label} className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-on-surface-variant">
                  {isOr ? spec.labelOr : spec.label}
                </dt>
                <dd className="font-title text-title-md text-on-surface">
                  {isOr ? spec.valueOr : spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
