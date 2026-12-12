import { useContext } from 'react'
import { AdminDemoStorefrontsContext } from '../context/adminDemoStorefrontsContextValue'

/**
 * Access isolated in-memory Illustrative Demo storefront state inside AdminLayout.
 */
export function useAdminDemoStorefronts() {
  return useContext(AdminDemoStorefrontsContext)
}
