import { Check, Copy, FileText, Info, MessageSquarePlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SELLER_PRODUCT_CATEGORIES } from '../../../data/sellerProductsData'
import { useLanguage } from '../../../hooks/useLanguage'
import { buildProductDescriptionBundle } from '../../../utils/businessSaathiPricing'

/**
 * Seller-driven Bilingual Product Description Writer generating English & Odia titles,
 * descriptions, highlights, and packaging notes strictly from supplied inputs.
 */
export function SaathiDescriptionWriter({ sellerContext, onSendToChat }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [nameEn, setNameEn] = useState('Traditional Sesame Arisa Pitha')
  const [nameOr, setNameOr] = useState('ପାରମ୍ପରିକ ରାଶି ଆରିସା ପିଠା')
  const [category, setCategory] = useState('Traditional Pithas')
  const [ingredients, setIngredients] = useState('Raw rice flour, palm jaggery, roasted sesame seeds')
  const [weightSize, setWeightSize] = useState('500 g')
  const [packaging, setPackaging] = useState('Food-grade sealed kraft pouch')
  const [highlights, setHighlights] = useState('Prepared fresh in small batches')
  const [copiedKey, setCopiedKey] = useState('')

  const bundle = useMemo(
    () =>
      buildProductDescriptionBundle({
        nameEn,
        nameOr,
        category,
        ingredients,
        weightSize,
        packaging,
        highlights,
        shgName: sellerContext?.shgName,
        district: sellerContext?.district,
      }),
    [nameEn, nameOr, category, ingredients, weightSize, packaging, highlights, sellerContext?.shgName, sellerContext?.district]
  )

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard?.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 1800)
    } catch {
      setCopiedKey('')
    }
  }

  return (
    <section
      data-bs-description-writer
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-bold text-2xl text-on-surface flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>{t('bs_desc_title')}</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container">
              {t('bs_demo_template_badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('bs_desc_subtitle')}</p>
        </div>
      </div>

      {/* Product Input Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        <div className="space-y-1">
          <label htmlFor="bs-dw-name-en" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_name_en')}
          </label>
          <input
            id="bs-dw-name-en"
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-dw-name-or" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_name_or')}
          </label>
          <input
            id="bs-dw-name-or"
            type="text"
            value={nameOr}
            onChange={(e) => setNameOr(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-dw-cat" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_category')}
          </label>
          <select
            id="bs-dw-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            {SELLER_PRODUCT_CATEGORIES.map((c) => (
              <option key={c.value} value={isOr ? c.labelOr : c.label}>
                {isOr ? c.labelOr : c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-dw-ing" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_ingredients')}
          </label>
          <input
            id="bs-dw-ing"
            type="text"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-dw-weight" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_weight')}
          </label>
          <input
            id="bs-dw-weight"
            type="text"
            value={weightSize}
            onChange={(e) => setWeightSize(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="bs-dw-pack" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_packaging')}
          </label>
          <input
            id="bs-dw-pack"
            type="text"
            value={packaging}
            onChange={(e) => setPackaging(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 lg:col-span-3 space-y-1">
          <label htmlFor="bs-dw-high" className="block text-xs font-semibold text-on-surface">
            {t('bs_dw_highlights')}
          </label>
          <input
            id="bs-dw-high"
            type="text"
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Bilingual Output Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
        <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-primary">
              English Output
            </span>
            <button
              type="button"
              onClick={() => handleCopy('en', `${bundle.titleEn}\n\n${bundle.descriptionEn}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant bg-surface text-[11px] font-semibold cursor-pointer"
            >
              {copiedKey === 'en' ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === 'en' ? t('bs_copied_btn') : t('bs_copy_btn')}</span>
            </button>
          </div>
          <p className="font-title font-semibold text-sm text-on-surface">{bundle.titleEn}</p>
          <p data-bs-dw-out-en className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            {bundle.descriptionEn}
          </p>
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-on-surface-variant">
            {bundle.highlightsEn.map((hl, i) => (
              <li key={i}>{hl}</li>
            ))}
          </ul>
          <p className="text-[11px] text-primary pt-1 border-t border-outline-variant">
            {bundle.packagingTipEn}
          </p>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span lang="or" className="text-xs font-bold text-primary">
              ଓଡ଼ିଆ ବିବରଣୀ (Odia Output)
            </span>
            <button
              type="button"
              onClick={() => handleCopy('or', `${bundle.titleOr}\n\n${bundle.descriptionOr}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant bg-surface text-[11px] font-semibold cursor-pointer"
            >
              {copiedKey === 'or' ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === 'or' ? t('bs_copied_btn') : t('bs_copy_btn')}</span>
            </button>
          </div>
          <p lang="or" className="font-title font-semibold text-sm text-on-surface">{bundle.titleOr}</p>
          <p lang="or" data-bs-dw-out-or className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            {bundle.descriptionOr}
          </p>
          <p lang="or" className="text-[11px] text-primary pt-1 border-t border-outline-variant">
            {bundle.packagingTipOr}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant">
          <Info className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t('bs_honest_claims_note')}</span>
        </span>
        <button
          type="button"
          onClick={() => onSendToChat?.(bundle)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('bs_send_to_chat_btn')}</span>
        </button>
      </div>
    </section>
  )
}
