import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { AUTHORIZED_ADMIN_ROLE } from '../../lib/adminAuth'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { CustomerFooter } from '../navigation/CustomerFooter'
import { CustomerNavbar } from '../navigation/CustomerNavbar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

/**
 * Route-level authorization guard protecting `/admin` and nested paths.
 * Fails closed until a server-verified session confirms the `super_admin` role.
 */
export function ProtectedAdminRoute({
  children,
  standaloneAdmin = false,
  adminLoginPath = '/login?redirect=/admin',
}) {
  const { isLoading, isAuthenticated, isSuperAdmin, role, verifiedByServer } = useAuth()
  const { t } = useLanguage()

  if (isLoading) {
    if (standaloneAdmin) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-surface text-on-surface px-gutter-md">
          <Card
            variant="tonal"
            padding="xl"
            data-admin-verifying
            className="max-w-md w-full flex flex-col items-start gap-gutter-sm"
          >
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-primary uppercase">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('admin_guard_checking')}</span>
            </span>
            <h1 className="font-display text-headline-md text-on-surface">
              {t('admin_guard_verifying_title')}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {t('admin_guard_verifying_desc')}
            </p>
          </Card>
        </div>
      )
    }
    return (
      <div className="min-h-screen w-full flex flex-col bg-surface text-on-surface">
        <CustomerNavbar />
        <main className="flex-1">
          <section className="max-w-3xl mx-auto px-gutter-md py-section">
            <Card
              variant="tonal"
              padding="xl"
              data-admin-verifying
              className="flex flex-col items-start gap-gutter-sm"
            >
              <span className="inline-flex items-center gap-2 font-label text-label-sm text-primary uppercase">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{t('admin_guard_checking')}</span>
              </span>
              <h1 className="font-display text-headline-md text-on-surface">
                {t('admin_guard_verifying_title')}
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                {t('admin_guard_verifying_desc')}
              </p>
            </Card>
          </section>
        </main>
        <CustomerFooter />
      </div>
    )
  }

  const isAuthorized =
    isAuthenticated && isSuperAdmin && verifiedByServer && role === AUTHORIZED_ADMIN_ROLE

  if (!isAuthorized) {
    if (standaloneAdmin && !isAuthenticated) {
      return <Navigate to={adminLoginPath} replace />
    }
    if (standaloneAdmin) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-surface text-on-surface px-gutter-md">
          <Card
            variant="tonal"
            padding="xl"
            role="alert"
            data-admin-denied
            className="max-w-lg w-full flex flex-col items-start gap-gutter-md border-error/40"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container text-error font-label text-label-sm uppercase">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('admin_denied_badge')}</span>
            </span>
            <h1 className="font-display text-headline-lg text-on-surface">
              {t('admin_denied_title')}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
              {t('admin_denied_desc')}
            </p>
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
              <Button to={adminLoginPath} variant="primary">
                {t('nav_login')}
              </Button>
            </div>
          </Card>
        </div>
      )
    }
    return (
      <div className="min-h-screen w-full flex flex-col bg-surface text-on-surface">
        <CustomerNavbar />
        <main className="flex-1">
          <section className="max-w-3xl mx-auto px-gutter-md py-section">
            <Card
              variant="tonal"
              padding="xl"
              role="alert"
              data-admin-denied
              className="flex flex-col items-start gap-gutter-md border-error/40"
            >
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container text-error font-label text-label-sm uppercase">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('admin_denied_badge')}</span>
              </span>

              <h1 className="font-display text-headline-lg text-on-surface">
                {t('admin_denied_title')}
              </h1>

              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                {t('admin_denied_desc')}
              </p>

              <p className="font-body text-body-sm text-on-surface-variant bg-surface-container-low border border-outline-variant rounded-xl px-4 py-3">
                {t('admin_denied_security_note')}
              </p>

              <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
                {!isAuthenticated ? (
                  <Button to={adminLoginPath} variant="primary">
                    {t('nav_login')}
                  </Button>
                ) : null}
                <Button to="/" variant={isAuthenticated ? 'primary' : 'outline'}>
                  {t('admin_back_home')}
                </Button>
                <Button to="/account" variant="outline">
                  {t('nav_account')}
                </Button>
              </div>
            </Card>
          </section>
        </main>
        <CustomerFooter />
      </div>
    )
  }

  return children
}
