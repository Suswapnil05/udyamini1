import {
  AlertOctagon,
  ClipboardCheck,
  Flag,
  Lock,
  RotateCcw,
  ShieldAlert,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Super Admin Order Governance & Investigation Panel (/admin/orders/:id).
 * Never mutates real order statuses, refunds, payments, or tracking locally.
 * Locks all controls in Live Backend and Browser Prototype modes.
 */
export function AdminOrderActionPanel({ canMutate, onDemoAdminAction }) {
  const { t } = useLanguage()
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [valError, setValError] = useState('')
  const [demoNotice, setDemoNotice] = useState('')

  const handleAction = (actionType) => {
    if (!canMutate) return
    setValError('')
    setDemoNotice('')

    if (actionType !== 'internal_note' && reason.trim().length < 5) {
      setValError(t('admo_reason_required_err'))
      return
    }
    if (actionType === 'internal_note' && notes.trim().length < 3) {
      setValError(t('admo_note_required_err'))
      return
    }

    onDemoAdminAction({
      actionType,
      reason: reason.trim(),
      notes: notes.trim(),
    })
    setDemoNotice(t('admo_demo_action_recorded'))
  }

  return (
    <aside
      data-admo-action-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canMutate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('admo_panel_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('admo_panel_sub')}</p>
      </div>

      {!canMutate ? (
        <div
          data-admo-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('admo_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('admo_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-admo-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('admo_demo_action_desc')}
        </div>
      )}

      <div className="space-y-3">
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('admo_reason_label')}</span>
          <textarea
            rows={2}
            data-admo-reason-input
            disabled={!canMutate}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setValidationReset(setValError)
            }}
            placeholder={t('admo_reason_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('adma_notes_label')}</span>
          <textarea
            rows={2}
            data-admo-notes-input
            disabled={!canMutate}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
              setValError('')
            }}
            placeholder={t('adma_notes_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        {valError ? (
          <p data-admo-val-error className="text-xs font-medium text-error">
            {valError}
          </p>
        ) : null}

        {demoNotice ? (
          <p
            data-admo-demo-notice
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
          data-admo-btn-note
          disabled={!canMutate}
          onClick={() => handleAction('internal_note')}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
          <span>{t('admo_btn_note')}</span>
        </button>

        <button
          type="button"
          data-admo-btn-flag
          disabled={!canMutate}
          onClick={() => handleAction('flag_order')}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-mustard bg-tertiary-container/50 text-on-tertiary-container font-label text-xs font-semibold hover:bg-tertiary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Flag className="w-4 h-4" aria-hidden="true" />
          <span>{t('admo_btn_flag')}</span>
        </button>

        <button
          type="button"
          data-admo-btn-investigate
          disabled={!canMutate}
          onClick={() => handleAction('request_investigation')}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-secondary/40 bg-secondary-container/40 text-secondary font-label text-xs font-semibold hover:bg-secondary-container/70 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <AlertOctagon className="w-4 h-4" aria-hidden="true" />
          <span>{t('admo_btn_investigate')}</span>
        </button>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            data-admo-btn-cancel-review
            disabled={!canMutate}
            onClick={() => handleAction('review_cancellation')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface font-label text-[11px] font-semibold hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{t('admo_btn_cancel_rev')}</span>
          </button>

          <button
            type="button"
            data-admo-btn-refund-review
            disabled={!canMutate}
            onClick={() => handleAction('review_refund')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface font-label text-[11px] font-semibold hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admo_btn_refund_rev')}</span>
          </button>

          <button
            type="button"
            data-admo-btn-dispute-review
            disabled={!canMutate}
            onClick={() => handleAction('review_delivery_dispute')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface font-label text-[11px] font-semibold hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admo_btn_dispute_rev')}</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

function setValidationReset(setter) {
  setter('')
}
