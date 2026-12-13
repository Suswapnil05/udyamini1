import { useState } from 'react'
import { AlertCircle, CheckCircle2, ImagePlus, Sparkles, Trash2 } from 'lucide-react'
import {
  getDefaultClassificationForCategory,
  SELLER_PRODUCT_CATEGORIES,
  SUBCATEGORIES_BY_CATEGORY,
} from '../../../data/sellerProductsData'
import { QUANTITY_UNITS } from '../../../services/mtoFulfilmentService'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  PRODUCT_IMAGE_MAX_COUNT,
  validateSellerProductForm,
  validateSellerProductImage,
} from '../../../utils/sellerProductValidation'
import { Button } from '../../ui/Button'

/**
 * Reusable Add / Edit Seller Product form with bilingual fields,
 * Odisha categories, multi-image Object URL validation & previews, and Draft/Publish actions.
 */
export function SellerProductForm({ initialData, isEditMode = false, onSave, onDelete }) {
  const { language, t } = useLanguage()
  const [form, setForm] = useState(initialData)
  const [errors, setErrors] = useState({})
  const [imageError, setImageError] = useState('')
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isOr = language === 'or'

  const handleField = (field, value) => {
    const next = { ...form, [field]: value }
    setForm(next)
    if (submitAttempted) {
      setErrors(validateSellerProductForm(next))
    }
  }

  const handleCategoryChange = (nextCategory) => {
    const defaults = !isEditMode ? getDefaultClassificationForCategory(nextCategory) : {}
    const next = {
      ...form,
      category: nextCategory,
      subcategory: '',
      ...defaults,
    }
    setForm(next)
    if (submitAttempted) {
      setErrors(validateSellerProductForm(next))
    }
  }

  const isMadeToOrder = form.fulfillmentType === 'made_to_order'
  const isPerishable = Boolean(form.isPerishable)
  const subcategoryOptions = SUBCATEGORIES_BY_CATEGORY[form.category] || []

  const handleImagesSelect = (event) => {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return

    const existing = Array.isArray(form.images) ? form.images : []
    const remainingSlots = Math.max(0, PRODUCT_IMAGE_MAX_COUNT - existing.length)
    const nextImages = []
    let latestError = ''

    for (const file of files.slice(0, remainingSlots)) {
      const check = validateSellerProductImage(file)
      if (!check.valid) {
        latestError = check.errorKey
        continue
      }
      const objectUrl = URL.createObjectURL(file)
      nextImages.push({
        id: `img-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        previewUrl: objectUrl,
        isLocalObjectUrl: true,
        _rawFile: file,
      })
    }

    setImageError(latestError)
    if (nextImages.length > 0) {
      handleField('images', [...existing, ...nextImages])
    }
    event.target.value = ''
  }

  const handleRemoveImage = (imageId) => {
    const existing = Array.isArray(form.images) ? form.images : []
    const removed = existing.find((item) => item.id === imageId)
    if (removed?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(removed.previewUrl)
    }
    handleField(
      'images',
      existing.filter((item) => item.id !== imageId)
    )
  }

  const handleFillSample = () => {
    setForm((prev) => ({
      ...prev,
      nameEn: 'Traditional Sesame Arisa Pitha',
      nameOr: 'ପାରମ୍ପରିକ ରାଶି ଆରିସା ପିଠା',
      category: 'pitha',
      subcategory: 'Arisa Pitha',
      descriptionEn:
        'Crisp golden rice-flour and organic palm-jaggery rounds coated with toasted white sesame seeds, prepared fresh in small SHG kitchen batches.',
      descriptionOr:
        'ଦେଶୀ ଅରୁଆ ଚାଉଳ ଚୂନା, ଖଜୁରୀ ଗୁଡ଼ ଏବଂ ଭଜା ରାଶିରେ ପ୍ରସ୍ତୁତ ସୁସ୍ୱାଦୁ ଘରୋଇ ଆରିସା ପିଠା।',
      price: '280',
      originalPrice: '320',
      stockQuantity: '18',
      sku: 'SHG-ARISA-500G',
      fulfillmentType: 'made_to_order',
      isPerishable: true,
      preparationTimeDays: '1',
      dispatchTimeDays: '1',
      shelfLifeDays: '15',
      minOrderQuantity: '1',
      ingredients: 'Aged rice flour, palm jaggery, toasted white sesame seeds, cold-pressed oil',
      weightSize: '500g pack (12 pcs)',
      craftDetails: 'Soaked rice stone-milled overnight and slow-fried fresh to order.',
      shelfLife: '14 days in an airtight container at cool room temperature',
      packaging: 'Sealed food-grade kraft box lined with butter paper',
      shippingInfo: 'Sealed food-grade kraft box lined with butter paper; dispatched within 24h.',
    }))
    setErrors({})
    setImageError('')
  }

  const submitWithStatus = (targetStatus) => {
    setSubmitAttempted(true)
    const validationErrors = validateSellerProductForm(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    onSave(form, targetStatus)
  }

  const hasErrors = submitAttempted && Object.keys(errors).length > 0

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-gutter-lg">
      {!isEditMode ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('sp_form_fill_sample')}</span>
          </button>
        </div>
      ) : null}

      {hasErrors ? (
        <div
          role="alert"
          data-sp-form-error
          className="rounded-xl border border-secondary bg-secondary-container/60 px-4 py-3 flex items-center gap-3 text-sm font-medium text-on-secondary-container"
        >
          <AlertCircle className="w-5 h-5 text-secondary shrink-0" />
          <span>{t('sp_err_banner')}</span>
        </div>
      ) : null}

      {/* SECTION 1: BASIC INFORMATION */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
        <h2 className="font-headline font-semibold text-2xl text-on-surface border-b border-outline-variant pb-3">
          {t('sp_sec_basic')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-name-en" className="font-label text-label-lg text-on-surface">
              {t('sp_name_en')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-name-en"
              type="text"
              value={form.nameEn}
              onChange={(e) => handleField('nameEn', e.target.value)}
              placeholder={t('sp_name_en_ph')}
              aria-invalid={Boolean(errors.nameEn)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.nameEn ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.nameEn ? (
              <span className="text-xs font-medium text-secondary">{t(errors.nameEn)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-name-or" className="font-label text-label-lg text-on-surface">
              {t('sp_name_or')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-name-or"
              lang="or"
              type="text"
              value={form.nameOr}
              onChange={(e) => handleField('nameOr', e.target.value)}
              placeholder={t('sp_name_or_ph')}
              aria-invalid={Boolean(errors.nameOr)}
              className={`rounded-lg border px-4 py-2.5 text-odia-body bg-surface-container-low focus:outline-none ${
                errors.nameOr ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.nameOr ? (
              <span className="text-xs font-medium text-secondary">{t(errors.nameOr)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-category" className="font-label text-label-lg text-on-surface">
              {t('sp_category')} <span className="text-secondary">*</span>
            </label>
            <select
              id="sp-category"
              value={form.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              aria-invalid={Boolean(errors.category)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.category ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            >
              <option value="">{t('sp_select_category')}</option>
              {SELLER_PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {isOr ? cat.labelOr : cat.label}
                </option>
              ))}
            </select>
            {errors.category ? (
              <span className="text-xs font-medium text-secondary">{t(errors.category)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-subcategory" className="font-label text-label-lg text-on-surface">
              {isOr ? 'ଉପ-ବର୍ଗ (Subcategory)' : 'Subcategory'}
            </label>
            <select
              id="sp-subcategory"
              value={form.subcategory || ''}
              onChange={(e) => handleField('subcategory', e.target.value)}
              disabled={!form.category}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {form.category
                  ? isOr
                    ? 'ଉପ-ବର୍ଗ ବାଛନ୍ତୁ'
                    : 'Select subcategory'
                  : isOr
                    ? 'ପ୍ରଥମେ ମୁଖ୍ୟ ବର୍ଗ ବାଛନ୍ତୁ'
                    : 'Select main category first'}
              </option>
              {subcategoryOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-desc-en" className="font-label text-label-lg text-on-surface">
              {t('sp_desc_en')} <span className="text-secondary">*</span>
            </label>
            <textarea
              id="sp-desc-en"
              rows={3}
              value={form.descriptionEn}
              onChange={(e) => handleField('descriptionEn', e.target.value)}
              placeholder={t('sp_desc_en_ph')}
              aria-invalid={Boolean(errors.descriptionEn)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.descriptionEn
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.descriptionEn ? (
              <span className="text-xs font-medium text-secondary">{t(errors.descriptionEn)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-desc-or" className="font-label text-label-lg text-on-surface">
              {t('sp_desc_or')} <span className="text-secondary">*</span>
            </label>
            <textarea
              id="sp-desc-or"
              lang="or"
              rows={3}
              value={form.descriptionOr}
              onChange={(e) => handleField('descriptionOr', e.target.value)}
              placeholder={t('sp_desc_or_ph')}
              aria-invalid={Boolean(errors.descriptionOr)}
              className={`rounded-lg border px-4 py-2.5 text-odia-body bg-surface-container-low focus:outline-none ${
                errors.descriptionOr
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.descriptionOr ? (
              <span className="text-xs font-medium text-secondary">{t(errors.descriptionOr)}</span>
            ) : null}
          </div>
        </div>
      </section>

      {/* SECTION 2: FULFILMENT, PERISHABILITY, PRICING & INVENTORY */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
        <h2 className="font-headline font-semibold text-2xl text-on-surface border-b border-outline-variant pb-3">
          {t('sp_sec_pricing')}
        </h2>

        {/* Fulfilment & Perishability Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <fieldset className="rounded-xl border border-outline-variant bg-surface-container-low p-gutter-md space-y-2">
            <legend className="px-1 font-label text-label-lg text-on-surface">
              {isOr ? 'ପ୍ରେରଣ ପ୍ରକାର (Fulfilment Type)' : 'Fulfilment Type'}{' '}
              <span className="text-secondary">*</span>
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label
                className={`flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer text-sm ${
                  !isMadeToOrder
                    ? 'border-primary bg-primary-container/30 text-on-surface'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <input
                  type="radio"
                  name="sp-fulfillment-type"
                  value="in_stock"
                  checked={!isMadeToOrder}
                  onChange={() => handleField('fulfillmentType', 'in_stock')}
                  className="accent-primary mt-0.5"
                />
                <span className="flex flex-col">
                  <strong className="font-semibold text-on-surface">
                    {isOr ? 'ଷ୍ଟକରେ ଅଛି (In-Stock)' : 'In-Stock'}
                  </strong>
                  <span className="text-xs">
                    {isOr ? 'ପ୍ୟାକ୍ ହୋଇ ପଠାଇବାକୁ ପ୍ରସ୍ତୁତ' : 'Packaged & ready to ship'}
                  </span>
                </span>
              </label>

              <label
                className={`flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer text-sm ${
                  isMadeToOrder
                    ? 'border-primary bg-tertiary-container/40 text-on-surface'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <input
                  type="radio"
                  name="sp-fulfillment-type"
                  value="made_to_order"
                  checked={isMadeToOrder}
                  onChange={() => handleField('fulfillmentType', 'made_to_order')}
                  className="accent-primary mt-0.5"
                />
                <span className="flex flex-col">
                  <strong className="font-semibold text-on-surface">
                    {isOr ? 'ଅର୍ଡର ଅନୁଯାୟୀ (Made-to-Order)' : 'Made-to-Order'}
                  </strong>
                  <span className="text-xs">
                    {isOr ? 'ଅର୍ଡର ପରେ ତାଜା ପ୍ରସ୍ତୁତ' : 'Prepared fresh after order'}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset className="rounded-xl border border-outline-variant bg-surface-container-low p-gutter-md space-y-2">
            <legend className="px-1 font-label text-label-lg text-on-surface">
              {isOr ? 'ସାମଗ୍ରୀ ପ୍ରକୃତି (Perishable / Non-Perishable)' : 'Perishability'}{' '}
              <span className="text-secondary">*</span>
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label
                className={`flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer text-sm ${
                  isPerishable
                    ? 'border-primary bg-secondary-container/40 text-on-surface'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <input
                  type="radio"
                  name="sp-perishable"
                  value="true"
                  checked={isPerishable}
                  onChange={() => handleField('isPerishable', true)}
                  className="accent-primary mt-0.5"
                />
                <span className="flex flex-col">
                  <strong className="font-semibold text-on-surface">
                    {isOr ? 'ପଚନଶୀଳ / ତାଜା' : 'Perishable'}
                  </strong>
                  <span className="text-xs">
                    {isOr ? 'ସେଲ୍ଫ ଲାଇଫ୍ ଓ ସଂରକ୍ଷଣ ଆବଶ୍ୟକ' : 'Requires shelf-life & storage info'}
                  </span>
                </span>
              </label>

              <label
                className={`flex items-start gap-2 rounded-lg border p-2.5 cursor-pointer text-sm ${
                  !isPerishable
                    ? 'border-primary bg-primary-container/30 text-on-surface'
                    : 'border-outline-variant bg-surface text-on-surface-variant'
                }`}
              >
                <input
                  type="radio"
                  name="sp-perishable"
                  value="false"
                  checked={!isPerishable}
                  onChange={() => handleField('isPerishable', false)}
                  className="accent-primary mt-0.5"
                />
                <span className="flex flex-col">
                  <strong className="font-semibold text-on-surface">
                    {isOr ? 'ଅପଚନଶୀଳ' : 'Non-Perishable'}
                  </strong>
                  <span className="text-xs">
                    {isOr ? 'ହସ୍ତଶିଳ୍ପ, ପଟ୍ଟଚିତ୍ର, ବସ୍ତ୍ର, ଶୁଖିଲା ସାମଗ୍ରୀ' : 'Crafts, textiles & dry staples'}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-price" className="font-label text-label-lg text-on-surface">
              {t('sp_price')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-price"
              type="number"
              min="1"
              value={form.price}
              onChange={(e) => handleField('price', e.target.value)}
              aria-invalid={Boolean(errors.price)}
              className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                errors.price ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.price ? (
              <span className="text-xs font-medium text-secondary">{t(errors.price)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-orig-price" className="font-label text-label-lg text-on-surface">
              {t('sp_orig_price')}
            </label>
            <input
              id="sp-orig-price"
              type="number"
              min="1"
              value={form.originalPrice}
              onChange={(e) => handleField('originalPrice', e.target.value)}
              aria-invalid={Boolean(errors.originalPrice)}
              className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                errors.originalPrice
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.originalPrice ? (
              <span className="text-xs font-medium text-secondary">{t(errors.originalPrice)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-stock" className="font-label text-label-lg text-on-surface">
              {isMadeToOrder
                ? isOr
                  ? 'ଦୈନିକ ବ୍ୟାଚ୍ କ୍ଷମତା'
                  : 'Batch Capacity / Stock'
                : t('sp_stock')}{' '}
              {!isMadeToOrder && <span className="text-secondary">*</span>}
            </label>
            <input
              id="sp-stock"
              type="number"
              min="0"
              value={form.stockQuantity}
              onChange={(e) => handleField('stockQuantity', e.target.value)}
              aria-invalid={Boolean(errors.stockQuantity)}
              className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                errors.stockQuantity
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            <span className="text-[11px] text-on-surface-variant">
              {isMadeToOrder
                ? isOr
                  ? 'ଅର୍ଡର ପରେ ପ୍ରସ୍ତୁତ ହେବ'
                  : 'Order availability: Prepared fresh on order'
                : Number(form.stockQuantity) > 0
                  ? isOr
                    ? 'ତୁରନ୍ତ ପ୍ରେରଣ ପାଇଁ ଉପଲବ୍ଧ'
                    : 'Dispatch availability: Ready for immediate dispatch'
                  : isOr
                    ? '୦ ହେଲେ ଷ୍ଟକ୍ ନାହିଁ ଦେଖାଇବ'
                    : 'Set > 0 for In-Stock dispatch'}
            </span>
            {errors.stockQuantity ? (
              <span className="text-xs font-medium text-secondary">{t(errors.stockQuantity)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-sku" className="font-label text-label-lg text-on-surface">
              {t('sp_sku')}
            </label>
            <input
              id="sp-sku"
              type="text"
              value={form.sku}
              onChange={(e) => handleField('sku', e.target.value)}
              placeholder={t('sp_sku_ph')}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Conditional Fulfilment Timing Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-2 border-t border-outline-variant">
          {isMadeToOrder ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sp-prep-days" className="font-label text-label-lg text-on-surface">
                {isOr ? 'ପ୍ରସ୍ତୁତି ସମୟ (ଦିନ)' : 'Preparation Time (days)'}{' '}
                <span className="text-secondary">*</span>
              </label>
              <input
                id="sp-prep-days"
                type="number"
                min="1"
                value={form.preparationTimeDays}
                onChange={(e) => handleField('preparationTimeDays', e.target.value)}
                placeholder="1"
                aria-invalid={Boolean(errors.preparationTimeDays)}
                className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                  errors.preparationTimeDays
                    ? 'border-secondary'
                    : 'border-outline-variant focus:border-primary'
                }`}
              />
              {errors.preparationTimeDays ? (
                <span className="text-xs font-medium text-secondary">
                  {isOr ? 'ସର୍ବନିମ୍ନ ୧ ଦିନ ପ୍ରସ୍ତୁତି ସମୟ ଦିଅନ୍ତୁ।' : 'Enter preparation time (at least 1 day).'}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-dispatch-days" className="font-label text-label-lg text-on-surface">
              {isOr ? 'ଆନୁମାନିକ ପ୍ରେରଣ ସମୟ (ଦିନ)' : 'Expected Dispatch Time (days)'}{' '}
              {isMadeToOrder && <span className="text-secondary">*</span>}
            </label>
            <input
              id="sp-dispatch-days"
              type="number"
              min="0"
              value={form.dispatchTimeDays}
              onChange={(e) => handleField('dispatchTimeDays', e.target.value)}
              placeholder={isMadeToOrder ? '1' : '1'}
              aria-invalid={Boolean(errors.dispatchTimeDays)}
              className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                errors.dispatchTimeDays
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.dispatchTimeDays ? (
              <span className="text-xs font-medium text-secondary">
                {isOr ? 'ବୈଧ ପ୍ରେରଣ ସମୟ ଦିଅନ୍ତୁ।' : 'Enter a valid dispatch time in days.'}
              </span>
            ) : null}
          </div>

          {isMadeToOrder ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-min-qty" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ସର୍ବନିମ୍ନ ଅର୍ଡର ପରିମାଣ' : 'Minimum Order Quantity'}
                </label>
                <input
                  id="sp-min-qty"
                  type="number"
                  min="1"
                  value={form.minOrderQuantity}
                  onChange={(e) => handleField('minOrderQuantity', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-max-qty" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ସର୍ବାଧିକ ଅର୍ଡର ପରିମାଣ' : 'Maximum Order Quantity'}
                </label>
                <input
                  id="sp-max-qty"
                  type="number"
                  min="1"
                  value={form.maximumOrderQuantity ?? '25'}
                  onChange={(e) => handleField('maximumOrderQuantity', e.target.value)}
                  className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                    errors.maximumOrderQuantity
                      ? 'border-secondary'
                      : 'border-outline-variant focus:border-primary'
                  }`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-qty-unit" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ପରିମାଣ ଏକକ' : 'Quantity Unit'}
                </label>
                <select
                  id="sp-qty-unit"
                  value={form.quantityUnit || 'pack'}
                  onChange={(e) => handleField('quantityUnit', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
                >
                  {QUANTITY_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {isOr ? u.labelOr : u.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-prep-mins" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ଆଧାର ପ୍ରସ୍ତୁତି ସମୟ (ମିନିଟ୍)' : 'Base Prep Time (minutes)'}
                </label>
                <input
                  id="sp-prep-mins"
                  type="number"
                  min="15"
                  value={form.preparationTimeMinutes ?? '180'}
                  onChange={(e) => handleField('preparationTimeMinutes', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-prep-unit" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ପ୍ରତି ୟୁନିଟ୍ ଅତିରିକ୍ତ ସମୟ (ମିନିଟ୍)' : 'Extra Prep / Unit (minutes)'}
                </label>
                <input
                  id="sp-prep-unit"
                  type="number"
                  min="0"
                  value={form.additionalPrepMinutesPerUnit ?? '15'}
                  onChange={(e) => handleField('additionalPrepMinutesPerUnit', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-daily-cap" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ଦୈନିକ ଉତ୍ପାଦନ କ୍ଷମତା' : 'Daily Production Capacity'}
                </label>
                <input
                  id="sp-daily-cap"
                  type="number"
                  min="1"
                  value={form.dailyProductionCapacity ?? '25'}
                  onChange={(e) => handleField('dailyProductionCapacity', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-cutoff" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ଅର୍ଡର କଟ୍-ଅଫ୍ ସମୟ' : 'Order Cut-off Time'}
                </label>
                <input
                  id="sp-cutoff"
                  type="time"
                  value={form.orderCutoffTime || '18:00'}
                  onChange={(e) => handleField('orderCutoffTime', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-adv-mins" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ସର୍ବନିମ୍ନ ଆଗୁଆ ଅର୍ଡର (ମିନିଟ୍)' : 'Min Advance Notice (mins)'}
                </label>
                <input
                  id="sp-adv-mins"
                  type="number"
                  min="0"
                  value={form.minimumAdvanceOrderMinutes ?? '60'}
                  onChange={(e) => handleField('minimumAdvanceOrderMinutes', e.target.value)}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.supportsDelivery !== false}
                    onChange={(e) => handleField('supportsDelivery', e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>{isOr ? 'ଡେଲିଭରି ଉପଲବ୍ଧ' : 'Supports Local Delivery'}</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.supportsPickup !== false}
                    onChange={(e) => handleField('supportsPickup', e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>{isOr ? 'SHG ପିକଅପ୍ ଉପଲବ୍ଧ' : 'Supports SHG Pickup'}</span>
                </label>
                {errors.supportsDelivery ? (
                  <span className="text-xs font-medium text-secondary">
                    {isOr
                      ? 'ଅତିକମରେ ଗୋଟିଏ (ଡେଲିଭରି ବା ପିକଅପ୍) ବାଛନ୍ତୁ।'
                      : 'Enable delivery, pickup, or both.'}
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* SECTION 3: PRODUCT DETAILS */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
        <h2 className="font-headline font-semibold text-2xl text-on-surface border-b border-outline-variant pb-3">
          {t('sp_sec_details')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-ingredients" className="font-label text-label-lg text-on-surface">
              {t('sp_ingredients')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-ingredients"
              type="text"
              value={form.ingredients}
              onChange={(e) => handleField('ingredients', e.target.value)}
              placeholder={t('sp_ingredients_ph')}
              aria-invalid={Boolean(errors.ingredients)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.ingredients
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.ingredients ? (
              <span className="text-xs font-medium text-secondary">{t(errors.ingredients)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sp-weight" className="font-label text-label-lg text-on-surface">
              {t('sp_weight_size')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-weight"
              type="text"
              value={form.weightSize}
              onChange={(e) => handleField('weightSize', e.target.value)}
              placeholder={t('sp_weight_size_ph')}
              aria-invalid={Boolean(errors.weightSize)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.weightSize
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.weightSize ? (
              <span className="text-xs font-medium text-secondary">{t(errors.weightSize)}</span>
            ) : null}
          </div>

          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="sp-craft" className="font-label text-label-lg text-on-surface">
              {t('sp_craft_details')} <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-craft"
              type="text"
              value={form.craftDetails}
              onChange={(e) => handleField('craftDetails', e.target.value)}
              placeholder={t('sp_craft_details_ph')}
              aria-invalid={Boolean(errors.craftDetails)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.craftDetails
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.craftDetails ? (
              <span className="text-xs font-medium text-secondary">{t(errors.craftDetails)}</span>
            ) : null}
          </div>

          {isPerishable ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-shelf-days" className="font-label text-label-lg text-on-surface">
                  {isOr ? 'ସେଲ୍ଫ ଲାଇଫ୍ (ଦିନ)' : 'Shelf Life (days)'}{' '}
                  <span className="text-secondary">*</span>
                </label>
                <input
                  id="sp-shelf-days"
                  type="number"
                  min="1"
                  value={form.shelfLifeDays}
                  onChange={(e) => handleField('shelfLifeDays', e.target.value)}
                  placeholder="7"
                  aria-invalid={Boolean(errors.shelfLifeDays)}
                  className={`rounded-lg border px-4 py-2.5 text-sm tabular-nums bg-surface-container-low focus:outline-none ${
                    errors.shelfLifeDays
                      ? 'border-secondary'
                      : 'border-outline-variant focus:border-primary'
                  }`}
                />
                {errors.shelfLifeDays ? (
                  <span className="text-xs font-medium text-secondary">
                    {isOr ? 'ସେଲ୍ଫ ଲାଇଫ୍ ଦିନ ସଂଖ୍ୟା ଦିଅନ୍ତୁ।' : 'Enter shelf life in days.'}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sp-shelf" className="font-label text-label-lg text-on-surface">
                  {t('sp_shelf_life')} <span className="text-secondary">*</span>
                </label>
                <input
                  id="sp-shelf"
                  type="text"
                  value={form.shelfLife}
                  onChange={(e) => handleField('shelfLife', e.target.value)}
                  placeholder={t('sp_shelf_life_ph')}
                  aria-invalid={Boolean(errors.shelfLife)}
                  className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                    errors.shelfLife
                      ? 'border-secondary'
                      : 'border-outline-variant focus:border-primary'
                  }`}
                />
                {errors.shelfLife ? (
                  <span className="text-xs font-medium text-secondary">{t(errors.shelfLife)}</span>
                ) : null}
              </div>
            </>
          ) : null}

          <div className={`${isPerishable ? 'md:col-span-2' : 'md:col-span-2'} flex flex-col gap-1.5`}>
            <label htmlFor="sp-packaging" className="font-label text-label-lg text-on-surface">
              {isOr ? 'ପ୍ୟାକେଜିଂ ଓ ପ୍ରେରଣ ସୂଚନା (Shipping Information)' : 'Packaging & Shipping Information'}{' '}
              <span className="text-secondary">*</span>
            </label>
            <input
              id="sp-packaging"
              type="text"
              value={form.shippingInfo || form.packaging}
              onChange={(e) => {
                const next = { ...form, packaging: e.target.value, shippingInfo: e.target.value }
                setForm(next)
                if (submitAttempted) {
                  setErrors(validateSellerProductForm(next))
                }
              }}
              placeholder={t('sp_packaging_ph')}
              aria-invalid={Boolean(errors.packaging)}
              className={`rounded-lg border px-4 py-2.5 text-sm bg-surface-container-low focus:outline-none ${
                errors.packaging
                  ? 'border-secondary'
                  : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.packaging ? (
              <span className="text-xs font-medium text-secondary">{t(errors.packaging)}</span>
            ) : null}
          </div>
        </div>
      </section>

      {/* SECTION 4: PRODUCT IMAGES (OBJECT URL PREVIEWS ONLY) */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md shadow-sm">
        <div className="border-b border-outline-variant pb-3 space-y-1">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('sp_sec_images')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('sp_img_rules')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="sp-images-input"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-lg cursor-pointer transition-colors"
          >
            <ImagePlus className="w-4 h-4" />
            <span>{t('sp_img_choose')}</span>
          </label>
          <input
            id="sp-images-input"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleImagesSelect}
            className="sr-only"
          />
          {imageError ? (
            <span role="alert" data-sp-img-error className="text-xs font-medium text-secondary">
              {t(imageError)}
            </span>
          ) : null}
        </div>

        {Array.isArray(form.images) && form.images.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
            {form.images.map((img) => (
              <div
                key={img.id}
                data-sp-image-card={img.name}
                className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low flex flex-col"
              >
                <img
                  src={img.previewUrl}
                  alt={img.name}
                  className="w-full h-32 object-cover"
                />
                <div className="p-2 flex items-center justify-between gap-1 bg-surface border-t border-outline-variant">
                  <span className="text-[11px] font-medium text-primary truncate">
                    {t('sp_img_local_badge')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img.id)}
                    aria-label={`Remove ${img.name}`}
                    className="text-secondary hover:text-error cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* FORM FOOTER ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div>
          {isEditMode && typeof onDelete === 'function' ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDelete}
                  className="px-4 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
                >
                  {t('sp_confirm_del_yes')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer"
                >
                  {t('sp_confirm_del_no')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 font-label text-label-sm cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('sp_action_delete')}</span>
              </button>
            )
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => submitWithStatus('draft')}
          >
            {t('sp_btn_save_draft')}
          </Button>

          {isEditMode && form.status === 'published' ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => submitWithStatus('published')}
              className="gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('sp_btn_save_changes')}</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => submitWithStatus('published')}
              className="gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('sp_btn_publish')}</span>
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}
