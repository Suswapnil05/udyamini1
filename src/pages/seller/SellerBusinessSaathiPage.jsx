import { useMemo, useState } from 'react'
import {
  Building2,
  Calculator,
  FileText,
  Info,
  Megaphone,
  MessageSquare,
  UserPlus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SaathiChatWorkspace } from '../../components/seller/saathi/SaathiChatWorkspace'
import { SaathiConfirmModal } from '../../components/seller/saathi/SaathiConfirmModal'
import { SaathiConversationSidebar } from '../../components/seller/saathi/SaathiConversationSidebar'
import { SaathiDescriptionWriter } from '../../components/seller/saathi/SaathiDescriptionWriter'
import { SaathiMarketingTools } from '../../components/seller/saathi/SaathiMarketingTools'
import { SaathiPricingCalculator } from '../../components/seller/saathi/SaathiPricingCalculator'
import { readBusinessSaathiSellerContext } from '../../data/businessSaathiContext'
import {
  clearSaathiConversation,
  createSaathiConversation,
  deleteSaathiConversation,
  deriveConversationTitle,
  makeSaathiChatId,
  readSaathiConversationsForApp,
  saveSaathiConversationMessages,
} from '../../data/businessSaathiConversations'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import { ACTIVE_APP_SESSION_KEY, resolveActiveSellerAppId } from '../../data/sellerSettingsData'
import { useLanguage } from '../../hooks/useLanguage'
import { askBusinessSaathi } from '../../services/businessSaathiService'

const WORKSPACE_MODES = [
  { id: 'chat', key: 'bs_tab_chat', icon: MessageSquare },
  { id: 'pricing', key: 'bs_tab_pricing', icon: Calculator },
  { id: 'marketing', key: 'bs_tab_marketing', icon: Megaphone },
  { id: 'description', key: 'bs_tab_writer', icon: FileText },
]

/**
 * Business Saathi AI (/seller/business-saathi) — Dedicated ChatGPT-style SHG advisor
 * workspace with active SHG isolation, conversation history, Smart Pricing Calculator,
 * Marketing Saathi, Product Description Writer, and transparent Prototype Demo AI abstraction.
 */
