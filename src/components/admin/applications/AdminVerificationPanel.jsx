import {
  CheckCircle2,
  Lock,
  MessageSquareWarning,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { APPLICATION_STATUS } from '../../../services/adminApplicationsService'

/**
 * Administrative Review & Verification Panel (/admin/applications/:id).
 * Strictly disables all privileged actions in Live Backend & Local Prototype modes
 * until Supabase server-side authorization RPC is connected.
 * In Illustrative Demo mode, displays clear DEMO PREVIEW badges and isolates all updates
 * to ephemeral preview state without altering real seller onboarding submissions.
 */
export function AdminVerificationPanel({
  canMutate,
  currentStatus,
  existingReason,
  onDemoDecision,
}) {
  const { t } = useLanguage()
  const [notes, setNotes] = useState('')
  const [reason, setReason] = useState(existingReason || '')
  const [validationError, setValidationError] = useState('')
  const [demoNotice, setDemoNotice] = useState('')

  const handleAction = (nextStatus) => {
    if (!canMutate) return
    setValidationError('')
    setDemoNotice('')

    if (
      (nextStatus === APPLICATION_STATUS.REJECTED ||
        nextStatus === APPLICATION_STATUS.CORRECTION_REQUESTED) &&
      reason.trim().length < 5
    ) {
      setValidationError(t('adma_reason_required_err'))
      return
    }

    onDemoDecision({
      nextStatus,
      reason: reason.trim(),
      notes: notes.trim(),
    })
    setDemoNotice(t('adma_demo_decision_recorded'))
  }

  return (
    <aside
      data-adma-verification-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canMutate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('adma_panel_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('adma_panel_sub')}</p>
      </div>

      {!canMutate ? (
        <div
          data-adma-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('adma_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('adma_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-adma-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('adma_demo_action_desc')}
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
          <span className="font-semibold text-on-surface">{t('adma_reason_label')}</span>
          <textarea
            rows={3}
            data-adma-reason-input
            disabled={!canMutate}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setValidationError('')
            }}
            placeholder={t('adma_reason_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('adma_notes_label')}</span>
          <textarea
            rows={2}
            data-adma-notes-input
            disabled={!canMutate}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('adma_notes_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        {validationError ? (
          <p data-adma-val-error className="text-xs font-medium text-error">
            {validationError}
          </p>
        ) : null}

        {demoNotice ? (
          <p
            data-adma-demo-notice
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
          data-adma-btn-approve
          disabled={!canMutate || currentStatus === APPLICATION_STATUS.APPROVED}
          onClick={() => handleAction(APPLICATION_STATUS.APPROVED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>{t('adma_btn_approve')}</span>
        </button>

        <button
          type="button"
          data-adma-btn-correction
          disabled={!canMutate}
          onClick={() => handleAction(APPLICATION_STATUS.CORRECTION_REQUESTED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 bg-tertiary-container/60 text-on-tertiary-container font-label text-xs font-semibold hover:bg-tertiary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <MessageSquareWarning className="w-4 h-4" aria-hidden="true" />
          <span>{t('adma_btn_correction')}</span>
        </button>

        <button
          type="button"
          data-adma-btn-reject
          disabled={!canMutate || currentStatus === APPLICATION_STATUS.REJECTED}
          onClick={() => handleAction(APPLICATION_STATUS.REJECTED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-error/40 bg-secondary-container/70 text-error font-label text-xs font-semibold hover:bg-secondary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <XCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('adma_btn_reject')}</span>
        </button>
      </div>
    </aside>
  )
}
