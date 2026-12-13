import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedAdminRoute } from './components/auth/ProtectedAdminRoute'
import { ProtectedSellerRoute } from './components/auth/ProtectedSellerRoute'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { CheckoutProvider } from './context/CheckoutContext'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import { WishlistProvider } from './context/WishlistContext'
import { CUSTOMER_ROUTE_MANIFEST, SELLER_ROUTE_MANIFEST } from './data/navigation'
import { AdminLayout } from './layouts/AdminLayout'
import { CustomerLayout } from './layouts/CustomerLayout'
import { SellerLayout } from './layouts/SellerLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { AdminApplicationDetailsPage } from './pages/admin/AdminApplicationDetailsPage'
import { AdminApplicationsPage } from './pages/admin/AdminApplicationsPage'
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage'
import { AdminCategoryDetailsPage } from './pages/admin/AdminCategoryDetailsPage'
import { AdminCategoryFormPage } from './pages/admin/AdminCategoryFormPage'
import { AdminCommissionsPage } from './pages/admin/AdminCommissionsPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminDemandAggregationPage } from './pages/admin/AdminDemandAggregationPage'
import { AdminFinancialReportsPage } from './pages/admin/AdminFinancialReportsPage'
import { AdminMtoMonitoringPage } from './pages/admin/AdminMtoMonitoringPage'
import { AdminOperationsModulesPage } from './pages/admin/AdminOperationsModulesPage'
import { AdminOrderDetailsPage } from './pages/admin/AdminOrderDetailsPage'
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage'
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage'
import { AdminProductDetailsPage } from './pages/admin/AdminProductDetailsPage'
import { AdminProductsPage } from './pages/admin/AdminProductsPage'
import { AdminRevenuePage } from './pages/admin/AdminRevenuePage'
import { AdminSettlementsPage } from './pages/admin/AdminSettlementsPage'
import { AdminShgDetailsPage } from './pages/admin/AdminShgDetailsPage'
import { AdminShgsPage } from './pages/admin/AdminShgsPage'
import { AdminStorefrontDetailsPage } from './pages/admin/AdminStorefrontDetailsPage'
import { AdminStorefrontsPage } from './pages/admin/AdminStorefrontsPage'
import { CustomerPlaceholderPage } from './pages/customer/CustomerPlaceholderPage'
import { AboutPage } from './pages/customer/AboutPage'
import { AccountPage } from './pages/customer/AccountPage'
import { AuthPage } from './pages/customer/AuthPage'
import { CartPage } from './pages/customer/CartPage'
import { CheckoutPage } from './pages/customer/CheckoutPage'
import { ExplorePage } from './pages/customer/ExplorePage'
import { FindLocalShgsPage } from './pages/customer/FindLocalShgsPage'
import { HomePage } from './pages/customer/HomePage'
import { OrderConfirmationPage } from './pages/customer/OrderConfirmationPage'
import { PaymentMethodPage } from './pages/customer/PaymentMethodPage'
import { ProductDetailsPage } from './pages/customer/ProductDetailsPage'
import { ShgStoriesPage } from './pages/customer/ShgStoriesPage'
import { SellerAnalyticsPage } from './pages/seller/SellerAnalyticsPage'
import { SellerBusinessSaathiPage } from './pages/seller/SellerBusinessSaathiPage'
import { SellerDashboardPage } from './pages/seller/SellerDashboardPage'
import { SellerDemandForecastPage } from './pages/seller/SellerDemandForecastPage'
import { SellerInstantStudioPage } from './pages/seller/SellerInstantStudioPage'
import { SellerMtoOrdersPage } from './pages/seller/SellerMtoOrdersPage'
import { SellerSmartLabelPage } from './pages/seller/SellerSmartLabelPage'
import { SellerDeliveryDetailsPage } from './pages/seller/SellerDeliveryDetailsPage'
import { SellerDeliveryPage } from './pages/seller/SellerDeliveryPage'
import { SellerEarningsPage } from './pages/seller/SellerEarningsPage'
import { SellerNotificationsPage } from './pages/seller/SellerNotificationsPage'
import { SellerOnboardingPage } from './pages/seller/SellerOnboardingPage'
import { SellerOrderDetailsPage } from './pages/seller/SellerOrderDetailsPage'
import { SellerOrdersPage } from './pages/seller/SellerOrdersPage'
import { SellerPlaceholderPage } from './pages/seller/SellerPlaceholderPage'
import { SellerProductFormPage } from './pages/seller/SellerProductFormPage'
import { SellerProductsPage } from './pages/seller/SellerProductsPage'
import { SellerSettingsPage } from './pages/seller/SellerSettingsPage'
import { SellerSupportNewTicketPage } from './pages/seller/SellerSupportNewTicketPage'
import { SellerSupportPage } from './pages/seller/SellerSupportPage'
import { SellerSupportTicketDetailsPage } from './pages/seller/SellerSupportTicketDetailsPage'
import { SellerSupportTicketsPage } from './pages/seller/SellerSupportTicketsPage'

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
        <CartProvider>
        <CheckoutProvider>
          <WishlistProvider>
            <BrowserRouter>
              <Routes>
                {/* Customer Marketplace Layout & Routes */}
                <Route element={<CustomerLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/odia-kitchen" element={<ExplorePage defaultCollection="odia-kitchen" />} />
                  <Route path="/products/:slug" element={<ProductDetailsPage />} />
                  <Route path="/stories" element={<ShgStoriesPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/find-shgs" element={<FindLocalShgsPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/checkout/payment" element={<PaymentMethodPage />} />
                  <Route path="/checkout/confirmation" element={<OrderConfirmationPage />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/login" element={<AuthPage defaultMode="signin" />} />
                  <Route path="/register" element={<AuthPage defaultMode="signup" />} />
                  <Route path="/forgot-password" element={<AuthPage initialView="forgot" />} />
                  <Route path="/reset-password" element={<AuthPage initialView="reset" />} />
                  <Route path="/seller/onboarding" element={<SellerOnboardingPage />} />
                  {CUSTOMER_ROUTE_MANIFEST.filter(
                    (page) =>
                      page.path !== '/' &&
                      page.path !== '/explore' &&
                      page.path !== '/odia-kitchen' &&
                      page.path !== '/products/:slug' &&
                      page.path !== '/stories' &&
                      page.path !== '/about' &&
                      page.path !== '/find-shgs' &&
                      page.path !== '/cart' &&
                      page.path !== '/checkout' &&
                      page.path !== '/checkout/payment' &&
                      page.path !== '/checkout/confirmation' &&
                      page.path !== '/account'
                  ).map((page) => (
                    <Route
                      key={page.path}
                      path={page.path}
                      element={<CustomerPlaceholderPage page={page} />}
                    />
                  ))}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Super Admin Portal Layout & Protected Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute>
                      <AdminLayout />
                    </ProtectedAdminRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="demand-aggregation" element={<AdminDemandAggregationPage />} />
                  <Route path="mto-fulfilment" element={<AdminMtoMonitoringPage />} />
                  <Route path="shgs" element={<AdminShgsPage />} />
                  <Route path="shgs/:id" element={<AdminShgDetailsPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/:id" element={<AdminProductDetailsPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="orders/:id" element={<AdminOrderDetailsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="categories/new" element={<AdminCategoryFormPage />} />
                  <Route path="categories/:id" element={<AdminCategoryDetailsPage />} />
                  <Route path="categories/:id/edit" element={<AdminCategoryFormPage />} />
                  <Route path="storefronts" element={<AdminStorefrontsPage />} />
                  <Route path="storefronts/:id" element={<AdminStorefrontDetailsPage />} />
                  <Route
                    path="storefronts/:id/preview"
                    element={<AdminStorefrontDetailsPage initialPreview />}
                  />
                  <Route path="revenue" element={<AdminRevenuePage />} />
                  <Route path="settlements" element={<AdminSettlementsPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="commissions" element={<AdminCommissionsPage />} />
                  <Route path="financial-reports" element={<AdminFinancialReportsPage />} />
                  <Route path="finance/revenue" element={<Navigate to="/admin/revenue" replace />} />
                  <Route path="finance/shg-earnings" element={<Navigate to="/admin/settlements" replace />} />
                  <Route path="finance/payments" element={<Navigate to="/admin/payments" replace />} />
                  <Route path="finance/commissions" element={<Navigate to="/admin/commissions" replace />} />
                  <Route path="finance/reports" element={<Navigate to="/admin/financial-reports" replace />} />
                  <Route path="applications" element={<AdminApplicationsPage />} />
                  <Route path="applications/:id" element={<AdminApplicationDetailsPage />} />
                  <Route path="mto-fulfilment" element={<AdminMtoMonitoringPage />} />
                  <Route path="analytics" element={<AdminOperationsModulesPage moduleKey="analytics" />} />
                  <Route path="verifications" element={<AdminOperationsModulesPage moduleKey="verifications" />} />
                  <Route path="districts" element={<AdminOperationsModulesPage moduleKey="districts" />} />
                  <Route path="customers" element={<AdminOperationsModulesPage moduleKey="customers" />} />
                  <Route path="customers/activity" element={<AdminOperationsModulesPage moduleKey="customers_activity" />} />
                  <Route path="reviews" element={<AdminOperationsModulesPage moduleKey="reviews" />} />
                  <Route path="delivery" element={<AdminOperationsModulesPage moduleKey="delivery" />} />
                  <Route path="notifications" element={<AdminOperationsModulesPage moduleKey="notifications" />} />
                  <Route path="support" element={<AdminOperationsModulesPage moduleKey="support" />} />
                  <Route path="announcements" element={<AdminOperationsModulesPage moduleKey="announcements" />} />
                  <Route path="content/homepage" element={<AdminOperationsModulesPage moduleKey="content_homepage" />} />
                  <Route path="content/stories" element={<AdminOperationsModulesPage moduleKey="content_stories" />} />
                  <Route path="content/banners" element={<AdminOperationsModulesPage moduleKey="content_banners" />} />
                  <Route path="content/languages" element={<AdminOperationsModulesPage moduleKey="content_languages" />} />
                  <Route path="system/roles" element={<AdminOperationsModulesPage moduleKey="system_roles" />} />
                  <Route path="system/audit-logs" element={<AdminOperationsModulesPage moduleKey="system_audit" />} />
                  <Route path="system/settings" element={<AdminOperationsModulesPage moduleKey="system_settings" />} />
                  <Route path="*" element={<Navigate to="/admin" replace />} />
                </Route>

                {/* SHG Seller Portal Layout & Routes */}
                <Route
                  path="/seller"
                  element={
                    <ProtectedSellerRoute>
                      <SellerLayout />
                    </ProtectedSellerRoute>
                  }
                >
                  <Route index element={<Navigate to="/seller/dashboard" replace />} />
                  <Route path="dashboard" element={<SellerDashboardPage />} />
                  <Route path="products" element={<SellerProductsPage />} />
                  <Route path="products/new" element={<SellerProductFormPage />} />
                  <Route path="products/:id/edit" element={<SellerProductFormPage />} />
                  <Route path="orders" element={<SellerOrdersPage />} />
                  <Route path="orders/:id" element={<SellerOrderDetailsPage />} />
                  <Route path="mto-orders" element={<SellerMtoOrdersPage />} />
                  <Route path="delivery" element={<SellerDeliveryPage />} />
                  <Route path="delivery/:id" element={<SellerDeliveryDetailsPage />} />
                  <Route path="demand-forecast" element={<SellerDemandForecastPage />} />
                  <Route path="instant-studio" element={<SellerInstantStudioPage />} />
                  <Route path="instant-studio/labels" element={<SellerSmartLabelPage />} />
                  <Route path="business-saathi" element={<SellerBusinessSaathiPage />} />
                  <Route path="analytics" element={<SellerAnalyticsPage />} />
                  <Route path="earnings" element={<SellerEarningsPage />} />
                  <Route path="payments" element={<Navigate to="/seller/earnings" replace />} />
                  <Route path="notifications" element={<SellerNotificationsPage />} />
                  <Route path="settings" element={<SellerSettingsPage />} />
                  <Route path="support" element={<SellerSupportPage />} />
                  <Route path="support/new" element={<SellerSupportNewTicketPage />} />
                  <Route path="support/tickets" element={<SellerSupportTicketsPage />} />
                  <Route path="support/tickets/:id" element={<SellerSupportTicketDetailsPage />} />
                  {SELLER_ROUTE_MANIFEST.filter(
                    (page) =>
                      page.path !== '/seller/onboarding' &&
                      page.path !== '/seller/dashboard' &&
                      page.path !== '/seller/products' &&
                      page.path !== '/seller/products/new' &&
                      page.path !== '/seller/products/:id/edit' &&
                      page.path !== '/seller/orders' &&
                      page.path !== '/seller/orders/:id' &&
                      page.path !== '/seller/mto-orders' &&
                      page.path !== '/seller/delivery' &&
                      page.path !== '/seller/delivery/:id' &&
                      page.path !== '/seller/demand-forecast' &&
                      page.path !== '/seller/instant-studio' &&
                      page.path !== '/seller/instant-studio/labels' &&
                      page.path !== '/seller/business-saathi' &&
                      page.path !== '/seller/analytics' &&
                      page.path !== '/seller/earnings' &&
                      page.path !== '/seller/notifications' &&
                      page.path !== '/seller/settings' &&
                      page.path !== '/seller/support' &&
                      page.path !== '/seller/support/new' &&
                      page.path !== '/seller/support/tickets' &&
                      page.path !== '/seller/support/tickets/:id'
                  ).map((page) => (
                    <Route
                      key={page.path}
                      path={page.path.replace('/seller/', '')}
                      element={<SellerPlaceholderPage page={page} />}
                    />
                  ))}
                </Route>
              </Routes>
            </BrowserRouter>
          </WishlistProvider>
        </CheckoutProvider>
      </CartProvider>
    </AuthProvider>
  </LanguageProvider>
  </ThemeProvider>
  )
}

export default App
