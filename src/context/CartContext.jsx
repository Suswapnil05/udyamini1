import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './cartContextValue'

const CART_STORAGE_KEY = 'udyamini_cart'
const COUPON_STORAGE_KEY = 'udyamini_cart_coupon'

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

/**
 * Provides persistent shopping cart state backed by localStorage across customer routes.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(readInitialCart)
  const [couponCode, setCouponCode] = useState(readInitialCoupon)
  const [lastAddedItem, setLastAddedItem] = useState(null)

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

  const addToCart = useCallback((product, quantity = 1) => {
    if (!product?.id) return
    const qtyToAdd = Math.max(1, Number(quantity) || 1)
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + qtyToAdd } : item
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
          shgName: product.shgName,
          district: product.district,
          image: product.image,
          fallbackImage: product.fallbackImage,
          quantity: qtyToAdd,
        },
      ]
    })
    setLastAddedItem(product)
  }, [])

  const removeFromCart = useCallback((productId) => {
    setItems((prev) => prev.filter((item) => item.id !== productId))
  }, [])

  const updateQuantity = useCallback((productId, nextQuantity) => {
    const qty = Number(nextQuantity)
    if (qty <= 0) {
      setItems((prev) => prev.filter((item) => item.id !== productId))
      return
    }
    setItems((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: qty } : item))
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setCouponCode('')
  }, [])

  const applyCoupon = useCallback((rawCode) => {
    const normalized = String(rawCode || '').trim().toUpperCase()
    if (normalized === 'ODISHA100') {
      setCouponCode('ODISHA100')
      return true
    }
    return false
  }, [])

  const removeCoupon = useCallback(() => {
    setCouponCode('')
  }, [])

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
