import { useState } from 'react'
import { Edit3, Eye, Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  getCategoryFallbackImage,
  LOW_STOCK_THRESHOLD,
  SELLER_PRODUCT_CATEGORIES,
} from '../../../data/sellerProductsData'
import { useLanguage } from '../../../hooks/useLanguage'
import { SmartImage } from '../../ui/SmartImage'

/**
 * Seller My Products table with View, Edit, Publish/Unpublish, inline Stock +/- controls,
 * and confirmed Delete action.
 */
export function SellerProductTable({
  products,
  onPreview,
  onTogglePublish,
  onUpdateStock,
  onDelete,
}) {
  const { language, t } = useLanguage()
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const isOr = language === 'or'

  return (
    <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
              <th className="py-3 pl-4 pr-2 font-semibold">{t('sp_th_product')}</th>
              <th className="py-3 px-2 font-semibold">{t('sp_th_category')}</th>
              <th className="py-3 px-2 font-semibold">{t('sp_th_price')}</th>
              <th className="py-3 px-2 font-semibold">{t('sp_th_stock')}</th>
              <th className="py-3 px-2 font-semibold">{t('sp_th_status')}</th>
              <th className="py-3 pl-2 pr-4 font-semibold text-right">{t('sp_th_actions')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {products.map((product) => {
              const catObj = SELLER_PRODUCT_CATEGORIES.find((c) => c.value === product.category)
              const catLabel = catObj ? (isOr ? catObj.labelOr : catObj.label) : product.category
              const fallbackImg = getCategoryFallbackImage(product.category)
              const primaryImg = product.images?.[0]?.previewUrl || fallbackImg
              const isPublished = product.status === 'published'
              const stockNum = Number(product.stockQuantity) || 0
              const isLowStock = stockNum <= LOW_STOCK_THRESHOLD
              const updatedText = product.updatedAt
                ? new Date(product.updatedAt).toLocaleDateString(isOr ? 'or-IN' : 'en-IN', {
                    day: '2-digit',
                    month: 'short',
                  })
                : '—'
              const isConfirmingDel = confirmDeleteId === product.id

              return (
                <tr
                  key={product.id}
                  data-seller-product-row={product.id}
                  className="hover:bg-surface-container-low/40 align-middle"
                >
                  <td className="py-3 pl-4 pr-2 max-w-[225px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SmartImage
                        src={primaryImg}
                        fallbackSrc={fallbackImg}
                        alt={product.nameEn}
                        loading="eager"
                        className="w-11 h-11 rounded-lg object-cover border border-outline-variant shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-title font-semibold text-on-surface truncate">
                          {product.nameEn}
                        </p>
                        {product.nameOr ? (
                          <p lang="or" className="text-xs text-primary truncate">
                            {product.nameOr}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-2 text-xs text-on-surface-variant max-w-[140px]">
                    <div className="flex flex-col gap-1">
                      <span className="line-clamp-2">{catLabel}</span>
                      <span
                        className={`inline-flex w-fit px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          product.fulfillmentType === 'made_to_order'
                            ? 'bg-tertiary-container text-on-tertiary-container'
                            : 'bg-primary-container text-on-primary-container'
                        }`}
                      >
                        {product.fulfillmentType === 'made_to_order'
                          ? isOr
                            ? 'ଅର୍ଡର ଅନୁଯାୟୀ'
                            : 'Made-to-Order'
                          : isOr
                            ? 'ଷ୍ଟକରେ ଅଛି'
                            : 'In-Stock'}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-2 font-title font-semibold text-on-surface tabular-nums whitespace-nowrap">
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </td>

                  <td className="py-3 px-2 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <div className="inline-flex items-center rounded-lg border border-outline-variant bg-surface-container-low w-fit">
                        <button
                          type="button"
                          onClick={() => onUpdateStock(product.id, Math.max(0, stockNum - 1))}
                          disabled={stockNum <= 0}
                          aria-label={`Decrease stock for ${product.nameEn}`}
                          className="w-6 h-7 inline-flex items-center justify-center hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span
                          data-sp-stock-val={product.id}
                          className="w-7 text-center font-semibold text-xs tabular-nums"
                        >
                          {stockNum}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateStock(product.id, stockNum + 1)}
                          aria-label={`Increase stock for ${product.nameEn}`}
                          className="w-6 h-7 inline-flex items-center justify-center hover:bg-surface-container cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      {isLowStock ? (
                        <span className="text-[11px] font-semibold text-secondary">
                          {t('sp_low_stock_tag')}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td className="py-3 px-2 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <span
                        data-sp-status-badge={product.id}
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isPublished
                            ? 'bg-primary-container text-on-primary-container'
                            : 'bg-tertiary-container text-on-tertiary-container border border-mustard/60'
                        }`}
                      >
                        {isPublished ? t('sp_status_published') : t('sp_status_draft')}
                      </span>
                      <span className="text-[11px] text-on-surface-variant tabular-nums">
                        {t('sp_th_updated')}: {updatedText}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 pl-2 pr-4 text-right">
                    {isConfirmingDel ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(product.id)
                            setConfirmDeleteId('')
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
                        >
                          {t('sp_confirm_del_yes')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId('')}
                          className="px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface cursor-pointer"
                        >
                          {t('sp_confirm_del_no')}
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-1.5 min-w-[168px]">
                        <button
                          type="button"
                          onClick={() => onPreview(product)}
                          data-sp-view-btn={product.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-on-surface cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('sp_action_view')}</span>
                        </button>

                        <Link
                          to={`/seller/products/${product.id}/edit`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{t('sp_action_edit')}</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => onTogglePublish(product.id)}
                          data-sp-toggle-pub={product.id}
                          className="px-2 py-1 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-primary cursor-pointer"
                        >
                          {isPublished ? t('sp_action_unpublish') : t('sp_action_publish')}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`${t('sp_action_delete')} ${product.nameEn}`}
                          data-sp-delete-btn={product.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t('sp_action_delete')}</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
