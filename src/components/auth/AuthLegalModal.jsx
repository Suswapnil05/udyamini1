import { X } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Accessible lightweight modal presenting UDYAMINI Terms & Conditions and Privacy Policy
 * summaries directly from Customer/Seller registration forms.
 */
export function AuthLegalModal({ isOpen, onClose }) {
  const { t } = useLanguage()
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#292B27]/55 backdrop-blur-xs px-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-outline-variant bg-surface p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <h2 id="auth-legal-modal-title" className="font-headline font-bold text-xl text-on-surface">
            {t('auth_legal_modal_title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('auth_legal_close')}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
          <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5 space-y-1">
            <h3 className="font-title font-semibold text-on-surface">{t('auth_terms_link')}</h3>
            <p>{t('auth_legal_terms_summary')}</p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5 space-y-1">
            <h3 className="font-title font-semibold text-on-surface">{t('auth_privacy_link')}</h3>
            <p>{t('auth_legal_privacy_summary')}</p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dim cursor-pointer"
          >
            {t('auth_legal_close')}
          </button>
        </div>
      </div>
    </div>
  )
}
