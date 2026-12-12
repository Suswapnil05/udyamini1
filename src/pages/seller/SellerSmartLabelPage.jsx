import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Download, FileText, Info, Printer, QrCode, Save } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import {
  LABEL_SIZE_PRESETS,
  LABEL_TEMPLATES,
  NUTRITION_FIELDS,
} from '../../data/labelTemplatesData'
import { readAllSellerProducts } from '../../data/sellerProductsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchLabelTemplates,
  fetchSavedLabelsForShg,
  saveProductLabelRecord,
} from '../../services/labelGeneratorService'
import { fetchSellerProductsForShg } from '../../services/sellerBackendService'
import {
  buildPublicProductQrUrl,
  exportLabelPdf,
  generateQrDataUrl,
  renderHighResLabelPng,
  validateNutritionFacts,
} from '../../utils/labelExportUtils'

/**
 * Smart Printable Label Generator (/seller/instant-studio/labels)
 * Generates FSSAI-aware food & craft labels with verified nutritional tables,
 * stable public product QR codes, high-res PNG previews, single PDFs, and A4 sticker sheets.
 */
export function SellerSmartLabelPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const { useBackend, user, activeApp, activeAppId, activeShgId } = useActiveSellerWorkspace()
  const shgScopeId = activeShgId || activeAppId || 'local'

  const [templates, setTemplates] = useState(LABEL_TEMPLATES)
  const [products, setProducts] = useState([])
  const [savedLabels, setSavedLabels] = useState([])

  const [selectedProductId, setSelectedProductId] = useState('')
  const [label, setLabel] = useState(() => ({
    templateSlug: 'traditional-food',
    sizePreset: 'medium',
    widthMm: 85,
    heightMm: 55,
    productNameEn: '',
    productNameOr: '',
    shgName: activeApp?.shgName || '',
    productSlug: 'arisa-pitha',
    netQuantity: '',
    mrp: '',
    mfgDate: '',
    bestBeforeDate: '',
    expiryDate: '',
    batchNumber: '',
    ingredients: '',
    allergenDeclarations: '',
    storageInstructions: '',
    packerDetails: '',
    supportContact: '',
    fssaiDeclarationVerified: false,
  }))

  const [nutrition, setNutrition] = useState({
    servingSize: '100 g',
    energyKcal: '',
    proteinG: '',
    carbohydratesG: '',
    totalSugarsG: '',
    addedSugarsG: '',
    totalFatG: '',
    saturatedFatG: '',
    transFatG: '',
    sodiumMg: '',
    dataSource: 'seller_verified',
    isSellerVerified: false,
  })

  const [qrDataUrl, setQrDataUrl] = useState('')
  const [labelPngUrl, setLabelPngUrl] = useState('')
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchLabelTemplates(),
      fetchSavedLabelsForShg(shgScopeId),
      useBackend && activeShgId
        ? fetchSellerProductsForShg(activeShgId)
        : Promise.resolve(readAllSellerProducts()),
    ]).then(([tplList, lblList, prodList]) => {
      if (!active) return
      setTemplates(tplList)
      setSavedLabels(lblList)
      setProducts(prodList)
      if (prodList[0]) {
        const p = prodList[0]
        setSelectedProductId(p.id)
        setLabel((prev) => ({
          ...prev,
          productNameEn: prev.productNameEn || p.nameEn || '',
          productNameOr: prev.productNameOr || p.nameOr || '',
          shgName: prev.shgName || activeApp?.shgName || '',
          productSlug: p.slug || p.id || 'arisa-pitha',
          netQuantity: prev.netQuantity || p.weightSize || '',
          mrp: prev.mrp || String(p.price || ''),
          ingredients: prev.ingredients || p.ingredients || '',
          storageInstructions: prev.storageInstructions || p.shelfLife || '',
        }))
      }
    })
    return () => {
      active = false
    }
  }, [shgScopeId, useBackend, activeShgId, activeApp?.shgName])

  const activeTemplate = useMemo(
    () => templates.find((tpl) => tpl.slug === label.templateSlug) || templates[0],
    [templates, label.templateSlug]
  )
  const isFoodTemplate = Boolean(activeTemplate?.isFoodTemplate)
  const nutritionErrors = useMemo(
    () => validateNutritionFacts(nutrition, isFoodTemplate),
    [nutrition, isFoodTemplate]
  )

  const qrUrl = useMemo(() => buildPublicProductQrUrl(label.productSlug), [label.productSlug])

  useEffect(() => {
    let active = true
    generateQrDataUrl(qrUrl, 320).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl)
    })
    return () => {
      active = false
    }
  }, [qrUrl])

  useEffect(() => {
    if (!qrDataUrl) return undefined
    let active = true
    const timer = window.setTimeout(() => {
      renderHighResLabelPng({
        label,
        nutrition,
        isFoodTemplate,
        qrDataUrl,
      }).then((png) => {
        if (active) setLabelPngUrl(png)
      })
    }, 150)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [label, nutrition, isFoodTemplate, qrDataUrl])

  const handleSelectProduct = (prodId) => {
    setSelectedProductId(prodId)
    const p = products.find((item) => item.id === prodId)
    if (!p) return
    const nextTemplate =
      p.category === 'pickles'
        ? 'pickle-condiment'
        : p.category === 'pitha' || p.category === 'sweets'
          ? 'pitha-sweets'
          : p.category === 'badi'
            ? 'badi-papad'
            : p.category === 'pattachitra'
              ? 'pattachitra-tag'
              : p.category === 'handicrafts' || p.category === 'artifacts'
                ? 'handicraft-tag'
                : 'general-product'
    setLabel((prev) => ({
      ...prev,
      templateSlug: nextTemplate,
      productNameEn: p.nameEn || '',
      productNameOr: p.nameOr || '',
      productSlug: p.slug || p.id,
      netQuantity: p.weightSize || '',
      mrp: String(p.price || ''),
      ingredients: p.ingredients || '',
      storageInstructions: p.shelfLife || '',
    }))
  }

  const handlePresetChange = (presetId) => {
    const preset = LABEL_SIZE_PRESETS.find((s) => s.id === presetId)
    setLabel((prev) => ({
      ...prev,
      sizePreset: presetId,
      widthMm: preset && presetId !== 'custom' ? preset.widthMm : prev.widthMm,
      heightMm: preset && presetId !== 'custom' ? preset.heightMm : prev.heightMm,
    }))
  }

  const canExportFood =
    !isFoodTemplate ||
    (Object.keys(nutritionErrors).length === 0 && Boolean(label.fssaiDeclarationVerified))

  const handleSaveLabel = async () => {
    if (!canExportFood) {
      setFeedback(t('lbl_err_verify_fssai'))
      return
    }
    setSaving(true)
    setFeedback('')
    const res = await saveProductLabelRecord({
      userId: user?.id,
      shgId: shgScopeId,
      productId: selectedProductId || null,
      label: { ...label, qrUrl },
      nutrition,
      isFoodTemplate,
    })
    setSaving(false)
    if (res.ok) {
      setFeedback(t('lbl_msg_saved'))
      const updated = await fetchSavedLabelsForShg(shgScopeId)
      setSavedLabels(updated)
    } else {
      setFeedback(res.error || 'Failed to save label')
    }
  }

  const handleExportPdf = (mode) => {
    if (!labelPngUrl || !canExportFood) {
      setFeedback(t('lbl_err_verify_fssai'))
      return
    }
    const result = exportLabelPdf({
      labelPngDataUrl: labelPngUrl,
      widthMm: label.widthMm,
      heightMm: label.heightMm,
      mode,
      filename: `${label.productSlug || 'udyamini'}-${mode}.pdf`,
    })
    setFeedback(
      mode === 'a4_sheet'
        ? `Exported A4 sticker sheet PDF (${result.totalPerPage} labels/page: ${result.cols} × ${result.rows}).`
        : `Exported single label PDF (${label.widthMm} × ${label.heightMm} mm).`
    )
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col gap-2 pb-gutter-md border-b border-outline-variant">
        <Link
          to="/seller/instant-studio"
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('lbl_back_studio')}</span>
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {t('lbl_title')}
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant">{t('lbl_subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleExportPdf('single')}
              className="gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>{t('lbl_export_single_pdf')}</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => handleExportPdf('a4_sheet')}
              className="gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>{t('lbl_export_a4_pdf')}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* FSSAI Non-Certification Truth Notice */}
      <div className="rounded-xl border border-mustard bg-tertiary-container/50 px-4 py-3 flex items-start gap-2.5 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t('lbl_fssai_disclaimer')}</p>
      </div>

      {feedback ? (
        <div
          role="status"
          className="rounded-xl border border-primary/40 bg-primary-container/30 px-4 py-2.5 text-xs font-medium text-on-surface"
        >
          {feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Template & Label Form */}
        <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lbl-product" className="block text-xs font-semibold mb-1">
                {t('pdem_select_product')}
              </label>
              <select
                id="lbl-product"
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                <option value="">{isOr ? 'ସାମଗ୍ରୀ ବାଛନ୍ତୁ' : 'Custom / Manual entry'}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lbl-template" className="block text-xs font-semibold mb-1">
                {t('lbl_template')}
              </label>
              <select
                id="lbl-template"
                value={label.templateSlug}
                onChange={(e) => setLabel({ ...label, templateSlug: e.target.value })}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {templates.map((tpl) => (
                  <option key={tpl.slug} value={tpl.slug}>
                    {isOr ? tpl.nameOr : tpl.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Size & Physical Dimensions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="lbl-size" className="block text-xs font-semibold mb-1">
                {t('lbl_size_preset')}
              </label>
              <select
                id="lbl-size"
                value={label.sizePreset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              >
                {LABEL_SIZE_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lbl-w" className="block text-xs font-semibold mb-1">
                Width (mm)
              </label>
              <input
                id="lbl-w"
                type="number"
                min="25"
                max="300"
                value={label.widthMm}
                onChange={(e) =>
                  setLabel({ ...label, sizePreset: 'custom', widthMm: e.target.value })
                }
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="lbl-h" className="block text-xs font-semibold mb-1">
                Height (mm)
              </label>
              <input
                id="lbl-h"
                type="number"
                min="25"
                max="300"
                value={label.heightMm}
                onChange={(e) =>
                  setLabel({ ...label, sizePreset: 'custom', heightMm: e.target.value })
                }
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Core Packaging Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={label.productNameEn}
              onChange={(e) => setLabel({ ...label, productNameEn: e.target.value })}
              placeholder="Product Name (English)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.productNameOr}
              onChange={(e) => setLabel({ ...label, productNameOr: e.target.value })}
              placeholder="ସାମଗ୍ରୀ ନାମ (ଓଡ଼ିଆ)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.shgName}
              onChange={(e) => setLabel({ ...label, shgName: e.target.value })}
              placeholder="SHG Name"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.productSlug}
              onChange={(e) => setLabel({ ...label, productSlug: e.target.value })}
              placeholder="Public Product Slug (for QR URL)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.netQuantity}
              onChange={(e) => setLabel({ ...label, netQuantity: e.target.value })}
              placeholder="Net Quantity (e.g. 500 g)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              value={label.mrp}
              onChange={(e) => setLabel({ ...label, mrp: e.target.value })}
              placeholder="MRP (₹)"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
            />
            <input
              type="text"
              value={label.batchNumber}
              onChange={(e) => setLabel({ ...label, batchNumber: e.target.value })}
              placeholder="Batch / Lot Number"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.supportContact}
              onChange={(e) => setLabel({ ...label, supportContact: e.target.value })}
              placeholder="Customer Support Contact"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
          </div>

          {/* Dates & Food-Specific Ingredients/Allergens */}
          {isFoodTemplate ? (
            <div className="space-y-3 pt-2 border-t border-outline-variant">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="text-xs">
                  <span className="block font-semibold mb-1">Mfg / Packing Date</span>
                  <input
                    type="date"
                    value={label.mfgDate}
                    onChange={(e) => setLabel({ ...label, mfgDate: e.target.value })}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs">
                  <span className="block font-semibold mb-1">Best-Before Date</span>
                  <input
                    type="date"
                    value={label.bestBeforeDate}
                    onChange={(e) => setLabel({ ...label, bestBeforeDate: e.target.value })}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs">
                  <span className="block font-semibold mb-1">Expiry Date</span>
                  <input
                    type="date"
                    value={label.expiryDate}
                    onChange={(e) => setLabel({ ...label, expiryDate: e.target.value })}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-sm"
                  />
                </label>
              </div>

              <input
                type="text"
                value={label.ingredients}
                onChange={(e) => setLabel({ ...label, ingredients: e.target.value })}
                placeholder="Verified Ingredients (never invented automatically)"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={label.allergenDeclarations}
                onChange={(e) => setLabel({ ...label, allergenDeclarations: e.target.value })}
                placeholder="Allergen Declarations (e.g. Contains Sesame, Milk)"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
              />

              {/* Nutrition Section */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-on-surface">
                    {t('lbl_nutrition_heading')}
                  </span>
                  <select
                    aria-label="Nutrition data source"
                    value={nutrition.dataSource}
                    onChange={(e) => setNutrition({ ...nutrition, dataSource: e.target.value })}
                    className="rounded border border-outline-variant bg-surface px-2 py-1 text-xs"
                  >
                    <option value="seller_verified">Seller Verified</option>
                    <option value="lab_tested">Lab Tested</option>
                    <option value="recipe_estimate">Recipe Estimate (Unverified)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <label className="text-[11px]">
                    <span className="block font-medium">Serving Size</span>
                    <input
                      type="text"
                      value={nutrition.servingSize}
                      onChange={(e) => setNutrition({ ...nutrition, servingSize: e.target.value })}
                      className="w-full rounded border border-outline-variant bg-surface px-2 py-1 text-xs"
                    />
                  </label>
                  {NUTRITION_FIELDS.map((nf) => (
                    <label key={nf.key} className="text-[11px]">
                      <span className="block font-medium">
                        {nf.label} ({nf.unit})
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={nutrition[nf.key]}
                        onChange={(e) => setNutrition({ ...nutrition, [nf.key]: e.target.value })}
                        className={`w-full rounded border bg-surface px-2 py-1 text-xs tabular-nums ${
                          nutritionErrors[nf.key] ? 'border-error' : 'border-outline-variant'
                        }`}
                      />
                      {nutritionErrors[nf.key] ? (
                        <span className="text-[10px] text-error">{nutritionErrors[nf.key]}</span>
                      ) : null}
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-start gap-2 text-xs font-semibold text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={label.fssaiDeclarationVerified}
                  onChange={(e) =>
                    setLabel({ ...label, fssaiDeclarationVerified: e.target.checked })
                  }
                  className="accent-primary mt-0.5"
                />
                <span>{t('lbl_verify_fssai_checkbox')}</span>
              </label>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={label.storageInstructions}
              onChange={(e) => setLabel({ ...label, storageInstructions: e.target.value })}
              placeholder="Storage / Care Instructions"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={label.packerDetails}
              onChange={(e) => setLabel({ ...label, packerDetails: e.target.value })}
              placeholder="Packer / Workshop Details"
              className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
            />
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={saving}
            onClick={handleSaveLabel}
            className="gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? t('pdem_saving') : t('lbl_btn_save')}</span>
          </Button>
        </div>

        {/* Right: Live High-Res Print Preview & QR Details */}
        <div className="lg:col-span-5 space-y-4">
          <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-semibold text-lg text-on-surface">
                {t('lbl_preview_title')}
              </h2>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {label.widthMm} × {label.heightMm} mm
              </span>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3 flex items-center justify-center min-h-[220px]">
              {labelPngUrl ? (
                <img
                  src={labelPngUrl}
                  alt="High-resolution printable label preview"
                  className="max-w-full max-h-80 object-contain shadow-sm"
                />
              ) : (
                <span className="text-xs text-on-surface-variant">Generating preview...</span>
              )}
            </div>

            {labelPngUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <a
                  href={labelPngUrl}
                  download={`${label.productSlug || 'udyamini'}-label.png`}
                  className="inline-flex items-center gap-1.5 text-primary font-semibold hover:underline"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('lbl_download_png')}</span>
                </a>
                <span className="inline-flex items-center gap-1 text-on-surface-variant">
                  <QrCode className="w-3.5 h-3.5 text-primary" />
                  <span className="truncate max-w-[200px]">{qrUrl}</span>
                </span>
              </div>
            ) : null}
          </section>

          {savedLabels.length > 0 ? (
            <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-2 shadow-sm">
              <h3 className="font-headline font-semibold text-base text-on-surface">
                {t('lbl_saved_title')} ({savedLabels.length})
              </h3>
              <div className="divide-y divide-outline-variant max-h-48 overflow-y-auto text-xs">
                {savedLabels.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between">
                    <span className="font-semibold">
                      {item.product_name_en || item.productNameEn}
                    </span>
                    <span className="text-on-surface-variant">
                      {item.width_mm || item.widthMm}×{item.height_mm || item.heightMm} mm
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}
