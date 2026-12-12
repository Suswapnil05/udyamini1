import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Heart, LogIn, LogOut, Menu, ShieldCheck, ShoppingBag, Store, User } from 'lucide-react'
import { CUSTOMER_NAV_LINKS } from '../../data/navigation'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'
import { AUTHORIZED_ADMIN_ROLE } from '../../lib/adminAuth'
import { SearchBar } from '../ui/FormField'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileNavDrawer } from './MobileNavDrawer'

/**
 * Sticky editorial top navbar for the UDYAMINI Customer Marketplace.
 */
export function CustomerNavbar() {
  const { t } = useLanguage()
  const { isLoading, isAuthenticated, isSuperAdmin, role, verifiedByServer, profile, signOut } = useAuth()
  const { cartCount } = useCart()
  const { wishlistCount } = useWishlist()
  const canAccessAdmin =
    !isLoading &&
    isAuthenticated &&
    isSuperAdmin &&
    verifiedByServer &&
    role === AUTHORIZED_ADMIN_ROLE
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const [draft, setDraft] = useState({ syncedUrl: urlQuery, value: urlQuery })
  const [drawerOpen, setDrawerOpen] = useState(false)

  const searchQuery = draft.syncedUrl === urlQuery ? draft.value : urlQuery
  const setSearchQuery = (nextValue) => {
    setDraft({ syncedUrl: urlQuery, value: nextValue })
  }

  const handleSearch = () => {
    const trimmed = searchQuery.trim()
    if (location.pathname === '/') {
      navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/', { replace: true })
      window.setTimeout(() => {
        document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 40)
    } else {
      navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore')
    }
    setDrawerOpen(false)
  }

  return (
    <>
      <header className="sticky top-0 z-30 w-full max-w-full bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm sm:gap-gutter-md min-w-0">
          {/* Brand Logo */}
          <Link to="/" data-brand-logo-link className="flex items-center gap-gutter-sm shrink-0">
            <img
              src="/images/udyamini-logo.png"
              alt={t('brand_name')}
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
            />
            <span className="font-label text-label-sm text-secondary hidden 2xl:inline border-l border-outline-variant pl-2">
              {t('tagline_short')}
            </span>
          </Link>

          {/* Desktop Primary Links */}
          <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-3 2xl:gap-gutter-md shrink-0">
            {CUSTOMER_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-label text-[13px] 2xl:text-label-lg whitespace-nowrap transition-colors duration-state-change ${
                    isActive ? 'text-primary underline underline-offset-4' : 'text-on-surface hover:text-primary'
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Search Bar */}
          <SearchBar
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onSubmit={handleSearch}
            placeholder={t('nav_search_placeholder')}
            ariaLabel={t('nav_search_aria')}
            className="hidden lg:flex w-36 xl:w-40 2xl:w-60"
          />

          {/* Right Controls */}
          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
            {canAccessAdmin && (
              <Link
                to="/admin"
                data-nav-admin-link
                className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[40px] rounded border border-primary/50 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('nav_admin')}</span>
              </Link>
            )}

            <LanguageSwitcher />

            <Link
              to="/seller/dashboard"
              className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[40px] rounded border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
            >
              <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('nav_seller_portal')}</span>
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label={isAuthenticated ? t('nav_account') : t('nav_login')}
              data-nav-auth-link
              className={
                isAuthenticated
                  ? 'inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-gutter-xs min-h-[38px] sm:min-h-[40px] rounded-lg border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low font-label text-xs sm:text-label-md whitespace-nowrap transition-colors duration-state-change'
                  : 'inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-gutter-xs min-h-[38px] sm:min-h-[40px] rounded-lg bg-primary text-on-primary hover:bg-primary-dim font-label text-xs sm:text-label-md font-semibold whitespace-nowrap transition-colors duration-state-change shadow-xs'
              }
            >
              {isAuthenticated ? (
                <User className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="sm:hidden">
                {isAuthenticated ? profile?.full_name?.split(' ')[0] || t('nav_account') : t('auth_tab_login')}
              </span>
              <span className="hidden sm:inline">
                {isAuthenticated ? profile?.full_name?.split(' ')[0] || t('nav_account') : t('nav_login')}
              </span>
            </Link>

            <Link
              to="/account"
              aria-label={t('nav_wishlist_aria')}
              className="relative hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <Heart className="w-4 h-4" aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-sm tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label={t('nav_cart_aria')}
              className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('nav_menu_open')}
              className="xl:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Quick Section Strip */}
        <nav
          aria-label="Mobile quick sections"
          className="xl:hidden w-full max-w-full border-t border-outline-variant/60 px-gutter-md py-gutter-xs flex items-center gap-gutter-md overflow-x-auto bg-surface"
        >
          {CUSTOMER_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `shrink-0 font-label text-label-sm py-gutter-xs ${
                  isActive ? 'text-primary font-semibold' : 'text-on-surface-variant hover:text-primary'
                }`
              }
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>
      </header>

      <MobileNavDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={t('brand_name')}
        subtitle={t('tagline_short')}
      >
        <SearchBar
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onSubmit={handleSearch}
          placeholder={t('nav_search_placeholder')}
          ariaLabel={t('nav_search_aria')}
        />

        <nav aria-label="Mobile navigation" className="flex flex-col gap-gutter-xs">
          {CUSTOMER_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `px-gutter-md py-gutter-sm rounded-lg font-label text-label-lg transition-colors duration-state-change ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`
              }
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>

        <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          {canAccessAdmin && (
            <Link
              to="/admin"
              data-nav-admin-mobile-link
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-primary/40 bg-primary-container font-label text-label-lg text-on-primary-container"
            >
              <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{t('nav_admin')}</span>
            </Link>
          )}
          <Link
            to={isAuthenticated ? '/account' : '/login'}
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-low font-label text-label-lg text-on-surface"
          >
            {isAuthenticated ? (
              <User className="w-4 h-4 text-primary" aria-hidden="true" />
            ) : (
              <LogIn className="w-4 h-4 text-primary" aria-hidden="true" />
            )}
            <span>{isAuthenticated ? profile?.full_name || t('nav_account') : t('nav_login')}</span>
          </Link>
          {!isAuthenticated && (
            <Link
              to="/register?type=seller"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-[#8E4D30]/40 bg-surface font-label text-label-lg text-[#8E4D30]"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>{t('auth_signup_title_seller')}</span>
            </Link>
          )}
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                signOut()
                setDrawerOpen(false)
              }}
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface text-error font-label text-label-lg"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
          <Link
            to="/seller/dashboard"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-secondary text-on-secondary font-label text-label-lg"
          >
            <Store className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav_seller_portal')}</span>
          </Link>
        </div>
      </MobileNavDrawer>
    </>
  )
}
