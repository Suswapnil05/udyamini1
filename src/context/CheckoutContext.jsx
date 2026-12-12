import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { normalizeIndianMobile } from '../utils/checkoutValidation'
import { CheckoutContext } from './checkoutContextValue'

const CHECKOUT_DRAFT_KEY = 'udyamini_checkout_draft'
const DEMO_ORDER_KEY = 'udyamini_demo_last_order'
const DEMO_ORDERS_LIST_KEY = 'udyamini_demo_orders'

const DEFAULT_DRAFT = {
  fullName: '',
  mobile: '',
  email: '',
  addressLine: '',
  landmark: '',
  district: 'Khordha',
  state: 'Odisha',
  pinCode: '',
  paymentMethod: 'upi',
}

function readInitialDraft() {
  if (typeof window === 'undefined') return DEFAULT_DRAFT
  try {
    const raw = window.localStorage.getItem(CHECKOUT_DRAFT_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_DRAFT, ...parsed } : DEFAULT_DRAFT
  } catch {
    return DEFAULT_DRAFT
  }
}

function readInitialOrder() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(DEMO_ORDER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function readInitialOrdersList() {
  if (typeof window === 'undefined') return []
  try {
    const rawList = window.localStorage.getItem(DEMO_ORDERS_LIST_KEY)
    if (rawList) {
      const parsed = JSON.parse(rawList)
      if (Array.isArray(parsed)) return parsed
    }
    const lastOrder = readInitialOrder()
    return lastOrder ? [lastOrder] : []
  } catch {
    return []
  }
}

function generateDemoOrderId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000)
  return `UDY-DEMO-2026-${randomDigits}`
}

/**
 * Provides persisted 3-stage checkout draft and demo order confirmation state.
 */
export function CheckoutProvider({ children }) {
  const [draft, setDraft] = useState(readInitialDraft)
  const [confirmedOrder, setConfirmedOrder] = useState(readInitialOrder)
  const [demoOrders, setDemoOrders] = useState(readInitialOrdersList)
  const submissionLockRef = useRef(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft))
    } catch {
      // Ignore storage failures cleanly
    }
  }, [draft])

  useEffect(() => {
    try {
      if (confirmedOrder) {
        window.localStorage.setItem(DEMO_ORDER_KEY, JSON.stringify(confirmedOrder))
      } else {
        window.localStorage.removeItem(DEMO_ORDER_KEY)
      }
    } catch {
      // Ignore storage failures cleanly
    }
  }, [confirmedOrder])

  useEffect(() => {
    try {
      window.localStorage.setItem(DEMO_ORDERS_LIST_KEY, JSON.stringify(demoOrders))
    } catch {
      // Ignore storage failures cleanly
    }
  }, [demoOrders])

  const updateDraftField = useCallback((field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }, [])

  const updateDraft = useCallback((patch) => {
    setDraft((prev) => ({ ...prev, ...patch }))
  }, [])

  const fillSampleAddress = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      fullName: 'Subhashree Mohanty',
      mobile: '9437012345',
      email: 'subhashree.m@example.in',
      addressLine: 'Plot 42, Saheed Nagar, Janpath Road',
      landmark: 'Near Maharshi College Park',
      district: 'Khordha',
      state: 'Odisha',
      pinCode: '751007',
    }))
  }, [])

  const confirmDemoOrder = useCallback(
    ({ items, subtotal, deliveryCharge, bundleDiscount, couponDiscount, totalPayable, clearCart }) => {
      if (submissionLockRef.current) return null
      if (!Array.isArray(items) || items.length === 0) return null

      submissionLockRef.current = true
      try {
        const orderRecord = {
          orderId: generateDemoOrderId(),
          confirmedAt: new Date().toISOString(),
          isDemoOrder: true,
          paymentMethod: draft.paymentMethod || 'upi',
          customer: {
            fullName: draft.fullName.trim(),
            mobile: normalizeIndianMobile(draft.mobile),
            email: draft.email.trim(),
          },
          address: {
            addressLine: draft.addressLine.trim(),
            landmark: draft.landmark.trim(),
            district: draft.district,
            state: draft.state.trim() || 'Odisha',
            pinCode: draft.pinCode.trim(),
          },
          items: items.map((item) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            nameOr: item.nameOr,
            price: item.price,
            quantity: item.quantity,
            unit: item.unit,
            unitOr: item.unitOr,
            shgName: item.shgName,
            district: item.district,
            image: item.image,
            fallbackImage: item.fallbackImage,
            availability: item.availability,
          })),
          subtotal,
          deliveryCharge,
          bundleDiscount,
          couponDiscount,
          totalPayable,
          shgNames: Array.from(new Set(items.map((item) => item.shgName).filter(Boolean))),
        }

        setConfirmedOrder(orderRecord)
        setDemoOrders((prev) => [orderRecord, ...prev.filter((o) => o.orderId !== orderRecord.orderId)])
        if (typeof clearCart === 'function') {
          clearCart()
        }
        return orderRecord
      } finally {
        window.setTimeout(() => {
          submissionLockRef.current = false
        }, 800)
      }
    },
    [draft]
  )

  const value = useMemo(
    () => ({
      draft,
      confirmedOrder,
      demoOrders,
      updateDraftField,
      updateDraft,
      fillSampleAddress,
      confirmDemoOrder,
    }),
    [draft, confirmedOrder, demoOrders, updateDraftField, updateDraft, fillSampleAddress, confirmDemoOrder]
  )

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>
}
