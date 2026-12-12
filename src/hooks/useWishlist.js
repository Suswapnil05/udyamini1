import { useContext } from 'react'
import { WishlistContext } from '../context/wishlistContextValue'

/**
 * Access saved wishlist product IDs, count, and toggle actions.
 */
export function useWishlist() {
  return useContext(WishlistContext)
}
