import { useMemo, useState } from 'react'
import { ArrowLeft, Database, FileWarning } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminOrderActionPanel } from '../../components/admin/orders/AdminOrderActionPanel'
import { AdminOrderDetailSections } from '../../components/admin/orders/AdminOrderDetailSections'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchAdminOrderById, ORDER_DATA_SOURCE } from '../../services/adminOrdersService'

/**
 * Super Admin — Detailed Order Inspection & Multi-SHG Breakdown (/admin/orders/:id).
 * Never alters seller-owned orders, settlements, refunds, or tracking locally.
 */
export function AdminOrderDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { t } = useLanguage()

  const sourceParam = searchParams.get('source') || ORDER_DATA_SOURCE.LIVE_BACKEND
  const result = useMemo(
    () => fetchAdminOrderById(id, sourceParam),
    [id, sourceParam]
  )

  const [demoLogState, setDemoLogState] = useState(null)
  const order = result.order

  const scopedAuditEvents = useMemo(() => {
    if (!demoLogState || demoLogState.orderId !== order?.orderId) return []
    return demoLogState.events
  }, [demoLogState, order?.orderId])

  const handleDemoAdminAction = ({ actionType, reason, notes }) => {
    if (!result.canMutate || !order) return
    const nextEvent = {
      id: `demo-ord-act-${Date.now()}`,
      type: actionType,
      noteText: notes || t(`admo_demo_evt_${actionType}`),
      reasonText: reason,
      timestamp: new Date().toISOString(),
      isDemoData: true,
    }
    setDemoLogState((prev) => ({
      orderId: order.orderId,
      events: [
        ...(prev?.orderId === order.orderId ? prev.events || [] : []),
        nextEvent,
      ],
    }))
  }

  return (
    <div className="space-y-gutter-lg" data-admo-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/orders"
          data-admo-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('admo_back_directory')}</span>
        </Link>
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-admo-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admo_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admo_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admo_back_directory')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !order ? (
        <section
          data-admo-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admo_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admo_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admo_back_directory')}</span>
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            <AdminOrderDetailSections
              key={order.orderId}
              order={order}
              dataSource={result.dataSource}
              extraAuditEvents={scopedAuditEvents}
            />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <AdminOrderActionPanel
              key={order.orderId}
              canMutate={result.canMutate}
              onDemoAdminAction={handleDemoAdminAction}
            />
          </div>
        </div>
      )}
    </div>
  )
}
