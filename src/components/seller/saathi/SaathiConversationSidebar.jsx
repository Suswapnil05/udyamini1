import { MessageSquare, Plus, Trash2 } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'

/**
 * Conversation History rail isolated strictly per active SHG application ID,
 * plus sanitized Seller Context Snapshot card.
 */
export function SaathiConversationSidebar({
  conversations,
  activeConversationId,
  sellerContext,
  onNewChat,
  onSelectConversation,
  onRequestDeleteConversation,
}) {
  const { language, t } = useLanguage()

  return (
    <aside
      data-bs-history-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-md flex flex-col justify-between gap-4 h-full"
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={onNewChat}
          data-bs-new-chat
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-primary text-on-primary hover:opacity-90 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('bs_new_chat_btn')}</span>
        </button>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant px-1">
            {t('bs_history_heading')}
          </p>

          {conversations.length === 0 ? (
            <p
              data-bs-history-empty
              className="text-xs text-on-surface-variant px-2 py-3 rounded-xl bg-surface-container-low border border-outline-variant text-center"
            >
              {t('bs_history_empty')}
            </p>
          ) : (
            <ul className="space-y-1 max-h-[300px] overflow-y-auto pr-0.5">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId
                return (
                  <li key={conv.id} data-bs-conv-item={conv.id}>
                    <div
                      className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border transition-colors ${
                        isActive
                          ? 'bg-primary-container/50 border-primary/40 text-on-surface'
                          : 'bg-surface border-transparent hover:bg-surface-container-low text-on-surface-variant'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectConversation(conv.id)}
                        data-bs-conv-select={conv.id}
                        className="flex-1 min-w-0 text-left flex items-start gap-2 cursor-pointer"
                      >
                        <MessageSquare
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isActive ? 'text-primary' : ''}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-on-surface truncate">
                            {conv.title}
                          </p>
                          <p className="text-[10px] text-on-surface-variant tabular-nums">
                            {formatOrderDate(conv.updatedAt, language)}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestDeleteConversation(conv)}
                        aria-label={t('bs_delete_chat_aria')}
                        data-bs-conv-delete={conv.id}
                        className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-secondary-container/40 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Live SHG Business Context Summary (PII-free) */}
      <div
        data-bs-context-summary
        className="rounded-xl bg-surface-container-low border border-outline-variant p-3 space-y-2 text-xs"
      >
        <p className="font-title font-semibold text-on-surface">{t('bs_ctx_card_title')}</p>
        {sellerContext?.hasActiveApp ? (
          <dl className="space-y-1 text-[11px]">
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">{t('bs_ctx_products')}</dt>
              <dd className="font-semibold text-on-surface tabular-nums">
                {sellerContext.catalog.published} / {sellerContext.catalog.total}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">{t('bs_ctx_orders')}</dt>
              <dd className="font-semibold text-on-surface tabular-nums">
                {sellerContext.orders.total} ({sellerContext.orders.delivered} {t('bs_ctx_deliv')})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">{t('bs_ctx_paid')}</dt>
              <dd className="font-semibold text-primary tabular-nums">
                ₹{sellerContext.earnings.completedPayments.toLocaleString('en-IN')}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-[11px] text-on-surface-variant">{t('bs_ctx_no_app')}</p>
        )}
      </div>
    </aside>
  )
}
