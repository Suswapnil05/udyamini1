import {
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  Lock,
  MessageSquareWarning,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  CONTENT_REVIEW_STATUS,
  STOREFRONT_VISIBILITY,
  validateStorefrontVisibilityChange,
} from '../../../services/adminStorefrontsService'

const REVIEW_CHECKLIST = [
  'admsf_chk_name',
  'admsf_chk_desc_en',
  'admsf_chk_desc_or',
  'admsf_chk_logo',
  'admsf_chk_cover',
  'admsf_chk_intro',
  'admsf_chk_featured',
]

/**
 * Super Admin Storefront Visibility & Content Review Governance Sidebar (/admin/storefronts/:id).
 * Never alters SHG verification status, seller profile settings, or product data.
 * Locks all controls in Live Backend and Current Browser Prototype modes.
 */
export function AdminStorefrontGovernancePanel({
  storefront,
  canMutate,
  onDemoVisibilityChange,
  onDemoContentReview,
}) {
  const { t } = useLanguage()
  const [targetVisibility, setTargetVisibility] = useState(
    storefront.visibilityStatus || STOREFRONT_VISIBILITY.PENDING_REVIEW
  )
  const [visReason, setVisReason] = useState('')
  const [visError, setVisError] = useState('')
  const [visConfirmPending, setVisConfirmPending] = useState(false)

  const [reviewReason, setReviewReason] = useState('')
  const [reviewNote, setReviewNote] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [demoFeedback, setDemoFeedback] = useState('')

  const handleRequestVisibilitySave = () => {
    if (!canMutate) return
    setVisError('')
    setDemoFeedback('')
    const check = validateStorefrontVisibilityChange({
      storefront,
      targetVisibility,
      reason: visReason,
    })
    if (!check.valid) {
      setVisError(t(check.errorKey))
      return
    }
    setVisConfirmPending(true)
  }

  const handleConfirmVisibility = () => {
    if (!canMutate) return
    onDemoVisibilityChange(storefront.id, targetVisibility, visReason.trim())
    setVisConfirmPending(false)
    setDemoFeedback(t('admsf_demo_vis_saved'))
  }

  const handleContentDecision = (decision) => {
    if (!canMutate) return
    setReviewError('')
    setDemoFeedback('')

    if (
      (decision === CONTENT_REVIEW_STATUS.CORRECTION_REQUESTED ||
        decision === CONTENT_REVIEW_STATUS.REJECTED ||
        decision === CONTENT_REVIEW_STATUS.FLAGGED) &&
      reviewReason.trim().length < 5
    ) {
      setReviewError(t('admsf_err_reason'))
      return
    }
    if (decision === 'internal_note' && reviewNote.trim().length < 3) {
      setReviewError(t('admo_note_required_err'))
      return
    }

    const mappedStatus =
      decision === 'internal_note' ? storefront.contentReviewStatus : decision
    onDemoContentReview(storefront.id, mappedStatus, reviewReason.trim(), reviewNote.trim())
    setDemoFeedback(t('admsf_demo_rev_saved'))
  }

  return (
    <aside
      data-admsf-gov-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canMutate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('admsf_gov_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('admsf_gov_sub')}</p>
      </div>

      {!canMutate ? (
        <div
          data-admsf-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('admsf_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('admsf_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-admsf-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('admsf_demo_action_desc')}
        </div>
      )}

      {demoFeedback ? (
        <p
          data-admsf-demo-feedback
          role="status"
          className="rounded-lg border border-primary/30 bg-primary-container/50 px-3 py-2 text-xs font-medium text-primary"
        >
          {demoFeedback}
        </p>
      ) : null}

      {/* Visibility Controls */}
      <section className="space-y-2.5 pt-1">
        <h3 className="text-xs font-bold uppercase tracking-wide text-on-surface flex items-center gap-1.5">
          <EyeOff className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
          <span>{t('admsf_vis_ctrl_title')}</span>
        </h3>
        <p className="text-[11px] text-on-surface-variant leading-relaxed">
          {t('admsf_vis_safeguard_note')}
        </p>

        <select
          data-admsf-vis-select
          disabled={!canMutate}
          value={targetVisibility}
          onChange={(e) => {
            setTargetVisibility(e.target.value)
            setVisConfirmPending(false)
            setVisError('')
          }}
          aria-label={t('admsf_col_visibility')}
          className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface disabled:opacity-55"
        >
          <option value={STOREFRONT_VISIBILITY.ACTIVE}>{t('admsf_vis_active')}</option>
          <option value={STOREFRONT_VISIBILITY.INACTIVE}>{t('admsf_vis_inactive')}</option>
          <option value={STOREFRONT_VISIBILITY.TEMPORARILY_HIDDEN}>
            {t('admsf_vis_temporarily_hidden')}
          </option>
          <option value={STOREFRONT_VISIBILITY.PENDING_REVIEW}>
            {t('admsf_vis_pending_review')}
          </option>
        </select>

        <textarea
          rows={2}
          data-admsf-vis-reason
          disabled={!canMutate}
          value={visReason}
          onChange={(e) => {
            setVisReason(e.target.value)
            setVisError('')
          }}
          placeholder={t('admsf_vis_reason_ph')}
          className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55"
        />

        {visError ? (
          <p data-admsf-vis-error className="text-xs font-medium text-error">
            {visError}
          </p>
        ) : null}

        {!visConfirmPending ? (
          <button
            type="button"
            data-admsf-vis-submit
            disabled={!canMutate}
            onClick={handleRequestVisibilitySave}
            className="w-full py-2 px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {t('admsf_vis_apply_btn')}
          </button>
        ) : (
          <div
            data-admsf-vis-confirm
            className="rounded-xl border border-mustard bg-tertiary-container/60 p-3 space-y-2 text-xs"
          >
            <p className="font-semibold text-on-tertiary-container">
              {t('admsf_vis_confirm_msg')}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-admsf-vis-confirm-yes
                onClick={handleConfirmVisibility}
                className="flex-1 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-semibold cursor-pointer"
              >
                {t('admc_confirm_save_btn')}
              </button>
              <button
                type="button"
                onClick={() => setVisConfirmPending(false)}
                className="flex-1 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface text-[11px] font-semibold cursor-pointer"
              >
                {t('so_cancel')}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Content Review Checklist & Actions */}
      <section className="space-y-2.5 pt-3 border-t border-outline-variant">
        <h3 className="text-xs font-bold uppercase tracking-wide text-on-surface">
          {t('admsf_cnt_rev_title')}
        </h3>
        <ul className="grid grid-cols-1 gap-1 text-[11px] text-on-surface-variant">
          {REVIEW_CHECKLIST.map((key) => (
            <li key={key} className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>

        <textarea
          rows={2}
          data-admsf-rev-reason
          disabled={!canMutate}
          value={reviewReason}
          onChange={(e) => {
            setReviewReason(e.target.value)
            setReviewError('')
          }}
          placeholder={t('admsf_rev_reason_ph')}
          className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55"
        />

        <textarea
          rows={2}
          data-admsf-rev-note
          disabled={!canMutate}
          value={reviewNote}
          onChange={(e) => {
            setReviewNote(e.target.value)
            setReviewError('')
          }}
          placeholder={t('adma_notes_ph')}
          className="w-full rounded-xl border border-outline bg-surface px-3 py-2 text-xs text-on-surface disabled:opacity-55"
        />

        {reviewError ? (
          <p data-admsf-rev-error className="text-xs font-medium text-error">
            {reviewError}
          </p>
        ) : null}

        <div className="space-y-2">
          <button
            type="button"
            data-admsf-btn-approve-cnt
            disabled={!canMutate}
            onClick={() => handleContentDecision(CONTENT_REVIEW_STATUS.APPROVED)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admsf_btn_approve_cnt')}</span>
          </button>

          <button
            type="button"
            data-admsf-btn-corr-cnt
            disabled={!canMutate}
            onClick={() => handleContentDecision(CONTENT_REVIEW_STATUS.CORRECTION_REQUESTED)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-mustard bg-tertiary-container/50 text-on-tertiary-container text-xs font-semibold hover:bg-tertiary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admsf_btn_corr_cnt')}</span>
          </button>

          <button
            type="button"
            data-admsf-btn-reject-cnt
            disabled={!canMutate}
            onClick={() => handleContentDecision(CONTENT_REVIEW_STATUS.REJECTED)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-error/40 bg-secondary-container/45 text-error text-xs font-semibold hover:bg-secondary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admsf_btn_reject_cnt')}</span>
          </button>

          <button
            type="button"
            data-admsf-btn-note-cnt
            disabled={!canMutate}
            onClick={() => handleContentDecision('internal_note')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-xs font-semibold hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admo_btn_note')}</span>
          </button>
        </div>
      </section>
    </aside>
  )
}
