import { FileCheck2, FileText, Trash2, UploadCloud } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Reusable local prototype document upload control with strict client-side type/size validation
 * and zero fake remote upload URLs.
 */
export function OnboardingDocumentField({
  id,
  label,
  rulesText,
  accept,
  value,
  previewUrl,
  errorKey,
  onFileSelect,
  onRemove,
}) {
  const { t } = useLanguage()

  return (
    <div className="rounded-2xl border border-dashed border-outline bg-surface-container-low p-gutter-md flex flex-col justify-between gap-3">
      <div className="space-y-1">
        <label htmlFor={id} className="font-title font-semibold text-base text-on-surface block">
          {label}
        </label>
        <p className="text-xs text-on-surface-variant">{rulesText}</p>
      </div>

      {value ? (
        <div className="bg-surface border border-primary/30 rounded-xl p-3 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={value.name}
                  className="w-14 h-14 rounded-lg object-cover border border-outline-variant shrink-0"
                />
              ) : (
                <span className="w-12 h-12 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </span>
              )}

              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface truncate">{value.name}</p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {formatFileSize(value.size)}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary mt-0.5">
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('onb_local_preview_tag')}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRemove}
              aria-label={`${t('onb_remove_file')} ${label}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('onb_remove_file')}</span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <label
          htmlFor={id}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm cursor-pointer transition-colors"
        >
          <UploadCloud className="w-4 h-4" />
          <span>{value ? t('onb_replace_file') : t('onb_choose_file')}</span>
        </label>
        <input
          id={id}
          type="file"
          accept={accept}
          onChange={onFileSelect}
          className="sr-only"
        />
      </div>

      {errorKey ? (
        <p role="alert" className="text-xs font-medium text-secondary">
          {t(errorKey)}
        </p>
      ) : null}
    </div>
  )
}
