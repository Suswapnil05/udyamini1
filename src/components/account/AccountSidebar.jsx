import { Heart, LayoutDashboard, MapPin, ReceiptText, Settings, User } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Fixed desktop left navigation sidebar for the Customer Dashboard (/account).
 */
export function AccountSidebar({
  activeTab,
  onSelectTab,
  fullName,
  district,
  ordersCount,
  wishlistCount,
}) {
  const { t } = useLanguage()

  const navItems = [
    { id: 'overview', label: t('acct_nav_overview'), icon: LayoutDashboard },
    { id: 'orders', label: t('acct_nav_orders'), icon: ReceiptText, badge: ordersCount },
    { id: 'wishlist', label: t('acct_nav_wishlist'), icon: Heart, badge: wishlistCount },
    { id: 'addresses', label: t('acct_nav_addresses'), icon: MapPin },
    { id: 'profile', label: t('acct_nav_profile'), icon: Settings },
  ]

  return (
    <aside className="lg:col-span-3 bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-md flex flex-col gap-gutter-md lg:sticky lg:top-24 shadow-sm">
      {/* Local Identity Card (No Fake Auth) */}
      <div className="flex items-center gap-3 pb-gutter-md border-b border-outline-variant">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary text-on-primary shrink-0">
          <User className="w-6 h-6" />
        </span>
        <div className="min-w-0 flex flex-col">
          <span className="font-title font-semibold text-base text-on-surface truncate">
            {fullName?.trim() || t('acct_guest_name')}
          </span>
          <span className="font-label text-label-sm text-secondary truncate">
            {t('acct_local_badge')}
          </span>
          {district ? (
            <span className="text-[11px] text-on-surface-variant truncate">
              {district}, Odisha
            </span>
          ) : null}
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Customer dashboard navigation" className="flex flex-col gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id

          return (
            <button
              key={item.id}
              type="button"
              data-account-tab={item.id}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-gutter-md py-2.5 rounded-xl font-label text-label-lg text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>

              {typeof item.badge === 'number' ? (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-on-primary/20 text-on-primary'
                      : 'bg-surface border border-outline-variant text-primary'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
