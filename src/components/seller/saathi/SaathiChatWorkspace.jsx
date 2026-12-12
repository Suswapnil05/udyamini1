import {
  AlertCircle,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Eraser,
  FileText,
  Lightbulb,
  Megaphone,
  SendHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { SUGGESTED_SAATHI_QUESTIONS } from '../../../services/businessSaathiService'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'

const SUGGESTION_ICON_MAP = {
  growth: TrendingUp,
  pricing: Calculator,
  marketing: Megaphone,
  description: FileText,
  sales: Lightbulb,
  odisha_ideas: BookOpen,
}

/**
 * ChatGPT-style conversational stage displaying Welcome Screen + 6 Suggested Questions
 * when empty, or User/AI bubbles, timestamps, typing animation, and Enter-to-send composer.
 */
export function SaathiChatWorkspace({
  messages,
  isTyping,
  errorText,
  onSendMessage,
  onRequestClearChat,
}) {
  const { language, t } = useLanguage()
  const [draft, setDraft] = useState('')
  const [copiedId, setCopiedId] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    if (messages.length > 0 || isTyping) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages.length, isTyping])

  const handleSubmit = (e) => {
    e?.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || isTyping) return
    setDraft('')
    onSendMessage(trimmed)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleCopyMsg = async (id, text) => {
    try {
      await navigator.clipboard?.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(''), 1800)
    } catch {
      setCopiedId('')
    }
  }

  return (
    <section
      data-bs-chat-workspace
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden flex flex-col min-h-[640px] shadow-sm"
    >
      {/* Conversation Header */}
      <div className="px-4 py-3 bg-surface-container-low border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-title font-semibold text-sm text-on-surface leading-tight">
              {t('bs_chat_panel_title')}
            </p>
            <p className="text-[11px] text-on-surface-variant">{t('bs_demo_disclosure_short')}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={messages.length === 0}
          onClick={onRequestClearChat}
          data-bs-clear-chat
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('bs_clear_chat_btn')}</span>
        </button>
      </div>

      {/* Main Message Thread or Welcome Screen */}
      <div
        className={`flex-1 p-gutter-lg space-y-4 bg-surface ${
          messages.length > 0 ? 'overflow-y-auto max-h-[540px]' : ''
        }`}
      >
        {messages.length === 0 ? (
          <div data-bs-welcome-screen className="max-w-3xl mx-auto py-2 space-y-6">
            {/* Welcome Hero */}
            <div className="bg-surface-container border border-primary/20 rounded-2xl p-gutter-lg text-center space-y-3">
              <span className="w-14 h-14 rounded-2xl bg-primary text-on-primary inline-flex items-center justify-center mx-auto shadow-sm border-2 border-mustard">
                <Sparkles className="w-7 h-7" aria-hidden="true" />
              </span>

              <div className="space-y-1.5">
                <h2 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">
                  {t('bs_welcome_en')}
                </h2>
                <p lang="or" className="font-title font-semibold text-base text-primary">
                  {t('bs_welcome_or')}
                </p>
              </div>

              <p className="text-sm text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                {t('bs_welcome_desc')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {[
                  'bs_cap_advisor',
                  'bs_cap_pricing',
                  'bs_cap_marketing',
                  'bs_cap_writer',
                  'bs_cap_sales',
                  'bs_cap_catalog',
                  'bs_cap_odisha',
                ].map((k) => (
                  <span
                    key={k}
                    className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant text-[11px] font-medium text-on-surface-variant"
                  >
                    {t(k)}
                  </span>
                ))}
              </div>
            </div>

            {/* 6 Suggested Questions Grid */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                {t('bs_suggested_heading')}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                {SUGGESTED_SAATHI_QUESTIONS.map((item) => {
                  const Icon = SUGGESTION_ICON_MAP[item.id] || Sparkles
                  const questionText = t(item.questionKey)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isTyping}
                      onClick={() => onSendMessage(questionText)}
                      data-bs-suggestion={item.id}
                      className="text-left bg-surface border border-outline-variant hover:border-primary hover:bg-surface-container-low rounded-xl p-3.5 flex items-start gap-3 transition-colors cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-secondary">
                          {t(item.categoryKey)}
                        </span>
                        <span className="block text-xs sm:text-sm font-medium text-on-surface leading-snug">
                          “{questionText}”
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <div data-bs-message-list className="space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              return (
                <div
                  key={msg.id}
                  data-bs-msg={msg.role}
                  className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser ? (
                    <span className="w-8 h-8 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 mt-1 border border-mustard">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </span>
                  ) : null}

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 space-y-2 ${
                      isUser
                        ? 'bg-primary text-on-primary rounded-tr-sm'
                        : 'bg-surface-container-low border border-outline-variant text-on-surface rounded-tl-sm'
                    }`}
                  >
                    {!isUser ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-outline-variant/60">
                        <span className="font-label text-[11px] font-bold text-primary">
                          {t('sb_ai')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-tertiary-container border border-mustard text-[10px] font-bold uppercase tracking-wide text-on-tertiary-container">
                          {t('bs_demo_reply_badge')}
                        </span>
                      </div>
                    ) : null}

                    <p className="text-sm whitespace-pre-line leading-relaxed">{msg.text}</p>

                    <div
                      className={`flex items-center justify-between gap-3 text-[10px] pt-1 ${
                        isUser ? 'text-on-primary/80' : 'text-on-surface-variant'
                      }`}
                    >
                      <span className="tabular-nums">
                        {formatOrderDate(msg.createdAt, language, true)}
                      </span>
                      {!isUser ? (
                        <button
                          type="button"
                          onClick={() => handleCopyMsg(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 hover:text-primary font-semibold cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3 h-3 text-primary" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === msg.id ? t('bs_copied_btn') : t('bs_copy_btn')}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              )
            })}

            {isTyping ? (
              <div data-bs-typing-indicator className="flex items-start gap-2.5">
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 mt-1">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="rounded-2xl rounded-tl-sm bg-surface-container-low border border-outline-variant px-4 py-3 flex items-center gap-1.5 text-xs text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:240ms]" />
                  <span className="ml-1.5 font-medium">{t('bs_typing_label')}</span>
                </div>
              </div>
            ) : null}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Error & Composer Area */}
      <form
        onSubmit={handleSubmit}
        className="p-gutter-md bg-surface-container-low border-t border-outline-variant space-y-2"
      >
        {errorText ? (
          <div
            role="alert"
            className="rounded-lg border border-error bg-secondary-container/50 px-3 py-2 flex items-center gap-2 text-xs text-error font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorText}</span>
          </div>
        ) : null}

        <div className="flex items-end gap-gutter-sm">
          <label htmlFor="bs-chat-input" className="sr-only">
            {t('bs_input_label')}
          </label>
          <textarea
            id="bs-chat-input"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('bs_input_placeholder')}
            data-bs-chat-input
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none resize-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isTyping}
            data-bs-send-btn
            className="min-h-[46px] px-5 rounded-xl bg-primary text-on-primary hover:opacity-90 font-label text-label-md inline-flex items-center gap-1.5 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{t('bs_send_btn')}</span>
            <SendHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  )
}
