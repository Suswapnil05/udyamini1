import { useMemo, useState } from 'react'
import { ArrowLeft, Database, FileWarning } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminShgAccountPanel } from '../../components/admin/shgs/AdminShgAccountPanel'
import { AdminShgProfileSections } from '../../components/admin/shgs/AdminShgProfileSections'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchAdminShgProfileById,
  resolveShgDisplayMeta,
  SHG_DATA_SOURCE,
} from '../../services/adminShgsService'

/**
 * Super Admin — Single SHG Profile Details & Account Management (/admin/shgs/:id).
 * Enforces strict SHG-level data separation and never mutates real onboarding
 * verification status or browser seller storage from account governance controls.
 */
export function AdminShgDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { language, t } = useLanguage()

  const sourceParam = searchParams.get('source') || SHG_DATA_SOURCE.LIVE_BACKEND
  const result = useMemo(
    () => fetchAdminShgProfileById(id, sourceParam),
    [id, sourceParam]
  )

  const [demoAccountOverride, setDemoAccountOverride] = useState(null)

  const shg = result.shg
  const activeAccountStatus = demoAccountOverride?.accountStatus || shg?.accountStatus
  const extraHistory = useMemo(() => demoAccountOverride?.history || [], [demoAccountOverride])
  const meta = useMemo(() => resolveShgDisplayMeta(shg, language), [shg, language])

  const handleDemoAccountAction = ({ nextAccountStatus, reason, notes }) => {
    if (!result.canMutateAccount || !shg) return
    setDemoAccountOverride((prev) => ({
      accountStatus: nextAccountStatus,
      history: [
        ...(prev?.history || []),
        {
          id: `demo-acc-${Date.now()}`,
          type: 'account',
          noteText: notes || t(`adms_demo_evt_${nextAccountStatus}`),
          reasonText: reason,
          timestamp: new Date().toISOString(),
          isDemoData: true,
        },
      ],
    }))
  }

  return (
    <div className="space-y-gutter-lg" data-adms-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/shgs"
          data-adms-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('adms_back_directory')}</span>
        </Link>
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-adms-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adms_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('adms_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/shgs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('adms_back_directory')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !shg ? (
        <section
          data-adms-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adms_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('adms_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to="/admin/shgs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('adms_back_directory')}</span>
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            <AdminShgProfileSections
              shg={shg}
              meta={meta}
              accountStatus={activeAccountStatus}
              extraHistory={extraHistory}
            />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <AdminShgAccountPanel
              canMutateAccount={result.canMutateAccount}
              currentAccountStatus={activeAccountStatus}
              onDemoAccountAction={handleDemoAccountAction}
            />
          </div>
        </div>
      )}
    </div>
  )
}
