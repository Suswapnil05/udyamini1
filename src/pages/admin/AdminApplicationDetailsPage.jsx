import { useMemo, useState } from 'react'
import { ArrowLeft, Database, FileWarning } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminApplicationDetailSections } from '../../components/admin/applications/AdminApplicationDetailSections'
import { AdminVerificationPanel } from '../../components/admin/applications/AdminVerificationPanel'
import { useLanguage } from '../../hooks/useLanguage'
import {
  APPLICATION_DATA_SOURCE,
  fetchAdminApplicationById,
  resolveApplicationDisplayLabels,
} from '../../services/adminApplicationsService'

/**
 * Super Admin — Single SHG Application Details & Verification Workflow (/admin/applications/:id).
 * Never mutates real onboarding records or issues frontend-only seller approvals.
 */
export function AdminApplicationDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { language, t } = useLanguage()

  const sourceParam = searchParams.get('source') || APPLICATION_DATA_SOURCE.LIVE_BACKEND
  const result = useMemo(
    () => fetchAdminApplicationById(id, sourceParam),
    [id, sourceParam]
  )

  const [demoOverride, setDemoOverride] = useState(null)

  const app = result.application
  const activeStatus = demoOverride?.status || app?.status
  const activeReason = demoOverride?.reason ?? app?.reviewReason ?? ''
  const combinedHistory = useMemo(() => {
    const base = app?.statusHistory || []
    if (!demoOverride?.addedHistory) return base
    return [...base, demoOverride.addedHistory]
  }, [app, demoOverride])

  const labels = useMemo(
    () => resolveApplicationDisplayLabels(app, language),
    [app, language]
  )

  const handleDemoDecision = ({ nextStatus, reason, notes }) => {
    if (!result.canMutate || !app) return
    setDemoOverride({
      status: nextStatus,
      reason,
      addedHistory: {
        id: `demo-rev-${Date.now()}`,
        status: nextStatus,
        timestamp: new Date().toISOString(),
        noteText: notes || t(`adma_demo_evt_${nextStatus}`),
        reasonText: reason,
        isDemoData: true,
      },
    })
  }

  return (
    <div className="space-y-gutter-lg" data-adma-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/applications"
          data-adma-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('adma_back_list')}</span>
        </Link>
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-adma-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adma_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('adma_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/applications"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('adma_back_list')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !app ? (
        <section
          data-adma-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('adma_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('adma_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to="/admin/applications"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('adma_back_list')}</span>
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            <AdminApplicationDetailSections
              application={app}
              labels={labels}
              status={activeStatus}
              statusHistory={combinedHistory}
            />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <AdminVerificationPanel
              canMutate={result.canMutate}
              currentStatus={activeStatus}
              existingReason={activeReason}
              onDemoDecision={handleDemoDecision}
            />
          </div>
        </div>
      )}
    </div>
  )
}
