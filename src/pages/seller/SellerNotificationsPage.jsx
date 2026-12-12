import { useEffect, useMemo, useState } from 'react'
import {
  BellOff,
  Building2,
  CheckCheck,
  FlaskConical,
  Info,
  SearchX,
  Settings,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerClearNotificationsModal } from '../../components/seller/notifications/SellerClearNotificationsModal'
import { SellerNotificationCard } from '../../components/seller/notifications/SellerNotificationCard'
import { SellerNotificationsToolbar } from '../../components/seller/notifications/SellerNotificationsToolbar'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import {
  addDemoPlatformAnnouncement,
  archiveAllNotificationsForApplication,
  archiveNotificationById,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NOTIFICATION_CATEGORIES,
  readNotificationsForApplication,
  syncSellerNotificationsForApplication,
} from '../../data/sellerNotificationsData'
import {
  ACTIVE_APP_SESSION_KEY,
  readSellerPreferencesForApp,
  resolveActiveSellerAppId,
} from '../../data/sellerSettingsData'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Seller Notifications Centre (/seller/notifications) synced from genuine local seller
 * events and strictly isolated per active SHG application ID.
 */
export function SellerNotificationsPage() {
  const { t } = useLanguage()
  const applications = useMemo(() => readSavedShgApplications(), [])
  const [selectedAppId, setSelectedAppId] = useState(() => resolveActiveSellerAppId(applications))

  const activeApp = useMemo(() => {
    if (applications.length === 0) return null
    return applications.find((item) => item.applicationId === selectedAppId) || applications[0]
  }, [applications, selectedAppId])

  const activeAppId = activeApp?.applicationId || ''

  const [notifications, setNotifications] = useState(() =>
    readNotificationsForApplication(activeAppId)
  )
  const [category, setCategory] = useState(NOTIFICATION_CATEGORIES.ALL)
  const [readFilter, setReadFilter] = useState('all')
  const [clearModalOpen, setClearModalOpen] = useState(false)

  useEffect(() => {
    const refreshList = () => {
      setNotifications(readNotificationsForApplication(activeAppId))
    }
    const resyncList = () => {
      setNotifications(syncSellerNotificationsForApplication(activeAppId))
    }
    window.addEventListener('udyamini-seller-notifications-updated', refreshList)
    window.addEventListener('udyamini-seller-profile-updated', resyncList)
    window.addEventListener('udyamini-seller-orders-changed', resyncList)
    queueMicrotask(resyncList)
    return () => {
      window.removeEventListener('udyamini-seller-notifications-updated', refreshList)
      window.removeEventListener('udyamini-seller-profile-updated', resyncList)
      window.removeEventListener('udyamini-seller-orders-changed', resyncList)
    }
  }, [activeAppId])

  const prefs = readSellerPreferencesForApp(activeAppId)
  const hasPausedPrefs = !prefs.orderNotifications || !prefs.productUpdateNotifications

  const handleSelectApp = (nextAppId) => {
    setSelectedAppId(nextAppId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextAppId)
      window.dispatchEvent(new Event('udyamini-seller-profile-updated'))
    } catch {
      // Ignore storage errors
    }
    setNotifications(syncSellerNotificationsForApplication(nextAppId))
    setCategory(NOTIFICATION_CATEGORIES.ALL)
    setReadFilter('all')
  }

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  )

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        if (category !== NOTIFICATION_CATEGORIES.ALL && n.category !== category) return false
        if (readFilter === 'unread' && n.isRead) return false
        return true
      }),
    [notifications, category, readFilter]
  )

  const handleMarkRead = (id) => {
    setNotifications(markNotificationAsRead(id, activeAppId))
  }

  const handleMarkAllRead = () => {
    setNotifications(markAllNotificationsAsRead(activeAppId))
  }

  const handleArchiveOne = (id) => {
    setNotifications(archiveNotificationById(id, activeAppId))
  }

  const handleConfirmClearAll = () => {
    setNotifications(archiveAllNotificationsForApplication(activeAppId))
    setClearModalOpen(false)
  }

  const handleLoadDemoAnnouncement = () => {
    if (!activeAppId) return
    setNotifications(addDemoPlatformAnnouncement(activeAppId))
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
              {t('sn_page_title')}
            </h1>
            <span
              data-sn-unread-count
              className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
                unreadCount > 0
                  ? 'bg-secondary-container text-on-secondary-container border border-secondary/35'
                  : 'bg-surface-container text-on-surface-variant border border-outline-variant'
              }`}
            >
              {unreadCount} {t('sn_unread_label')}
            </span>
          </div>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('sn_page_subtitle')}</p>
        </div>

        {activeApp ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemoAnnouncement}
              data-sn-demo-announce-btn
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-on-surface cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('sn_demo_announce_btn')}</span>
            </button>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              data-sn-mark-all-read
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container disabled:opacity-45 text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('sn_mark_all_read_btn')}</span>
            </button>

            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              disabled={notifications.length === 0}
              data-sn-clear-all-btn
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/30 disabled:opacity-45 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('sn_clear_all_btn')}</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* Active SHG Context & Switcher */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('sn_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          {applications.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="sn-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="sn-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-sn-shg-switcher
                className="min-h-[36px] px-3 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                {applications.map((app) => (
                  <option key={app.applicationId} value={app.applicationId}>
                    {app.shgName} ({app.applicationId})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          data-sn-no-app
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-xl">
            <h2 className="font-title font-semibold text-lg text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('sn_no_app_desc')}</p>
          </div>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      )}

      {/* Prototype & Preference Status Banner */}
      <div className="space-y-2">
        <div
          role="note"
          className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
        >
          <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('sn_proto_notice')}</span>
        </div>

        {activeApp && hasPausedPrefs ? (
          <div
            data-sn-paused-prefs-note
            className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant"
          >
            <span>
              {t('sn_prefs_paused_prefix')}{' '}
              {!prefs.orderNotifications ? t('sn_cat_orders') : ''}
              {!prefs.orderNotifications && !prefs.productUpdateNotifications ? ', ' : ''}
              {!prefs.productUpdateNotifications ? t('sn_cat_products') : ''}{' '}
              {t('sn_prefs_paused_suffix')}
            </span>
            <Link
              to="/seller/settings"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('sb_settings')}</span>
            </Link>
          </div>
        ) : null}
      </div>

      {/* Category & Read-State Filters */}
      <SellerNotificationsToolbar
        category={category}
        onCategoryChange={setCategory}
        readFilter={readFilter}
        onReadFilterChange={setReadFilter}
        notifications={notifications}
      />

      {/* Empty States or Notification Feed */}
      {notifications.length === 0 ? (
        <section
          data-sn-empty-state
          className="bg-surface border border-dashed border-outline rounded-2xl p-section text-center flex flex-col items-center gap-3"
        >
          <span className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <BellOff className="w-7 h-7" aria-hidden="true" />
          </span>
          <h2 className="font-headline font-bold text-2xl text-on-surface">{t('sn_empty_title')}</h2>
          <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
            {t('sn_empty_desc')}
          </p>
        </section>
      ) : filteredNotifications.length === 0 ? (
        <section
          data-sn-empty-filter
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
        >
          <span className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
            <SearchX className="w-6 h-6" aria-hidden="true" />
          </span>
          <h2 className="font-title font-semibold text-lg text-on-surface">
            {t('sn_empty_filter_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-md">{t('sn_empty_filter_desc')}</p>
          <button
            type="button"
            onClick={() => {
              setCategory(NOTIFICATION_CATEGORIES.ALL)
              setReadFilter('all')
            }}
            data-sn-reset-filters
            className="px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-sm font-semibold cursor-pointer"
          >
            {t('so_clear_filters')}
          </button>
        </section>
      ) : (
        <div data-sn-feed className="space-y-3">
          {filteredNotifications.map((notif) => (
            <SellerNotificationCard
              key={notif.id}
              notif={notif}
              onMarkRead={handleMarkRead}
              onArchive={handleArchiveOne}
            />
          ))}
        </div>
      )}

      <SellerClearNotificationsModal
        isOpen={clearModalOpen}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={handleConfirmClearAll}
      />
    </div>
  )
}
