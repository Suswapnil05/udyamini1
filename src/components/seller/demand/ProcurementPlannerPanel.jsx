import { useState } from 'react'
import { Check, Info, ShoppingBag, XCircle } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

const STATUS_BADGES = {
  recommended: 'bg-tertiary-container text-on-tertiary-container',
  accepted: 'bg-primary-container text-on-primary-container',
  purchased: 'bg-success/15 text-success border border-success/30',
  dismissed: 'bg-surface-container text-on-surface-variant',
}

/**
 * Smart Procurement Planner: allows sellers to accept recommendations, edit quantities,
 * mark materials as purchased with actual prices, and inspect purchase logs.
 * Never places automatic supplier orders.
 */
export function ProcurementPlannerPanel({
  recommendations = [],
  procurementRecords = [],
  onUpdateRecommendation,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [editingQty, setEditingQty] = useState({})
  const [purchaseModalItem, setPurchaseModalItem] = useState(null)
  const [actualPriceInput, setActualPriceInput] = useState('')
  const [supplierInput, setSupplierInput] = useState('')
  const [busyId, setBusyId] = useState('')

  const handleAction = async (rec, nextStatus, extra = {}) => {
    if (!onUpdateRecommendation) return
    setBusyId(rec.id)
    await onUpdateRecommendation({
      recommendation: rec,
      nextStatus,
      editedQty: editingQty[rec.id] ?? rec.editedPurchaseQty ?? rec.recommendedPurchaseQty,
      ...extra,
    })
    setBusyId('')
  }

  return (
    <div className="space-y-gutter-lg">
      <div className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 flex items-start gap-2.5 text-xs text-on-surface-variant">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t('pdem_proc_manual_note')}</p>
      </div>

      {/* Recommendations Table */}
      <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
          <h3 className="font-headline font-semibold text-lg text-on-surface">
            {t('pdem_proc_plan_title')}
          </h3>
          <p className="text-xs text-on-surface-variant">{t('pdem_proc_plan_sub')}</p>
        </div>

        {recommendations.length === 0 ? (
          <div className="p-gutter-lg text-sm text-on-surface-variant">{t('pdem_proc_empty')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
                  <th className="py-3 px-4 font-semibold">{t('pdem_th_ingredient')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_req_vs_avail')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_purchase_qty')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_est_budget')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_proc_date')}</th>
                  <th className="py-3 px-2 font-semibold">{t('sp_th_status')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t('sp_th_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recommendations.map((rec) => {
                  const qtyValue =
                    editingQty[rec.id] !== undefined
                      ? editingQty[rec.id]
                      : String(rec.editedPurchaseQty ?? rec.recommendedPurchaseQty)
                  const estUnit = rec.estimatedUnitPrice
                  const estBudget =
                    estUnit !== null ? Number((Number(qtyValue || 0) * estUnit).toFixed(2)) : null

                  return (
                    <tr key={rec.id} className="hover:bg-surface-container-low/40 align-middle">
                      <td className="py-3 px-4">
                        <div className="font-title font-semibold text-on-surface">
                          {isOr && rec.ingredientNameOr ? rec.ingredientNameOr : rec.ingredientName}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          {rec.demandPeriodLabel}
                        </div>
                      </td>

                      <td className="py-3 px-2 text-xs tabular-nums text-on-surface-variant">
                        <div>
                          Req: <strong>{rec.requiredQuantity}</strong> {rec.unit}
                        </div>
                        <div>
                          Avail: <strong>{rec.availableQuantity}</strong> {rec.unit}
                        </div>
                      </td>

                      <td className="py-3 px-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={qtyValue}
                            disabled={rec.status === 'purchased'}
                            onChange={(e) =>
                              setEditingQty((prev) => ({ ...prev, [rec.id]: e.target.value }))
                            }
                            aria-label={`Purchase quantity for ${rec.ingredientName}`}
                            className="w-20 rounded border border-outline-variant bg-surface-container-low px-2 py-1 text-sm tabular-nums disabled:opacity-60"
                          />
                          <span className="text-xs text-on-surface-variant">{rec.unit}</span>
                        </div>
                      </td>

                      <td className="py-3 px-2 tabular-nums text-sm">
                        {estBudget !== null ? (
                          <div>
                            <div className="font-semibold text-on-surface">
                              ₹{estBudget.toLocaleString('en-IN')}
                            </div>
                            <div className="text-[11px] text-on-surface-variant">
                              @ ₹{estUnit}/{rec.unit}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-on-surface-variant">
                            {isOr ? 'କୋଟେସନ୍ ନାହିଁ' : 'Add quote for budget'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-2 text-xs text-on-surface-variant whitespace-nowrap">
                        {rec.suggestedProcurementDate}
                      </td>

                      <td className="py-3 px-2">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            STATUS_BADGES[rec.status] || STATUS_BADGES.recommended
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        {rec.status !== 'purchased' ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {rec.status !== 'accepted' ? (
                              <button
                                type="button"
                                disabled={busyId === rec.id}
                                onClick={() => handleAction(rec, 'accepted')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-primary text-primary hover:bg-primary-container/30 text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{isOr ? 'ଗ୍ରହଣ' : 'Accept'}</span>
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={busyId === rec.id}
                              onClick={() => {
                                setPurchaseModalItem(rec)
                                setActualPriceInput(
                                  rec.estimatedUnitPrice !== null ? String(rec.estimatedUnitPrice) : ''
                                )
                                setSupplierInput(rec.supplierName || '')
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary hover:opacity-90 text-xs font-semibold cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>{isOr ? 'କିଣାଗଲା' : 'Mark Purchased'}</span>
                            </button>
                            {rec.status !== 'dismissed' ? (
                              <button
                                type="button"
                                disabled={busyId === rec.id}
                                onClick={() => handleAction(rec, 'dismissed')}
                                aria-label="Dismiss recommendation"
                                className="p-1 text-on-surface-variant hover:text-secondary cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-primary font-medium">
                            {rec.actualPurchasePrice !== null
                              ? `₹${rec.actualPurchasePrice}/${rec.unit}`
                              : 'Logged'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Mark Purchased Inline Confirmation */}
      {purchaseModalItem ? (
        <section className="bg-surface border-2 border-primary rounded-2xl p-gutter-lg space-y-3 shadow-sm">
          <h4 className="font-headline font-semibold text-base text-on-surface">
            {isOr ? 'ପ୍ରକୃତ କ୍ରୟ ମୂଲ୍ୟ ଲେଖନ୍ତୁ' : 'Record Actual Purchase'}:{' '}
            {purchaseModalItem.ingredientName}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              min="0"
              step="0.01"
              value={actualPriceInput}
              onChange={(e) => setActualPriceInput(e.target.value)}
              placeholder={isOr ? 'ପ୍ରତି ୟୁନିଟ୍ ଦର ₹' : `Actual price per ${purchaseModalItem.unit} (₹)`}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
            />
            <input
              type="text"
              value={supplierInput}
              onChange={(e) => setSupplierInput(e.target.value)}
              placeholder={isOr ? 'ଯୋଗାଣକାରୀ ନାମ' : 'Supplier name (optional)'}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const target = purchaseModalItem
                  setPurchaseModalItem(null)
                  await handleAction(target, 'purchased', {
                    actualPurchasePrice: actualPriceInput,
                    supplierName: supplierInput,
                  })
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                {isOr ? 'ନିଶ୍ଚିତ କରନ୍ତୁ' : 'Confirm Purchase'}
              </button>
              <button
                type="button"
                onClick={() => setPurchaseModalItem(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer"
              >
                {isOr ? 'ବାତିଲ୍' : 'Cancel'}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Recent Purchase Records */}
      {procurementRecords.length > 0 ? (
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
            <h3 className="font-headline font-semibold text-base text-on-surface">
              {t('pdem_proc_records_title')}
            </h3>
          </div>
          <div className="divide-y divide-outline-variant">
            {procurementRecords.map((rec) => (
              <div
                key={rec.id}
                className="px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-semibold text-on-surface">{rec.ingredientName}</span>{' '}
                  <span className="text-on-surface-variant">
                    ({rec.quantityPurchased} {rec.unit}
                    {rec.supplierName ? ` • ${rec.supplierName}` : ''})
                  </span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="font-semibold text-primary">
                    ₹{Number(rec.totalSpent).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-on-surface-variant">{rec.purchasedDate}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
