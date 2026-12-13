import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerDashboardHeader } from '../../components/seller/dashboard/SellerDashboardHeader'
import { SellerOrdersAndProductsSection } from '../../components/seller/dashboard/SellerOrdersAndProductsSection'
import { SellerOverviewKpis } from '../../components/seller/dashboard/SellerOverviewKpis'
import {
  SellerGrowthTipsSection,
  SellerQuickActionsSection,
} from '../../components/seller/dashboard/SellerQuickActionsAndTipsSection'
import { SellerSalesAnalyticsSection } from '../../components/seller/dashboard/SellerSalesAnalyticsSection'
import {
  readSavedShgApplications,
  readSellerOrders,
  readSellerProducts,
} from '../../data/sellerDashboardData'
import { useAuth } from '../../hooks/useAuth'
import { isSupabaseConfigured } from '../../lib/supabase'
import { fetchShgPublicLocationStatus } from '../../services/mtoFulfilmentService'
import {
  fetchSellerOrdersFromSupabase,
  fetchSellerProductsForShg,
} from '../../services/sellerBackendService'

const ACTIVE_APP_SESSION_KEY = 'udyamini_active_seller_app'

function readInitialAppId(applications) {
  if (!Array.isArray(applications) || applications.length === 0) return ''
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY)
    if (saved && applications.some((app) => app.applicationId === saved)) {
      return saved
    }
  } catch {
    // Ignore storage read issues
  }
  return applications[0].applicationId
}

/**
 * UDYAMINI SHG Seller Dashboard (/seller/dashboard) rendered inside SellerLayout.
 * Uses server-verified SHG records & applications when authenticated via Supabase.
 */
export function SellerDashboardPage() {
  const { isAuthenticated, applications: dbApps, shgs: dbShgs } = useAuth()

  const applications = useMemo(() => {
    if (isSupabaseConfigured && isAuthenticated) {
      return (dbApps || []).map((a) => ({
        id: a.id,
        applicationId: a.application_code,
        shgId: dbShgs.find((s) => s.application_id === a.id)?.id || null,
        shgName: a.shg_name,
        district: a.district,
        block: a.block,
        contactName: a.contact_name,
        status: a.status,
        submittedAt: a.submitted_at,
        verificationStatus:
          dbShgs.find((s) => s.application_id === a.id)?.verification_status || a.status,
        accountStatus:
          dbShgs.find((s) => s.application_id === a.id)?.account_status || 'pending',
        isPrototypeApplication: false,
      }))
    }
    return readSavedShgApplications()
  }, [isAuthenticated, dbApps, dbShgs])

  const [selectedAppId, setSelectedAppId] = useState(() => readInitialAppId(applications))
  const [liveData, setLiveData] = useState({ shgId: null, products: [], orders: [], locStatus: null })

  const handleSelectAppId = (nextId) => {
    setSelectedAppId(nextId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextId)
    } catch {
      // Ignore storage write issues
    }
  }

  const activeApp = useMemo(() => {
    if (applications.length === 0) return null
    return applications.find((item) => item.applicationId === selectedAppId) || applications[0]
  }, [applications, selectedAppId])

  const activeShgId = activeApp?.shgId || dbShgs?.[0]?.id || null

  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || !activeShgId) {
      return undefined
    }
    let active = true
    Promise.all([
      fetchSellerProductsForShg(activeShgId),
      fetchSellerOrdersFromSupabase(activeShgId),
      fetchShgPublicLocationStatus(activeShgId),
    ]).then(([prods, ords, locStatus]) => {
      if (!active) return
      setLiveData({ shgId: activeShgId, products: prods, orders: ords, locStatus })
    })
    return () => {
      active = false
    }
  }, [isAuthenticated, activeShgId])

  const sellerProducts = useMemo(
    () =>
      isSupabaseConfigured && isAuthenticated
        ? liveData.shgId === activeShgId
          ? liveData.products
          : []
        : readSellerProducts(activeApp?.applicationId),
    [isAuthenticated, liveData, activeShgId, activeApp?.applicationId]
  )
  const sellerOrders = useMemo(
    () =>
      isSupabaseConfigured && isAuthenticated
        ? liveData.shgId === activeShgId
          ? liveData.orders
          : []
        : readSellerOrders(activeApp?.applicationId),
    [isAuthenticated, liveData, activeShgId, activeApp?.applicationId]
  )

  return (
    <div className="flex flex-col gap-gutter-xl">
      <SellerDashboardHeader
        applications={applications}
        activeApp={activeApp}
        onSelectAppId={handleSelectAppId}
      />

      {isSupabaseConfigured &&
      isAuthenticated &&
      activeShgId &&
      liveData.shgId === activeShgId &&
      liveData.locStatus &&
      !liveData.locStatus.hasPublicCoords ? (
        <div
          role="status"
          className="rounded-2xl border border-mustard/60 bg-tertiary-container/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-on-tertiary-container"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-on-surface">
                Public Workshop / Pickup Coordinates Not Set
              </p>
              <p>
                Buyers searching by Live GPS cannot calculate distance to your SHG yet. Register an authorized public business/pickup location (never your private home) in Settings.
              </p>
            </div>
          </div>
          <Link
            to="/seller/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Register Public Location</span>
          </Link>
        </div>
      ) : null}

      <SellerOverviewKpis products={sellerProducts} orders={sellerOrders} />

      <SellerQuickActionsSection />

      <SellerSalesAnalyticsSection />

      <SellerOrdersAndProductsSection orders={sellerOrders} products={sellerProducts} />

      <SellerGrowthTipsSection />
    </div>
  )
}
