import {
  readSellerCommissionConfig,
  SELLER_COMMISSION_CONFIG_KEY,
} from '../data/sellerEarningsData'
import { readResolvedSellerApplications } from '../data/sellerSettingsData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { FINANCE_DATA_SOURCE } from './adminRevenueService'

export const COMMISSION_POLICY_TYPES = {
  PERCENTAGE: 'percentage',
  FIXED_PER_ORDER: 'fixed_per_order',
  CATEGORY_SPECIFIC: 'category_specific',
  SHG_SPECIFIC: 'shg_specific',
  PROMOTIONAL: 'promotional',
}

export const POLICY_STATUS = {
  ACTIVE: 'active',
  SCHEDULED: 'scheduled',
  INACTIVE: 'inactive',
  NOT_CONFIGURED: 'not_configured',
}

function buildIllustrativeDemoPolicies(referenceMs = Date.now()) {
  const daysAgo = (d) => new Date(referenceMs - d * 86400000).toISOString().slice(0, 10)
  return [
    {
      id: 'POL-DEMO-01',
      name: 'Standard Odisha Marketplace Commission (Demo)',
      type: COMMISSION_POLICY_TYPES.PERCENTAGE,
      rateOrAmount: 5,
      unit: 'percent',
      scopeLabel: 'All Eligible Categories (Default Demo)',
      categories: ['handloom', 'pattachitra', 'sweets'],
      shgIds: [],
      effectiveDate: daysAgo(90),
      status: POLICY_STATUS.ACTIVE,
      updatedAt: daysAgo(30),
      description:
        'Illustrative 5% marketplace facilitation fee on delivered non-promotional items.',
      isDemoData: true,
    },
    {
      id: 'POL-DEMO-02',
      name: 'Traditional Pitha Zero-Fee Empowerment Tier (Demo)',
      type: COMMISSION_POLICY_TYPES.PROMOTIONAL,
      rateOrAmount: 0,
      unit: 'percent',
      scopeLabel: 'Category: Traditional Pitha (Women Kitchens)',
      categories: ['pitha'],
      shgIds: [],
      effectiveDate: daysAgo(60),
      status: POLICY_STATUS.ACTIVE,
      updatedAt: daysAgo(15),
      description:
        'Promotional 0% commission waiver supporting rural women homemade pitha kitchens.',
      isDemoData: true,
    },
    {
      id: 'POL-DEMO-03',
      name: 'Flat Handling Fee Draft for High-Value Crafts (Demo)',
      type: COMMISSION_POLICY_TYPES.FIXED_PER_ORDER,
      rateOrAmount: 45,
      unit: 'inr',
      scopeLabel: 'Selected Artisan Clusters',
      categories: ['handicrafts'],
      shgIds: ['SHG-OD-002', 'SHG-OD-009'],
      effectiveDate: daysAgo(-7),
      status: POLICY_STATUS.INACTIVE,
      updatedAt: daysAgo(5),
      description: 'Inactive draft policy kept for preview only; not applied automatically.',
      isDemoData: true,
    },
  ]
}

function readLocalBrowserCommissionPolicies() {
  const apps = readResolvedSellerApplications()
  const found = []

  apps.forEach((app) => {
    const cfg = readSellerCommissionConfig(app.applicationId)
    if (cfg) {
      found.push({
        id: `LOC-POL-${app.applicationId}`,
        name: cfg.policyLabel || `Commission Config (${app.shgName})`,
        type: COMMISSION_POLICY_TYPES.SHG_SPECIFIC,
        rateOrAmount: cfg.ratePercent,
        unit: 'percent',
        scopeLabel: `${app.shgName} (${app.applicationId})`,
        categories: [],
        shgIds: [app.applicationId],
        effectiveDate: '—',
        status: POLICY_STATUS.ACTIVE,
        updatedAt: '',
        description: 'Read strictly from browser-local seller commission configuration.',
        isDemoData: false,
      })
    }
  })

  // Also inspect global localStorage map safely without inventing any policy
  if (found.length === 0 && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SELLER_COMMISSION_CONFIG_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed.ratePercent === 'number') {
          found.push({
            id: 'LOC-POL-LOCAL',
            name: parsed.policyLabel || 'Local Browser Commission Policy',
            type: COMMISSION_POLICY_TYPES.PERCENTAGE,
            rateOrAmount: parsed.ratePercent,
            unit: 'percent',
            scopeLabel: 'Browser Prototype Config',
            categories: [],
            shgIds: [],
            effectiveDate: '—',
            status: POLICY_STATUS.ACTIVE,
            updatedAt: '',
            description: 'Browser-local configuration entry.',
            isDemoData: false,
          })
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
  }

  return found
}

/**
 * Interactive Commission Calculator Preview helper.
 * Never assumes a platform fee unless provided via inputs.
 */
export function calculateCommissionPreview({
  orderItemValue,
  commissionType,
  rateOrAmount,
  otherDeductions = 0,
}) {
  const itemVal = Math.max(0, Number(orderItemValue) || 0)
  const rawRate = Math.max(0, Number(rateOrAmount) || 0)
  const ded = Math.max(0, Number(otherDeductions) || 0)

  let platformCommission = 0
  if (
    commissionType === COMMISSION_POLICY_TYPES.FIXED_PER_ORDER ||
    commissionType === 'fixed'
  ) {
    platformCommission = Math.min(itemVal, Math.round(rawRate))
  } else {
    const pct = Math.min(100, rawRate)
    platformCommission = Math.round((itemVal * pct) / 100)
  }

  const shgBeforeDeductions = Math.max(0, itemVal - platformCommission)
  const netAfterDeductions = Math.max(0, shgBeforeDeductions - ded)

  return {
    eligibleOrderValue: itemVal,
    platformCommission,
    shgBeforeDeductions,
    otherDeductions: ded,
    netAfterDeductions,
  }
}

export function fetchAdminCommissionsData({
  dataSource = FINANCE_DATA_SOURCE.LIVE_BACKEND,
  demoPolicies = null,
  referenceMs = Date.now(),
} = {}) {
  if (dataSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE) {
    const policies = readLocalBrowserCommissionPolicies()
    return {
      dataSource: FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: false,
      policies,
      activePolicy: policies[0] || null,
    }
  }

  if (dataSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    const base =
      Array.isArray(demoPolicies) && demoPolicies.length > 0
        ? demoPolicies
        : buildIllustrativeDemoPolicies(referenceMs)
    const active = base.find((p) => p.status === POLICY_STATUS.ACTIVE) || base[0] || null
    return {
      dataSource: FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO,
      backendConnected: isSupabaseConfigured,
      status: 'ok',
      canMutate: true, // In-memory isolated demo preview only
      policies: base,
      activePolicy: active,
    }
  }

  return {
    dataSource: FINANCE_DATA_SOURCE.LIVE_BACKEND,
    backendConnected: isSupabaseConfigured,
    status: 'unavailable',
    canMutate: false,
    policies: [],
    activePolicy: null,
  }
}

export { buildIllustrativeDemoPolicies }

export async function fetchServerCommissionPolicy() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Centralized Supabase commission backend is not configured.',
    }
  }
  return { ok: false, error: 'Supabase commission RPCs are not provisioned yet.' }
}

export async function submitServerCommissionPolicyChange() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Server-verified super_admin RPC and audit logging are required for policy changes.',
    }
  }
  return { ok: false, error: 'Supabase commission policy write RPC is not provisioned yet.' }
}
