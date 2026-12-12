import { useCallback, useEffect, useMemo, useState } from 'react'
import { WishlistContext } from './wishlistContextValue'

const WISHLIST_STORAGE_KEY = 'udyamini_wishlist'

function readInitialWishlist() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Provides persistent localStorage-backed wishlist state across customer pages.
 */
export function WishlistProvider({ children }) {
  const [wishlistIds, setWishlistIds] = useState(readInitialWishlist)

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds))
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [wishlistIds])

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  )

  const toggleWishlist = useCallback((productOrId) => {
    const id = typeof productOrId === 'string' ? productOrId : productOrId?.id
    if (!id) return
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }, [])

  const clearWishlist = useCallback(() => {
    setWishlistIds([])
  }, [])

  const value = useMemo(
    () => ({
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isWishlisted,
      toggleWishlist,
      clearWishlist,
    }),
    [wishlistIds, isWishlisted, toggleWishlist, clearWishlist]
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
