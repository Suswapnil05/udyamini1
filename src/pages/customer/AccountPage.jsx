import { ChevronRight, Info, LogIn, LogOut } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AccountAddressesSection } from '../../components/account/AccountAddressesSection'
import { AccountOrdersSection } from '../../components/account/AccountOrdersSection'
import { AccountOverviewSection } from '../../components/account/AccountOverviewSection'
import { AccountProfileSection } from '../../components/account/AccountProfileSection'
import { AccountSidebar } from '../../components/account/AccountSidebar'
import { AccountWishlistSection } from '../../components/account/AccountWishlistSection'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useCheckout } from '../../hooks/useCheckout'
import { useLanguage } from '../../hooks/useLanguage'
import { useWishlist } from '../../hooks/useWishlist'
import { isSupabaseConfigured } from '../../lib/supabase'

const VALID_TABS = ['overview', 'orders', 'wishlist', 'addresses', 'profile']

/**
 * UDYAMINI Customer Dashboard (/account) aligned with Stitch desktop layout.
 * Reuses CheckoutContext, WishlistContext, CartContext, and LanguageContext without fake auth.
 */
export function AccountPage() {
  const { t } = useLanguage()
  const { isAuthenticated, user, profile, signOut } = useAuth()
  const { draft, demoOrders, updateDraft } = useCheckout()
  const { wishlistCount } = useWishlist()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab') || 'overview'
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'overview'

  const handleSelectTab = (tabId) => {
    const next = new URLSearchParams(searchParams)
    if (!tabId || tabId === 'overview') {
      next.delete('tab')
    } else {
      next.set('tab', tabId)
    }
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="bg-surface text-on-surface">
      {/* Top Breadcrumb + Prototype Disclaimer */}
      <section className="bg-surface border-b border-outline-variant/60">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-md space-y-3">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  {t('nav_home')}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-outline" />
              </li>
              <li aria-current="page">
                <span className="text-primary font-semibold">{t('nav_account')}</span>
              </li>
            </ol>
          </nav>

          <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-on-tertiary-container">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">
                {isSupabaseConfigured && isAuthenticated
                  ? `Signed in as ${profile?.full_name || user?.email || 'UDYAMINI Customer'}. Orders and wishlist are synced with Supabase.`
                  : t('acct_demo_banner')}
              </p>
            </div>
            {isSupabaseConfigured && (
              isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-error font-semibold hover:bg-secondary-container transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <Button to="/auth?redirect=/account" variant="primary" size="sm" className="gap-1.5">
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Register</span>
                </Button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Main 12-Column Dashboard Workspace */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <AccountSidebar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            fullName={draft.fullName}
            district={draft.district}
            ordersCount={demoOrders.length}
            wishlistCount={wishlistCount}
          />

          <div className="lg:col-span-9 min-w-0">
            {activeTab === 'overview' ? (
              <AccountOverviewSection
                draft={draft}
                demoOrders={demoOrders}
                wishlistCount={wishlistCount}
                onNavigateTab={handleSelectTab}
              />
            ) : null}

            {activeTab === 'orders' ? <AccountOrdersSection demoOrders={demoOrders} /> : null}

            {activeTab === 'wishlist' ? <AccountWishlistSection /> : null}

            {activeTab === 'addresses' ? (
              <AccountAddressesSection draft={draft} onUpdateDraft={updateDraft} />
            ) : null}

            {activeTab === 'profile' ? (
              <AccountProfileSection draft={draft} onUpdateDraft={updateDraft} />
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
