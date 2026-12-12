import { Ban, CheckCircle2, Lock, RotateCcw, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { SHG_ACCOUNT_STATUS } from '../../../services/adminShgsService'

/**
 * SHG Account Governance Panel (/admin/shgs/:id).
 * Keeps real account activations/suspensions disabled until server-side authorization
 * RPC is configured, never alters SHG onboarding application verification status,
 * and labels illustrative demo account actions strictly DEMO PREVIEW.
 */
export function AdminShgAccountPanel({
  canMutateAccount,
  currentAccountStatus,
  onDemoAccountAction,
}) {
  const { t } = useLanguage()
  const [notes, setNotes] = useState('')
  const [reason, setReason] = useState('')
  const [validationError, setValidationError] = useState('')
  const [demoNotice, setDemoNotice] = useState('')

  const handleAction = (nextAccountStatus) => {
    if (!canMutateAccount) return
    setValidationError('')
    setDemoNotice('')

    if (nextAccountStatus === SHG_ACCOUNT_STATUS.SUSPENDED && reason.trim().length < 5) {
      setValidationError(t('adms_suspend_reason_err'))
      return
    }

    onDemoAccountAction({
      nextAccountStatus,
      reason: reason.trim(),
      notes: notes.trim(),
    })
    setDemoNotice(t('adms_demo_acc_notice'))
  }

  return (
    <aside
      data-adms-account-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canMutateAccount ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('adms_panel_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('adms_panel_sub')}</p>
      </div>

      {!canMutateAccount ? (
        <div
          data-adms-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('adms_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('adms_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-adms-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('adms_demo_action_desc')}
        </div>
      )}

      <div className="space-y-3">
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('adms_reason_label')}</span>
          <textarea
            rows={2}
            data-adms-reason-input
            disabled={!canMutateAccount}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setValidationError('')
            }}
            placeholder={t('adms_reason_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-on-surface">{t('adma_notes_label')}</span>
          <textarea
            rows={2}
            data-adms-notes-input
            disabled={!canMutateAccount}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('adma_notes_ph')}
            className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55 disabled:bg-surface-container-low focus:outline-none focus:border-primary"
          />
        </label>

        {validationError ? (
          <p data-adms-val-error className="text-xs font-medium text-error">
            {validationError}
          </p>
        ) : null}

        {demoNotice ? (
          <p
            data-adms-demo-notice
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
          data-adms-btn-activate
          disabled={!canMutateAccount || currentAccountStatus === SHG_ACCOUNT_STATUS.ACTIVE}
          onClick={() => handleAction(SHG_ACCOUNT_STATUS.ACTIVE)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>{t('adms_btn_activate')}</span>
        </button>

        <button
          type="button"
          data-adms-btn-reactivate
          disabled={
            !canMutateAccount || currentAccountStatus !== SHG_ACCOUNT_STATUS.SUSPENDED
          }
          onClick={() => handleAction(SHG_ACCOUNT_STATUS.ACTIVE)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-primary/40 bg-surface-container text-primary font-label text-xs font-semibold hover:bg-primary hover:text-on-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t('adms_btn_reactivate')}</span>
        </button>

        <button
          type="button"
          data-adms-btn-suspend
          disabled={!canMutateAccount || currentAccountStatus === SHG_ACCOUNT_STATUS.SUSPENDED}
          onClick={() => handleAction(SHG_ACCOUNT_STATUS.SUSPENDED)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-error/40 bg-secondary-container/70 text-error font-label text-xs font-semibold hover:bg-secondary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <Ban className="w-4 h-4" aria-hidden="true" />
          <span>{t('adms_btn_suspend')}</span>
        </button>
      </div>
    </aside>
  )
}
