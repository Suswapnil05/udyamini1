import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedAdminRoute } from '../components/auth/ProtectedAdminRoute'
import { AuthProvider } from '../context/AuthContext'
import { LanguageProvider } from '../context/LanguageContext'
import { ThemeProvider } from '../context/ThemeContext'
import { AdminLayout } from '../layouts/AdminLayout'
import { AdminApplicationDetailsPage } from '../pages/admin/AdminApplicationDetailsPage'
import { AdminApplicationsPage } from '../pages/admin/AdminApplicationsPage'
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage'
import { AdminCategoryDetailsPage } from '../pages/admin/AdminCategoryDetailsPage'
import { AdminCategoryFormPage } from '../pages/admin/AdminCategoryFormPage'
import { AdminCommissionsPage } from '../pages/admin/AdminCommissionsPage'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { AdminDemandAggregationPage } from '../pages/admin/AdminDemandAggregationPage'
import { AdminFinancialReportsPage } from '../pages/admin/AdminFinancialReportsPage'
import { AdminLoginPage } from '../pages/admin/AdminLoginPage'
import { AdminOperationsModulesPage } from '../pages/admin/AdminOperationsModulesPage'
import { AdminOrderDetailsPage } from '../pages/admin/AdminOrderDetailsPage'
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage'
import { AdminPaymentsPage } from '../pages/admin/AdminPaymentsPage'
import { AdminProductDetailsPage } from '../pages/admin/AdminProductDetailsPage'
import { AdminProductsPage } from '../pages/admin/AdminProductsPage'
import { AdminRevenuePage } from '../pages/admin/AdminRevenuePage'
import { AdminSettlementsPage } from '../pages/admin/AdminSettlementsPage'
import { AdminShgDetailsPage } from '../pages/admin/AdminShgDetailsPage'
import { AdminShgsPage } from '../pages/admin/AdminShgsPage'
import { AdminStorefrontDetailsPage } from '../pages/admin/AdminStorefrontDetailsPage'
import { AdminStorefrontsPage } from '../pages/admin/AdminStorefrontsPage'

/**
 * Standalone UDYAMINI Super Admin Application root (admin.udyamini.in).
 * Isolates administrative routes, authentication, and bundles from customer/seller pages.
 */
export function AdminApp() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<AdminLoginPage />} />
              <Route path="/" element={<Navigate to="/admin" replace />} />

              <Route
                path="/admin"
                element={
                  <ProtectedAdminRoute standaloneAdmin adminLoginPath="/login">
                    <AdminLayout standaloneAdmin />
                  </ProtectedAdminRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="analytics" element={<AdminOperationsModulesPage moduleKey="analytics" />} />
                <Route path="demand-aggregation" element={<AdminDemandAggregationPage />} />

                <Route path="shgs" element={<AdminShgsPage />} />
                <Route path="shgs/:id" element={<AdminShgDetailsPage />} />
                <Route path="applications" element={<AdminApplicationsPage />} />
                <Route path="applications/:id" element={<AdminApplicationDetailsPage />} />
                <Route path="verifications" element={<AdminOperationsModulesPage moduleKey="verifications" />} />
                <Route path="districts" element={<AdminOperationsModulesPage moduleKey="districts" />} />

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
                <Route path="storefronts/:id/preview" element={<AdminStorefrontDetailsPage initialPreview />} />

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

              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
