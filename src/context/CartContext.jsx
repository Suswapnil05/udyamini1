import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { mapDbProductToMarketplaceItem } from '../services/marketplaceService'
import { CartContext } from './cartContextValue'

const CART_STORAGE_KEY = 'udyamini_cart'
const COUPON_STORAGE_KEY = 'udyamini_cart_coupon'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function readInitialCart() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readInitialCoupon() {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(COUPON_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

async function ensureUserCartId(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return null
  const { data: existing } = await supabase
    .from('carts')
    .select('id, applied_coupon_code')
    .eq('user_id', userId)
    .maybeSingle()

  if (existing?.id) return existing

  const { data: created } = await supabase
    .from('carts')
    .upsert({ user_id: userId }, { onConflict: 'user_id' })
    .select('id, applied_coupon_code')
    .maybeSingle()

  return created || null
}

async function resolveProductUuid(productOrId) {
  const rawId = typeof productOrId === 'string' ? productOrId : productOrId?.id
  if (rawId && UUID_RE.test(String(rawId))) return rawId
  if (!isSupabaseConfigured || !supabase) return null

  const slug = typeof productOrId === 'object' ? productOrId?.slug : null
  if (slug) {
    const { data } = await supabase.from('products').select('id').eq('slug', slug).maybeSingle()
    if (data?.id) return data.id
  }
  if (rawId) {
    const { data } = await supabase
      .from('products')
      .select('id')
      .or(`product_code.eq.${rawId},slug.eq.${rawId}`)
      .maybeSingle()
    if (data?.id) return data.id
  }
  return null
}

/**
 * Provides persistent shopping cart state backed by Supabase (`carts` / `cart_items`)
 * when authenticated and `localStorage` fallback for guests.
 */
export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [items, setItems] = useState(readInitialCart)
  const [couponCode, setCouponCode] = useState(readInitialCoupon)
  const [lastAddedItem, setLastAddedItem] = useState(null)
  const cartIdRef = useRef(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [items])

  useEffect(() => {
    try {
      if (couponCode) {
        window.localStorage.setItem(COUPON_STORAGE_KEY, couponCode)
      } else {
        window.localStorage.removeItem(COUPON_STORAGE_KEY)
      }
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [couponCode])

  useEffect(() => {
    if (!lastAddedItem) return undefined
    const timer = window.setTimeout(() => setLastAddedItem(null), 2600)
    return () => window.clearTimeout(timer)
  }, [lastAddedItem])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
      cartIdRef.current = null
      return undefined
    }

    let cancelled = false
    const syncCartWithServer = async () => {
      const cartRow = await ensureUserCartId(user.id)
      if (!cartRow?.id || cancelled) return
      cartIdRef.current = cartRow.id

      const guestItems = readInitialCart()
      for (const guestItem of guestItems) {
        const pid = await resolveProductUuid(guestItem)
        if (!pid) continue
        await supabase.from('cart_items').upsert(
          {
            cart_id: cartRow.id,
            product_id: pid,
            quantity: Math.max(1, Number(guestItem.quantity) || 1),
          },
          { onConflict: 'cart_id,product_id', ignoreDuplicates: true }
        )
      }

      const { data: serverRows, error } = await supabase
        .from('cart_items')
        .select(
          `
          id, quantity, product_id,
          products (
            *,
            categories (id, slug, name_en, name_or),
            shgs (id, name_en, name_or, district, verification_status, account_status),
            product_images (storage_path, alt_text, is_primary, display_order)
          )
        `
        )
        .eq('cart_id', cartRow.id)
        .order('created_at', { ascending: true })

      if (!cancelled && !error && Array.isArray(serverRows)) {
        const mapped = serverRows
          .filter((row) => row.products)
          .map((row) => ({
            ...mapDbProductToMarketplaceItem(row.products),
            quantity: row.quantity,
          }))
        setItems(mapped)
        if (cartRow.applied_coupon_code) {
          setCouponCode(cartRow.applied_coupon_code)
        }
      }
    }

    syncCartWithServer()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, user?.id])

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!product?.id) return
      const qtyToAdd = Math.max(1, Number(quantity) || 1)
      let nextQty = qtyToAdd

      setItems((prev) => {
        const existing = prev.find((item) => item.id === product.id || (product.slug && item.slug === product.slug))
        if (existing) {
          nextQty = existing.quantity + qtyToAdd
          return prev.map((item) =>
            item.id === existing.id ? { ...item, quantity: nextQty } : item
          )
        }
        return [
          ...prev,
          {
            id: product.id,
            slug: product.slug,
            name: product.name,
            nameOr: product.nameOr,
            price: product.price,
            unit: product.unit,
            unitOr: product.unitOr,
            category: product.category,
            categoryLabel: product.categoryLabel,
            categoryLabelOr: product.categoryLabelOr,
            availability: product.availability,
            status: product.status,
            statusOr: product.statusOr,
            statusTone: product.statusTone,
            shgId: product.shgId || null,
            shgName: product.shgName,
            district: product.district,
            image: product.image,
            fallbackImage: product.fallbackImage,
            quantity: qtyToAdd,
          },
        ]
      })
      setLastAddedItem(product)

      if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) return
      const cartId = cartIdRef.current || (await ensureUserCartId(user.id))?.id
      if (!cartId) return
      cartIdRef.current = cartId
      const productUuid = await resolveProductUuid(product)
      if (!productUuid) return
      await supabase
        .from('cart_items')
        .upsert(
          { cart_id: cartId, product_id: productUuid, quantity: nextQty },
          { onConflict: 'cart_id,product_id' }
        )
    },
    [isAuthenticated, user]
  )

  const removeFromCart = useCallback(
    async (productId) => {
      setItems((prev) => prev.filter((item) => item.id !== productId))
      if (!isSupabaseConfigured || !supabase || !isAuthenticated || !cartIdRef.current) return
      const productUuid = await resolveProductUuid(productId)
      if (!productUuid) return
      await supabase
        .from('cart_items')
        .delete()
        .eq('cart_id', cartIdRef.current)
        .eq('product_id', productUuid)
    },
    [isAuthenticated]
  )

  const updateQuantity = useCallback(
    async (productId, nextQuantity) => {
      const qty = Number(nextQuantity)
      if (qty <= 0) {
        await removeFromCart(productId)
        return
      }
      setItems((prev) =>
        prev.map((item) => (item.id === productId ? { ...item, quantity: qty } : item))
      )
      if (!isSupabaseConfigured || !supabase || !isAuthenticated || !cartIdRef.current) return
      const productUuid = await resolveProductUuid(productId)
      if (!productUuid) return
      await supabase
        .from('cart_items')
        .upsert(
          { cart_id: cartIdRef.current, product_id: productUuid, quantity: qty },
          { onConflict: 'cart_id,product_id' }
        )
    },
    [isAuthenticated, removeFromCart]
  )

  const clearCart = useCallback(async () => {
    setItems([])
    setCouponCode('')
    if (isSupabaseConfigured && supabase && isAuthenticated && cartIdRef.current) {
      await supabase.from('cart_items').delete().eq('cart_id', cartIdRef.current)
      await supabase.from('carts').update({ applied_coupon_code: '' }).eq('id', cartIdRef.current)
    }
  }, [isAuthenticated])

  const applyCoupon = useCallback(
    (rawCode) => {
      const normalized = String(rawCode || '').trim().toUpperCase()
      if (normalized === 'ODISHA100') {
        setCouponCode('ODISHA100')
        if (isSupabaseConfigured && supabase && isAuthenticated && cartIdRef.current) {
          supabase
            .from('carts')
            .update({ applied_coupon_code: 'ODISHA100' })
            .eq('id', cartIdRef.current)
        }
        return true
      }
      return false
    },
    [isAuthenticated]
  )

  const removeCoupon = useCallback(() => {
    setCouponCode('')
    if (isSupabaseConfigured && supabase && isAuthenticated && cartIdRef.current) {
      supabase.from('carts').update({ applied_coupon_code: '' }).eq('id', cartIdRef.current)
    }
  }, [isAuthenticated])

  const cartCount = useMemo(
    () => items.reduce((total, item) => total + (item.quantity || 0), 0),
    [items]
  )

  const subtotal = useMemo(
    () => items.reduce((total, item) => total + (item.price || 0) * (item.quantity || 0), 0),
    [items]
  )

  const deliveryCharge = useMemo(() => {
    if (subtotal <= 0) return 0
    return subtotal >= 1500 ? 0 : 80
  }, [subtotal])

  const uniqueShgCount = useMemo(() => {
    const names = new Set(items.map((item) => item.shgName).filter(Boolean))
    return names.size
  }, [items])

  const bundleDiscount = useMemo(() => {
    if (subtotal <= 0) return 0
    return uniqueShgCount >= 2 || subtotal >= 1200 ? 150 : 0
  }, [subtotal, uniqueShgCount])

  const couponDiscount = useMemo(() => {
    if (couponCode === 'ODISHA100' && subtotal >= 300) return 100
    return 0
  }, [couponCode, subtotal])

  const totalPayable = useMemo(
    () => Math.max(0, subtotal + deliveryCharge - bundleDiscount - couponDiscount),
    [subtotal, deliveryCharge, bundleDiscount, couponDiscount]
  )

  const value = useMemo(
    () => ({
      items,
      cartCount,
      subtotal,
      deliveryCharge,
      bundleDiscount,
      couponCode,
      couponDiscount,
      totalPayable,
      uniqueShgCount,
      lastAddedItem,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyCoupon,
      removeCoupon,
    }),
    [
      items,
      cartCount,
      subtotal,
      deliveryCharge,
      bundleDiscount,
      couponCode,
      couponDiscount,
      totalPayable,
      uniqueShgCount,
      lastAddedItem,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyCoupon,
      removeCoupon,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
