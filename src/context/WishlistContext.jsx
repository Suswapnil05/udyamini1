import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { WishlistContext } from './wishlistContextValue'

const WISHLIST_STORAGE_KEY = 'udyamini_wishlist'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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
 * Provides persistent wishlist state backed by Supabase (`public.wishlists`)
 * for authenticated users and `localStorage` fallback for guests.
 */
export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [wishlistIds, setWishlistIds] = useState(readInitialWishlist)

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds))
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [wishlistIds])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
      return undefined
    }

    let cancelled = false
    const syncWishlistFromServer = async () => {
      const localUuids = readInitialWishlist().filter((id) => UUID_RE.test(String(id)))
      if (localUuids.length > 0) {
        await supabase
          .from('wishlists')
          .upsert(
            localUuids.map((productId) => ({ user_id: user.id, product_id: productId })),
            { onConflict: 'user_id,product_id', ignoreDuplicates: true }
          )
      }

      const { data, error } = await supabase
        .from('wishlists')
        .select('product_id')
        .eq('user_id', user.id)

      if (!cancelled && !error && Array.isArray(data)) {
        setWishlistIds(data.map((row) => row.product_id))
      }
    }

    syncWishlistFromServer()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, user?.id])

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  )

  const toggleWishlist = useCallback(
    async (productOrId) => {
      const rawId = typeof productOrId === 'string' ? productOrId : productOrId?.id
      if (!rawId) return

      const currentlySaved = wishlistIds.includes(rawId)
      setWishlistIds((prev) =>
        currentlySaved ? prev.filter((item) => item !== rawId) : [...prev, rawId]
      )

      if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
        return
      }

      let dbProductId = UUID_RE.test(String(rawId)) ? rawId : null
      if (!dbProductId && typeof productOrId === 'object' && productOrId?.slug) {
        const { data } = await supabase
          .from('products')
          .select('id')
          .eq('slug', productOrId.slug)
          .maybeSingle()
        dbProductId = data?.id || null
      }
      if (!dbProductId) return

      if (currentlySaved) {
        await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', dbProductId)
      } else {
        await supabase
          .from('wishlists')
          .upsert(
            { user_id: user.id, product_id: dbProductId },
            { onConflict: 'user_id,product_id', ignoreDuplicates: true }
          )
      }
    },
    [wishlistIds, isAuthenticated, user]
  )

  const clearWishlist = useCallback(async () => {
    setWishlistIds([])
    if (isSupabaseConfigured && supabase && isAuthenticated && user?.id) {
      await supabase.from('wishlists').delete().eq('user_id', user.id)
    }
  }, [isAuthenticated, user])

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
