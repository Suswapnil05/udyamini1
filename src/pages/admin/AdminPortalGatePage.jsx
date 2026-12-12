import { ShieldCheck } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

/**
 * Protected entry route for `/admin`. Intentionally contains no admin module
 * implementation yet beyond confirming server-verified `super_admin` access.
 */
export function AdminPortalGatePage() {
  const { user, role } = useAuth()
  const { t } = useLanguage()

  return (
    <section className="max-w-4xl mx-auto px-gutter-md py-section">
      <Card
        variant="tonal"
        padding="xl"
        data-admin-authorized
        className="flex flex-col items-start gap-gutter-md border-primary/35"
      >
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm uppercase">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('admin_gate_badge')}</span>
        </span>

        <h1 className="font-display text-headline-lg text-on-surface">
          {t('admin_gate_title')}
        </h1>

        <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
          {t('admin_gate_desc')}
        </p>

        <div className="text-xs text-on-surface-variant bg-surface border border-outline-variant rounded-xl px-4 py-3 space-y-1">
          <p>
            <strong className="text-on-surface">{t('admin_gate_role_label')}:</strong> {role}
          </p>
          {user?.email ? (
            <p>
              <strong className="text-on-surface">{t('admin_gate_account_label')}:</strong>{' '}
              {user.email}
            </p>
          ) : null}
        </div>

        <Button to="/" variant="outline">
          {t('admin_back_home')}
        </Button>
      </Card>
    </section>
  )
}
