import { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Bell,
  HelpCircle,
  LayoutDashboard,
  Package,
  PlusCircle,
  ReceiptText,
  Settings,
  Sparkles,
  Truck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import { SELLER_SIDEBAR_LINKS } from '../../data/navigation'
import { readSavedShgApplications, readSellerOrders } from '../../data/sellerDashboardData'
import { countUnreadNotificationsForApplication } from '../../data/sellerNotificationsData'
import { ACTIVE_APP_SESSION_KEY } from '../../data/sellerSettingsData'
import { useLanguage } from '../../hooks/useLanguage'

const ICON_MAP = {
  LayoutDashboard,
  UserPlus,
  Package,
  PlusCircle,
  ReceiptText,
  Truck,
  Sparkles,
  Wallet,
  BarChart3,
  Settings,
  Bell,
  HelpCircle,
}

/**
 * Shared Seller navigation list rendered inside both the desktop sticky sidebar and mobile drawer.
 */
export function SellerSidebarContent({ onNavigate }) {
  const { t } = useLanguage()
  const [, setSyncTick] = useState(0)
  const [failedImgUrl, setFailedImgUrl] = useState('')

  useEffect(() => {
    const handleUpdate = () => setSyncTick((c) => c + 1)
    window.addEventListener('udyamini-seller-profile-updated', handleUpdate)
    window.addEventListener('udyamini-seller-notifications-updated', handleUpdate)
    window.addEventListener('udyamini-seller-orders-changed', handleUpdate)
    queueMicrotask(handleUpdate)
    return () => {
      window.removeEventListener('udyamini-seller-profile-updated', handleUpdate)
      window.removeEventListener('udyamini-seller-notifications-updated', handleUpdate)
      window.removeEventListener('udyamini-seller-orders-changed', handleUpdate)
    }
  }, [])

  const apps = readSavedShgApplications()
  let latestApp = apps[0] || null
  try {
    const savedAppId = window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY)
    if (savedAppId) {
      latestApp = apps.find((a) => a.applicationId === savedAppId) || latestApp
    }
  } catch {
    // Ignore storage read issues
  }
  const realOrdersCount = readSellerOrders(latestApp?.applicationId).length
  const unreadNotifsCount = latestApp?.applicationId
    ? countUnreadNotificationsForApplication(latestApp.applicationId)
    : 0
  const shgName = latestApp ? latestApp.shgName : t('sb_no_app_label')
  const subtitle = latestApp ? `${t('sb_proto_badge')} • ${latestApp.district}` : 'Odisha SHG Portal'
  const profileImgUrl = latestApp?.profileImage?.previewUrl || ''
  const showPhoto = Boolean(profileImgUrl && failedImgUrl !== profileImgUrl)

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Saved Prototype SHG Mini Card */}
      <div
        data-seller-sidebar-shg
        className="flex items-center gap-gutter-sm pb-gutter-md border-b border-outline-variant"
      >
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container border border-outline-variant overflow-hidden shrink-0">
          {showPhoto ? (
            <img
              src={profileImgUrl}
              alt={shgName}
              onError={() => setFailedImgUrl(profileImgUrl)}
              className="w-full h-full object-cover"
            />
          ) : latestApp?.initials ? (
            <span className="font-headline font-bold text-sm">{latestApp.initials}</span>
          ) : (
            <Users className="w-5 h-5" aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-col min-w-0">
          <span className="font-title text-title-md text-on-surface truncate">{shgName}</span>
          <span className="font-label text-label-sm text-secondary truncate">{subtitle}</span>
        </div>
      </div>

      {/* Portal Links */}
      <nav aria-label="Seller navigation" className="flex flex-col gap-gutter-xs">
        {SELLER_SIDEBAR_LINKS.map((item) => {
          const IconComponent = ICON_MAP[item.icon] || LayoutDashboard
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/seller/products'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-xs min-h-[40px] rounded font-label text-label-lg transition-colors duration-state-change ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="inline-flex items-center gap-gutter-sm min-w-0">
                    <IconComponent
                      className={`w-4 h-4 shrink-0 ${
                        item.accent && !isActive ? 'text-secondary' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t(item.key)}</span>
                  </span>
                  {item.key === 'sb_orders' && realOrdersCount > 0 && (
                    <span
                      className={`px-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
                        isActive
                          ? 'bg-on-primary text-primary'
                          : 'bg-tertiary-container text-on-tertiary-container'
                      }`}
                    >
                      {realOrdersCount}
                    </span>
                  )}
                  {item.key === 'sb_notifications' && unreadNotifsCount > 0 && (
                    <span
                      data-sidebar-notif-badge
                      className={`px-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
                        isActive
                          ? 'bg-on-primary text-primary'
                          : 'bg-secondary-container text-on-secondary-container'
                      }`}
                    >
                      {unreadNotifsCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}

        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs min-h-[40px] rounded text-secondary hover:bg-secondary-container/40 font-label text-label-lg border-t border-outline-variant mt-gutter-xs pt-gutter-sm transition-colors duration-state-change"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('sb_customer_view')}</span>
        </Link>
      </nav>
    </div>
  )
}

/**
 * Desktop sticky sidebar for the SHG Seller Portal.
 */
export function SellerSidebar() {
  return (
    <aside className="hidden lg:flex lg:col-span-3 bg-surface-container-low border border-outline-variant rounded-xl p-gutter-md flex-col lg:sticky lg:top-24">
      <SellerSidebarContent />
    </aside>
  )
}
