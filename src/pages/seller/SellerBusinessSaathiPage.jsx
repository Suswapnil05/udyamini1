import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Calculator,
  FileText,
  Info,
  Loader2,
  Megaphone,
  MessageSquare,
  Sparkles,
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
import { summarizeSellerShipments } from '../../data/sellerDeliveryData'
import { summarizeSellerEarnings } from '../../data/sellerEarningsData'
import { LOW_STOCK_THRESHOLD } from '../../data/sellerProductsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  appendSaathiMessageInSupabase,
  askBusinessSaathi,
  clearSaathiThreadMessagesInSupabase,
  createSaathiThreadInSupabase,
  deleteSaathiThreadInSupabase,
  fetchSaathiThreadsFromSupabase,
  updateSaathiThreadTitleInSupabase,
} from '../../services/businessSaathiService'
import { fetchSellerFinanceBundleFromSupabase } from '../../services/sellerFinanceService'
import { loadSellerDemandWorkspace } from '../../services/predictiveDemandService'
import { readSellerOrders } from '../../data/sellerDashboardData'
import { readAllSellerProducts } from '../../data/sellerProductsData'

const WORKSPACE_MODES = [
  { id: 'chat', key: 'bs_tab_chat', icon: MessageSquare },
  { id: 'pricing', key: 'bs_tab_pricing', icon: Calculator },
  { id: 'marketing', key: 'bs_tab_marketing', icon: Megaphone },
  { id: 'description', key: 'bs_tab_writer', icon: FileText },
]

function buildContextFromFinanceBundle(activeApp, bundle) {
  if (!activeApp || !bundle) return null
  const products = Array.isArray(bundle.catalogProducts) ? bundle.catalogProducts : []
  const orders = Array.isArray(bundle.orders) ? bundle.orders : []
  const payments = Array.isArray(bundle.payments) ? bundle.payments : []
  const published = products.filter((p) => p.status === 'published')
  const draft = products.filter((p) => p.status !== 'published')
  const lowStockItems = products
    .filter((p) => Number.isFinite(Number(p.stockQuantity)) && Number(p.stockQuantity) <= LOW_STOCK_THRESHOLD)
    .map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      nameOr: p.nameOr || '',
      stock: Number(p.stockQuantity) || 0,
      price: Number(p.price) || 0,
    }))
  const shipmentSummary = summarizeSellerShipments(orders)
  const earningsSummary = bundle.summary || summarizeSellerEarnings(orders, payments, bundle.commissionConfig)

  return {
    hasActiveApp: true,
    applicationId: activeApp.applicationId,
    shgName: activeApp.shgName || '',
    shgNameOr: activeApp.shgNameOr || '',
    district: activeApp.district || '',
    mainCategory: activeApp.mainCategory || '',
    catalog: {
      total: products.length,
      published: published.length,
      draft: draft.length,
      lowStockItems,
      sampleNames: products.slice(0, 5).map((p) => ({
        nameEn: p.nameEn,
        nameOr: p.nameOr || '',
        price: Number(p.price) || 0,
      })),
    },
    orders: {
      total: orders.length,
      delivered: orders.filter((o) => o.status === 'delivered' || o.status === 'completed').length,
      processing: orders.filter((o) => o.status === 'processing').length,
      shipped: orders.filter((o) => o.status === 'shipped').length,
      newCount: orders.filter((o) => o.status === 'new').length,
      hasDemoOnly: false,
    },
    delivery: {
      inTransit: shipmentSummary.inTransit,
      packed: shipmentSummary.packed,
      exceptions: shipmentSummary.exceptions,
    },
    earnings: {
      grossSalesRevenue: earningsSummary.grossSalesRevenue,
      completedPayments: earningsSummary.completedPayments,
      pendingPayments: earningsSummary.pendingPayments,
      paymentRecordsCount: payments.length,
      commissionConfigured: Boolean(bundle.commissionConfig),
    },
  }
}

/**
 * Business Saathi AI (/seller/business-saathi) — Dedicated ChatGPT-style SHG advisor
 * workspace backed by Supabase threads/messages + secure Edge Function `business-saathi-chat`
 * with transparent fallback disclosure when Gemini API key is not configured.
 */
