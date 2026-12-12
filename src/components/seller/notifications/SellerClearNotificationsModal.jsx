import { AlertTriangle, X } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Confirmation modal shown before archiving/clearing all notifications for the active SHG.
 */
export function SellerClearNotificationsModal({ isOpen, onCancel, onConfirm }) {
  const { t } = useLanguage()
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sn-clear-modal-title"
      data-sn-clear-modal
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-md"
    >
      <div className="bg-surface border border-outline-variant rounded-2xl max-w-md w-full p-gutter-lg space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-secondary-container text-secondary inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 id="sn-clear-modal-title" className="font-headline font-semibold text-xl text-on-surface">
              {t('sn_clear_modal_title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('so_cancel_modal_close')}
            className="w-8 h-8 rounded-lg hover:bg-surface-container inline-flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-on-surface-variant leading-relaxed">
          {t('sn_clear_modal_desc')}
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant">
          <button
            type="button"
            onClick={onCancel}
            data-sn-clear-cancel
            className="min-h-[40px] px-4 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            {t('ss_btn_cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            data-sn-clear-confirm
            className="min-h-[40px] px-4 rounded-lg bg-secondary text-on-secondary hover:opacity-90 text-sm font-semibold cursor-pointer"
          >
            {t('sn_clear_modal_confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
