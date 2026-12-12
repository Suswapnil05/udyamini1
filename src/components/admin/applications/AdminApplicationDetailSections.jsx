import {
  Building2,
  Calendar,
  FileImage,
  FileText,
  History,
  Lock,
  MapPin,
  Package,
  Phone,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import { ApplicationStatusBadge, DataSourceBadge } from './ApplicationStatusBadge'

function DocumentReviewCard({ doc, label }) {
  const { t } = useLanguage()
  const [imgFailed, setImgFailed] = useState(false)

  if (!doc) {
    return (
      <div
        data-adma-doc-empty
        className="rounded-xl border border-dashed border-outline bg-surface-container-low p-4 space-y-1 text-xs"
      >
        <p className="font-semibold text-on-surface">{label}</p>
        <p className="text-on-surface-variant">{t('adma_doc_not_uploaded')}</p>
      </div>
    )
  }

  const showImage = Boolean(doc.previewSrc && !imgFailed && doc.availability !== 'expired_blob')

  return (
    <div
      data-adma-doc-card={doc.kind}
      className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-4 space-y-3 text-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
            {doc.type.startsWith('image/') ? (
              <FileImage className="w-4 h-4" aria-hidden="true" />
            ) : (
              <FileText className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-on-surface truncate">{label}</p>
            <p className="text-[11px] font-mono text-on-surface-variant truncate">{doc.name}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-semibold text-on-surface-variant shrink-0">
          <Lock className="w-3 h-3" aria-hidden="true" />
          <span>{t('adma_doc_private_tag')}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] bg-surface rounded-lg border border-outline-variant px-3 py-2">
        <div>
          <span className="text-on-surface-variant">{t('adma_doc_type')}: </span>
          <strong className="text-on-surface">{doc.type}</strong>
        </div>
        <div>
          <span className="text-on-surface-variant">{t('adma_doc_size')}: </span>
          <strong className="text-on-surface">{doc.sizeLabel || '—'}</strong>
        </div>
      </div>

      {showImage ? (
        <div className="rounded-lg border border-outline-variant overflow-hidden bg-surface">
          <img
            src={doc.previewSrc}
            alt={doc.name}
            onError={() => setImgFailed(true)}
            className="w-full max-h-48 object-cover"
          />
        </div>
      ) : (
        <div
          data-adma-doc-fallback={doc.availability}
          className="rounded-lg border border-dashed border-outline bg-surface px-3 py-2.5 flex items-start gap-2 text-[11px] text-on-surface-variant"
        >
          <ShieldAlert className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {doc.availability === 'expired_blob' || imgFailed
              ? t('adma_doc_expired_msg')
              : t('adma_doc_metadata_only_msg')}
          </span>
        </div>
      )}
    </div>
  )
}

function InfoField({ label, value }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
        {label}
      </p>
      <p className="text-xs sm:text-sm font-medium text-on-surface break-words">{value || '—'}</p>
    </div>
  )
}

/**
 * Displays all grouped SHG onboarding submission sections, local/private document
 * metadata with safe fallbacks, and genuine status history cleanly.
 */
export function AdminApplicationDetailSections({
  application,
  labels,
  status,
  statusHistory,
}) {
  const { language, t } = useLanguage()

  return (
    <div className="space-y-gutter-lg">
      {/* Overview Header Card */}
      <section
        data-adma-detail-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                {application.applicationId}
              </span>
              <DataSourceBadge dataSource={application.dataSource} />
              <ApplicationStatusBadge status={status} />
            </div>
            <h1 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface pt-1">
              {application.shgName}
            </h1>
          </div>

          <div className="text-xs text-on-surface-variant flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>
              {t('adma_col_submitted')}:{' '}
              <strong className="text-on-surface">
                {application.submittedAt ? formatOrderDate(application.submittedAt, language) : '—'}
              </strong>
            </span>
          </div>
        </div>

        {/* Business Details & Members */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoField
            label={t('adma_fld_reg_no')}
            value={application.registrationNumber || t('adma_not_provided')}
          />
          <InfoField label={t('adma_fld_shg_type')} value={labels.shgCategoryLabel} />
          <InfoField label={t('adma_fld_members')} value={application.memberCount} />
          <InfoField label={t('adma_fld_est_year')} value={application.establishedYear} />
        </div>
      </section>

      {/* Contact + Location */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <Phone className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adma_sec_contact')}</span>
          </h2>
          <div className="space-y-3">
            <InfoField label={t('adma_fld_contact_person')} value={application.contactName} />
            <InfoField label={t('adma_fld_mobile')} value={application.mobile} />
            <InfoField
              label={t('adma_fld_email')}
              value={application.email || t('adma_not_provided')}
            />
          </div>
        </section>

        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adma_sec_location')}</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <InfoField label={t('adma_col_district')} value={application.district} />
            <InfoField label={t('adma_fld_block')} value={application.block} />
            <InfoField label={t('adma_fld_gp')} value={application.gramPanchayat} />
            <InfoField label={t('adma_fld_village')} value={application.villageTown} />
            <div className="col-span-2">
              <InfoField label={t('adma_fld_address')} value={application.fullAddress} />
            </div>
            <InfoField label={t('adma_fld_pin')} value={application.pinCode} />
          </div>
        </section>
      </div>

      {/* Product Categories & SHG Description */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <Package className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('adma_sec_business')}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoField label={t('adma_fld_main_cat')} value={labels.mainCategoryLabel} />
          <InfoField
            label={t('adma_fld_experience')}
            value={labels.experienceLabel || t('adma_not_provided')}
          />
          <div className="sm:col-span-2">
            <InfoField label={t('adma_fld_products')} value={application.productsToSell} />
          </div>
          <div className="sm:col-span-2">
            <InfoField label={t('adma_fld_description')} value={application.shortDescription} />
          </div>
        </div>
      </section>

      {/* Submitted Documents & Private Storage Readiness */}
      <section
        data-adma-documents-section
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="pb-2 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adma_sec_documents')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adma_sec_documents_sub')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DocumentReviewCard doc={application.photoDocument} label={t('adma_doc_photo_label')} />
          <DocumentReviewCard
            doc={application.certificateDocument}
            label={t('adma_doc_cert_label')}
          />
        </div>
      </section>

      {/* Genuine Status History */}
      <section
        data-adma-history-section
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <History className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('adma_sec_history')}</span>
        </h2>

        {statusHistory.length === 0 ? (
          <div
            data-adma-history-empty
            className="rounded-xl border border-dashed border-outline bg-surface-container-low p-4 text-xs text-on-surface-variant flex items-center gap-2"
          >
            <Building2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>{t('adma_history_empty')}</span>
          </div>
        ) : (
          <ul className="space-y-2">
            {statusHistory.map((evt) => (
              <li
                key={evt.id}
                data-adma-history-item={evt.id}
                className="rounded-xl border border-outline-variant bg-surface-container-low/60 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <ApplicationStatusBadge status={evt.status} />
                    {evt.isDemoData ? (
                      <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                        {t('adm_demo_short')}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-on-surface font-medium pt-0.5">
                    {evt.noteKey ? t(evt.noteKey) : evt.noteText || ''}
                  </p>
                  {evt.reasonText ? (
                    <p className="text-[11px] text-secondary">{evt.reasonText}</p>
                  ) : null}
                </div>
                <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                  {evt.timestamp ? formatOrderDate(evt.timestamp, language) : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
