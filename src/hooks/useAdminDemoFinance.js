import { useContext } from 'react'
import { AdminDemoFinanceContext } from '../context/adminDemoFinanceContextValue'

/**
 * Access isolated in-memory Illustrative Demo finance preview actions inside AdminLayout.
 */
export function useAdminDemoFinance() {
  return useContext(AdminDemoFinanceContext)
}
