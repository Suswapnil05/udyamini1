import { useState } from 'react'
import { AlertTriangle, PlusCircle, TrendingUp } from 'lucide-react'
import { MEASUREMENT_UNITS } from '../../../data/predictiveDemandData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'

const SOURCE_LABELS = {
  seller_quotation: { en: 'Seller Quotation', or: 'ବିକ୍ରେତା କୋଟେସନ୍' },
  observed_market: { en: 'Observed Price', or: 'ବଜାର ଦର' },
  actual_purchase: { en: 'Actual Purchase', or: 'ପ୍ରକୃତ କ୍ରୟ' },
}

/**
 * Raw material price monitoring & inflation risk alerts panel.
 * Distinguishes recorded quotations/observed price changes from forecast risk advisories.
 */
export function PriceTrendMonitorPanel({ priceHistory = [], alerts = [], onAddPriceQuote }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [form, setForm] = useState(() => ({
    ingredientName: '',
    supplierName: '',
    location: '',
    unit: 'kg',
    previousPrice: '',
    currentPrice: '',
    observedDate: new Date().toISOString().slice(0, 10),
    priceSource: 'seller_quotation',
  }))
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.ingredientName.trim() || !form.currentPrice || !onAddPriceQuote) return
    setSaving(true)
    setFeedback('')
    const res = await onAddPriceQuote(form)
    setSaving(false)
    if (res?.ok) {
      setForm({
        ingredientName: '',
        supplierName: '',
        location: '',
        unit: 'kg',
        previousPrice: '',
        currentPrice: '',
        observedDate: new Date().toISOString().slice(0, 10),
        priceSource: 'seller_quotation',
      })
      setFeedback(t('pdem_quote_saved'))
    } else {
      setFeedback(res?.error || 'Failed to record price observation')
    }
  }

  return (
    <div className="space-y-gutter-lg">
      {/* Active Alerts */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
        <div className="flex items-center gap-2 border-b border-outline-variant pb-3">
          <AlertTriangle className="w-5 h-5 text-secondary" aria-hidden="true" />
          <div>
            <h3 className="font-headline font-semibold text-lg text-on-surface">
              {t('pdem_alerts_title')}
            </h3>
            <p className="text-xs text-on-surface-variant">{t('pdem_alerts_sub')}</p>
          </div>
        </div>

        {alerts.length === 0 ? (
          <p className="text-sm text-on-surface-variant">{t('pdem_alerts_none')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-xl border p-3.5 space-y-1 ${
                  alert.severity === 'high'
                    ? 'border-secondary bg-secondary-container/40'
                    : 'border-mustard bg-tertiary-container/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title font-semibold text-sm text-on-surface">
                    {isOr ? alert.titleOr : alert.titleEn}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-surface border border-outline-variant text-on-surface-variant">
                    {alert.classification.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  {isOr ? alert.messageOr : alert.messageEn}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Add Supplier Quotation Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
        >
          <div className="border-b border-outline-variant pb-3">
            <h3 className="font-headline font-semibold text-lg text-on-surface">
              {t('pdem_quote_form_title')}
            </h3>
            <p className="text-xs text-on-surface-variant">{t('pdem_quote_form_sub')}</p>
          </div>

          {feedback ? (
            <div className="rounded-lg border border-primary/40 bg-primary-container/30 px-3 py-2 text-xs text-on-surface">
              {feedback}
            </div>
          ) : null}

          <input
            type="text"
            required
            value={form.ingredientName}
            onChange={(e) => setForm({ ...form, ingredientName: e.target.value })}
            placeholder={isOr ? 'ଉପାଦାନ ନାମ (ଯଥା: ରାଶି)' : 'Ingredient name (e.g. Sesame seeds)'}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={form.supplierName}
              onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
              placeholder={isOr ? 'ଯୋଗାଣକାରୀ ନାମ' : 'Supplier name'}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder={isOr ? 'ସ୍ଥାନ / ଜିଲ୍ଲା' : 'Location / Mandi'}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.previousPrice}
              onChange={(e) => setForm({ ...form, previousPrice: e.target.value })}
              placeholder={isOr ? 'ପୂର୍ବ ଦର ₹' : 'Prev price ₹'}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
            />
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={form.currentPrice}
              onChange={(e) => setForm({ ...form, currentPrice: e.target.value })}
              placeholder={isOr ? 'ବର୍ତ୍ତମାନ ଦର ₹' : 'Curr price ₹'}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
            />
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-2 py-2 text-sm"
            >
              {MEASUREMENT_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={form.observedDate}
              onChange={(e) => setForm({ ...form, observedDate: e.target.value })}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <select
              value={form.priceSource}
              onChange={(e) => setForm({ ...form, priceSource: e.target.value })}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-2 py-2 text-sm"
            >
              <option value="seller_quotation">{isOr ? 'ବିକ୍ରେତା କୋଟେସନ୍' : 'Seller Quotation'}</option>
              <option value="observed_market">{isOr ? 'ବଜାର ଦର ପର୍ଯ୍ୟବେକ୍ଷଣ' : 'Observed Market'}</option>
            </select>
          </div>

          <Button type="submit" variant="primary" size="md" disabled={saving} className="w-full gap-1.5">
            <PlusCircle className="w-4 h-4" />
            <span>{saving ? t('pdem_saving') : t('pdem_save_quote')}</span>
          </Button>
        </form>

        {/* Price History Table */}
        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" aria-hidden="true" />
            <h3 className="font-headline font-semibold text-lg text-on-surface">
              {t('pdem_price_hist_title')}
            </h3>
          </div>

          {priceHistory.length === 0 ? (
            <div className="p-gutter-lg text-sm text-on-surface-variant">
              {t('pdem_price_hist_empty')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
                    <th className="py-3 px-4 font-semibold">{t('pdem_th_ingredient')}</th>
                    <th className="py-3 px-2 font-semibold">{t('pdem_th_supplier')}</th>
                    <th className="py-3 px-2 font-semibold">{t('pdem_th_price_diff')}</th>
                    <th className="py-3 px-2 font-semibold">{t('pdem_th_source')}</th>
                    <th className="py-3 px-4 font-semibold">{t('pdem_th_date')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {priceHistory.map((row) => {
                    const srcLabel = SOURCE_LABELS[row.priceSource] || SOURCE_LABELS.seller_quotation
                    const pct =
                      row.priceChangePct !== null && row.priceChangePct !== undefined
                        ? Number(row.priceChangePct)
                        : null
                    return (
                      <tr key={row.id} className="hover:bg-surface-container-low/40">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-on-surface">{row.ingredientName}</div>
                          <div className="text-[11px] text-on-surface-variant">per {row.unit}</div>
                        </td>
                        <td className="py-3 px-2 text-xs text-on-surface-variant">
                          <div>{row.supplierName || '—'}</div>
                          {row.location ? <div>{row.location}</div> : null}
                        </td>
                        <td className="py-3 px-2 tabular-nums">
                          <div className="font-semibold text-on-surface">₹{row.currentPrice}</div>
                          {row.previousPrice !== null && row.previousPrice !== undefined ? (
                            <div className="text-[11px] text-on-surface-variant">
                              Prev ₹{row.previousPrice}{' '}
                              {pct !== null ? (
                                <span
                                  className={`font-semibold ${
                                    pct > 0 ? 'text-secondary' : 'text-primary'
                                  }`}
                                >
                                  ({pct > 0 ? `+${pct}%` : `${pct}%`})
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 px-2 text-xs">
                          <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline-variant">
                            {isOr ? srcLabel.or : srcLabel.en}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-on-surface-variant whitespace-nowrap">
                          {row.observedDate}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
