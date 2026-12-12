import { NOTIFICATION_CATEGORIES } from '../../../data/sellerNotificationsData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Category tabs and All / Unread filter toggle for Seller Notifications Centre.
 */
export function SellerNotificationsToolbar({
  category,
  onCategoryChange,
  readFilter,
  onReadFilterChange,
  notifications,
}) {
  const { t } = useLanguage()

  const categoryTabs = [
    { id: NOTIFICATION_CATEGORIES.ALL, key: 'sn_cat_all' },
    { id: NOTIFICATION_CATEGORIES.ORDERS, key: 'sn_cat_orders' },
    { id: NOTIFICATION_CATEGORIES.PRODUCTS, key: 'sn_cat_products' },
    { id: NOTIFICATION_CATEGORIES.PAYMENTS, key: 'sn_cat_payments' },
    { id: NOTIFICATION_CATEGORIES.PLATFORM, key: 'sn_cat_platform' },
  ]

  const countFor = (catId) =>
    catId === NOTIFICATION_CATEGORIES.ALL
      ? notifications.length
      : notifications.filter((n) => n.category === catId).length

  return (
    <section
      data-sn-toolbar
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-md flex flex-wrap items-center justify-between gap-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('sn_filter_cat_aria')}>
        {categoryTabs.map((tab) => {
          const active = category === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCategoryChange(tab.id)}
              data-sn-cat-tab={tab.id}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                active
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
              }`}
            >
              {t(tab.key)} ({countFor(tab.id)})
            </button>
          )
        })}
      </div>

      <div className="inline-flex rounded-xl border border-outline-variant bg-surface-container-low p-1 gap-1">
        <button
          type="button"
          onClick={() => onReadFilterChange('all')}
          data-sn-read-filter="all"
          className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
            readFilter === 'all' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
          }`}
        >
          {t('sn_filter_all_states')}
        </button>
        <button
          type="button"
          onClick={() => onReadFilterChange('unread')}
          data-sn-read-filter="unread"
          className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
            readFilter === 'unread' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
          }`}
        >
          {t('sn_filter_unread_only')}
        </button>
      </div>
    </section>
  )
}
