import { useContext } from 'react'
import { AdminDemoCategoriesContext } from '../context/adminDemoCategoriesContextValue'

/**
 * Access isolated in-memory Illustrative Demo category state inside AdminLayout.
 */
export function useAdminDemoCategories() {
  return useContext(AdminDemoCategoriesContext)
}
