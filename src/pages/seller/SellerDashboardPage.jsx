import { useMemo, useState } from 'react'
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
 * Connects safely to saved onboarding applications (0, 1, or multiple) and separates
 * real local seller counts from clearly flagged illustrative analytics examples.
 */
export function SellerDashboardPage() {
  const applications = useMemo(() => readSavedShgApplications(), [])
  const [selectedAppId, setSelectedAppId] = useState(() => readInitialAppId(applications))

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

  const sellerProducts = useMemo(
    () => readSellerProducts(activeApp?.applicationId),
    [activeApp?.applicationId]
  )
  const sellerOrders = useMemo(
    () => readSellerOrders(activeApp?.applicationId),
    [activeApp?.applicationId]
  )

  return (
    <div className="flex flex-col gap-gutter-xl">
      <SellerDashboardHeader
        applications={applications}
        activeApp={activeApp}
        onSelectAppId={handleSelectAppId}
      />

      <SellerOverviewKpis products={sellerProducts} orders={sellerOrders} />

      <SellerQuickActionsSection />

      <SellerSalesAnalyticsSection />

      <SellerOrdersAndProductsSection orders={sellerOrders} products={sellerProducts} />

      <SellerGrowthTipsSection />
    </div>
  )
}
