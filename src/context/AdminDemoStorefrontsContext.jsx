import { useCallback, useMemo, useState } from 'react'
import { AdminDemoStorefrontsContext } from './adminDemoStorefrontsContextValue'

/**
 * Isolated in-memory state holder for Illustrative Demo storefront visibility & content reviews.
 * Never persists to localStorage and never mutates real SHG verification or seller settings.
 */
export function AdminDemoStorefrontsProvider({ children }) {
  const [demoOverrides, setDemoOverrides] = useState({})

  const recordDemoVisibilityChange = useCallback((storefrontId, nextVisibility, reason) => {
    const nowIso = new Date().toISOString()
    setDemoOverrides((prev) => {
      const cur = prev[storefrontId] || { events: [] }
      return {
        ...prev,
        [storefrontId]: {
          ...cur,
          visibilityStatus: nextVisibility,
          events: [
            ...cur.events,
            {
              id: `sf-vis-${Date.now()}`,
              type: 'visibility',
              action: `visibility_${nextVisibility}`,
              reasonText: reason,
              labelKey: 'admsf_hist_vis_demo',
              timestamp: nowIso,
              isDemoData: true,
            },
          ],
        },
      }
    })
  }, [])

  const recordDemoContentReview = useCallback(
    (storefrontId, decisionStatus, reason, note) => {
      const nowIso = new Date().toISOString()
      setDemoOverrides((prev) => {
        const cur = prev[storefrontId] || { events: [] }
        return {
          ...prev,
          [storefrontId]: {
            ...cur,
            contentReviewStatus: decisionStatus,
            contentReviewNote: note || reason || '',
            events: [
              ...cur.events,
              {
                id: `sf-rev-${Date.now()}`,
                type: 'content_review',
                action: `content_${decisionStatus}`,
                reasonText: reason,
                noteText: note,
                labelKey: 'admsf_hist_rev_demo',
                timestamp: nowIso,
                isDemoData: true,
              },
            ],
          },
        }
      })
    },
    []
  )

  const value = useMemo(
    () => ({
      demoOverrides,
      recordDemoVisibilityChange,
      recordDemoContentReview,
    }),
    [demoOverrides, recordDemoVisibilityChange, recordDemoContentReview]
  )

  return (
    <AdminDemoStorefrontsContext.Provider value={value}>
      {children}
    </AdminDemoStorefrontsContext.Provider>
  )
}
