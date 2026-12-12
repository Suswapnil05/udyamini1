import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from './useAuth'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  ACTIVE_APP_SESSION_KEY,
  readResolvedSellerApplications,
  resolveActiveSellerAppId,
} from '../data/sellerSettingsData'

function mapDbShgsAndAppsToWorkspaceList(dbShgs = [], dbApps = []) {
  const byAppId = new Map((dbApps || []).map((a) => [a.id, a]))
  const list = []

  ;(dbShgs || []).forEach((s) => {
    const app = s.application_id ? byAppId.get(s.application_id) : null
    list.push({
      id: s.id,
      shgId: s.id,
      shgCode: s.shg_code,
      applicationDbId: app?.id || null,
      applicationId: app?.application_code || s.shg_code || s.id,
      shgName: s.name_en,
      shgNameOr: s.name_or || '',
      descriptionEn: s.description_en || app?.short_description || '',
      descriptionOr: s.description_or || '',
      establishedYear: s.established_year ? String(s.established_year) : '',
      memberCount: s.member_count ? String(s.member_count) : '',
      categories:
        Array.isArray(s.categories) && s.categories.length > 0
          ? s.categories
          : app?.main_category
            ? [app.main_category]
            : [],
      businessEmail: s.business_email || app?.email || '',
      businessMobile: s.business_mobile || app?.mobile || '',
      contactName: s.contact_name || app?.contact_name || '',
      mobile: s.business_mobile || app?.mobile || '',
      email: s.business_email || app?.email || '',
      state: s.state || 'Odisha',
      district: s.district || 'Puri',
      block: s.block || app?.block || '',
      villageTown: s.village_town || app?.village_town || '',
      fullAddress: s.full_address || app?.full_address || '',
      pinCode: s.pin_code || app?.pin_code || '',
      profileImagePath: s.profile_image_path || '',
      verificationStatus: s.verification_status,
      accountStatus: s.account_status,
      status: s.verification_status,
      submittedAt: app?.submitted_at || s.created_at,
      isVerifiedShg: s.verification_status === 'approved' && s.account_status === 'active',
      isPrototypeApplication: false,
      fromSupabase: true,
    })
  })

  // Include applications that have not yet created an shgs row (pending / rejected / correction_requested)
  const shgAppIds = new Set((dbShgs || []).map((s) => s.application_id).filter(Boolean))
  ;(dbApps || []).forEach((a) => {
    if (shgAppIds.has(a.id)) return
    list.push({
      id: a.id,
      shgId: null,
      shgCode: '',
      applicationDbId: a.id,
      applicationId: a.application_code || a.id,
      shgName: a.shg_name,
      shgNameOr: a.shg_name_or || '',
      descriptionEn: a.short_description || '',
      descriptionOr: '',
      establishedYear: a.established_year ? String(a.established_year) : '',
      memberCount: a.member_count ? String(a.member_count) : '',
      categories: a.main_category ? [a.main_category] : [],
      businessEmail: a.email || '',
      businessMobile: a.mobile || '',
      contactName: a.contact_name || '',
      mobile: a.mobile || '',
      email: a.email || '',
      state: 'Odisha',
      district: a.district || 'Puri',
      block: a.block || '',
      villageTown: a.village_town || '',
      fullAddress: a.full_address || '',
      pinCode: a.pin_code || '',
      profileImagePath: '',
      verificationStatus: a.status,
      accountStatus: 'pending',
      status: a.status,
      submittedAt: a.submitted_at,
      isVerifiedShg: false,
      isPrototypeApplication: false,
      fromSupabase: true,
    })
  })

  return list
}

export function dispatchSellerWorkspaceSync(detail = {}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('udyamini-seller-profile-updated', { detail }))
}

/**
 * Canonical Seller Portal workspace hook synchronized across Header, Sidebar, and all modules.
 */
export function useActiveSellerWorkspace() {
  const { isAuthenticated, user, profile, shgs, applications, refreshAuth } = useAuth()
  const [selectedKey, setSelectedKey] = useState(() => {
    try {
      return window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY) || ''
    } catch {
      return ''
    }
  })

  useEffect(() => {
    const syncSelection = () => {
      try {
        setSelectedKey(window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY) || '')
      } catch {
        // Ignore storage read issues
      }
    }
    window.addEventListener('udyamini-seller-profile-updated', syncSelection)
    return () => window.removeEventListener('udyamini-seller-profile-updated', syncSelection)
  }, [])

  const useBackend = Boolean(isSupabaseConfigured && isAuthenticated)

  const sellerWorkspaces = useMemo(() => {
    if (useBackend) {
      return mapDbShgsAndAppsToWorkspaceList(shgs, applications)
    }
    return readResolvedSellerApplications()
  }, [useBackend, shgs, applications])

  const activeApp = useMemo(() => {
    if (sellerWorkspaces.length === 0) return null
    if (selectedKey) {
      const byMatch = sellerWorkspaces.find(
        (w) => w.applicationId === selectedKey || w.shgId === selectedKey || w.id === selectedKey
      )
      if (byMatch) return byMatch
    }
    const fallbackId = resolveActiveSellerAppId(sellerWorkspaces)
    return sellerWorkspaces.find((w) => w.applicationId === fallbackId) || sellerWorkspaces[0]
  }, [sellerWorkspaces, selectedKey])

  const selectWorkspace = useCallback((nextId) => {
    setSelectedKey(nextId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextId)
    } catch {
      // Ignore storage write issues
    }
    dispatchSellerWorkspaceSync({ selectedId: nextId })
  }, [])

  return {
    useBackend,
    user,
    profile,
    refreshAuth,
    applications: sellerWorkspaces,
    activeApp,
    activeAppId: activeApp?.applicationId || '',
    activeShgId: activeApp?.shgId || null,
    selectWorkspace,
  }
}
