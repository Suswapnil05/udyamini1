import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS } from '../services/storageService'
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

function mapDbOrderRowToUiOrder(row) {
  const items = Array.isArray(row.order_items)
    ? row.order_items.map((it) => ({
        id: it.product_id,
        slug: it.product_slug,
        name: it.product_name_en,
        nameOr: it.product_name_or || it.product_name_en,
        price: Number(it.unit_price) || 0,
        quantity: Number(it.quantity) || 1,
        unit: it.unit_en || 'pack',
        shgName: it.shgs?.name_en || 'UDYAMINI SHG',
        district: it.shgs?.district || row.shipping_district,
        image: resolvePublicStorageUrl(
          STORAGE_BUCKETS.PRODUCT_IMAGES,
          it.image_path || '/images/traditional-pitha-platter.jpg'
        ),
        fallbackImage: '/images/traditional-pitha-platter.jpg',
      }))
    : []

  const addr = row.shipping_address || {}
  const payment = Array.isArray(row.payments) ? row.payments[0] : null

  return {
    orderId: row.order_number,
    dbOrderId: row.id,
    confirmedAt: row.placed_at,
    isDemoOrder: false,
    isSimulatedPayment: payment ? Boolean(payment.is_simulated) : true,
    overallStatus: row.overall_status,
    paymentStatus: payment?.status || 'pending',
    paymentMethod: row.payment_method,
    customer: {
      fullName: row.customer_name,
      mobile: row.customer_mobile,
      email: row.customer_email || '',
    },
    address: {
      addressLine: addr.addressLine || '',
      landmark: addr.landmark || '',
      district: row.shipping_district,
      state: addr.state || 'Odisha',
      pinCode: row.shipping_pin_code,
    },
    items,
    subtotal: Number(row.items_subtotal) || 0,
    deliveryCharge: Number(row.delivery_charge) || 0,
    bundleDiscount: Number(row.bundle_discount) || 0,
    couponDiscount: Number(row.coupon_discount) || 0,
    totalPayable: Number(row.total_payable) || 0,
    shgNames: Array.from(new Set(items.map((item) => item.shgName).filter(Boolean))),
  }
}

/**
 * Provides persisted 3-stage checkout draft, customer saved addresses,
 * and transactional Supabase order placement + history.
 */
