import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { buildSellerAnalyticsBundle, resolveAnalyticsDateBounds } from '../data/sellerAnalyticsData'
import { PAYMENT_STATUS, summarizeSellerEarnings } from '../data/sellerEarningsData'
import {
  fetchSellerOrdersFromSupabase,
  fetchSellerProductsForShg,
} from './sellerBackendService'
import {
  createSignedPrivateFileUrl,
  STORAGE_BUCKETS,
  uploadExpenseReceipt,
} from './storageService'

function mapDbCommissionConfig(policies = [], shgId) {
  if (!Array.isArray(policies) || policies.length === 0) return null
  const shgSpecific = policies.find((p) => p.scope === 'shg' && p.shg_id === shgId)
  const chosen = shgSpecific || policies.find((p) => p.scope === 'platform_default') || null
  if (!chosen) return null
  return {
    id: chosen.id,
    applicationId: shgId,
    ratePercent: Number(chosen.rate_percent),
    policyLabel: chosen.policy_label || 'Platform Commission',
    scope: chosen.scope,
  }
}

function mapDbSettlementsToPayments(settlements = [], orders = []) {
  const orderCodeByUuid = new Map()
  ;(Array.isArray(orders) ? orders : []).forEach((o) => {
    if (o.dbId) orderCodeByUuid.set(o.dbId, o.orderId)
  })
  const list = []
  settlements.forEach((st) => {
    const items = Array.isArray(st.settlement_items) ? st.settlement_items : []
    if (items.length === 0) {
      list.push({
        id: st.id,
        settlementCode: st.settlement_code,
        orderId: '',
        amount: Number(st.net_payout_amount) || 0,
        grossAmount: Number(st.gross_amount) || 0,
        commissionAmount: Number(st.commission_amount) || 0,
        status: st.status || PAYMENT_STATUS.PENDING,
        paymentDate: st.paid_at || st.created_at,
        paymentMethod: st.payment_method || '',
        transactionRef: st.transaction_reference || '',
        fromSupabase: true,
      })
      return
    }
    items.forEach((it) => {
      list.push({
        id: `${st.id}-${it.shg_order_id}`,
        settlementId: st.id,
        settlementCode: st.settlement_code,
        shgOrderId: it.shg_order_id,
        orderId: orderCodeByUuid.get(it.shg_order_id) || it.shg_order_id,
        amount: Number(it.net_amount) || 0,
        grossAmount: Number(it.order_gross) || 0,
        commissionAmount: Number(it.commission_deducted) || 0,
        status: st.status || PAYMENT_STATUS.PENDING,
        paymentDate: st.paid_at || st.created_at,
        paymentMethod: st.payment_method || '',
        transactionRef: st.transaction_reference || '',
        fromSupabase: true,
      })
    })
  })
  return list
}

function mapDbExpense(row) {
  return {
    id: row.id,
    shgId: row.shg_id,
    applicationId: row.shg_id,
    category: row.category,
    title: row.title,
    amount: Number(row.amount) || 0,
    expenseDate: row.expense_date,
    description: row.description || '',
    receiptPath: row.receipt_path || '',
    receiptName: row.receipt_name || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    fromSupabase: true,
  }
}

/**
 * Loads genuine financial data for an SHG strictly scoped to `shgId`.
 * Never fabricates payments, settlements, or commission percentages.
 */
export async function fetchSellerFinanceBundleFromSupabase(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return null
  }

  const [orders, catalogProducts, settlementsRes, policiesRes, expensesRes] = await Promise.all([
    fetchSellerOrdersFromSupabase(shgId),
    fetchSellerProductsForShg(shgId),
    supabase
      .from('shg_settlements')
      .select('*, settlement_items (*)')
      .eq('shg_id', shgId)
      .order('created_at', { ascending: false }),
    supabase
      .from('commission_policies')
      .select('*')
      .eq('status', 'active')
      .or(`scope.eq.platform_default,shg_id.eq.${shgId}`),
    supabase
      .from('shg_expenses')
      .select('*')
      .eq('shg_id', shgId)
      .order('expense_date', { ascending: false }),
  ])

  const settlements = !settlementsRes.error && Array.isArray(settlementsRes.data) ? settlementsRes.data : []
  const payments = mapDbSettlementsToPayments(settlements, orders)
  const commissionConfig =
    !policiesRes.error && Array.isArray(policiesRes.data)
      ? mapDbCommissionConfig(policiesRes.data, shgId)
      : null
  const expenses = !expensesRes.error && Array.isArray(expensesRes.data)
    ? expensesRes.data.map(mapDbExpense)
    : []

  const summary = summarizeSellerEarnings(orders, payments, commissionConfig)

  return {
    orders,
    catalogProducts,
    settlements,
    payments,
    expenses,
    commissionConfig,
    summary,
    fromSupabase: true,
  }
}

