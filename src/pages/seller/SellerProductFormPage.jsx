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
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Shared Seller Add Product (/seller/products/new) and Edit Product (/seller/products/:id/edit) page.
 */
export function SellerProductFormPage() {
  const { id } = useParams()
  const isEditMode = Boolean(id)
  const { t } = useLanguage()
  const navigate = useNavigate()

  const existingProduct = isEditMode ? findSellerProductById(id) : null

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
      }
    : DEFAULT_SELLER_PRODUCT_FORM

  const handleSave = (formValues, targetStatus) => {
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
      descriptionEn: formValues.descriptionEn.trim(),
      descriptionOr: formValues.descriptionOr.trim(),
      price: Number(formValues.price),
      originalPrice:
        formValues.originalPrice !== '' && formValues.originalPrice !== null
          ? Number(formValues.originalPrice)
          : null,
      stockQuantity: Number(formValues.stockQuantity),
      sku: String(formValues.sku || '').trim(),
      ingredients: formValues.ingredients.trim(),
      weightSize: formValues.weightSize.trim(),
      craftDetails: formValues.craftDetails.trim(),
      shelfLife: formValues.shelfLife.trim(),
      packaging: formValues.packaging.trim(),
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

  const handleDelete = () => {
    if (!existingProduct) return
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
        <p className="font-medium leading-relaxed">{t('sp_demo_notice')}</p>
      </div>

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
