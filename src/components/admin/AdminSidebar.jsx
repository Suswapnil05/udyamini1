import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpenText,
  Building2,
  ChefHat,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  History,
  Home,
  Image,
  IndianRupee,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Megaphone,
  MessageSquareQuote,
  Package,
  Percent,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { ADMIN_NAV_GROUPS } from '../../data/adminNavigation'
import { useLanguage } from '../../hooks/useLanguage'

const ICON_MAP = {
  Activity,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpenText,
  Building2,
  ChefHat,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  History,
  Home,
  Image,
  IndianRupee,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Megaphone,
  MessageSquareQuote,
  Package,
  Percent,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  TrendingUp,
  Truck,
  Users,
  Wallet,
}

const PUBLIC_MARKETPLACE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || 'https://udyamini.in'

/**
 * Navigation list rendered inside both the collapsible desktop Admin sidebar and mobile drawer.
 */
export function AdminSidebarContent({ collapsed = false, standaloneAdmin = false, onNavigate }) {
  const { t } = useLanguage()

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label={t('adm_sidebar_aria')} className="flex flex-col gap-4">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.id} data-admin-nav-group={group.id} className="space-y-1">
            {!collapsed ? (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/75">
                {t(group.labelKey)}
              </p>
            ) : (
              <div className="mx-2 border-t border-outline-variant/60 my-1" aria-hidden="true" />
            )}

            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon] || LayoutDashboard
                const label = t(item.labelKey)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 min-h-[38px] rounded-lg font-label text-xs transition-colors duration-state-change ${
                        collapsed ? 'justify-center px-2' : ''
                      } ${
                        isActive
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface hover:bg-surface-container-low hover:text-primary'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{label}</span> : null}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="pt-3 border-t border-outline-variant">
        {standaloneAdmin ? (
          <a
            href={PUBLIC_MARKETPLACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onNavigate}
            title={collapsed ? t('adm_back_marketplace') : undefined}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg font-label text-xs text-secondary hover:bg-secondary-container/40 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span className="truncate">{t('adm_back_marketplace')}</span> : null}
          </a>
        ) : (
          <Link
            to="/"
            onClick={onNavigate}
            title={collapsed ? t('adm_back_marketplace') : undefined}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg font-label text-xs text-secondary hover:bg-secondary-container/40 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span className="truncate">{t('adm_back_marketplace')}</span> : null}
          </Link>
        )}
      </div>
    </div>
  )
}

/**
 * Collapsible sticky left sidebar for the UDYAMINI Super Admin desktop portal.
 */
export function AdminSidebar({ collapsed, standaloneAdmin = false }) {
  return (
    <aside
      data-admin-sidebar
      data-collapsed={collapsed ? 'true' : 'false'}
      className={`hidden lg:flex flex-col shrink-0 bg-surface border-r border-outline-variant transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      <div className="sticky top-[65px] max-h-[calc(100vh-65px)] overflow-y-auto p-3">
        <AdminSidebarContent collapsed={collapsed} standaloneAdmin={standaloneAdmin} />
      </div>
    </aside>
  )
}
