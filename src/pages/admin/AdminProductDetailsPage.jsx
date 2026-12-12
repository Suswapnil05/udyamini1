import { useMemo, useState } from 'react'
import { ArrowLeft, Database, FileWarning } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AdminProductDetailSections } from '../../components/admin/products/AdminProductDetailSections'
import { AdminProductModerationPanel } from '../../components/admin/products/AdminProductModerationPanel'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchAdminProductById,
  PRODUCT_DATA_SOURCE,
} from '../../services/adminProductsService'

/**
 * Super Admin — Product Inspection & Moderation (/admin/products/:id).
 * Never mutates seller-owned localStorage products or publishing status silently.
 */
export function AdminProductDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { t } = useLanguage()

  const sourceParam = searchParams.get('source') || PRODUCT_DATA_SOURCE.LIVE_BACKEND
  const result = useMemo(
    () => fetchAdminProductById(id, sourceParam),
    [id, sourceParam]
  )

  const [demoOverride, setDemoOverride] = useState(null)

  const product = result.product
  const scopedDemoOverride =
    demoOverride && demoOverride.productId === product?.id ? demoOverride : null
  const activeModerationStatus = scopedDemoOverride?.status || product?.moderationStatus
  const activeReason = scopedDemoOverride?.reason ?? product?.moderationReason ?? ''
  const extraHistory = useMemo(
    () => scopedDemoOverride?.history || [],
    [scopedDemoOverride]
  )

  const handleDemoModerate = ({ nextStatus, reason, notes }) => {
    if (!result.canModerate || !product) return
    setDemoOverride((prev) => ({
      productId: product.id,
      status: nextStatus,
      reason,
      history: [
        ...(prev?.productId === product.id ? prev.history || [] : []),
        {
          id: `demo-mod-${Date.now()}`,
          status: nextStatus,
          noteText: notes || t(`admp_demo_evt_${nextStatus}`),
          reasonText: reason,
          timestamp: new Date().toISOString(),
          isDemoData: true,
        },
      ],
    }))
  }

  return (
    <div className="space-y-gutter-lg" data-admp-detail-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/products"
          data-admp-back-link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('admp_back_directory')}</span>
        </Link>
      </div>

      {result.status === 'unavailable' ? (
        <section
          data-admp-detail-unavailable
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admp_unavail_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admp_detail_unavail_desc')}
          </p>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admp_back_directory')}</span>
          </Link>
        </section>
      ) : result.status === 'not_found' || !product ? (
        <section
          data-admp-detail-not-found
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <FileWarning className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
          <h1 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admp_not_found_title')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admp_not_found_desc').replace('{id}', String(id || ''))}
          </p>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
          >
            <span>{t('admp_back_directory')}</span>
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            <AdminProductDetailSections
              key={product.id}
              product={product}
              dataSource={result.dataSource}
              moderationStatus={activeModerationStatus}
              extraHistory={extraHistory}
            />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <AdminProductModerationPanel
              key={product.id}
              canModerate={result.canModerate}
              currentModerationStatus={activeModerationStatus}
              existingReason={activeReason}
              onDemoModerate={handleDemoModerate}
            />
          </div>
        </div>
      )}
    </div>
  )
}
