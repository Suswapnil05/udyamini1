import { useCallback, useMemo, useState } from 'react'
import { AdminDemoFinanceContext } from './adminDemoFinanceContextValue'
import { buildIllustrativeDemoPolicies } from '../services/adminCommissionsService'

/**
 * Isolated in-memory state holder for Illustrative Demo Commission policy previews,
 * Settlement discrepancy notes, and Refund investigation notes.
 * Never persists to localStorage and never mutates real orders, payments, or seller earnings.
 */
export function AdminDemoFinanceProvider({ children }) {
  const [demoPolicies, setDemoPolicies] = useState(() => buildIllustrativeDemoPolicies())
  const [demoSettlementNotes, setDemoSettlementNotes] = useState({})
  const [demoRefundNotes, setDemoRefundNotes] = useState({})

  const upsertDemoPolicy = useCallback((policy) => {
    const todayStr = new Date().toISOString().slice(0, 10)
    setDemoPolicies((prev) => {
      const idx = prev.findIndex((p) => p.id === policy.id)
      const normalized = {
        ...policy,
        updatedAt: todayStr,
        isDemoData: true,
      }
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = normalized
        return copy
      }
      return [{ ...normalized, id: policy.id || `POL-DEMO-${Date.now()}` }, ...prev]
    })
  }, [])

  const recordDemoSettlementReview = useCallback((settlementRef, { flagged, note }) => {
    const nowIso = new Date().toISOString()
    setDemoSettlementNotes((prev) => {
      const cur = prev[settlementRef] || { flagged: false, events: [] }
      return {
        ...prev,
        [settlementRef]: {
          flagged: flagged !== undefined ? flagged : cur.flagged,
          events: [
            ...cur.events,
            {
              id: `stl-ev-${Date.now()}`,
              status: flagged ? 'discrepancy_flagged' : 'reviewed',
              timestamp: nowIso,
              noteText: note,
            },
          ],
        },
      }
    })
  }, [])

  const recordDemoRefundNote = useCallback((refundId, note) => {
    setDemoRefundNotes((prev) => ({
      ...prev,
      [refundId]: note,
    }))
  }, [])

  const value = useMemo(
    () => ({
      demoPolicies,
      demoSettlementNotes,
      demoRefundNotes,
      upsertDemoPolicy,
      recordDemoSettlementReview,
      recordDemoRefundNote,
    }),
    [
      demoPolicies,
      demoSettlementNotes,
      demoRefundNotes,
      upsertDemoPolicy,
      recordDemoSettlementReview,
      recordDemoRefundNote,
    ]
  )

  return (
    <AdminDemoFinanceContext.Provider value={value}>
      {children}
    </AdminDemoFinanceContext.Provider>
  )
}
