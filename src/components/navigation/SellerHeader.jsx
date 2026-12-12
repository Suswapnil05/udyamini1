import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, HelpCircle, Menu, Settings, Store } from 'lucide-react'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import {
  countUnreadNotificationsForApplication,
  syncSellerNotificationsForApplication,
} from '../../data/sellerNotificationsData'
import { getShgInitials, resolveActiveSellerAppId } from '../../data/sellerSettingsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import { countUnreadSellerNotificationsFromSupabase } from '../../services/sellerNotificationsService'
import { LanguageSwitcher } from './LanguageSwitcher'

/**
 * Sticky top bar for the SHG Seller Portal reflecting active SHG identity,
 * live active-SHG unread notification bell badge, and settings shortcut.
 */
export function SellerHeader({ onOpenMobileMenu }) {
  const { t } = useLanguage()
  const { useBackend, user, activeApp: wsActiveApp, activeAppId: wsAppId, activeShgId } =
    useActiveSellerWorkspace()
  const [, setSyncTick] = useState(0)
  const [liveUnread, setLiveUnread] = useState(0)

  const apps = readSavedShgApplications()
  const activeId = resolveActiveSellerAppId(apps)
  const fallbackApp = apps.find((a) => a.applicationId === activeId) || apps[0] || null
  const activeApp = useBackend ? wsActiveApp : fallbackApp
  const activeAppId = useBackend ? wsAppId : fallbackApp?.applicationId || ''

  useEffect(() => {
    let active = true
    const refreshUnread = async () => {
      if (useBackend && user?.id) {
        const cnt = await countUnreadSellerNotificationsFromSupabase({
          userId: user.id,
          shgId: activeShgId,
        })
        if (active) setLiveUnread(cnt)
      } else if (activeAppId) {
        syncSellerNotificationsForApplication(activeAppId)
        if (active) setSyncTick((c) => c + 1)
      }
    }

    window.addEventListener('udyamini-seller-profile-updated', refreshUnread)
    window.addEventListener('udyamini-seller-orders-changed', refreshUnread)
    window.addEventListener('udyamini-seller-notifications-updated', refreshUnread)
    const timer = queueMicrotask(refreshUnread)
    void timer
    return () => {
      active = false
      window.removeEventListener('udyamini-seller-profile-updated', refreshUnread)
      window.removeEventListener('udyamini-seller-orders-changed', refreshUnread)
      window.removeEventListener('udyamini-seller-notifications-updated', refreshUnread)
    }
  }, [useBackend, user, activeShgId, activeAppId])

  const unreadCount = useBackend
    ? liveUnread
    : activeAppId
      ? countUnreadNotificationsForApplication(activeAppId)
      : 0

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Link to="/seller/dashboard" data-brand-logo-link className="flex items-center gap-gutter-sm shrink-0">
            <img
              src="/images/udyamini-logo.png"
              alt={t('brand_name')}
              className="h-9 w-auto object-contain shrink-0"
            />
            <span className="font-label text-label-sm text-secondary hidden xl:inline border-l border-outline-variant pl-2">
              {t('seller_hub_label')}
            </span>
          </Link>

          {activeApp ? (
            <Link
              to="/seller/settings"
              data-seller-header-shg
              className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary text-xs font-semibold text-on-surface min-w-0 max-w-[260px]"
            >
              <span className="w-5 h-5 rounded-full bg-primary-container text-primary inline-flex items-center justify-center text-[10px] font-bold shrink-0">
                {activeApp.initials || getShgInitials(activeApp.shgName)}
              </span>
              <span className="truncate">{activeApp.shgName}</span>
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
          <LanguageSwitcher />

          <Link
            to="/seller/support"
            aria-label={t('sb_support')}
            data-header-support-link
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </Link>

          <Link
            to="/seller/settings"
            aria-label={t('sb_settings')}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </Link>

          <Link
            to="/seller/notifications"
            aria-label={t('seller_notifications_aria')}
            data-header-notif-link
            className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span
                data-header-notif-badge
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-on-secondary text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none border border-surface"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </Link>

          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[40px] rounded border border-primary text-primary hover:bg-surface-container font-label text-label-lg transition-colors duration-state-change"
          >
            <Store className="w-4 h-4" aria-hidden="true" />
            <span>{t('seller_view_store')}</span>
          </Link>

          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t('nav_menu_open')}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}
