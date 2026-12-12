import {
  CheckCircle2,
  Flag,
  Lock,
  MessageSquareWarning,
  RotateCcw,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { MODERATION_STATUS } from '../../../services/adminProductsService'

const REASON_REQUIRED_STATUSES = [
  MODERATION_STATUS.REJECTED,
  MODERATION_STATUS.FLAGGED,
  MODERATION_STATUS.REMOVED,
  MODERATION_STATUS.CORRECTION_REQUESTED,
]

/**
 * Super Admin Product Moderation Panel (/admin/products/:id).
 * Disables all real mutating actions when centralized backend RPCs are absent,
 * never edits seller-owned localStorage products, and labels demo actions DEMO PREVIEW.
 */
export function AdminProductModerationPanel({
  canModerate,
  currentModerationStatus,
  existingReason,
  onDemoModerate,
}) {
  const { t } = useLanguage()
  const [reason, setReason] = useState(existingReason || '')
  const [notes, setNotes] = useState('')
  const [valError, setValError] = useState('')
  const [demoNotice, setDemoNotice] = useState('')

  const handleAction = (nextStatus) => {
    if (!canModerate) return
    setValError('')
    setDemoNotice('')

    if (REASON_REQUIRED_STATUSES.includes(nextStatus) && reason.trim().length < 5) {
      setValError(t('admp_reason_required_err'))
      return
    }

    onDemoModerate({
      nextStatus,
      reason: reason.trim(),
      notes: notes.trim(),
    })
    setDemoNotice(t('admp_demo_mod_notice'))
  }

  return (
    <aside
      data-admp-moderation-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canModerate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('admp_panel_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('admp_panel_sub')}</p>
      </div>

      {!canModerate ? (
        <div
          data-admp-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('admp_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('admp_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-admp-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('admp_demo_action_desc')}
        </div>
      )}

      {existingReason ? (
        <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-xs">
          <span className="font-semibold text-on-surface">{t('adma_recorded_reason')}: </span>
          <span className="text-secondary">{existingReason}</span>
        </div>
      ) : null}

      <div className="space-y-3">
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('admp_reason_label')}</span>
          <textarea
            rows={2}
            data-admp-reason-input
            disabled={!canModerate}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setValError('')
            }}
            placeholder={t('admp_reason_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('admp_notes_label')}</span>
          <textarea
            rows={2}
            data-admp-notes-input
            disabled={!canModerate}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('adma_notes_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        {valError ? (
          <p data-admp-val-error className="text-xs font-medium text-error">
            {valError}
          </p>
        ) : null}

        {demoNotice ? (
          <p
            data-admp-demo-notice
            role="status"
            className="text-xs font-medium text-primary bg-primary-container/50 border border-primary/30 rounded-lg px-3 py-2"
          >
            {demoNotice}
          </p>
        ) : null}
      </div>

      <div className="space-y-2 pt-1">
        <button
          type="button"
          data-admp-btn-approve
          disabled={!canModerate || currentModerationStatus === MODERATION_STATUS.APPROVED}
          onClick={() => handleAction(MODERATION_STATUS.APPROVED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>{t('admp_btn_approve')}</span>
        </button>

        <button
          type="button"
          data-admp-btn-correction
          disabled={!canModerate}
          onClick={() => handleAction(MODERATION_STATUS.CORRECTION_REQUESTED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-secondary/50 bg-tertiary-container/60 text-on-tertiary-container font-label text-xs font-semibold hover:bg-tertiary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <MessageSquareWarning className="w-4 h-4" aria-hidden="true" />
          <span>{t('admp_btn_correction')}</span>
        </button>

        <button
          type="button"
          data-admp-btn-flag
          disabled={!canModerate || currentModerationStatus === MODERATION_STATUS.FLAGGED}
          onClick={() => handleAction(MODERATION_STATUS.FLAGGED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-mustard bg-tertiary-container/40 text-on-tertiary-container font-label text-xs font-semibold hover:bg-tertiary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <Flag className="w-4 h-4" aria-hidden="true" />
          <span>{t('admp_btn_flag')}</span>
        </button>

        <button
          type="button"
          data-admp-btn-reject
          disabled={!canModerate || currentModerationStatus === MODERATION_STATUS.REJECTED}
          onClick={() => handleAction(MODERATION_STATUS.REJECTED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-error/40 bg-secondary-container/70 text-error font-label text-xs font-semibold hover:bg-secondary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <XCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('admp_btn_reject')}</span>
        </button>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            data-admp-btn-remove
            disabled={!canModerate || currentModerationStatus === MODERATION_STATUS.REMOVED}
            onClick={() => handleAction(MODERATION_STATUS.REMOVED)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-error/40 bg-secondary-container text-error font-label text-[11px] font-semibold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admp_btn_remove')}</span>
          </button>

          <button
            type="button"
            data-admp-btn-restore
            disabled={
              !canModerate ||
              (currentModerationStatus !== MODERATION_STATUS.REMOVED &&
                currentModerationStatus !== MODERATION_STATUS.REJECTED &&
                currentModerationStatus !== MODERATION_STATUS.FLAGGED)
            }
            onClick={() => handleAction(MODERATION_STATUS.PENDING_REVIEW)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-primary/40 bg-surface-container text-primary font-label text-[11px] font-semibold hover:bg-primary hover:text-on-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admp_btn_restore')}</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
