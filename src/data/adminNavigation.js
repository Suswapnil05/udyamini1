/**
 * Navigation groups and route manifest for the UDYAMINI Super Admin Portal (/admin).
 * Preserves bilingual labels (English & Odia) and future module path conventions.
 */

export const ADMIN_NAV_GROUPS = [
  {
    id: 'overview',
    labelKey: 'adm_grp_overview',
    items: [
      { to: '/admin', end: true, labelKey: 'adm_nav_dashboard', icon: 'LayoutDashboard' },
      { to: '/admin/analytics', labelKey: 'adm_nav_analytics', icon: 'BarChart3' },
      { to: '/admin/demand-aggregation', labelKey: 'adm_nav_demand_aggregation', icon: 'TrendingUp' },
    ],
  },
  {
    id: 'shg_management',
    labelKey: 'adm_grp_shg',
    items: [
      { to: '/admin/shgs', labelKey: 'adm_nav_all_shgs', icon: 'Building2' },
      { to: '/admin/applications', labelKey: 'adm_nav_applications', icon: 'FileCheck2' },
      { to: '/admin/verifications', labelKey: 'adm_nav_verifications', icon: 'BadgeCheck' },
      { to: '/admin/districts', labelKey: 'adm_nav_districts', icon: 'MapPin' },
    ],
  },
  {
    id: 'marketplace',
    labelKey: 'adm_grp_marketplace',
    items: [
      { to: '/admin/products', labelKey: 'adm_nav_products', icon: 'Package' },
      { to: '/admin/orders', labelKey: 'adm_nav_orders', icon: 'ShoppingBag' },
      { to: '/admin/categories', labelKey: 'adm_nav_categories', icon: 'Tags' },
      { to: '/admin/storefronts', labelKey: 'adm_nav_storefronts', icon: 'Store' },
    ],
  },
  {
    id: 'finance',
    labelKey: 'adm_grp_finance',
    items: [
      { to: '/admin/revenue', labelKey: 'adm_nav_platform_revenue', icon: 'IndianRupee' },
      { to: '/admin/settlements', labelKey: 'adm_nav_shg_earnings', icon: 'Wallet' },
      { to: '/admin/payments', labelKey: 'adm_nav_payments', icon: 'CreditCard' },
      { to: '/admin/commissions', labelKey: 'adm_nav_commissions', icon: 'Percent' },
      { to: '/admin/financial-reports', labelKey: 'adm_nav_fin_reports', icon: 'FileSpreadsheet' },
    ],
  },
  {
    id: 'customers',
    labelKey: 'adm_grp_customers',
    items: [
      { to: '/admin/customers', labelKey: 'adm_nav_all_customers', icon: 'Users' },
      { to: '/admin/customers/activity', labelKey: 'adm_nav_cust_activity', icon: 'Activity' },
      { to: '/admin/reviews', labelKey: 'adm_nav_reviews', icon: 'MessageSquareQuote' },
    ],
  },
  {
    id: 'operations',
    labelKey: 'adm_grp_operations',
    items: [
      { to: '/admin/delivery', labelKey: 'adm_nav_delivery', icon: 'Truck' },
      { to: '/admin/mto-fulfilment', labelKey: 'adm_nav_mto_fulfilment', icon: 'ChefHat' },
      { to: '/admin/notifications', labelKey: 'adm_nav_notifications', icon: 'Bell' },
      { to: '/admin/support', labelKey: 'adm_nav_support', icon: 'LifeBuoy' },
      { to: '/admin/announcements', labelKey: 'adm_nav_announcements', icon: 'Megaphone' },
    ],
  },
  {
    id: 'website_content',
    labelKey: 'adm_grp_content',
    items: [
      { to: '/admin/content/homepage', labelKey: 'adm_nav_homepage_mgmt', icon: 'Home' },
      { to: '/admin/content/stories', labelKey: 'adm_nav_stories_mgmt', icon: 'BookOpenText' },
      { to: '/admin/content/banners', labelKey: 'adm_nav_banners', icon: 'Image' },
      { to: '/admin/content/languages', labelKey: 'adm_nav_languages', icon: 'Languages' },
    ],
  },
  {
    id: 'system',
    labelKey: 'adm_grp_system',
    items: [
      { to: '/admin/system/roles', labelKey: 'adm_nav_roles', icon: 'ShieldCheck' },
      { to: '/admin/system/audit-logs', labelKey: 'adm_nav_audit_logs', icon: 'History' },
      { to: '/admin/system/settings', labelKey: 'adm_nav_settings', icon: 'Settings' },
    ],
  },
]

export const ADMIN_ROUTE_MANIFEST = ADMIN_NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupId: group.id,
    groupLabelKey: group.labelKey,
    relativePath: item.to === '/admin' ? '' : item.to.replace(/^\/admin\//, ''),
  }))
)

export function findAdminRouteMeta(pathname) {
  const normalized = String(pathname || '/admin').replace(/\/+$/, '') || '/admin'
  if (normalized.startsWith('/admin/applications/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/applications') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  if (normalized.startsWith('/admin/shgs/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/shgs') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  if (normalized.startsWith('/admin/products/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/products') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  if (normalized.startsWith('/admin/orders/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/orders') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  if (normalized.startsWith('/admin/categories/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/categories') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  if (normalized.startsWith('/admin/storefronts/')) {
    return (
      ADMIN_ROUTE_MANIFEST.find((item) => item.to === '/admin/storefronts') ||
      ADMIN_ROUTE_MANIFEST[0]
    )
  }
  return (
    ADMIN_ROUTE_MANIFEST.find((item) => item.to === normalized) || ADMIN_ROUTE_MANIFEST[0]
  )
}