export async function createSellerExpenseInSupabase({ userId, shgId, form, receiptFile = null }) {
  if (!isSupabaseConfigured || !supabase || !userId || !shgId) {
    return { ok: false, error: 'Authenticated SHG ownership required.' }
  }

  let receiptPath = ''
  let receiptName = ''
  if (receiptFile) {
    const uploaded = await uploadExpenseReceipt({ userId, file: receiptFile })
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error || 'Receipt upload failed.' }
    }
    receiptPath = uploaded.storagePath
    receiptName = uploaded.fileName
  }

  const { data, error } = await supabase
    .from('shg_expenses')
    .insert({
      shg_id: shgId,
      created_by: userId,
      category: form.category || 'other',
      title: String(form.title || '').trim(),
      amount: Number(form.amount) || 0,
      expense_date: form.expenseDate,
      description: String(form.description || '').trim(),
      receipt_path: receiptPath,
      receipt_name: receiptName,
    })
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to save expense.' }
  }
  return { ok: true, expense: mapDbExpense(data) }
}

export async function updateSellerExpenseInSupabase({ userId, shgId, expenseId, form, receiptFile = null }) {
  if (!isSupabaseConfigured || !supabase || !userId || !shgId || !expenseId) {
    return { ok: false, error: 'Missing expense record or SHG context.' }
  }

  const updateFields = {
    category: form.category || 'other',
    title: String(form.title || '').trim(),
    amount: Number(form.amount) || 0,
    expense_date: form.expenseDate,
    description: String(form.description || '').trim(),
  }

  if (receiptFile) {
    const uploaded = await uploadExpenseReceipt({ userId, file: receiptFile })
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error || 'Receipt upload failed.' }
    }
    updateFields.receipt_path = uploaded.storagePath
    updateFields.receipt_name = uploaded.fileName
  }

  const { data, error } = await supabase
    .from('shg_expenses')
    .update(updateFields)
    .eq('id', expenseId)
    .eq('shg_id', shgId)
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message || 'Unable to update expense.' }
  }
  return { ok: true, expense: mapDbExpense(data) }
}

export async function deleteSellerExpenseInSupabase({ shgId, expenseId }) {
  if (!isSupabaseConfigured || !supabase || !shgId || !expenseId) {
    return { ok: false, error: 'Missing expense record or SHG context.' }
  }
  const { error } = await supabase
    .from('shg_expenses')
    .delete()
    .eq('id', expenseId)
    .eq('shg_id', shgId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function getExpenseReceiptSignedUrl(receiptPath) {
  return createSignedPrivateFileUrl(STORAGE_BUCKETS.EXPENSE_RECEIPTS, receiptPath, 300)
}

export async function fetchSellerAnalyticsFromSupabase({
  shgId,
  preset = '30d',
  customFrom = '',
  customTo = '',
  language = 'en',
}) {
  if (!isSupabaseConfigured || !supabase || !shgId) return null

  const finance = await fetchSellerFinanceBundleFromSupabase(shgId)
  if (!finance) return null

  const bounds = resolveAnalyticsDateBounds(preset, customFrom, customTo)
  const { data: customerStats } = await supabase.rpc('get_seller_analytics_customer_summary', {
    p_shg_id: shgId,
    p_start_at: bounds.startMs ? new Date(bounds.startMs).toISOString() : null,
    p_end_at: bounds.endMs ? new Date(bounds.endMs).toISOString() : null,
  })

  const bundle = buildSellerAnalyticsBundle({
    applicationId: shgId,
    preset,
    customFrom,
    customTo,
    language,
    sourceData: {
      orders: finance.orders,
      payments: finance.payments,
      expenses: finance.expenses,
      catalogProducts: finance.catalogProducts,
      commissionConfig: finance.commissionConfig,
    },
  })

  return {
    ...bundle,
    customerAnalytics: customerStats || {
      uniqueCustomers: 0,
      repeatCustomers: 0,
      newCustomers: 0,
    },
    settlementsCount: finance.settlements.length,
    fromSupabase: true,
  }
}
