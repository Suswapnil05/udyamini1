import { useCallback, useMemo, useState } from 'react'
import { AdminDemoCategoriesContext } from './adminDemoCategoriesContextValue'
import {
  buildInitialDemoCategories,
  CATEGORY_STATUS,
} from '../services/adminCategoriesService'

/**
 * Isolated in-memory state holder for Illustrative Demo category previews inside AdminLayout.
 * Never persists to localStorage and never alters live marketplace or seller-owned records.
 */
export function AdminDemoCategoriesProvider({ children }) {
  const [demoCategories, setDemoCategories] = useState(() => buildInitialDemoCategories())
  const [demoProductReassignments, setDemoProductReassignments] = useState({})

  const createDemoCategory = useCallback((payload) => {
    const nowIso = new Date().toISOString()
    const created = {
      ...payload,
      id: payload.slug,
      updatedAt: nowIso,
      history: [
        {
          id: `ch-demo-${Date.now()}`,
          action: 'created_demo',
          timestamp: nowIso,
          noteKey: 'admc_hist_created_demo',
        },
      ],
      dataSource: 'illustrative_demo',
      isDemoData: true,
    }
    setDemoCategories((prev) => [...prev, created])
    return created
  }, [])

  const updateDemoCategory = useCallback((categoryId, updates) => {
    const nowIso = new Date().toISOString()
    setDemoCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c
        return {
          ...c,
          ...updates,
          updatedAt: nowIso,
          history: [
            ...(Array.isArray(c.history) ? c.history : []),
            {
              id: `ch-demo-${Date.now()}`,
              action: 'updated_demo',
              timestamp: nowIso,
              noteKey: 'admc_hist_updated_demo',
            },
          ],
          isDemoData: true,
        }
      })
    )
  }, [])

  const toggleDemoCategoryStatus = useCallback((categoryId) => {
    const nowIso = new Date().toISOString()
    setDemoCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c
        const nextStatus =
          c.status === CATEGORY_STATUS.ACTIVE ? CATEGORY_STATUS.INACTIVE : CATEGORY_STATUS.ACTIVE
        return {
          ...c,
          status: nextStatus,
          updatedAt: nowIso,
          history: [
            ...(Array.isArray(c.history) ? c.history : []),
            {
              id: `ch-demo-${Date.now()}`,
              action: 'status_toggled_demo',
              timestamp: nowIso,
              noteKey: nextStatus === CATEGORY_STATUS.ACTIVE ? 'admc_hist_activated_demo' : 'admc_hist_deactivated_demo',
            },
          ],
        }
      })
    )
  }, [])

  const changeDemoDisplayOrder = useCallback((categoryId, nextOrder) => {
    const num = Math.max(1, Number(nextOrder) || 1)
    const nowIso = new Date().toISOString()
    setDemoCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, displayOrder: num, updatedAt: nowIso } : c))
    )
  }, [])

  const reassignDemoCategoryProducts = useCallback((productIds, targetCategoryId) => {
    if (!targetCategoryId || !Array.isArray(productIds) || productIds.length === 0) return
    setDemoProductReassignments((prev) => {
      const next = { ...prev }
      productIds.forEach((pid) => {
        next[pid] = targetCategoryId
      })
      return next
    })
  }, [])

  const deleteDemoCategory = useCallback((categoryId) => {
    setDemoCategories((prev) => prev.filter((c) => c.id !== categoryId))
  }, [])

  const value = useMemo(
    () => ({
      demoCategories,
      demoProductReassignments,
      createDemoCategory,
      updateDemoCategory,
      toggleDemoCategoryStatus,
      changeDemoDisplayOrder,
      reassignDemoCategoryProducts,
      deleteDemoCategory,
    }),
    [
      demoCategories,
      demoProductReassignments,
      createDemoCategory,
      updateDemoCategory,
      toggleDemoCategoryStatus,
      changeDemoDisplayOrder,
      reassignDemoCategoryProducts,
      deleteDemoCategory,
    ]
  )

  return (
    <AdminDemoCategoriesContext.Provider value={value}>
      {children}
    </AdminDemoCategoriesContext.Provider>
  )
}
