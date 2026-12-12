import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  ImagePlus,
  Lock,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AdminCategoryIcon,
  AdminCategoryStatusBadge,
  AdminCategoryVisual,
} from '../../components/admin/categories/CategoryStatusBadge'
import { useAdminDemoCategories } from '../../hooks/useAdminDemoCategories'
import { useLanguage } from '../../hooks/useLanguage'
import {
  CATEGORY_DATA_SOURCE,
  CATEGORY_ICON_OPTIONS,
  CATEGORY_REVIEW_STATUS,
  CATEGORY_STATUS,
  fetchAdminCategoriesDirectory,
} from '../../services/adminCategoriesService'
import {
  getDescendantCategoryIds,
  slugifyCategoryName,
  validateAdminCategoryForm,
  validateCategoryImageFile,
} from '../../utils/adminCategoryValidation'

function buildInitialForm(existingCat, nextOrderDefault) {
  if (existingCat) {
    return {
      nameEn: existingCat.nameEn || '',
      nameOr: existingCat.nameOr || '',
      slug: existingCat.slug || existingCat.id || '',
      descriptionEn: existingCat.descriptionEn || '',
      descriptionOr: existingCat.descriptionOr || '',
      image: existingCat.image || '',
      icon: existingCat.icon || 'Tag',
      parentId: existingCat.parentId || '',
      displayOrder: String(existingCat.displayOrder || 1),
      status: existingCat.status || CATEGORY_STATUS.ACTIVE,
      reviewStatus: existingCat.reviewStatus || CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: existingCat.seoTitle || '',
      seoDescription: existingCat.seoDescription || '',
    }
  }
  return {
    nameEn: '',
    nameOr: '',
    slug: '',
    descriptionEn: '',
    descriptionOr: '',
    image: '',
    icon: 'Tag',
    parentId: '',
    displayOrder: String(nextOrderDefault),
    status: CATEGORY_STATUS.ACTIVE,
    reviewStatus: CATEGORY_REVIEW_STATUS.APPROVED,
    seoTitle: '',
    seoDescription: '',
  }
}

/**
 * Super Admin — Create (/admin/categories/new) & Edit (/admin/categories/:id/edit) Category Form.
 * Enforces unique slugs, duplicate name checks, circular hierarchy prevention, image validation,
 * and preserves existing product associations when editing. Privileged mutations remain locked
 * in Live Backend and Browser Prototype modes.
 */
export function AdminCategoryFormPage() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const [searchParams, setSearchParams] = useSearchParams()
  const demoCtx = useAdminDemoCategories()

  const sourceParam = searchParams.get('source') || CATEGORY_DATA_SOURCE.LIVE_BACKEND

  const dir = useMemo(
    () =>
      fetchAdminCategoriesDirectory({
        dataSource: sourceParam,
        demoCategories: demoCtx?.demoCategories,
        demoProductReassignments: demoCtx?.demoProductReassignments,
      }),
    [sourceParam, demoCtx?.demoCategories, demoCtx?.demoProductReassignments]
  )

  const referenceCategories = useMemo(() => {
    if (dir.categories.length > 0) return dir.categories
    return demoCtx?.demoCategories || []
  }, [dir.categories, demoCtx?.demoCategories])

  const editingCategory = useMemo(
    () => (isEditMode ? referenceCategories.find((c) => c.id === id) || null : null),
    [isEditMode, id, referenceCategories]
  )

  const formKey = `${id || 'new'}::${sourceParam}::${editingCategory?.id || 'empty'}`

  return (
    <AdminCategoryFormInner
      key={formKey}
      id={id}
      isEditMode={isEditMode}
      sourceParam={sourceParam}
      searchParams={searchParams}
      setSearchParams={setSearchParams}
      dir={dir}
      referenceCategories={referenceCategories}
      editingCategory={editingCategory}
      demoCtx={demoCtx}
    />
  )
}

