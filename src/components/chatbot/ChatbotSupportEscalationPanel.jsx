import { useState } from 'react'
import { ArrowLeft, CheckCircle2, LifeBuoy, Loader2, LogIn, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { escalateChatbotToSupportTicket } from '../../services/udyaminiChatbotService'

/**
 * Human Support Escalation panel allowing authenticated visitors to submit a real support
 * ticket in `support_tickets` with explicit consent before attaching chat context.
 */
export function ChatbotSupportEscalationPanel({
  isAuthenticated = false,
  userId = '',
  conversationId = null,
  messages = [],
  currentPath = '/',
  onClose,
}) {
  const { t } = useLanguage()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [includeTranscript, setIncludeTranscript] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [createdTicketCode, setCreatedTicketCode] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setErrorMsg('')

    if (!subject.trim() || !description.trim()) {
      setErrorMsg(t('cb_err_empty_ticket'))
      return
    }

    setSubmitting(true)
    try {
      const res = await escalateChatbotToSupportTicket({
        userId,
        conversationId,
        subject,
        description,
        includeTranscript,
        transcriptMessages: messages,
      })
      if (!res.ok) {
        setErrorMsg(res.error || t('cb_err_network'))
        return
      }
      setCreatedTicketCode(res.ticketCode)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div data-cb-support-panel className="p-4 space-y-4">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('cb_support_cancel')}</span>
      </button>

      <div className="space-y-1">
        <h3 className="font-headline font-bold text-xl text-on-surface flex items-center gap-2">
          <LifeBuoy className="w-5 h-5 text-[#8E4D30]" aria-hidden="true" />
          <span>{t('cb_support_title')}</span>
        </h3>
        <p className="text-xs text-on-surface-variant leading-relaxed">{t('cb_support_desc')}</p>
      </div>

      {createdTicketCode ? (
        <div className="rounded-2xl border border-primary/35 bg-primary-container/45 p-4 space-y-2">
          <div className="flex items-center gap-2 text-primary font-title font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('cb_support_success')}</span>
          </div>
          <p className="text-sm font-bold text-primary tabular-nums">#{createdTicketCode}</p>
          <p className="text-xs text-on-primary-container">{t('cb_support_success_note')}</p>
        </div>
      ) : !isAuthenticated ? (
        <div className="rounded-2xl border border-mustard/60 bg-tertiary-container/45 p-4 space-y-3">
          <p className="text-xs text-on-tertiary-container leading-relaxed">
            {t('cb_support_guest_note')}
          </p>
          <Link
            to={`/login?redirect=${encodeURIComponent(currentPath || '/')}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-dim"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('cb_support_signin_btn')}</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {errorMsg ? (
            <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-3 py-2 text-xs text-error">
              {errorMsg}
            </div>
          ) : null}

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-on-surface">{t('cb_support_subject')} *</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t('cb_support_subject_ph')}
              className="w-full h-10 px-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-on-surface">{t('cb_support_details')} *</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('cb_support_details_ph')}
              className="w-full p-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          {messages.length > 0 ? (
            <label className="flex items-start gap-2 text-xs text-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-outline accent-primary cursor-pointer"
              />
              <span>{t('cb_support_consent')}</span>
            </label>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            data-cb-submit-ticket
            className="w-full h-10 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-dim disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{t('cb_support_submit')}</span>
          </button>
        </form>
      )}
    </div>
  )
}
