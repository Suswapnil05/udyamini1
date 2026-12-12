import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Info, Package, PlusCircle, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { SellerProductPreviewModal } from '../../components/seller/products/SellerProductPreviewModal'
import { SellerProductTable } from '../../components/seller/products/SellerProductTable'
import { SellerProductsStats } from '../../components/seller/products/SellerProductsStats'
import { SellerProductsToolbar } from '../../components/seller/products/SellerProductsToolbar'
import { Button } from '../../components/ui/Button'
import { readSavedShgApplications } from '../../data/sellerDashboardData'
import { recordSellerProductChangeNotification } from '../../data/sellerNotificationsData'
import {
  readAllSellerProducts,
  writeSellerProducts,
} from '../../data/sellerProductsData'
import { resolveActiveSellerAppId } from '../../data/sellerSettingsData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import {
  deleteSellerProductFromSupabase,
  fetchSellerProductsForShg,
  toggleSellerProductPublishInSupabase,
  updateSellerProductStockInSupabase,
} from '../../services/sellerBackendService'

/**
 * Seller My Products Management page (/seller/products) backed strictly by SHG-scoped records.
 */
export function SellerProductsPage() {
  const { t } = useLanguage()
  const { isAuthenticated, shgs } = useAuth()
  const activeShg = shgs?.[0] || null
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState(() =>
    isSupabaseConfigured && isAuthenticated ? [] : readAllSellerProducts()
  )
  const [actionError, setActionError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [previewProduct, setPreviewProduct] = useState(null)
  const [toastKey, setToastKey] = useState(() => searchParams.get('notice') || '')

  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || !activeShg?.id) {
      return undefined
    }
    let active = true
    fetchSellerProductsForShg(activeShg.id).then((list) => {
      if (active) setProducts(list)
    })
    return () => {
      active = false
    }
  }, [isAuthenticated, activeShg?.id])

  const dismissToast = () => {
    setToastKey('')
    if (searchParams.has('notice')) {
      const next = new URLSearchParams(searchParams)
      next.delete('notice')
      setSearchParams(next, { replace: true })
    }
  }

  const updateAndPersist = (nextList, messageKey) => {
    setProducts(nextList)
    writeSellerProducts(nextList)
    if (messageKey) setToastKey(messageKey)
  }

  const handleTogglePublish = async (productId) => {
    setActionError('')
    const current = products.find((item) => item.id === productId)
    if (!current) return
    const nextPublished = current.status !== 'published'

    if (isSupabaseConfigured && isAuthenticated && activeShg?.id) {
      const res = await toggleSellerProductPublishInSupabase({
        productId,
        shgId: activeShg.id,
        nextPublished,
      })
      if (!res.ok) {
        setActionError(res.error || 'Unable to update product status.')
        return
      }
      setProducts((prev) =>
        prev.map((item) =>
          item.id === productId
            ? { ...item, status: nextPublished ? 'published' : 'draft', updatedAt: new Date().toISOString() }
            : item
        )
      )
      setToastKey(nextPublished ? 'sp_toast_published' : 'sp_toast_unpublished')
      return
    }

    let messageKey = 'sp_toast_published'
    let prevProd = null
    let nextProd = null
    const nextList = products.map((item) => {
      if (item.id !== productId) return item
      prevProd = item
      const nextStatus = item.status === 'published' ? 'draft' : 'published'
      messageKey = nextStatus === 'published' ? 'sp_toast_published' : 'sp_toast_unpublished'
      nextProd = { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
      return nextProd
    })
    updateAndPersist(nextList, messageKey)
    if (nextProd) {
      const apps = readSavedShgApplications()
      const targetAppId = nextProd.applicationId || resolveActiveSellerAppId(apps)
      recordSellerProductChangeNotification({
        applicationId: targetAppId,
        prevProduct: prevProd,
        nextProduct: nextProd,
      })
    }
  }

  const handleUpdateStock = async (productId, nextQty) => {
    setActionError('')
    const safeQty = Math.max(0, Number(nextQty) || 0)

    if (isSupabaseConfigured && isAuthenticated && activeShg?.id) {
      const res = await updateSellerProductStockInSupabase({
        productId,
        shgId: activeShg.id,
        stockQuantity: safeQty,
      })
      if (!res.ok) {
        setActionError(res.error || 'Unable to update stock.')
        return
      }
      setProducts((prev) =>
        prev.map((item) =>
          item.id === productId
            ? { ...item, stockQuantity: safeQty, updatedAt: new Date().toISOString() }
            : item
        )
      )
      setToastKey('sp_toast_stock')
      return
    }

    let prevProd = null
    let nextProd = null
    const nextList = products.map((item) => {
      if (item.id !== productId) return item
      prevProd = item
      nextProd = { ...item, stockQuantity: safeQty, updatedAt: new Date().toISOString() }
      return nextProd
    })
    updateAndPersist(nextList, 'sp_toast_stock')
    if (nextProd) {
      const apps = readSavedShgApplications()
      const targetAppId = nextProd.applicationId || resolveActiveSellerAppId(apps)
      recordSellerProductChangeNotification({
        applicationId: targetAppId,
        prevProduct: prevProd,
        nextProduct: nextProd,
      })
    }
  }

  const handleDelete = async (productId) => {
    setActionError('')
    if (isSupabaseConfigured && isAuthenticated && activeShg?.id) {
      const res = await deleteSellerProductFromSupabase({ productId, shgId: activeShg.id })
      if (!res.ok) {
        setActionError(res.error || 'Unable to delete product.')
        return
      }
      setProducts((prev) => prev.filter((item) => item.id !== productId))
      setToastKey('sp_toast_deleted')
      return
    }

    const nextList = products.filter((item) => item.id !== productId)
    updateAndPersist(nextList, 'sp_toast_deleted')
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setSortBy('newest')
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matches = products.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (q) {
        const hay = `${item.nameEn || ''} ${item.nameOr || ''} ${item.sku || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const sorted = [...matches]
    if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0))
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
    }
    return sorted
  }, [products, searchQuery, categoryFilter, statusFilter, sortBy])

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-display font-bold text-4xl text-on-surface">{t('sp_title')}</h1>
          <p className="font-body text-sm sm:text-base text-on-surface-variant">
            {t('sp_subtitle')}
          </p>
        </div>

        <Button to="/seller/products/new" variant="primary" size="lg" className="shrink-0 gap-2">
          <PlusCircle className="w-4 h-4" />
          <span>{t('sp_add_btn')}</span>
        </Button>
      </section>

      {/* Verification / Persistence Banner */}
      <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-2.5 flex items-start gap-2.5 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
        <p className="font-medium leading-relaxed">
          {isSupabaseConfigured && isAuthenticated
            ? activeShg
              ? `Connected to ${activeShg.name_en} (${activeShg.verification_status} / ${activeShg.account_status}). Unverified or suspended SHGs cannot publish products.`
              : 'Your SHG onboarding application must be approved by an administrator before you can list or publish products.'
            : t('sp_demo_notice')}
        </p>
      </div>

      {actionError ? (
        <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error">
          {actionError}
        </div>
      ) : null}

      {/* Action Status Feedback */}
      {toastKey ? (
        <div
          role="status"
          data-sp-toast
          className="rounded-xl border border-primary/30 bg-primary-container px-4 py-3 flex items-center justify-between gap-3 text-sm text-on-primary-container"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
            {t(toastKey)}
          </span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss message"
            className="text-on-primary-container hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* 4 Summary Stat Cards */}
      <SellerProductsStats products={products} />

      {/* Search, Category Filter, Status Filter & Sorting */}
      <SellerProductsToolbar
        searchQuery={searchQuery}
        categoryFilter={categoryFilter}
        statusFilter={statusFilter}
        sortBy={sortBy}
        onSearchChange={setSearchQuery}
        onCategoryChange={setCategoryFilter}
        onStatusChange={setStatusFilter}
        onSortChange={setSortBy}
      />

      {/* Empty Catalog vs No Filter Match vs Seller Product Table */}
      {products.length === 0 ? (
        <section
          data-sp-empty-state
          className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
        >
          <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="font-display font-bold text-3xl text-on-surface">{t('sp_empty_title')}</h2>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-md leading-relaxed">
            {t('sp_empty_desc')}
          </p>
          <div className="pt-2">
            <Button to="/seller/products/new" variant="primary" size="lg" className="gap-2">
              <PlusCircle className="w-4 h-4" />
              <span>{t('sp_add_btn')}</span>
            </Button>
          </div>
        </section>
      ) : filteredProducts.length === 0 ? (
        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3">
          <h2 className="font-display font-bold text-2xl text-on-surface">{t('sp_no_match_title')}</h2>
          <p className="text-sm text-on-surface-variant">{t('sp_no_match_desc')}</p>
          <Button type="button" variant="outline" size="md" onClick={handleResetFilters}>
            {t('sp_reset_filters')}
          </Button>
        </section>
      ) : (
        <SellerProductTable
          products={filteredProducts}
          onPreview={setPreviewProduct}
          onTogglePublish={handleTogglePublish}
          onUpdateStock={handleUpdateStock}
          onDelete={handleDelete}
        />
      )}

      <SellerProductPreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </div>
  )
}
