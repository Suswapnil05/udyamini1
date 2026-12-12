import { useState } from 'react'
import { Plus, Save, Sparkles, Trash2 } from 'lucide-react'
import { MEASUREMENT_UNITS, STARTER_RECIPE_TEMPLATES } from '../../../data/predictiveDemandData'
import { useLanguage } from '../../../hooks/useLanguage'
import { Button } from '../../ui/Button'

/**
 * Product Recipe (BOM) & SHG Raw Material Inventory manager + Material Requirement Rollup.
 * Separates Total Material Requirement, Available Inventory, and Additional Quantity to Procure.
 */
export function RecipeBomManagerPanel({
  products = [],
  recipes = [],
  inventory = [],
  materialRequirements = [],
  onSaveRecipe,
  onSaveInventory,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [selectedProductId, setSelectedProductId] = useState(() => products[0]?.id || '')
  const activeProdId = selectedProductId || products[0]?.id || ''
  const existingRecipe = recipes.find((r) => String(r.productId) === String(activeProdId))

  const [draftRowsByProduct, setDraftRowsByProduct] = useState({})
  const draftIngredients =
    draftRowsByProduct[activeProdId] ??
    (existingRecipe?.ingredients?.length > 0
      ? existingRecipe.ingredients
      : [{ ingredientName: '', ingredientNameOr: '', quantityPerUnit: '', unit: 'kg', wastagePercent: '0' }])

  const [invForm, setInvForm] = useState({
    ingredientName: '',
    ingredientNameOr: '',
    unit: 'kg',
    currentStock: '',
    minStockLevel: '',
  })
  const [savingRecipe, setSavingRecipe] = useState(false)
  const [savingInv, setSavingInv] = useState(false)
  const [feedback, setFeedback] = useState('')

  const updateIngredients = (nextList) => {
    setDraftRowsByProduct((prev) => ({ ...prev, [activeProdId]: nextList }))
  }

  const handleLoadStarter = (templateKey) => {
    const template = STARTER_RECIPE_TEMPLATES[templateKey]
    if (!template || !activeProdId) return
    updateIngredients(template.map((row) => ({ ...row })))
  }

  const handleSaveBom = async (e) => {
    e.preventDefault()
    if (!activeProdId || !onSaveRecipe) return
    setSavingRecipe(true)
    setFeedback('')
    const res = await onSaveRecipe({
      productId: activeProdId,
      ingredients: draftIngredients,
    })
    setSavingRecipe(false)
    setFeedback(res?.ok ? t('pdem_bom_saved') : res?.error || 'Failed to save recipe')
  }

  const handleSaveInv = async (e) => {
    e.preventDefault()
    if (!invForm.ingredientName.trim() || !onSaveInventory) return
    setSavingInv(true)
    setFeedback('')
    const res = await onSaveInventory(invForm)
    setSavingInv(false)
    if (res?.ok) {
      setInvForm({
        ingredientName: '',
        ingredientNameOr: '',
        unit: 'kg',
        currentStock: '',
        minStockLevel: '',
      })
      setFeedback(t('pdem_inv_saved'))
    } else {
      setFeedback(res?.error || 'Failed to save inventory')
    }
  }

  return (
    <div className="space-y-gutter-lg">
      {feedback ? (
        <div
          role="status"
          className="rounded-xl border border-primary/40 bg-primary-container/30 px-4 py-2.5 text-xs font-medium text-on-surface"
        >
          {feedback}
        </div>
      ) : null}

      {/* 1. BOM Material Requirement Rollup Table */}
      <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
          <h3 className="font-headline font-semibold text-lg text-on-surface">
            {t('pdem_bom_rollup_title')}
          </h3>
          <p className="text-xs text-on-surface-variant">{t('pdem_bom_rollup_sub')}</p>
        </div>

        {materialRequirements.length === 0 ? (
          <div className="p-gutter-lg text-sm text-on-surface-variant">
            {t('pdem_bom_empty')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
                  <th className="py-3 px-4 font-semibold">{t('pdem_th_ingredient')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_total_req')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_avail_inv')}</th>
                  <th className="py-3 px-4 font-semibold">{t('pdem_th_to_procure')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {materialRequirements.map((req) => (
                  <tr key={req.key} className="hover:bg-surface-container-low/40">
                    <td className="py-3 px-4">
                      <div className="font-title font-semibold text-on-surface">
                        {isOr && req.ingredientNameOr ? req.ingredientNameOr : req.ingredientName}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {req.contributingProducts
                          .map((c) => `${c.productName} (${c.unitsToProduce}u)`)
                          .join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-2 font-semibold tabular-nums text-on-surface">
                      {req.totalRequired} {req.unit}
                    </td>
                    <td className="py-3 px-2 tabular-nums text-on-surface-variant">
                      {req.availableStock} {req.unit}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                          req.toProcure > 0
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-primary-container text-on-primary-container'
                        }`}
                      >
                        {req.toProcure} {req.unit}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* 2. Product Recipe / BOM Editor */}
        <form
          onSubmit={handleSaveBom}
          className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
            <div>
              <h3 className="font-headline font-semibold text-lg text-on-surface">
                {t('pdem_recipe_editor_title')}
              </h3>
              <p className="text-xs text-on-surface-variant">{t('pdem_recipe_editor_sub')}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadStarter('arisa')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/40 text-primary hover:bg-surface-container text-xs font-medium cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Arisa Template</span>
              </button>
              <button
                type="button"
                onClick={() => handleLoadStarter('manda')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/40 text-primary hover:bg-surface-container text-xs font-medium cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manda Template</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bom-product-select" className="font-label text-label-lg text-on-surface">
              {t('pdem_select_product')}
            </label>
            <select
              id="bom-product-select"
              value={activeProdId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              {products.length === 0 ? (
                <option value="">{t('pdem_no_products')}</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isOr && p.nameOr ? p.nameOr : p.nameEn}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-2">
            {draftIngredients.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-surface-container-low border border-outline-variant rounded-xl p-2.5"
              >
                <input
                  type="text"
                  value={row.ingredientName}
                  onChange={(e) =>
                    updateIngredients(
                      draftIngredients.map((item, i) =>
                        i === idx ? { ...item, ingredientName: e.target.value } : item
                      )
                    )
                  }
                  placeholder={isOr ? 'ଉପାଦାନ ନାମ (ଯଥା: ଚାଉଳ ଚୂନା)' : 'Ingredient (e.g. Rice flour)'}
                  className="sm:col-span-4 rounded border border-outline-variant bg-surface px-2.5 py-1.5 text-sm"
                />
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={row.quantityPerUnit}
                  onChange={(e) =>
                    updateIngredients(
                      draftIngredients.map((item, i) =>
                        i === idx ? { ...item, quantityPerUnit: e.target.value } : item
                      )
                    )
                  }
                  placeholder={isOr ? 'ପରିମାଣ/ୟୁନିଟ୍' : 'Qty / unit'}
                  className="sm:col-span-3 rounded border border-outline-variant bg-surface px-2.5 py-1.5 text-sm tabular-nums"
                />
                <select
                  value={row.unit || 'kg'}
                  onChange={(e) =>
                    updateIngredients(
                      draftIngredients.map((item, i) =>
                        i === idx ? { ...item, unit: e.target.value } : item
                      )
                    )
                  }
                  className="sm:col-span-2 rounded border border-outline-variant bg-surface px-2 py-1.5 text-sm"
                >
                  {MEASUREMENT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={row.wastagePercent ?? '0'}
                  onChange={(e) =>
                    updateIngredients(
                      draftIngredients.map((item, i) =>
                        i === idx ? { ...item, wastagePercent: e.target.value } : item
                      )
                    )
                  }
                  title={isOr ? 'ଅପଚୟ %' : 'Wastage %'}
                  placeholder="Waste %"
                  className="sm:col-span-2 rounded border border-outline-variant bg-surface px-2 py-1.5 text-sm tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateIngredients(
                      draftIngredients.length > 1
                        ? draftIngredients.filter((_, i) => i !== idx)
                        : [{ ingredientName: '', quantityPerUnit: '', unit: 'kg', wastagePercent: '0' }]
                    )
                  }
                  aria-label="Remove ingredient"
                  className="sm:col-span-1 inline-flex items-center justify-center p-1.5 text-secondary hover:text-error cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                updateIngredients([
                  ...draftIngredients,
                  { ingredientName: '', ingredientNameOr: '', quantityPerUnit: '', unit: 'kg', wastagePercent: '0' },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('pdem_add_ingredient')}</span>
            </button>

            <Button type="submit" variant="primary" size="md" disabled={savingRecipe || !activeProdId}>
              <Save className="w-4 h-4" />
              <span>{savingRecipe ? t('pdem_saving') : t('pdem_save_recipe')}</span>
            </Button>
          </div>
        </form>

        {/* 3. Raw Material Inventory Manager */}
        <div className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
          <div className="border-b border-outline-variant pb-3">
            <h3 className="font-headline font-semibold text-lg text-on-surface">
              {t('pdem_inv_title')}
            </h3>
            <p className="text-xs text-on-surface-variant">{t('pdem_inv_sub')}</p>
          </div>

          <form onSubmit={handleSaveInv} className="space-y-3">
            <input
              type="text"
              required
              value={invForm.ingredientName}
              onChange={(e) => setInvForm({ ...invForm, ingredientName: e.target.value })}
              placeholder={isOr ? 'ଉପାଦାନ ନାମ' : 'Ingredient name (e.g. Rice flour)'}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={invForm.currentStock}
                onChange={(e) => setInvForm({ ...invForm, currentStock: e.target.value })}
                placeholder={isOr ? 'ଷ୍ଟକ୍' : 'Stock'}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
              />
              <select
                value={invForm.unit}
                onChange={(e) => setInvForm({ ...invForm, unit: e.target.value })}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-2 py-2 text-sm"
              >
                {MEASUREMENT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                value={invForm.minStockLevel}
                onChange={(e) => setInvForm({ ...invForm, minStockLevel: e.target.value })}
                placeholder={isOr ? 'ସର୍ବନିମ୍ନ' : 'Min level'}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <Button type="submit" variant="outline" size="md" disabled={savingInv} className="w-full">
              {savingInv ? t('pdem_saving') : t('pdem_save_inv')}
            </Button>
          </form>

          {inventory.length > 0 ? (
            <div className="divide-y divide-outline-variant border-t border-outline-variant pt-2 max-h-60 overflow-y-auto">
              {inventory.map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-on-surface">{item.ingredientName}</span>
                    <span className="ml-2 text-on-surface-variant">
                      ({isOr ? 'ସର୍ବନିମ୍ନ:' : 'Min:'} {item.minStockLevel} {item.unit})
                    </span>
                  </div>
                  <span className="font-semibold tabular-nums text-primary">
                    {item.currentStock} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