export function CheckoutProvider({ children }) {
  const { isAuthenticated, user, profile } = useAuth()
  const [draft, setDraft] = useState(readInitialDraft)
  const [confirmedOrder, setConfirmedOrder] = useState(readInitialOrder)
  const [demoOrders, setDemoOrders] = useState(readInitialOrdersList)
  const [liveOrders, setLiveOrders] = useState([])
  const [savedAddresses, setSavedAddresses] = useState([])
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
      if (confirmedOrder && confirmedOrder.isDemoOrder) {
        window.localStorage.setItem(DEMO_ORDER_KEY, JSON.stringify(confirmedOrder))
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

  const refreshCustomerData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
      setLiveOrders([])
      setSavedAddresses([])
      return
    }

    const [ordersRes, addressesRes] = await Promise.all([
      supabase
        .from('orders')
        .select(
          `
          *,
          order_items (*, shgs (name_en, district)),
          payments (status, is_simulated, gateway_reference)
        `
        )
        .eq('customer_id', user.id)
        .order('placed_at', { ascending: false }),
      supabase
        .from('customer_addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('updated_at', { ascending: false }),
    ])

    if (!ordersRes.error && Array.isArray(ordersRes.data)) {
      setLiveOrders(ordersRes.data.map(mapDbOrderRowToUiOrder))
    }

    if (!addressesRes.error && Array.isArray(addressesRes.data)) {
      setSavedAddresses(addressesRes.data)
      const def = addressesRes.data[0]
      if (def) {
        setDraft((prev) => ({
          ...prev,
          fullName: prev.fullName || def.full_name || profile?.full_name || '',
          mobile: prev.mobile || def.mobile || profile?.mobile || '',
          email: prev.email || profile?.email || user.email || '',
          addressLine: prev.addressLine || def.address_line || '',
          landmark: prev.landmark || def.landmark || '',
          district: prev.addressLine ? prev.district : def.district || 'Khordha',
          state: prev.state || def.state || 'Odisha',
          pinCode: prev.pinCode || def.pin_code || '',
        }))
      } else if (profile || user) {
        setDraft((prev) => ({
          ...prev,
          fullName: prev.fullName || profile?.full_name || '',
          mobile: prev.mobile || profile?.mobile || '',
          email: prev.email || profile?.email || user?.email || '',
        }))
      }
    }
  }, [isAuthenticated, user, profile])

  useEffect(() => {
    let cancelled = false
    if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
      return undefined
    }
    const timer = queueMicrotask(() => {
      if (!cancelled) {
        refreshCustomerData()
      }
    })
    void timer
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, user, refreshCustomerData])

  const updateDraftField = useCallback((field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }, [])

  const updateDraft = useCallback(
    async (patch) => {
      setDraft((prev) => ({ ...prev, ...patch }))
      if (isSupabaseConfigured && supabase && isAuthenticated && user?.id && patch) {
        if (!patch.addressLine && !patch.pinCode && (patch.fullName || patch.mobile)) {
          const profUpdate = {}
          if (patch.fullName?.trim()) profUpdate.full_name = patch.fullName.trim()
          if (patch.mobile !== undefined) profUpdate.mobile = normalizeIndianMobile(patch.mobile)
          if (Object.keys(profUpdate).length > 0) {
            await supabase.from('profiles').update(profUpdate).eq('id', user.id)
          }
        }

        if (patch.addressLine || patch.pinCode) {
          const merged = { ...draft, ...patch }
          if (merged.addressLine?.trim() && /^[1-9]\d{5}$/.test(String(merged.pinCode || '').trim())) {
            await supabase
              .from('customer_addresses')
              .update({ is_default: false })
              .eq('user_id', user.id)
              .eq('is_default', true)
            await supabase.from('customer_addresses').insert({
              user_id: user.id,
              full_name: merged.fullName?.trim() || profile?.full_name || 'UDYAMINI Customer',
              mobile: normalizeIndianMobile(merged.mobile) || profile?.mobile || '9000000000',
              address_line: merged.addressLine.trim(),
              landmark: (merged.landmark || '').trim(),
              district: merged.district || 'Khordha',
              state: merged.state?.trim() || 'Odisha',
              pin_code: merged.pinCode.trim(),
              is_default: true,
            })
            refreshCustomerData()
          }
        }
      }
    },
    [draft, isAuthenticated, user, profile, refreshCustomerData]
  )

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

  const submitLiveOrder = useCallback(
    async ({ items, couponCode, clearCart }) => {
      if (submissionLockRef.current) return { ok: false, error: 'Order submission already in progress.' }
      if (!isSupabaseConfigured || !supabase || !isAuthenticated || !user?.id) {
        return { ok: false, error: 'Sign in required to submit a database order.' }
      }
      if (!Array.isArray(items) || items.length === 0) {
        return { ok: false, error: 'Your cart is empty.' }
      }

      submissionLockRef.current = true
      try {
        const { data, error } = await supabase.rpc('place_marketplace_order', {
          p_items: items.map((item) => ({
            productId: item.id,
            slug: item.slug,
            quantity: Math.max(1, Number(item.quantity) || 1),
          })),
          p_customer: {
            fullName: draft.fullName.trim(),
            mobile: normalizeIndianMobile(draft.mobile),
            email: draft.email.trim(),
          },
          p_shipping_address: {
            addressLine: draft.addressLine.trim(),
            landmark: draft.landmark.trim(),
            district: draft.district,
            state: draft.state.trim() || 'Odisha',
            pinCode: draft.pinCode.trim(),
          },
          p_payment_method: draft.paymentMethod || 'upi',
          p_coupon_code: couponCode || null,
        })

        if (error || !data) {
          return { ok: false, error: error?.message || 'Unable to place order.' }
        }

        const orderReceipt = {
          orderId: data.orderNumber,
          dbOrderId: data.orderId,
          confirmedAt: data.placedAt,
          isDemoOrder: false,
          isSimulatedPayment: Boolean(data.isSimulatedPayment),
          paymentMethod: data.paymentMethod,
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
          items: items.map((item) => ({ ...item })),
          subtotal: Number(data.subtotal) || 0,
          deliveryCharge: Number(data.deliveryCharge) || 0,
          bundleDiscount: Number(data.bundleDiscount) || 0,
          couponDiscount: Number(data.couponDiscount) || 0,
          totalPayable: Number(data.totalPayable) || 0,
          shgNames: Array.from(new Set(items.map((item) => item.shgName).filter(Boolean))),
        }

        setConfirmedOrder(orderReceipt)
        if (typeof clearCart === 'function') {
          await clearCart()
        }
        await refreshCustomerData()
        return { ok: true, order: orderReceipt }
      } finally {
        window.setTimeout(() => {
          submissionLockRef.current = false
        }, 800)
      }
    },
    [draft, isAuthenticated, user?.id, refreshCustomerData]
  )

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

  const orders = isAuthenticated ? liveOrders : demoOrders

  const value = useMemo(
    () => ({
      draft,
      confirmedOrder,
      demoOrders: orders,
      liveOrders,
      savedAddresses,
      updateDraftField,
      updateDraft,
      fillSampleAddress,
      submitLiveOrder,
      confirmDemoOrder,
      refreshCustomerData,
    }),
    [
      draft,
      confirmedOrder,
      orders,
      liveOrders,
      savedAddresses,
      updateDraftField,
      updateDraft,
      fillSampleAddress,
      submitLiveOrder,
      confirmDemoOrder,
      refreshCustomerData,
    ]
  )

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>
}
