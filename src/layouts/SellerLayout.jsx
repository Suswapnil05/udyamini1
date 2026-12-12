import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { UdyaminiChatbotWidget } from '../components/chatbot/UdyaminiChatbotWidget'
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer'
import { SellerHeader } from '../components/navigation/SellerHeader'
import { SellerSidebar, SellerSidebarContent } from '../components/navigation/SellerSidebar'
import { useLanguage } from '../hooks/useLanguage'

/**
 * Shared workspace layout for all SHG Seller Portal routes.
 */
export function SellerLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { t } = useLanguage()

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SellerHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={t('brand_name')}
        subtitle={t('seller_hub_label')}
      >
        <SellerSidebarContent onNavigate={() => setMobileMenuOpen(false)} />
      </MobileNavDrawer>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <SellerSidebar />
          <div className="lg:col-span-9 min-w-0">
            <Outlet />
          </div>
        </div>
      </main>

      <UdyaminiChatbotWidget />
    </div>
  )
}
