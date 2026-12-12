import { useEffect, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SellerProductForm } from '../../components/seller/products/SellerProductForm'
import { Button } from '../../components/ui/Button'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import { recordSellerProductChangeNotification } from '../../data/sellerNotificationsData'
import {
  DEFAULT_SELLER_PRODUCT_FORM,
  findSellerProductById,
  generateSellerProductId,
  readAllSellerProducts,
  writeSellerProducts,
} from '../../data/sellerProductsData'
import { resolveActiveSellerAppId } from '../../data/sellerSettingsData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import {
  deleteSellerProductFromSupabase,
  findSellerProductFromSupabase,
  saveSellerProductToSupabase,
} from '../../services/sellerBackendService'

/**
 * Shared Seller Add Product (/seller/products/new) and Edit Product (/seller/products/:id/edit) page.
 */
export function SellerProductFormPage() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const { t } = useLanguage()
  const { isAuthenticated, user, shgs } = useAuth()
  const activeShg = shgs?.[0] || null
  const navigate = useNavigate()
  const [saveError, setSaveError] = useState('')
  const [loadedState, setLoadedState] = useState(() => ({
    key: isEditMode && !isSupabaseConfigured ? id : null,
    product: isEditMode && !isSupabaseConfigured ? findSellerProductById(id) : null,
  }))

  useEffect(() => {
    if (!isEditMode || !isSupabaseConfigured || !isAuthenticated || !activeShg?.id) {
      return undefined
    }
    let active = true
    findSellerProductFromSupabase(id, activeShg.id).then((prod) => {
      if (!active) return
      setLoadedState({ key: `${id}:${activeShg.id}`, product: prod })
    })
    return () => {
      active = false
    }
  }, [id, isEditMode, isAuthenticated, activeShg?.id])

  const expectedKey =
    isEditMode && isSupabaseConfigured && isAuthenticated && activeShg?.id
      ? `${id}:${activeShg.id}`
      : id
  const loadingProduct = Boolean(
    isEditMode && isSupabaseConfigured && isAuthenticated && activeShg?.id && loadedState.key !== expectedKey
  )
  const existingProduct = isEditMode && loadedState.key === expectedKey ? loadedState.product : null

  if (loadingProduct) {
    return (
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center">
        <p className="text-sm text-on-surface-variant">Loading product...</p>
      </div>
    )
  }

  if (isEditMode && !existingProduct) {
    return (
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-4">
        <h1 className="font-display font-bold text-3xl text-on-surface">
          {t('sp_not_found_title')}
        </h1>
        <p className="text-sm text-on-surface-variant">{t('sp_not_found_desc')}</p>
        <Button to="/seller/products" variant="primary" size="md">
          {t('sp_form_back')}
        </Button>
      </div>
    )
  }

  const initialData = existingProduct
    ? {
        ...DEFAULT_SELLER_PRODUCT_FORM,
        ...existingProduct,
        price: String(existingProduct.price ?? ''),
        originalPrice:
          existingProduct.originalPrice !== undefined && existingProduct.originalPrice !== null
            ? String(existingProduct.originalPrice)
            : '',
        stockQuantity: String(existingProduct.stockQuantity ?? ''),
        preparationTimeDays: String(existingProduct.preparationTimeDays ?? ''),
        dispatchTimeDays: String(existingProduct.dispatchTimeDays ?? '1'),
        shelfLifeDays: String(existingProduct.shelfLifeDays ?? ''),
        minOrderQuantity: String(existingProduct.minOrderQuantity ?? '1'),
        shippingInfo: existingProduct.shippingInfo || existingProduct.packaging || '',
      }
    : DEFAULT_SELLER_PRODUCT_FORM

  const handleSave = async (formValues, targetStatus) => {
    setSaveError('')
    if (isSupabaseConfigured && isAuthenticated) {
      if (!activeShg?.id || !user?.id) {
        setSaveError('Your SHG onboarding application must be approved before creating products.')
        return
      }
      const res = await saveSellerProductToSupabase({
        userId: user.id,
        shg: activeShg,
        existingProduct,
        formValues,
        targetStatus,
      })
      if (!res.ok) {
        setSaveError(res.error || 'Unable to save product.')
        return
      }
      const noticeKey = targetStatus === 'published' ? 'sp_toast_published' : 'sp_toast_saved_draft'
      navigate(`/seller/products?notice=${noticeKey}`)
      return
    }

    const allProducts = readAllSellerProducts()
    const nowIso = new Date().toISOString()
    const savedApps = readSavedShgApplications()
    const activeAppId = resolveActiveSellerAppId(savedApps)

    const cleanRecord = {
      id: existingProduct?.id || generateSellerProductId(),
      applicationId: existingProduct?.applicationId || activeAppId,
      nameEn: formValues.nameEn.trim(),
      nameOr: formValues.nameOr.trim(),
      category: formValues.category,
      subcategory: String(formValues.subcategory || '').trim(),
      descriptionEn: formValues.descriptionEn.trim(),
      descriptionOr: formValues.descriptionOr.trim(),
      price: Number(formValues.price),
      originalPrice:
        formValues.originalPrice !== '' && formValues.originalPrice !== null
          ? Number(formValues.originalPrice)
          : null,
      stockQuantity: Number(formValues.stockQuantity) || 0,
      sku: String(formValues.sku || '').trim(),
      fulfillmentType: formValues.fulfillmentType === 'made_to_order' ? 'made_to_order' : 'in_stock',
      isPerishable: Boolean(formValues.isPerishable),
      preparationTimeDays:
        formValues.fulfillmentType === 'made_to_order' && formValues.preparationTimeDays !== ''
          ? Number(formValues.preparationTimeDays)
          : null,
      dispatchTimeDays:
        formValues.dispatchTimeDays !== '' ? Number(formValues.dispatchTimeDays) : 1,
      shelfLifeDays:
        formValues.isPerishable && formValues.shelfLifeDays !== ''
          ? Number(formValues.shelfLifeDays)
          : null,
      minOrderQuantity: Math.max(1, Number(formValues.minOrderQuantity) || 1),
      ingredients: formValues.ingredients.trim(),
      weightSize: formValues.weightSize.trim(),
      craftDetails: formValues.craftDetails.trim(),
      shelfLife: formValues.isPerishable ? formValues.shelfLife.trim() : '',
      packaging: String(formValues.shippingInfo || formValues.packaging || '').trim(),
      shippingInfo: String(formValues.shippingInfo || formValues.packaging || '').trim(),
      images: Array.isArray(formValues.images) ? formValues.images : [],
      status: targetStatus === 'published' ? 'published' : 'draft',
      createdAt: existingProduct?.createdAt || nowIso,
      updatedAt: nowIso,
    }

    const nextList = isEditMode
      ? allProducts.map((item) => (item.id === cleanRecord.id ? cleanRecord : item))
      : [cleanRecord, ...allProducts]

    writeSellerProducts(nextList)
    if (cleanRecord.applicationId) {
      recordSellerProductChangeNotification({
        applicationId: cleanRecord.applicationId,
        prevProduct: existingProduct,
        nextProduct: cleanRecord,
      })
    }
    const noticeKey = targetStatus === 'published' ? 'sp_toast_published' : 'sp_toast_saved_draft'
    navigate(`/seller/products?notice=${noticeKey}`)
  }

  const handleDelete = async () => {
    if (!existingProduct) return
    if (isSupabaseConfigured && isAuthenticated && activeShg?.id) {
      const res = await deleteSellerProductFromSupabase({
        productId: existingProduct.id,
        shgId: activeShg.id,
      })
      if (!res.ok) {
        setSaveError(res.error || 'Unable to delete product.')
        return
      }
      navigate('/seller/products?notice=sp_toast_deleted')
      return
    }
    const nextList = readAllSellerProducts().filter((item) => item.id !== existingProduct.id)
    writeSellerProducts(nextList)
    navigate('/seller/products?notice=sp_toast_deleted')
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-2 pb-gutter-md border-b border-outline-variant">
        <Link
          to="/seller/products"
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('sp_form_back')}</span>
        </Link>
        <h1 className="font-display font-bold text-4xl text-on-surface">
          {isEditMode ? t('sp_form_edit_title') : t('sp_form_add_title')}
        </h1>
        <p className="text-sm sm:text-base text-on-surface-variant">{t('sp_form_sub')}</p>
      </div>

      <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-2.5 flex items-start gap-2.5 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
        <p className="font-medium leading-relaxed">
          {isSupabaseConfigured && isAuthenticated
            ? activeShg
              ? `Saving to SHG: ${activeShg.name_en} (${activeShg.verification_status})`
              : 'Your SHG application must be approved before products can be created or published.'
            : t('sp_demo_notice')}
        </p>
      </div>

      {saveError ? (
        <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error">
          {saveError}
        </div>
      ) : null}

      <SellerProductForm
        key={existingProduct?.id || 'new-product'}
        initialData={initialData}
        isEditMode={isEditMode}
        onSave={handleSave}
        onDelete={isEditMode ? handleDelete : undefined}
      />
    </div>
  )
}
