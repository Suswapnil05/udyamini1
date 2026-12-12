import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ADMIN_ROUTE_MANIFEST } from '../../data/adminNavigation'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { supabase } from '../../lib/supabase'
import { LanguageSwitcher } from '../navigation/LanguageSwitcher'

/**
 * Sticky top header for the Super Admin Workspace with collapsible sidebar control,
 * global module search jumpbox, notifications link, bilingual toggle, and profile menu.
 */
const PUBLIC_MARKETPLACE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || 'https://udyamini.in'

export function AdminHeader({
  collapsed,
  standaloneAdmin = false,
  onToggleCollapse,
  onOpenMobileMenu,
}) {
  const { t } = useLanguage()
  const { user, role } = useAuth()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)
  const searchRef = useRef(null)

  const matchingModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return ADMIN_ROUTE_MANIFEST.filter((item) => {
      const label = t(item.labelKey).toLowerCase()
      const grp = t(item.groupLabelKey).toLowerCase()
      return label.includes(q) || grp.includes(q) || item.to.toLowerCase().includes(q)
    }).slice(0, 7)
  }, [searchQuery, t])

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    window.addEventListener('mousedown', handleOutside)
    return () => window.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleSignOut = async () => {
    setProfileOpen(false)
    if (supabase) {
      await supabase.auth.signOut()
    }
    navigate(standaloneAdmin ? '/login' : '/')
  }

  return (
    <header className="sticky top-0 z-30 h-[65px] bg-surface border-b border-outline-variant">
      <div className="h-full px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md">
        {/* Left: Collapse Toggle + Logo + Role Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t('nav_menu_open')}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-admin-sidebar-toggle
            onClick={onToggleCollapse}
            aria-label={t('adm_toggle_sidebar')}
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low hover:text-primary transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <Link to="/admin" data-admin-logo-link className="flex items-center gap-2.5 shrink-0">
            <img
              src="/images/udyamini-logo.png"
              alt={t('brand_name')}
              className="h-8 w-auto object-contain shrink-0"
            />
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{t('adm_portal_badge')}</span>
            </span>
          </Link>
        </div>

        {/* Center: Global Admin Module Search */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-admin-global-search
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setSearchOpen(true)
              }}
              placeholder={t('adm_global_search_ph')}
              aria-label={t('adm_global_search_ph')}
              className="w-full rounded-xl border border-outline-variant bg-surface-container-low pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:bg-surface"
            />
          </div>

          {searchOpen && matchingModules.length > 0 ? (
            <div
              data-admin-search-results
              className="absolute left-0 right-0 mt-1.5 rounded-xl border border-outline-variant bg-surface shadow-lg py-1.5 z-50"
            >
              {matchingModules.map((mod) => (
                <button
                  key={mod.to}
                  type="button"
                  onClick={() => {
                    navigate(mod.to)
                    setSearchQuery('')
                    setSearchOpen(false)
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-surface-container-low flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span className="font-medium text-on-surface">{t(mod.labelKey)}</span>
                  <span className="text-[10px] uppercase tracking-wide text-on-surface-variant">
                    {t(mod.groupLabelKey)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right: Language, Notifications, Admin Profile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />

          <Link
            to="/admin/notifications"
            aria-label={t('adm_nav_notifications')}
            data-admin-header-notif
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
          </Link>

          <div ref={profileRef} className="relative">
            <button
              type="button"
              data-admin-profile-btn
              onClick={() => setProfileOpen((o) => !o)}
              aria-expanded={profileOpen}
              className="inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border border-outline-variant bg-surface hover:bg-surface-container-low text-xs transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center font-bold text-[11px] shrink-0">
                SA
              </span>
              <div className="hidden sm:flex flex-col items-start text-left leading-tight">
                <span className="font-semibold text-on-surface">{t('adm_super_admin_label')}</span>
                <span className="text-[10px] text-primary font-medium truncate max-w-[140px]">
                  {user?.email || role || 'super_admin'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
            </button>

            {profileOpen ? (
              <div
                data-admin-profile-menu
                className="absolute right-0 mt-1.5 w-60 rounded-xl border border-outline-variant bg-surface shadow-lg py-2 z-50 text-xs"
              >
                <div className="px-3.5 py-2 border-b border-outline-variant space-y-0.5">
                  <p className="font-semibold text-on-surface">{t('adm_super_admin_label')}</p>
                  <p className="text-[11px] text-on-surface-variant truncate">
                    {user?.email || 'Verified Session'}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-primary-container text-on-primary-container text-[10px] font-bold uppercase">
                    {role || 'super_admin'}
                  </span>
                </div>

                {standaloneAdmin ? (
                  <a
                    href={PUBLIC_MARKETPLACE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 hover:bg-surface-container-low text-on-surface"
                  >
                    <Store className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    <span>{t('adm_back_marketplace')}</span>
                  </a>
                ) : (
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 hover:bg-surface-container-low text-on-surface"
                  >
                    <Store className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    <span>{t('adm_back_marketplace')}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-secondary-container/40 text-error cursor-pointer text-left"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('adm_sign_out')}</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}