function AdminCategoryFormInner({
  id,
  isEditMode,
  sourceParam,
  searchParams,
  setSearchParams,
  dir,
  referenceCategories,
  editingCategory,
  demoCtx,
}) {
  const navigate = useNavigate()
  const { language, t } = useLanguage()

  const canMutate = dir.canMutate
  const [slugTouched, setSlugTouched] = useState(isEditMode)
  const [form, setForm] = useState(() =>
    buildInitialForm(editingCategory, referenceCategories.length + 1)
  )
  const [errors, setErrors] = useState({})
  const [imageError, setImageError] = useState('')
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  const blockedParentIds = useMemo(() => {
    if (!isEditMode || !id) return new Set()
    const set = getDescendantCategoryIds(referenceCategories, id)
    set.add(id)
    return set
  }, [isEditMode, id, referenceCategories])

  const backUrl =
    sourceParam === CATEGORY_DATA_SOURCE.LIVE_BACKEND
      ? '/admin/categories'
      : `/admin/categories?source=${encodeURIComponent(sourceParam)}`

  const switchToDemoPreview = () => {
    const next = new URLSearchParams(searchParams)
    next.set('source', CATEGORY_DATA_SOURCE.ILLUSTRATIVE_DEMO)
    setSearchParams(next, { replace: true })
  }

  const updateField = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val }
      if (field === 'nameEn' && !slugTouched && !isEditMode) {
        next.slug = slugifyCategoryName(val)
      }
      return next
    })
    setErrors((prev) => {
      if (!prev[field]) return prev
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const check = validateCategoryImageFile(file)
    if (!check.valid) {
      setImageError(t(check.errorKey))
      return
    }
    setImageError('')
    const previewUrl = URL.createObjectURL(file)
    updateField('image', previewUrl)
  }

  const performSave = () => {
    if (!canMutate) return
    const { errors: valErrors, normalizedSlug } = validateAdminCategoryForm(
      form,
      referenceCategories,
      isEditMode ? id : null
    )
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors)
      return
    }

    const payload = {
      nameEn: form.nameEn.trim(),
      nameOr: form.nameOr.trim(),
      slug: normalizedSlug,
      descriptionEn: form.descriptionEn.trim(),
      descriptionOr: form.descriptionOr.trim(),
      image: form.image || '/images/traditional-pitha-platter.jpg',
      icon: form.icon || 'Tag',
      parentId: form.parentId || null,
      displayOrder: Number(form.displayOrder) || 1,
      status: form.status || CATEGORY_STATUS.ACTIVE,
      reviewStatus: form.reviewStatus || CATEGORY_REVIEW_STATUS.APPROVED,
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
    }

    if (isEditMode && editingCategory) {
      demoCtx?.updateDemoCategory(editingCategory.id, payload)
      navigate(`/admin/categories/${encodeURIComponent(editingCategory.id)}?source=illustrative_demo`)
    } else {
      const created = demoCtx?.createDemoCategory(payload)
      navigate(`/admin/categories/${encodeURIComponent(created.id)}?source=illustrative_demo`)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canMutate) return

    const { errors: valErrors } = validateAdminCategoryForm(
      form,
      referenceCategories,
      isEditMode ? id : null
    )
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors)
      return
    }

    // Confirm before deactivating an active category with products assigned
    if (
      isEditMode &&
      editingCategory?.status === CATEGORY_STATUS.ACTIVE &&
      form.status === CATEGORY_STATUS.INACTIVE &&
      (editingCategory.assignedProductCount || 0) > 0 &&
      !confirmDeactivate
    ) {
      setConfirmDeactivate(true)
      return
    }

    performSave()
  }

  const parentPreviewName = form.parentId
    ? referenceCategories.find((c) => c.id === form.parentId)?.nameEn || form.parentId
    : ''

  if (isEditMode && dir.status === 'ok' && !editingCategory) {
    return (
      <section
        data-admc-form-not-found
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
      >
        <AlertCircle className="w-7 h-7 text-secondary mx-auto" aria-hidden="true" />
        <h1 className="font-headline font-semibold text-2xl text-on-surface">
          {t('admc_not_found_title')}
        </h1>
        <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
          {t('admc_not_found_desc').replace('{id}', String(id || ''))}
        </p>
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
        >
          <span>{t('admc_back_directory')}</span>
        </Link>
      </section>
    )
  }

  return (
    <div className="space-y-gutter-lg" data-admc-form-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          data-admc-form-back
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('admc_back_directory')}</span>
        </Link>
      </div>

      <section className="space-y-1">
        <h1 className="font-headline font-semibold text-2xl sm:text-3xl text-on-surface">
          {isEditMode ? t('admc_edit_title') : t('admc_create_title')}
        </h1>
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {isEditMode ? t('admc_edit_sub') : t('admc_create_sub')}
        </p>
      </section>

      {!canMutate ? (
        <div
          data-admc-form-locked
          className="rounded-2xl border border-mustard/70 bg-tertiary-container/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-on-tertiary-container"
        >
          <div className="space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('admc_form_locked_title')}</span>
            </p>
            <p className="leading-relaxed">{t('admc_form_locked_desc')}</p>
          </div>
          <button
            type="button"
            data-admc-form-try-demo
            onClick={switchToDemoPreview}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-mustard text-on-surface font-semibold hover:border-primary cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t('admc_switch_demo_cta')}</span>
          </button>
        </div>
      ) : (
        <div
          data-admc-form-demo-banner
          className="rounded-xl border border-mustard/70 bg-tertiary-container/45 px-4 py-2.5 text-xs text-on-tertiary-container"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('admc_form_demo_desc')}
        </div>
      )}

      {isEditMode && editingCategory ? (
        <div
          data-admc-assoc-preserved
          className="rounded-xl border border-primary/30 bg-primary-container/40 px-4 py-2.5 text-xs text-on-primary-container flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {t('admc_assoc_preserved_note')
              .replace('{id}', editingCategory.id)
              .replace('{count}', String(editingCategory.assignedProductCount || 0))}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={handleSubmit}
          data-admc-form
          className="lg:col-span-8 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-5 shadow-sm"
          noValidate
        >
          {/* Bilingual Names & Unique Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_name_en')} *</span>
              <input
                type="text"
                data-admc-input-name-en
                value={form.nameEn}
                onChange={(e) => updateField('nameEn', e.target.value)}
                placeholder="e.g., Koraput Millet Staples"
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
              {errors.nameEn ? (
                <p data-admc-err-name-en className="text-[11px] font-medium text-error">
                  {t(errors.nameEn)}
                </p>
              ) : null}
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_name_or')}</span>
              <input
                type="text"
                lang="or"
                data-admc-input-name-or
                value={form.nameOr}
                onChange={(e) => updateField('nameOr', e.target.value)}
                placeholder="ଉଦାହରଣ: କୋରାପୁଟ ମାଣ୍ଡିଆ ସାମଗ୍ରୀ"
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
              {errors.nameOr ? (
                <p data-admc-err-name-or className="text-[11px] font-medium text-error">
                  {t(errors.nameOr)}
                </p>
              ) : null}
            </label>

            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-semibold text-on-surface">{t('admc_fld_slug')} *</span>
              <input
                type="text"
                data-admc-input-slug
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  updateField('slug', e.target.value)
                }}
                placeholder="koraput-millet-staples"
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 font-mono text-xs text-on-surface focus:outline-none focus:border-primary"
              />
              {errors.slug ? (
                <p data-admc-err-slug className="text-[11px] font-medium text-error">
                  {t(errors.slug)}
                </p>
              ) : null}
            </label>
          </div>

          {/* Bilingual Descriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_desc_en')}</span>
              <textarea
                rows={3}
                data-admc-input-desc-en
                value={form.descriptionEn}
                onChange={(e) => updateField('descriptionEn', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_desc_or')}</span>
              <textarea
                rows={3}
                lang="or"
                data-admc-input-desc-or
                value={form.descriptionOr}
                onChange={(e) => updateField('descriptionOr', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Parent Category, Display Order, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_col_parent')}</span>
              <select
                data-admc-input-parent
                value={form.parentId}
                onChange={(e) => updateField('parentId', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
              >
                <option value="">{t('admc_no_parent_opt')}</option>
                {referenceCategories.map((opt) => (
                  <option key={opt.id} value={opt.id} disabled={blockedParentIds.has(opt.id)}>
                    {language === 'or' && opt.nameOr ? opt.nameOr : opt.nameEn}
                    {blockedParentIds.has(opt.id) ? ` (${t('admc_blocked_parent_tag')})` : ''}
                  </option>
                ))}
              </select>
              {errors.parentId ? (
                <p data-admc-err-parent className="text-[11px] font-medium text-error">
                  {t(errors.parentId)}
                </p>
              ) : null}
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_col_order')} *</span>
              <input
                type="number"
                min={1}
                data-admc-input-order
                value={form.displayOrder}
                onChange={(e) => updateField('displayOrder', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
              />
              {errors.displayOrder ? (
                <p className="text-[11px] font-medium text-error">{t(errors.displayOrder)}</p>
              ) : null}
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_col_status')}</span>
              <select
                data-admc-input-status
                value={form.status}
                onChange={(e) => {
                  setConfirmDeactivate(false)
                  updateField('status', e.target.value)
                }}
                className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
              >
                <option value={CATEGORY_STATUS.ACTIVE}>{t('admc_st_active')}</option>
                <option value={CATEGORY_STATUS.INACTIVE}>{t('admc_st_inactive')}</option>
              </select>
            </label>
          </div>

          {/* Icon Selection */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-on-surface">{t('admc_fld_icon')}</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_ICON_OPTIONS.map((iconName) => {
                const selected = form.icon === iconName
                return (
                  <button
                    key={iconName}
                    type="button"
                    data-admc-icon-opt={iconName}
                    onClick={() => updateField('icon', iconName)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary-container text-primary font-semibold'
                        : 'border-outline-variant bg-surface text-on-surface hover:border-primary'
                    }`}
                  >
                    <AdminCategoryIcon iconName={iconName} className="w-3.5 h-3.5" />
                    <span>{iconName}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Category Image Upload (Local Preview Only) */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-on-surface">{t('admc_fld_image')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <AdminCategoryVisual image={form.image} icon={form.icon} alt={form.nameEn || 'Preview'} />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low text-xs font-semibold text-on-surface hover:border-primary cursor-pointer">
                <ImagePlus className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>{t('admc_upload_btn')}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
              {form.image ? (
                <button
                  type="button"
                  onClick={() => updateField('image', '')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-error/35 text-xs font-medium text-error hover:bg-secondary-container/40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('admc_remove_img')}</span>
                </button>
              ) : null}
            </div>
            <p className="text-[11px] text-on-surface-variant">{t('admc_img_hint')}</p>
            {imageError ? (
              <p className="text-[11px] font-medium text-error flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{imageError}</span>
              </p>
            ) : null}
          </div>

          {/* SEO Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-variant">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_seo_title')}</span>
              <input
                type="text"
                data-admc-input-seo-title
                value={form.seoTitle}
                onChange={(e) => updateField('seoTitle', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-on-surface">{t('admc_fld_seo_desc')}</span>
              <input
                type="text"
                data-admc-input-seo-desc
                value={form.seoDescription}
                onChange={(e) => updateField('seoDescription', e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
              />
            </label>
          </div>

          {confirmDeactivate ? (
            <div
              data-admc-confirm-deactivate
              className="rounded-xl border border-mustard bg-tertiary-container/60 p-3 space-y-2 text-xs text-on-tertiary-container"
            >
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('admc_confirm_deact_msg')}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-admc-confirm-deact-yes
                  onClick={performSave}
                  className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold text-[11px] cursor-pointer"
                >
                  {t('admc_confirm_save_btn')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeactivate(false)}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-[11px] cursor-pointer"
                >
                  {t('so_cancel')}
                </button>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant">
            <Link
              to={backUrl}
              className="px-4 py-2 rounded-xl border border-outline-variant bg-surface text-xs font-semibold text-on-surface hover:border-primary"
            >
              {t('so_cancel')}
            </Link>
            <button
              type="submit"
              data-admc-submit-btn
              disabled={!canMutate}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEditMode ? t('admc_save_edit_btn') : t('admc_save_create_btn')}</span>
            </button>
          </div>
        </form>

        {/* Live Before-Saving Preview Card */}
        <aside
          data-admc-form-preview
          className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm lg:sticky lg:top-[84px]"
        >
          <p className="text-[11px] font-bold uppercase tracking-wide text-secondary">
            {t('admc_preview_title')}
          </p>
          <div className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <AdminCategoryVisual
                image={form.image}
                icon={form.icon}
                alt={form.nameEn || 'Preview'}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-headline font-semibold text-base text-on-surface truncate">
                  {form.nameEn || t('admc_preview_name_ph')}
                </p>
                {form.nameOr ? (
                  <p lang="or" className="text-xs font-medium text-secondary truncate">
                    {form.nameOr}
                  </p>
                ) : null}
                <p className="text-[10px] font-mono text-on-surface-variant">
                  /{slugifyCategoryName(form.slug || form.nameEn) || 'category-slug'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <AdminCategoryStatusBadge status={form.status} />
              <span className="px-2 py-0.5 rounded-full bg-surface border border-outline-variant text-[10px] font-medium text-on-surface-variant">
                {parentPreviewName
                  ? `${t('admc_col_parent')}: ${parentPreviewName}`
                  : t('admc_top_level')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-surface border border-outline-variant text-[10px] font-mono text-on-surface">
                #{form.displayOrder || '1'}
              </span>
            </div>

            {form.descriptionEn ? (
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {form.descriptionEn}
              </p>
            ) : null}
          </div>

          <p className="text-[11px] text-on-surface-variant leading-relaxed">
            {t('admc_preview_note')}
          </p>
        </aside>
      </div>
    </div>
  )
}
