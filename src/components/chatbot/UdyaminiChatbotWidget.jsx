import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Compass,
  History,
  LifeBuoy,
  PackageSearch,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { useLanguage } from '../../hooks/useLanguage'
import {
  appendChatbotMessage,
  askUdyaminiChatbot,
  clearChatbotConversationMessages,
  createChatbotConversation,
  deleteChatbotConversation,
  fetchChatbotConversations,
  readGuestChatMessages,
  submitChatbotFeedback,
  updateChatbotConversationTitle,
  writeGuestChatMessages,
} from '../../services/udyaminiChatbotService'
import { ChatbotMessageContent } from './ChatbotMessageContent'
import { ChatbotSupportEscalationPanel } from './ChatbotSupportEscalationPanel'

const HIDDEN_ROUTE_PREFIXES = [
  '/admin',
  '/auth',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]

/**
 * Website-wide floating UDYAMINI AI Assistant widget (desktop card + responsive mobile drawer)
 * grounded in live Supabase marketplace data, customer orders, and seller onboarding status.
 * Strictly separate from Seller Business Saathi AI (/seller/business-saathi).
 */
export function UdyaminiChatbotWidget() {
  const { language, t } = useLanguage()
  const { isAuthenticated, user, isSeller, sellerStatusInfo } = useAuth()
  const { lastAddedItem } = useCart()
  const location = useLocation()

  const shouldHideWidget = HIDDEN_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  )

  const [isOpen, setIsOpen] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)
  const [viewMode, setViewMode] = useState('chat') // 'chat' | 'history' | 'support'
  const [aiStatus, setAiStatus] = useState('unknown') // 'unknown' | 'live' | 'unconfigured'

  const [conversations, setConversations] = useState([])
  const [activeConvId, setActiveConvId] = useState('')
  const [guestMessages, setGuestMessages] = useState(readGuestChatMessages)
  const [inputText, setInputText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [lastFailedPrompt, setLastFailedPrompt] = useState('')
  const [feedbackMap, setFeedbackMap] = useState({})
  const [confirmClear, setConfirmClear] = useState(false)

  const scrollRef = useRef(null)
  const inputRef = useRef(null)
  const submitLockRef = useRef(false)

  const isSellerVisitor = Boolean(isSeller || (sellerStatusInfo?.state && sellerStatusInfo.state !== 'none'))

  // Load authenticated user's private conversations from Supabase
  useEffect(() => {
    let ignore = false
    if (!isAuthenticated || !user?.id) {
      queueMicrotask(() => {
        if (!ignore) {
          setConversations([])
          setActiveConvId('')
        }
      })
      return () => {
        ignore = true
      }
    }

    fetchChatbotConversations(user.id).then((list) => {
      if (ignore) return
      setConversations(list)
      setActiveConvId((prev) => (list.some((c) => c.id === prev) ? prev : list[0]?.id || ''))
    })

    return () => {
      ignore = true
    }
  }, [isAuthenticated, user])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  )

  const activeMessages = isAuthenticated ? activeConversation?.messages || [] : guestMessages

  useEffect(() => {
    if (!isOpen) return
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [isOpen, activeMessages.length, isTyping, viewMode])

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => setHasUnread(false))
      window.setTimeout(() => inputRef.current?.focus(), 120)
    }
  }, [isOpen])

  if (shouldHideWidget) {
    return null
  }

  const quickActions = [
    {
      id: 'explore',
      label: t('cb_quick_explore'),
      icon: Compass,
      prompt:
        language === 'or'
          ? 'ଉଦ୍ୟମିନୀରେ କି କି ଶ୍ରେଣୀର ସାମଗ୍ରୀ ଉପଲବ୍ଧ ଅଛି?'
          : 'Show me featured products and categories available on UDYAMINI.',
    },
    {
      id: 'specialities',
      label: t('cb_quick_specialities'),
      icon: PackageSearch,
      prompt:
        language === 'or'
          ? 'ଓଡ଼ିଶାର ପାରମ୍ପରିକ ପିଠା, ଆଚାର ଏବଂ ହସ୍ତତନ୍ତ ଦେଖାନ୍ତୁ।'
          : 'Find authentic Odisha traditional pithas, pickles, and handloom products.',
    },
    {
      id: 'track',
      label: t('cb_quick_track'),
      icon: Truck,
      prompt:
        language === 'or'
          ? 'ମୋର ଅର୍ଡର ସ୍ଥିତି ଏବଂ ଟ୍ରାକିଂ ସୂଚନା ଦେଖାନ୍ତୁ।'
          : 'How can I check and track my order status?',
    },
    {
      id: 'seller',
      label: t('cb_quick_seller'),
      icon: Store,
      prompt:
        language === 'or'
          ? 'SHG ବିକ୍ରେତା ହେବା ପାଇଁ ପଞ୍ଜୀକରଣ ଓ ଅନ୍‌ବୋର୍ଡିଂ ପ୍ରକ୍ରିୟା କ’ଣ?'
          : 'How can a women Self-Help Group register and become an SHG seller on UDYAMINI?',
    },
    {
      id: 'delivery',
      label: t('cb_quick_delivery'),
      icon: Truck,
      prompt:
        language === 'or'
          ? 'ଡେଲିଭରି ଚାର୍ଜ, ମାଗଣା ଡେଲିଭରି ଏବଂ ରିହାତି ନିୟମ କ’ଣ?'
          : 'What are UDYAMINI delivery charges, free shipping threshold, and discounts?',
    },
    {
      id: 'returns',
      label: t('cb_quick_returns'),
      icon: RotateCcw,
      prompt:
        language === 'or'
          ? 'ଉଦ୍ୟମିନୀର ରିଟର୍ଣ୍ଣ ଓ ରିଫଣ୍ଡ ନୀତି କ’ଣ?'
          : 'What is UDYAMINI return and refund policy?',
    },
    {
      id: 'support',
      label: t('cb_quick_support'),
      icon: LifeBuoy,
      action: () => setViewMode('support'),
    },
  ]

  const persistGuest = (nextMsgs) => {
    setGuestMessages(nextMsgs)
    writeGuestChatMessages(nextMsgs)
  }

  const handleNewChat = async () => {
    setConfirmClear(false)
    setViewMode('chat')
    setLastFailedPrompt('')

    if (!isAuthenticated || !user?.id) {
      persistGuest([])
      return
    }

    if (activeConversation && activeConversation.messages.length === 0) {
      return
    }

    const created = await createChatbotConversation({
      userId: user.id,
      title: language === 'or' ? 'ନୂଆ ଉଦ୍ୟମିନୀ ଚାଟ୍' : 'UDYAMINI Assistant Chat',
      userRoleContext: isSellerVisitor ? 'seller' : 'customer',
      language,
    })
    if (created) {
      setConversations((prev) => [created, ...prev])
      setActiveConvId(created.id)
    }
  }

  const handleClearCurrent = async () => {
    setConfirmClear(false)
    if (!isAuthenticated) {
      persistGuest([])
      return
    }
    if (!activeConvId) return
    const ok = await clearChatbotConversationMessages(activeConvId)
    if (ok) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConvId ? { ...c, messages: [] } : c))
      )
    }
  }

  const handleDeleteConversation = async (convId) => {
    const ok = await deleteChatbotConversation(convId)
    if (!ok) return
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== convId)
      if (activeConvId === convId) {
        setActiveConvId(remaining[0]?.id || '')
      }
      return remaining
    })
  }

  const handleSendMessage = async (rawPrompt) => {
    const cleanText = String(rawPrompt || '').trim()
    if (!cleanText || isTyping || submitLockRef.current) return

    submitLockRef.current = true
    setViewMode('chat')
    setInputText('')
    setLastFailedPrompt('')
    setConfirmClear(false)

    const nowIso = new Date().toISOString()
    const tempUserMsg = {
      id: `LOCAL-U-${Date.now()}`,
      senderType: 'user',
      content: cleanText,
      language,
      createdAt: nowIso,
    }

    let convId = activeConvId
    let historySnapshot = activeMessages

    if (isAuthenticated && user?.id) {
      if (!convId) {
        const created = await createChatbotConversation({
          userId: user.id,
          title: cleanText.slice(0, 60),
          userRoleContext: isSellerVisitor ? 'seller' : 'customer',
          language,
        })
        if (created) {
          convId = created.id
          historySnapshot = []
          setConversations((prev) => [created, ...prev])
          setActiveConvId(created.id)
        }
      } else if (historySnapshot.length === 0) {
        updateChatbotConversationTitle({ conversationId: convId, title: cleanText.slice(0, 60) })
      }

      const withUser = [...historySnapshot, tempUserMsg]
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, title: historySnapshot.length === 0 ? cleanText.slice(0, 60) : c.title, messages: withUser }
            : c
        )
      )

      if (convId) {
        appendChatbotMessage({
          conversationId: convId,
          senderType: 'user',
          content: cleanText,
          language,
        })
      }
    } else {
      const withUser = [...historySnapshot, tempUserMsg]
      persistGuest(withUser)
    }

    setIsTyping(true)
    try {
      const res = await askUdyaminiChatbot({
        message: cleanText,
        language,
        currentPath: location.pathname,
        history: historySnapshot,
        userId: isAuthenticated ? user?.id || '' : '',
      })

      if (!res.configured) {
        setAiStatus('unconfigured')
        const noticeMsg = {
          id: `LOCAL-A-${Date.now()}`,
          senderType: 'assistant',
          content: '',
          language,
          recommendedProducts: res.recommendedProducts || [],
          suggestedActions: [],
          meta: { isUnconfiguredNotice: true },
          createdAt: new Date().toISOString(),
        }

        if (isAuthenticated && convId) {
          const saved = await appendChatbotMessage({
            conversationId: convId,
            senderType: 'assistant',
            content: t('cb_unconfigured_notice'),
            language,
            recommendedProducts: res.recommendedProducts || [],
            meta: { isUnconfiguredNotice: true },
          })
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, saved || noticeMsg] } : c))
          )
        } else {
          persistGuest([...historySnapshot, tempUserMsg, noticeMsg])
        }
        return
      }

      if (!res.ok) {
        setLastFailedPrompt(cleanText)
        const errText =
          res.mode === 'rate_limit' ? t('cb_err_rate_limit') : t('cb_err_network')
        const errMsg = {
          id: `LOCAL-E-${Date.now()}`,
          senderType: 'assistant',
          content: errText,
          language,
          recommendedProducts: res.recommendedProducts || [],
          suggestedActions: [],
          meta: { isError: true },
          createdAt: new Date().toISOString(),
        }
        if (isAuthenticated && convId) {
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, errMsg] } : c))
          )
        } else {
          persistGuest([...historySnapshot, tempUserMsg, errMsg])
        }
        return
      }

      setAiStatus(res.mode === 'db_assistant' ? 'db_grounded' : 'live')
      const assistantPayload = {
        id: `LOCAL-A-${Date.now()}`,
        senderType: 'assistant',
        content: res.replyText,
        language,
        recommendedProducts: res.recommendedProducts || [],
        suggestedActions: res.suggestedFollowUps || [],
        meta: {
          model: res.model,
          needsSupportEscalation: Boolean(res.needsSupportEscalation),
        },
        createdAt: new Date().toISOString(),
      }

      if (isAuthenticated && convId) {
        const saved = await appendChatbotMessage({
          conversationId: convId,
          senderType: 'assistant',
          content: res.replyText,
          language,
          recommendedProducts: res.recommendedProducts || [],
          suggestedActions: res.suggestedFollowUps || [],
          meta: assistantPayload.meta,
        })
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId ? { ...c, messages: [...c.messages, saved || assistantPayload] } : c
          )
        )
      } else {
        persistGuest([...historySnapshot, tempUserMsg, assistantPayload])
      }

      if (!isOpen) setHasUnread(true)
    } finally {
      setIsTyping(false)
      window.setTimeout(() => {
        submitLockRef.current = false
      }, 250)
    }
  }

  const handleFeedback = async (msg, rating) => {
    setFeedbackMap((prev) => ({ ...prev, [msg.id]: rating }))
    if (
      isAuthenticated &&
      user?.id &&
      activeConvId &&
      msg?.id &&
      !String(msg.id).startsWith('LOCAL-')
    ) {
      await submitChatbotFeedback({
        messageId: msg.id,
        conversationId: activeConvId,
        userId: user.id,
        rating,
      })
    }
  }

  const fabBottomOffset = lastAddedItem ? 'bottom-24' : 'bottom-5'

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen ? (
        <div className={`fixed ${fabBottomOffset} right-4 sm:right-6 z-40 group`}>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            data-udyamini-chatbot-fab
            aria-label={t('cb_tooltip')}
            title={t('cb_tooltip')}
            className="relative inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-gradient-to-r from-[#6D2E23] via-[#8E4D30] to-[#234B38] text-white shadow-lg hover:shadow-xl hover:scale-[1.03] transition-all duration-200 cursor-pointer border border-white/20"
          >
            <span className="relative w-9 h-9 rounded-full bg-[#FAF8F2] p-1 flex items-center justify-center shrink-0">
              <img
                src="/images/udyamini-mark.png"
                alt="UDYAMINI AI"
                className="w-full h-full object-contain"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#234B38] text-[#D5AD61] flex items-center justify-center border border-white"
              >
                <Sparkles className="w-2.5 h-2.5" />
              </span>
            </span>

            <span className="font-label text-xs sm:text-sm font-semibold whitespace-nowrap">
              {t('cb_fab_label')}
            </span>

            {hasUnread ? (
              <span
                aria-label="Unread message"
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#D5AD61] ring-2 ring-white animate-pulse"
              />
            ) : null}
          </button>
        </div>
      ) : null}

      {/* Modern Floating Chat Window (Desktop 400x610) / Near Full-Screen Mobile */}
      {isOpen ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={t('cb_header_title')}
          data-udyamini-chatbot-panel
          className="fixed inset-0 sm:inset-auto sm:bottom-5 sm:right-6 z-50 w-full h-dvh sm:w-[400px] sm:h-[610px] sm:max-h-[84vh] sm:rounded-3xl border border-outline-variant bg-surface text-on-surface shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="bg-gradient-to-r from-[#6D2E23] via-[#8E4D30] to-[#234B38] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-[#FAF8F2] p-1 flex items-center justify-center shrink-0 border border-white/40">
                <img
                  src="/images/udyamini-mark.png"
                  alt="UDYAMINI AI"
                  className="w-full h-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-title font-bold text-sm truncate">{t('cb_header_title')}</h2>
                  <Sparkles className="w-3.5 h-3.5 text-[#D5AD61] shrink-0" aria-hidden="true" />
                </div>
                <p className="text-[11px] text-white/85 truncate">
                  {isSellerVisitor
                    ? t('cb_header_sub_seller')
                    : isAuthenticated
                      ? t('cb_header_sub_customer')
                      : t('cb_header_sub_guest')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleNewChat}
                title={t('cb_new_chat')}
                aria-label={t('cb_new_chat')}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === 'history' ? 'chat' : 'history'))}
                title={t('cb_history')}
                aria-label={t('cb_history')}
                className={`p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer ${
                  viewMode === 'history' ? 'bg-white/20' : ''
                }`}
              >
                <History className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t('cb_close_aria')}
                data-udyamini-chatbot-close
                className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Status & Sub-toolbar */}
          <div className="px-4 py-1.5 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-2 text-[11px] shrink-0">
            <span className="font-medium text-on-surface-variant truncate">
              {aiStatus === 'live'
                ? t('cb_live_badge')
                : aiStatus === 'db_grounded'
                  ? t('cb_db_assistant_badge')
                  : aiStatus === 'unconfigured'
                    ? t('cb_unconfigured_badge')
                    : t('cb_header_sub_guest')}
            </span>

            {activeMessages.length > 0 && viewMode === 'chat' ? (
              confirmClear ? (
                <span className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearCurrent}
                    className="font-semibold text-error hover:underline cursor-pointer"
                  >
                    {t('cb_clear_chat')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-on-surface-variant hover:underline cursor-pointer"
                  >
                    {t('cb_support_cancel')}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 text-on-surface-variant hover:text-error cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>{t('cb_clear_chat')}</span>
                </button>
              )
            ) : null}
          </div>

          {/* Scrollable Body */}
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
            {viewMode === 'support' ? (
              <ChatbotSupportEscalationPanel
                isAuthenticated={isAuthenticated}
                userId={user?.id || ''}
                conversationId={activeConvId || null}
                messages={activeMessages}
                currentPath={location.pathname}
                onClose={() => setViewMode('chat')}
              />
            ) : viewMode === 'history' ? (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-title font-semibold text-sm text-on-surface">
                    {t('cb_history')}
                  </h3>
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    + {t('cb_new_chat')}
                  </button>
                </div>

                {!isAuthenticated ? (
                  <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 text-xs text-on-surface-variant">
                    {t('cb_history_guest')}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 text-xs text-on-surface-variant">
                    {t('cb_history_empty')}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {conversations.map((conv) => (
                      <li
                        key={conv.id}
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                          conv.id === activeConvId
                            ? 'border-primary bg-primary-container/25'
                            : 'border-outline-variant bg-surface-container-low'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveConvId(conv.id)
                            setViewMode('chat')
                          }}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <p className="font-semibold text-xs text-on-surface truncate">{conv.title}</p>
                          <p className="text-[11px] text-on-surface-variant">
                            {conv.messages?.length || 0} msgs
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteConversation(conv.id)}
                          aria-label={t('cb_delete_chat')}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : activeMessages.length === 0 ? (
              <div data-cb-welcome-screen className="p-4 space-y-4">
                <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 space-y-2">
                  <p className="font-headline font-bold text-xl text-on-surface">
                    {t('cb_welcome_title')}
                  </p>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {t('cb_welcome_desc')}
                  </p>
                </div>

                {isSellerVisitor ? (
                  <div className="rounded-xl border border-[#8E4D30]/35 bg-secondary-container/40 px-3 py-2 text-xs text-on-secondary-container">
                    {t('cb_seller_banner')}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {quickActions.map((qa) => {
                    const Icon = qa.icon
                    return (
                      <button
                        key={qa.id}
                        type="button"
                        data-cb-quick-action={qa.id}
                        onClick={() => (qa.action ? qa.action() : handleSendMessage(qa.prompt))}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface text-xs font-medium text-on-surface hover:border-primary hover:bg-primary-container/30 transition-colors cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>{qa.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3.5">
                {activeMessages.map((msg) => (
                  <ChatbotMessageContent
                    key={msg.id}
                    message={msg}
                    feedbackValue={feedbackMap[msg.id] || ''}
                    onFeedback={handleFeedback}
                    onSelectFollowUp={(q) => handleSendMessage(q)}
                    onRetry={
                      msg.meta?.isError && lastFailedPrompt
                        ? () => handleSendMessage(lastFailedPrompt)
                        : undefined
                    }
                    onOpenSupport={() => setViewMode('support')}
                    onNavigate={() => {
                      if (window.innerWidth < 640) setIsOpen(false)
                    }}
                  />
                ))}

                {isTyping ? (
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant px-2">
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8E4D30] animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D5AD61] animate-bounce [animation-delay:240ms]" />
                    </span>
                    <span>{t('cb_typing')}</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Fixed Bottom Composer */}
          {viewMode === 'chat' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage(inputText)
              }}
              className="p-3 border-t border-outline-variant bg-surface-container-low/80 shrink-0"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  maxLength={1500}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage(inputText)
                    }
                  }}
                  placeholder={t('cb_input_ph')}
                  data-cb-input
                  className="flex-1 resize-none max-h-24 min-h-[42px] px-3.5 py-2.5 rounded-2xl border border-outline-variant bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isTyping}
                  aria-label={t('cb_send_aria')}
                  data-cb-send
                  className="w-10 h-10 rounded-2xl bg-primary text-on-primary hover:bg-primary-dim disabled:opacity-45 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}
    </>
  )
}
