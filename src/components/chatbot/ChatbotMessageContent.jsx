import { useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  LifeBuoy,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'
import { SmartImage } from '../ui/SmartImage'

const INTERNAL_ROUTE_RE =
  /(\/(?:products\/[a-z0-9-]+|explore|odia-kitchen|find-shgs|stories|about|cart|checkout|account|login|register(?:\?type=seller)?|forgot-password|seller\/(?:onboarding|dashboard|products|orders|delivery|demand-forecast|instant-studio(?:\/labels)?|earnings|analytics|notifications|settings|support|business-saathi)))/gi

function renderRichLine(line, onNavigate) {
  const parts = String(line || '').split(INTERNAL_ROUTE_RE)
  return parts.map((part, idx) => {
    if (part && part.startsWith('/') && INTERNAL_ROUTE_RE.test(part)) {
      INTERNAL_ROUTE_RE.lastIndex = 0
      return (
        <Link
          key={`${part}-${idx}`}
          to={part}
          onClick={onNavigate}
          className="inline-flex items-center gap-0.5 font-semibold text-primary underline underline-offset-2 hover:opacity-80 mx-0.5"
        >
          <span>{part}</span>
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
        </Link>
      )
    }
    INTERNAL_ROUTE_RE.lastIndex = 0
    return <span key={idx}>{part}</span>
  })
}

function getAvailabilityBadge(availability, stockQuantity, t) {
  if (Number(stockQuantity) <= 0 && availability !== 'mto') {
    return { label: t('cb_out_of_stock'), cls: 'bg-secondary-container text-error' }
  }
  if (availability === 'mto') {
    return { label: t('cb_made_to_order'), cls: 'bg-tertiary-container text-on-tertiary-container' }
  }
  return { label: t('cb_in_stock'), cls: 'bg-primary-container text-on-primary-container' }
}

/**
 * Renders an assistant or user message bubble with clickable in-app UDYAMINI links,
 * real database product cards, copy button, feedback rating, follow-up chips, and retry.
 */
export function ChatbotMessageContent({
  message,
  onSelectFollowUp,
  onRetry,
  onFeedback,
  onOpenSupport,
  onNavigate,
  feedbackValue = '',
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [copied, setCopied] = useState(false)

  const isUser = message.senderType === 'user'
  const products = Array.isArray(message.recommendedProducts) ? message.recommendedProducts : []
  const followUps = Array.isArray(message.suggestedActions) ? message.suggestedActions : []
  const meta = message.meta || {}

  const handleCopy = async () => {
    if (!message.content) return
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Ignore clipboard permission denial cleanly
    }
  }

  const timeLabel = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString(isOr ? 'or-IN' : 'en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-on-primary px-3.5 py-2.5 text-sm leading-relaxed shadow-xs whitespace-pre-wrap break-words">
          {message.content}
        </div>
        {timeLabel ? (
          <span className="text-[10px] text-on-surface-variant tabular-nums px-1">{timeLabel}</span>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface leading-relaxed shadow-xs space-y-2.5">
        {meta.isUnconfiguredNotice ? (
          <div className="rounded-xl border border-mustard/60 bg-tertiary-container/50 px-3 py-2 text-xs text-on-tertiary-container">
            {t('cb_unconfigured_notice')}
          </div>
        ) : null}

        {meta.isError ? (
          <div className="space-y-2">
            <p className="text-xs sm:text-sm text-error font-medium">{message.content}</p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-primary-container/30 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('cb_retry')}</span>
              </button>
            ) : null}
          </div>
        ) : message.content ? (
          <div className="space-y-1.5 whitespace-pre-wrap break-words">
            {String(message.content)
              .split('\n')
              .map((line, idx) => (
                <p key={idx}>{renderRichLine(line, onNavigate)}</p>
              ))}
          </div>
        ) : null}

        {/* Real Database Product Recommendation Cards */}
        {products.length > 0 ? (
          <div className="space-y-2 pt-1">
            {products.map((prod) => {
              const badge = getAvailabilityBadge(prod.availability, prod.stockQuantity, t)
              const displayName = isOr && prod.nameOr ? prod.nameOr : prod.nameEn
              const displayShg = isOr && prod.shgNameOr ? prod.shgNameOr : prod.shgName
              return (
                <div
                  key={prod.id || prod.slug}
                  data-cb-product-card={prod.slug}
                  className="rounded-xl border border-outline-variant bg-surface p-2.5 flex items-center gap-2.5 shadow-2xs"
                >
                  <SmartImage
                    src={prod.imageUrl}
                    fallbackSrc="/images/traditional-pitha-platter.jpg"
                    alt={displayName}
                    className="w-14 h-14 rounded-lg object-cover border border-outline-variant shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-title font-semibold text-xs text-on-surface truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {displayShg} • {prod.district}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="font-semibold text-xs text-primary tabular-nums">
                        ₹{prod.price}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/products/${prod.slug}`}
                    onClick={onNavigate}
                    className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-semibold hover:bg-primary-dim shrink-0"
                  >
                    {t('cb_view_product')}
                  </Link>
                </div>
              )
            })}
          </div>
        ) : null}

        {meta.needsSupportEscalation ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8E4D30] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('cb_support_cta')}</span>
            </button>
          </div>
        ) : null}

        {/* Copy + Helpful/Unhelpful Feedback Row */}
        {!meta.isError && message.content ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-outline-variant/60 text-[11px] text-on-surface-variant">
            <span className="tabular-nums">{timeLabel}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-surface-container cursor-pointer"
                title={t('cb_copy')}
              >
                {copied ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? t('cb_copied') : t('cb_copy')}</span>
              </button>

              {onFeedback ? (
                <>
                  <button
                    type="button"
                    aria-label={t('cb_helpful')}
                    onClick={() => onFeedback(message, 'helpful')}
                    className={`p-1 rounded hover:bg-surface-container cursor-pointer ${
                      feedbackValue === 'helpful' ? 'text-primary font-semibold' : ''
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('cb_unhelpful')}
                    onClick={() => onFeedback(message, 'unhelpful')}
                    className={`p-1 rounded hover:bg-surface-container cursor-pointer ${
                      feedbackValue === 'unhelpful' ? 'text-error font-semibold' : ''
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Follow-up suggestions */}
      {followUps.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pl-1">
          {followUps.map((fq) => (
            <button
              key={fq}
              type="button"
              onClick={() => onSelectFollowUp?.(fq)}
              className="px-2.5 py-1 rounded-full border border-outline-variant bg-surface text-[11px] font-medium text-primary hover:bg-primary-container/35 transition-colors cursor-pointer"
            >
              {fq}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
