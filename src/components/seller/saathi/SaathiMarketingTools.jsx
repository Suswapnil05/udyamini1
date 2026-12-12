import { Check, Copy, Info, Megaphone, MessageSquarePlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  buildMarketingCopy,
  MARKETING_CHANNELS,
} from '../../../utils/businessSaathiPricing'

/**
 * Bilingual Odisha Marketing Saathi copy studio supporting WhatsApp, Instagram,
 * Facebook, Festival campaigns, Stories, Special Offers, and Customer Engagement.
 */
export function SaathiMarketingTools({ sellerContext, onShareInChat }) {
  const { language, t } = useLanguage()
  const defaultProduct = sellerContext?.catalog?.sampleNames?.[0]?.nameEn || 'Arisa Pitha & Homemade Pickles'

  const [channel, setChannel] = useState('whatsapp')
  const [productName, setProductName] = useState(defaultProduct)
  const [festivalName, setFestivalName] = useState('Makar Sankranti')
  const [offerNote, setOfferNote] = useState('Fresh batch pre-orders open')
  const [copied, setCopied] = useState(false)

  const outputText = useMemo(
    () =>
      buildMarketingCopy({
        channel,
        productName,
        festivalName,
        offerNote,
        shgName: sellerContext?.shgName,
        district: sellerContext?.district,
        language,
      }),
    [channel, productName, festivalName, offerNote, sellerContext?.shgName, sellerContext?.district, language]
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(outputText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section
      data-bs-marketing-tools
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-bold text-2xl text-on-surface flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-secondary" aria-hidden="true" />
              <span>{t('bs_mkt_title')}</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container">
              {t('bs_demo_template_badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('bs_mkt_subtitle')}</p>
        </div>
      </div>

      {/* 7 Channel Tabs */}
      <div role="group" aria-label={t('bs_mkt_channels_aria')} className="flex flex-wrap gap-1.5">
        {MARKETING_CHANNELS.map((item) => {
          const active = channel === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setChannel(item.id)}
              data-bs-mkt-channel={item.id}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container'
              }`}
            >
              {t(item.key)}
            </button>
          )
        })}
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <div className="space-y-1">
          <label htmlFor="bs-mkt-product" className="block text-xs font-semibold text-on-surface">
            {t('bs_mkt_product_label')}
          </label>
          <input
            id="bs-mkt-product"
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-mkt-festival" className="block text-xs font-semibold text-on-surface">
            {t('bs_mkt_festival_label')}
          </label>
          <input
            id="bs-mkt-festival"
            type="text"
            value={festivalName}
            onChange={(e) => setFestivalName(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-mkt-offer" className="block text-xs font-semibold text-on-surface">
            {t('bs_mkt_offer_label')}
          </label>
          <input
            id="bs-mkt-offer"
            type="text"
            value={offerNote}
            onChange={(e) => setOfferNote(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Generated Message Preview */}
      <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 space-y-3">
        <p data-bs-mkt-output className="text-sm text-on-surface whitespace-pre-line leading-relaxed">
          {outputText}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant">
            <Info className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>{t('bs_honest_claims_note')}</span>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              data-bs-mkt-copy
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t('bs_copied_btn') : t('bs_copy_btn')}</span>
            </button>

            <button
              type="button"
              onClick={() => onShareInChat?.(outputText, productName)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('bs_send_to_chat_btn')}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