export function SellerBusinessSaathiPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const {
    useBackend,
    user,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [mode, setMode] = useState('chat')
  const [backendBundle, setBackendBundle] = useState(null)
  const [demandWorkspace, setDemandWorkspace] = useState(null)
  const [loadingThreads, setLoadingThreads] = useState(Boolean(useBackend && activeShgId && user?.id))
  const [liveAiStatus, setLiveAiStatus] = useState('unknown') // 'unknown' | 'live' | 'fallback'

  const [conversations, setConversations] = useState(() =>
    !useBackend ? readSaathiConversationsForApp(activeAppId) : []
  )
  const [activeConversationId, setActiveConversationId] = useState(() => {
    if (useBackend) return ''
    const initial = readSaathiConversationsForApp(activeAppId)
    return initial[0]?.id || ''
  })
  const [isTyping, setIsTyping] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [confirmState, setConfirmState] = useState(null) // { type: 'clear' | 'delete', targetConv }

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId || !user?.id) {
      queueMicrotask(() => {
        if (ignore) return
        const localList = readSaathiConversationsForApp(activeAppId)
        setBackendBundle(null)
        setConversations(localList)
        setActiveConversationId(localList[0]?.id || '')
        setLoadingThreads(false)
      })
      loadSellerDemandWorkspace({
        shgId: activeAppId || 'local',
        localProducts: readAllSellerProducts(),
        localOrders: readSellerOrders(activeAppId),
      }).then((dw) => {
        if (!ignore) setDemandWorkspace(dw)
      })
      return () => {
        ignore = true
      }
    }

    queueMicrotask(() => {
      if (!ignore) setLoadingThreads(true)
    })

    Promise.all([
      fetchSaathiThreadsFromSupabase({ shgId: activeShgId, userId: user.id }),
      fetchSellerFinanceBundleFromSupabase(activeShgId),
      loadSellerDemandWorkspace({ shgId: activeShgId }),
    ])
      .then(([threads, finance, dw]) => {
        if (ignore) return
        setConversations(threads)
        setActiveConversationId((prev) =>
          threads.some((th) => th.id === prev) ? prev : threads[0]?.id || ''
        )
        setBackendBundle(finance)
        setDemandWorkspace(dw)
      })
      .finally(() => {
        if (!ignore) setLoadingThreads(false)
      })

    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId, activeAppId, user])

  const localContext = useMemo(
    () => (!useBackend ? readBusinessSaathiSellerContext(activeAppId) : null),
    [useBackend, activeAppId]
  )

  const sellerContext = useMemo(() => {
    const base = useBackend
      ? buildContextFromFinanceBundle(activeApp, backendBundle) || readBusinessSaathiSellerContext('')
      : localContext
    const demandSummary = demandWorkspace
      ? {
          festival: demandWorkspace.selectedFestival,
          topForecasts: (demandWorkspace.forecasts || []).slice(0, 6),
          materialRequirements: demandWorkspace.materialRequirements || [],
          alerts: demandWorkspace.alerts || [],
          peakWindow: demandWorkspace.forecasts?.[0]
            ? `${demandWorkspace.forecasts[0].peakDemandStart} to ${demandWorkspace.forecasts[0].peakDemandEnd}`
            : '',
        }
      : null
    return { ...(base || {}), demandSummary }
  }, [useBackend, activeApp, backendBundle, localContext, demandWorkspace])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  )

  const messages = activeConversation?.messages || []

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setErrorText('')
    setIsTyping(false)
    setConfirmState(null)
  }

  const handleNewChat = async () => {
    setErrorText('')
    setMode('chat')
    if (useBackend) {
      if (!activeShgId || !user?.id) return
      if (activeConversation && activeConversation.messages.length === 0) return
      const created = await createSaathiThreadInSupabase({
        shgId: activeShgId,
        userId: user.id,
        title: t('bs_new_chat_default_title'),
      })
      if (created) {
        setConversations((prev) => [created, ...prev])
        setActiveConversationId(created.id)
      }
      return
    }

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

    if (useBackend && activeShgId && user?.id) {
      if (!convId) {
        const created = await createSaathiThreadInSupabase({
          shgId: activeShgId,
          userId: user.id,
          title: deriveConversationTitle(promptText, t('bs_new_chat_default_title')),
        })
        if (!created) {
          setErrorText(t('bs_err_reply_failed'))
          return
        }
        convId = created.id
        existingMessages = []
        derivedTitle = created.title
        setConversations((prev) => [created, ...prev])
        setActiveConversationId(convId)
      } else if (existingMessages.length === 0) {
        derivedTitle = deriveConversationTitle(promptText, t('bs_new_chat_default_title'))
        updateSaathiThreadTitleInSupabase({ threadId: convId, title: derivedTitle })
      }

      const withUserMsgs = [...existingMessages, userMsg]
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, title: derivedTitle || c.title, messages: withUserMsgs } : c))
      )

      appendSaathiMessageInSupabase({
        threadId: convId,
        role: 'user',
        content: promptText,
        language,
        meta: pricingEstimate ? { pricingEstimate } : {},
      })

      setIsTyping(true)
      try {
        const res = await askBusinessSaathi({
          prompt: promptText,
          language,
          mode,
          shgId: activeShgId,
          sellerContext,
          pricingEstimate,
        })
        if (!res?.ok) {
          setErrorText(t('bs_err_reply_failed'))
          return
        }
        setLiveAiStatus(res.liveAiConnected ? 'live' : 'fallback')
        const aiMsg = {
          id: `MSG-${Date.now()}-A`,
          role: 'assistant',
          text: res.text,
          isDemoResponse: Boolean(res.isDemoResponse),
          liveAiConnected: Boolean(res.liveAiConnected),
          createdAt: new Date().toISOString(),
        }
        const finalMsgs = [...withUserMsgs, aiMsg]
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId ? { ...c, title: derivedTitle || c.title, messages: finalMsgs } : c
          )
        )
        await appendSaathiMessageInSupabase({
          threadId: convId,
          role: 'assistant',
          content: res.text,
          language,
          meta: {
            isDemoResponse: Boolean(res.isDemoResponse),
            liveAiConnected: Boolean(res.liveAiConnected),
            model: res.model || null,
          },
        })
      } catch {
        setErrorText(t('bs_err_reply_failed'))
      } finally {
        setIsTyping(false)
      }
      return
    }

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
        mode,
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

  const handleConfirmModal = async () => {
    if (!confirmState) return
    if (useBackend) {
      if (confirmState.type === 'clear' && confirmState.targetConv) {
        await clearSaathiThreadMessagesInSupabase(confirmState.targetConv.id)
        setConversations((prev) =>
          prev.map((c) => (c.id === confirmState.targetConv.id ? { ...c, messages: [] } : c))
        )
      } else if (confirmState.type === 'delete' && confirmState.targetConv) {
        await deleteSaathiThreadInSupabase(confirmState.targetConv.id)
        setConversations((prev) => {
          const remaining = prev.filter((c) => c.id !== confirmState.targetConv.id)
          if (activeConversationId === confirmState.targetConv.id) {
            setActiveConversationId(remaining[0]?.id || '')
          }
          return remaining
        })
      }
      setConfirmState(null)
      return
    }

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
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>
                {liveAiStatus === 'live'
                  ? isOr
                    ? 'ଲାଇଭ୍ Gemini AI'
                    : 'Live Gemini AI'
                  : useBackend
                    ? isOr
                      ? 'Supabase ସୁରକ୍ଷିତ'
                      : 'Supabase Edge'
                    : t('bs_proto_badge')}
              </span>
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
        <span>
          {useBackend
            ? liveAiStatus === 'live'
              ? isOr
                ? 'ବ୍ୟବସାୟ ସାଥୀ AI ଏବେ ସୁରକ୍ଷିତ Supabase Edge Function (Gemini 2.5 Flash) ଦ୍ୱାରା ସଂଯୁକ୍ତ ଅଛି ଏବଂ ଆପଣଙ୍କ କଥାବାର୍ତ୍ତା Supabase ରେ ସେଭ୍ ହେଉଛି।'
                : 'Business Saathi AI is connected via the authenticated Supabase Edge Function (`business-saathi-chat` / Gemini 2.5 Flash), and threads are persisted per SHG.'
              : isOr
                ? 'କଥାବାର୍ତ୍ତା Supabase ରେ ସେଭ୍ ହେଉଛି। ଯଦି Edge Function ରେ GEMINI_API_KEY ସେଟ୍ ନଥାଏ, ତେବେ ସୁରକ୍ଷିତ ଫଲ୍-ବ୍ୟାକ୍ ଉତ୍ତର ଦେଖାଯିବ।'
                : 'Threads persist in Supabase per verified SHG. Requests invoke the `business-saathi-chat` Edge Function and fall back cleanly with clear attribution if GEMINI_API_KEY is not yet configured in Supabase secrets.'
            : t('bs_proto_notice')}
        </span>
      </div>

      {loadingThreads ? (
        <div className="rounded-2xl border border-outline-variant bg-surface p-6 flex items-center justify-center gap-2 text-sm text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
          <span>{isOr ? 'ବାର୍ତ୍ତାଳାପ ଲୋଡ୍ ହେଉଛି...' : 'Loading AI conversations...'}</span>
        </div>
      ) : null}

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
