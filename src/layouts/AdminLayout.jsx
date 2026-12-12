import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AdminHeader } from '../components/admin/AdminHeader'
import { AdminSidebar, AdminSidebarContent } from '../components/admin/AdminSidebar'
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer'
import { AdminDemoCategoriesProvider } from '../context/AdminDemoCategoriesContext'
import { AdminDemoFinanceProvider } from '../context/AdminDemoFinanceContext'
import { AdminDemoStorefrontsProvider } from '../context/AdminDemoStorefrontsContext'
import { findAdminRouteMeta } from '../data/adminNavigation'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'

const ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000

/**
 * Dedicated Super Admin Portal workspace layout featuring collapsible sidebar,
 * sticky admin header, dynamic breadcrumb bar, idle session timeout, and main workspace.
 */
export function AdminLayout({ standaloneAdmin = false }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { t } = useLanguage()
  const { signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const idleTimerRef = useRef(null)

  const activeRoute = findAdminRouteMeta(location.pathname)

  useEffect(() => {
    const resetIdleTimer = () => {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current)
      }
      idleTimerRef.current = window.setTimeout(async () => {
        await signOut()
        navigate(standaloneAdmin ? '/login' : '/login?redirect=/admin', { replace: true })
      }, ADMIN_IDLE_TIMEOUT_MS)
    }

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }))
    resetIdleTimer()

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current)
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer))
    }
  }, [signOut, navigate, standaloneAdmin])

  return (
    <div className="min-h-screen w-full max-w-full flex flex-col bg-surface text-on-surface overflow-x-clip">
      <AdminHeader
        collapsed={sidebarCollapsed}
        standaloneAdmin={standaloneAdmin}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={t('brand_name')}
        subtitle={t('adm_portal_badge')}
      >
        <AdminSidebarContent
          standaloneAdmin={standaloneAdmin}
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </MobileNavDrawer>

      <div className="flex-1 flex w-full min-w-0">
        <AdminSidebar collapsed={sidebarCollapsed} standaloneAdmin={standaloneAdmin} />

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Breadcrumb Strip */}
          <nav
            aria-label="Breadcrumb"
            data-admin-breadcrumb
            className="bg-surface-container-low/70 border-b border-outline-variant px-gutter-md lg:px-gutter-lg py-2 flex items-center gap-1.5 text-xs text-on-surface-variant"
          >
            <Link to="/admin" className="hover:text-primary font-medium">
              {t('adm_portal_badge')}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t(activeRoute.groupLabelKey)}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="font-semibold text-on-surface">{t(activeRoute.labelKey)}</span>
          </nav>

          {/* Main Workspace Content */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg min-w-0">
            <AdminDemoCategoriesProvider>
              <AdminDemoStorefrontsProvider>
                <AdminDemoFinanceProvider>
                  <Outlet />
                </AdminDemoFinanceProvider>
              </AdminDemoStorefrontsProvider>
            </AdminDemoCategoriesProvider>
          </main>
        </div>
      </div>
    </div>
  )
}
