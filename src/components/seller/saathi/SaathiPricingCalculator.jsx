import { Calculator, Info, MessageSquarePlus, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  DEFAULT_PRICING_INPUTS,
  evaluateSmartPricing,
} from '../../../utils/businessSaathiPricing'

const FIELD_DEFS = [
  { id: 'rawMaterialCost', labelKey: 'bs_price_raw', step: '1', min: '0' },
  { id: 'labourCost', labelKey: 'bs_price_labour', step: '1', min: '0' },
  { id: 'packagingCost', labelKey: 'bs_price_packaging', step: '1', min: '0' },
  { id: 'transportCost', labelKey: 'bs_price_transport', step: '1', min: '0' },
  { id: 'otherExpenses', labelKey: 'bs_price_other', step: '1', min: '0' },
  { id: 'unitsProduced', labelKey: 'bs_price_units', step: '1', min: '1' },
  { id: 'desiredMarginPercent', labelKey: 'bs_price_margin', step: '1', min: '0', max: '89' },
]

/**
 * Interactive client-side Smart Pricing Calculator with transparent formulas,
 * input validation, clear Estimate badges, and optional Chat integration.
 */
export function SaathiPricingCalculator({ onAskInChat }) {
  const { t } = useLanguage()
  const [inputs, setInputs] = useState(DEFAULT_PRICING_INPUTS)

  const result = useMemo(() => evaluateSmartPricing(inputs), [inputs])
  const { valid, errors, estimate } = result

  const handleFieldChange = (id, val) => {
    setInputs((prev) => ({ ...prev, [id]: val }))
  }

  return (
    <section
      data-bs-pricing-calculator
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline font-bold text-2xl text-on-surface flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>{t('bs_price_title')}</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container border border-mustard text-[11px] font-bold uppercase tracking-wide text-on-tertiary-container">
              {t('bs_estimate_badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('bs_price_subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => setInputs(DEFAULT_PRICING_INPUTS)}
          data-bs-pricing-reset
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('bs_reset_btn')}</span>
        </button>
      </div>

      {/* 7 Pricing Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {FIELD_DEFS.map((field) => {
          const errKey = errors[field.id]
          return (
            <div key={field.id} className="space-y-1">
              <label
                htmlFor={`bs-${field.id}`}
                className="block text-xs font-semibold text-on-surface"
              >
                {t(field.labelKey)}
              </label>
              <input
                id={`bs-${field.id}`}
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={inputs[field.id]}
                onChange={(e) => handleFieldChange(field.id, e.target.value)}
                data-bs-price-input={field.id}
                className={`w-full min-h-[42px] px-3 rounded-lg border bg-surface text-sm text-on-surface tabular-nums focus:outline-none ${
                  errKey
                    ? 'border-error focus:border-error'
                    : 'border-outline focus:border-primary'
                }`}
              />
              {errKey ? (
                <p data-bs-price-err={field.id} className="text-[11px] text-error font-medium">
                  {t(errKey)}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Calculated Estimates Output */}
      {valid && estimate ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm bg-surface-container rounded-2xl p-gutter-md border border-primary/20">
            <div data-bs-out="totalCost" className="bg-surface rounded-xl p-3 border border-outline-variant">
              <p className="text-xs text-on-surface-variant">{t('bs_out_total_cost')}</p>
              <p className="font-headline font-bold text-2xl text-on-surface tabular-nums mt-0.5">
                ₹{estimate.totalProductionCost.toLocaleString('en-IN')}
              </p>
            </div>

            <div data-bs-out="costPerUnit" className="bg-surface rounded-xl p-3 border border-outline-variant">
              <p className="text-xs text-on-surface-variant">{t('bs_out_unit_cost')}</p>
              <p className="font-headline font-bold text-2xl text-on-surface tabular-nums mt-0.5">
                ₹{estimate.costPerUnit.toLocaleString('en-IN')}
              </p>
            </div>

            <div data-bs-out="suggestedPrice" className="bg-primary-container/50 rounded-xl p-3 border border-primary/30">
              <p className="text-xs font-semibold text-primary">{t('bs_out_suggested_price')}</p>
              <p className="font-headline font-bold text-2xl text-primary tabular-nums mt-0.5">
                ₹{estimate.suggestedSellingPrice.toLocaleString('en-IN')}
              </p>
            </div>

            <div data-bs-out="profitPerUnit" className="bg-surface rounded-xl p-3 border border-outline-variant">
              <p className="text-xs text-on-surface-variant">{t('bs_out_unit_profit')}</p>
              <p className="font-headline font-bold text-2xl text-secondary tabular-nums mt-0.5">
                ₹{estimate.profitPerUnit.toLocaleString('en-IN')}
              </p>
            </div>

            <div data-bs-out="totalProfit" className="bg-tertiary-container/45 rounded-xl p-3 border border-mustard/60">
              <p className="text-xs font-semibold text-on-tertiary-container">{t('bs_out_total_profit')}</p>
              <p className="font-headline font-bold text-2xl text-on-tertiary-container tabular-nums mt-0.5">
                ₹{estimate.totalExpectedProfit.toLocaleString('en-IN')}
              </p>
            </div>

            <div data-bs-out="realizedMargin" className="bg-surface rounded-xl p-3 border border-outline-variant">
              <p className="text-xs text-on-surface-variant">{t('bs_out_margin')}</p>
              <p className="font-headline font-bold text-2xl text-primary tabular-nums mt-0.5">
                {estimate.realizedMarginPercent}%
              </p>
            </div>
          </div>

          {/* Transparent Calculation Formula & Action */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-on-surface-variant leading-relaxed">
              <p className="font-semibold text-on-surface flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>{t('bs_formula_heading')}</span>
              </p>
              <p>{t('bs_formula_explain')}</p>
              <p className="font-medium text-secondary">{t('bs_price_disclaimer')}</p>
            </div>

            <button
              type="button"
              onClick={() => onAskInChat?.(estimate)}
              data-bs-ask-pricing-chat
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 text-xs font-semibold shrink-0 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>{t('bs_ask_pricing_in_chat')}</span>
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