export function SellerBusinessSaathiPage() {
  const { language, t } = useLanguage()
  const applications = useMemo(() => readSavedShgApplications(), [])
  const [selectedAppId, setSelectedAppId] = useState(() => resolveActiveSellerAppId(applications))

  const activeApp = useMemo(() => {
    if (applications.length === 0) return null
    return applications.find((item) => item.applicationId === selectedAppId) || applications[0]
  }, [applications, selectedAppId])

  const activeAppId = activeApp?.applicationId || ''

  const sellerContext = useMemo(
    () => readBusinessSaathiSellerContext(activeAppId),
    [activeAppId]
  )

  const [mode, setMode] = useState('chat')
  const [conversations, setConversations] = useState(() =>
    readSaathiConversationsForApp(activeAppId)
  )
  const [activeConversationId, setActiveConversationId] = useState(() => {
    const initial = readSaathiConversationsForApp(activeAppId)
    return initial[0]?.id || ''
  })
  const [isTyping, setIsTyping] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [confirmState, setConfirmState] = useState(null) // { type: 'clear' | 'delete', targetConv }

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  )

  const messages = activeConversation?.messages || []

  const handleSelectApp = (nextAppId) => {
    setSelectedAppId(nextAppId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextAppId)
      window.dispatchEvent(new Event('udyamini-seller-profile-updated'))
    } catch {
      // Ignore storage write errors
    }
    const nextList = readSaathiConversationsForApp(nextAppId)
    setConversations(nextList)
    setActiveConversationId(nextList[0]?.id || '')
    setErrorText('')
    setIsTyping(false)
    setConfirmState(null)
  }

  const handleNewChat = () => {
    setErrorText('')
    setMode('chat')
    if (!activeAppId) return
    if (activeConversation && activeConversation.messages.length === 0) {
      return
    }
    const created = createSaathiConversation(activeAppId, t('bs_new_chat_default_title'))
    if (created) {
      setConversations(readSaathiConversationsForApp(activeAppId))
      setActiveConversationId(created.id)
    }
  }

  const handleSendMessage = async (rawPrompt, pricingEstimate = null) => {
    const promptText = String(rawPrompt || '').trim()
    if (!promptText || isTyping) return

    setErrorText('')
    const nowIso = new Date().toISOString()
    const userMsg = {
      id: `MSG-${Date.now()}-U`,
      role: 'user',
      text: promptText,
      createdAt: nowIso,
    }

    let convId = activeConversationId
    let existingMessages = messages
    let derivedTitle = activeConversation?.title

    if (activeAppId && !convId) {
      const created = createSaathiConversation(
        activeAppId,
        deriveConversationTitle(promptText, t('bs_new_chat_default_title'))
      )
      convId = created?.id || makeSaathiChatId()
      existingMessages = []
      derivedTitle = created?.title
    } else if (existingMessages.length === 0) {
      derivedTitle = deriveConversationTitle(promptText, t('bs_new_chat_default_title'))
    }

    const withUserMsgs = [...existingMessages, userMsg]
    if (activeAppId) {
      const updatedList = saveSaathiConversationMessages({
        applicationId: activeAppId,
        conversationId: convId,
        messages: withUserMsgs,
        title: derivedTitle,
      })
      setConversations(updatedList)
      setActiveConversationId(convId)
    } else {
      const fallbackId = convId || 'ANON-SESSION'
      setActiveConversationId(fallbackId)
      setConversations([
        {
          id: fallbackId,
          applicationId: '',
          title: derivedTitle || t('bs_new_chat_default_title'),
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: withUserMsgs,
        },
      ])
    }

    setIsTyping(true)
    try {
      const res = await askBusinessSaathi({
        prompt: promptText,
        language,
        sellerContext,
        pricingEstimate,
      })
      if (!res?.ok) {
        setErrorText(t('bs_err_reply_failed'))
        return
      }
      const aiMsg = {
        id: `MSG-${Date.now()}-A`,
        role: 'assistant',
        text: res.text,
        isDemoResponse: Boolean(res.isDemoResponse),
        createdAt: new Date().toISOString(),
      }
      const finalMsgs = [...withUserMsgs, aiMsg]
      if (activeAppId) {
        const updatedList = saveSaathiConversationMessages({
          applicationId: activeAppId,
          conversationId: convId,
          messages: finalMsgs,
          title: derivedTitle,
        })
        setConversations(updatedList)
      } else {
        setConversations([
          {
            id: 'ANON-SESSION',
            applicationId: '',
            title: derivedTitle || t('bs_new_chat_default_title'),
            createdAt: nowIso,
            updatedAt: new Date().toISOString(),
            messages: finalMsgs,
          },
        ])
      }
    } catch {
      setErrorText(t('bs_err_reply_failed'))
    } finally {
      setIsTyping(false)
    }
  }

  const handleConfirmModal = () => {
    if (!confirmState) return
    if (confirmState.type === 'clear' && confirmState.targetConv) {
      if (activeAppId) {
        const updated = clearSaathiConversation(activeAppId, confirmState.targetConv.id)
        setConversations(updated)
      } else {
        setConversations([])
      }
    } else if (confirmState.type === 'delete' && confirmState.targetConv) {
      if (activeAppId) {
        const updated = deleteSaathiConversation(activeAppId, confirmState.targetConv.id)
        setConversations(updated)
        if (activeConversationId === confirmState.targetConv.id) {
          setActiveConversationId(updated[0]?.id || '')
        }
      } else {
        setConversations([])
        setActiveConversationId('')
      }
    }
    setConfirmState(null)
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
              {t('bs_page_title')}
            </h1>
            <span
              data-bs-proto-badge
              className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container"
            >
              {t('bs_proto_badge')}
            </span>
          </div>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('bs_page_tagline')}</p>
        </div>
      </section>

      {/* Active SHG Switcher */}
      {activeApp ? (
        <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant">{t('bs_active_shg_label')}</p>
              <p className="font-title font-semibold text-sm text-on-surface truncate">
                {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
              </p>
            </div>
          </div>

          {applications.length > 1 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="bs-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="bs-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-bs-shg-switcher
                className="min-h-[36px] px-3 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
              >
                {applications.map((app) => (
                  <option key={app.applicationId} value={app.applicationId}>
                    {app.shgName} ({app.applicationId})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          data-bs-no-app-notice
          className="bg-tertiary-container/45 border border-mustard rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-xl">
            <h2 className="font-title font-semibold text-lg text-on-surface">
              {t('so_no_app_title')}
            </h2>
            <p className="text-sm text-on-surface-variant">{t('bs_no_app_desc')}</p>
          </div>
          <Link
            to="/seller/onboarding"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      )}

      {/* Honest AI Disclosure Banner */}
      <div
        role="note"
        data-bs-ai-disclosure
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('bs_proto_notice')}</span>
      </div>

      {/* Mode Switcher Bar */}
      <div role="tablist" aria-label={t('bs_modes_aria')} className="flex flex-wrap gap-2">
        {WORKSPACE_MODES.map((tab) => {
          const Icon = tab.icon
          const isActive = mode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMode(tab.id)}
              data-bs-mode-tab={tab.id}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{t(tab.key)}</span>
            </button>
          )
        })}
      </div>

      {/* Mode Content */}
      {mode === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
          <div className="lg:col-span-4">
            <SaathiConversationSidebar
              conversations={conversations}
              activeConversationId={activeConversationId}
              sellerContext={sellerContext}
              onNewChat={handleNewChat}
              onSelectConversation={(id) => {
                setActiveConversationId(id)
                setErrorText('')
              }}
              onRequestDeleteConversation={(conv) =>
                setConfirmState({ type: 'delete', targetConv: conv })
              }
            />
          </div>

          <div className="lg:col-span-8 min-w-0">
            <SaathiChatWorkspace
              messages={messages}
              isTyping={isTyping}
              errorText={errorText}
              onSendMessage={handleSendMessage}
              onRequestClearChat={() =>
                activeConversation &&
                setConfirmState({ type: 'clear', targetConv: activeConversation })
              }
            />
          </div>
        </div>
      ) : mode === 'pricing' ? (
        <SaathiPricingCalculator
          onAskInChat={(estimate) => {
            setMode('chat')
            handleSendMessage(t('bs_sq_pricing'), estimate)
          }}
        />
      ) : mode === 'marketing' ? (
        <SaathiMarketingTools
          sellerContext={sellerContext}
          onShareInChat={(copyText, prodName) => {
            setMode('chat')
            handleSendMessage(
              `${t('bs_mkt_refine_prefix')} ${prodName}:\n"${copyText}"`
            )
          }}
        />
      ) : (
        <SaathiDescriptionWriter
          sellerContext={sellerContext}
          onSendToChat={(bundle) => {
            setMode('chat')
            handleSendMessage(
              `${t('bs_dw_share_prefix')} "${bundle.titleEn}":\n${bundle.descriptionEn}`
            )
          }}
        />
      )}

      {/* Confirmation Dialog for Clear / Delete */}
      <SaathiConfirmModal
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.type === 'delete' ? t('bs_confirm_del_title') : t('bs_confirm_clear_title')
        }
        description={
          confirmState?.type === 'delete'
            ? t('bs_confirm_del_desc')
            : t('bs_confirm_clear_desc')
        }
        confirmLabel={
          confirmState?.type === 'delete' ? t('bs_confirm_del_ok') : t('bs_confirm_clear_ok')
        }
        onCancel={() => setConfirmState(null)}
        onConfirm={handleConfirmModal}
      />
    </div>
  )
}
