import {
  AlertTriangle,
  ArrowRightLeft,
  Lock,
  Pencil,
  Power,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../hooks/useLanguage'
import { CATEGORY_STATUS } from '../../../services/adminCategoriesService'
import { validateCategoryDeletion } from '../../../utils/adminCategoryValidation'

/**
 * Governance, Reassignment & Dependency-Protected Delete Panel (`/admin/categories/:id`).
 * Mutations remain locked in Live Backend and Current Browser Prototype modes.
 * Never deletes products silently; requires reassignment / child clearance first.
 */
export function AdminCategoryDependencyPanel({
  category,
  allCategories,
  assignedProducts,
  dataSource,
  canMutate,
  onToggleStatus,
  onReassignProducts,
  onDeleteCategory,
}) {
  const { language, t } = useLanguage()
  const [reassignTarget, setReassignTarget] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [feedback, setFeedback] = useState('')

  const dep = validateCategoryDeletion({
    categories: allCategories,
    categoryId: category.id,
    assignedProductsCount: assignedProducts.length,
  })

  const validReassignOptions = allCategories.filter(
    (c) => c.id !== category.id && c.status === CATEGORY_STATUS.ACTIVE
  )

  const handleReassign = () => {
    if (!canMutate || !reassignTarget || assignedProducts.length === 0) return
    onReassignProducts(
      assignedProducts.map((p) => p.id),
      reassignTarget
    )
    const targetName =
      validReassignOptions.find((c) => c.id === reassignTarget)?.nameEn || reassignTarget
    setFeedback(
      t('admc_reassign_done')
        .replace('{count}', String(assignedProducts.length))
        .replace('{target}', targetName)
    )
    setReassignTarget('')
  }

  return (
    <aside
      data-admc-action-panel
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
    >
      <div className="pb-2 border-b border-outline-variant space-y-1">
        <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
          {!canMutate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
          <span>{t('admc_panel_title')}</span>
        </h2>
        <p className="text-xs text-on-surface-variant">{t('admc_panel_sub')}</p>
      </div>

      {!canMutate ? (
        <div
          data-admc-actions-locked
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container space-y-1"
        >
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('admc_locked_title')}</span>
          </p>
          <p className="leading-relaxed">{t('admc_locked_desc')}</p>
        </div>
      ) : (
        <div
          data-admc-demo-actions-warning
          className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container leading-relaxed"
        >
          <strong>{t('adma_demo_action_badge')}: </strong>
          {t('admc_demo_action_desc')}
        </div>
      )}

      {feedback ? (
        <p
          data-admc-panel-feedback
          role="status"
          className="rounded-lg border border-primary/30 bg-primary-container/50 px-3 py-2 text-xs font-medium text-primary"
        >
          {feedback}
        </p>
      ) : null}

      {/* Edit & Status Actions */}
      <div className="space-y-2">
        <Link
          to={`/admin/categories/${encodeURIComponent(category.id)}/edit?source=${encodeURIComponent(dataSource)}`}
          data-admc-detail-edit-link
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-primary/40 bg-surface-container text-primary font-label text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('admc_edit_btn')}</span>
        </Link>

        <button
          type="button"
          data-admc-detail-status-btn
          disabled={!canMutate}
          onClick={() => {
            onToggleStatus(category.id)
            setFeedback(t('admc_status_toggled_demo'))
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Power className="w-4 h-4" aria-hidden="true" />
          <span>
            {category.status === CATEGORY_STATUS.ACTIVE
              ? t('admc_deactivate_btn')
              : t('admc_activate_btn')}
          </span>
        </button>
      </div>

      {/* Product Reassignment Helper (shown when products exist) */}
      {assignedProducts.length > 0 ? (
        <div
          data-admc-reassign-box
          className="rounded-xl border border-outline-variant bg-surface-container-low/70 p-3 space-y-2.5 text-xs"
        >
          <p className="font-semibold text-on-surface flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{t('admc_reassign_title')}</span>
          </p>
          <p className="text-[11px] text-on-surface-variant leading-relaxed">
            {t('admc_reassign_desc').replace('{count}', String(assignedProducts.length))}
          </p>
          <select
            data-admc-reassign-select
            disabled={!canMutate}
            value={reassignTarget}
            onChange={(e) => setReassignTarget(e.target.value)}
            aria-label={t('admc_reassign_aria')}
            className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface disabled:opacity-50"
          >
            <option value="">{t('admc_reassign_placeholder')}</option>
            {validReassignOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {language === 'or' && opt.nameOr ? opt.nameOr : opt.nameEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            data-admc-reassign-btn
            disabled={!canMutate || !reassignTarget}
            onClick={handleReassign}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-primary/40 bg-surface text-primary font-semibold text-[11px] hover:bg-primary hover:text-on-primary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admc_reassign_btn')}</span>
          </button>
        </div>
      ) : null}

      {/* Safe Deletion Guard */}
      <div className="pt-2 border-t border-outline-variant space-y-2.5">
        {!dep.canDelete ? (
          <div
            data-admc-delete-blocked
            className="rounded-xl border border-error/35 bg-secondary-container/45 p-3 text-xs text-on-surface space-y-1"
          >
            <p className="font-bold text-error flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('admc_delete_blocked_title')}</span>
            </p>
            {dep.hasChildren ? (
              <p className="text-[11px]">
                • {t('admc_delete_block_children').replace('{count}', String(dep.childCount))}
              </p>
            ) : null}
            {dep.hasProducts ? (
              <p className="text-[11px]">
                • {t('admc_delete_block_products').replace('{count}', String(dep.productCount))}
              </p>
            ) : null}
          </div>
        ) : null}

        {!confirmDeleteOpen ? (
          <button
            type="button"
            data-admc-delete-trigger
            disabled={!canMutate || !dep.canDelete}
            onClick={() => setConfirmDeleteOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-error/40 bg-secondary-container/40 text-error font-label text-xs font-semibold hover:bg-secondary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admc_delete_btn')}</span>
          </button>
        ) : (
          <div
            data-admc-delete-confirm
            className="rounded-xl border border-error/50 bg-secondary-container/60 p-3 space-y-2 text-xs"
          >
            <p className="font-semibold text-error">{t('admc_delete_confirm_msg')}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-admc-delete-confirm-yes
                onClick={() => onDeleteCategory(category.id)}
                className="flex-1 px-3 py-1.5 rounded-lg bg-error text-on-primary font-semibold text-[11px] cursor-pointer"
              >
                {t('admc_delete_confirm_yes')}
              </button>
              <button
                type="button"
                data-admc-delete-confirm-no
                onClick={() => setConfirmDeleteOpen(false)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface font-semibold text-[11px] cursor-pointer"
              >
                {t('so_cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
