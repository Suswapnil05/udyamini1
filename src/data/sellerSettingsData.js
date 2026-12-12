import { ONBOARDING_SUBMISSIONS_STORAGE_KEY } from './sellerOnboardingData'

export const SELLER_PROFILE_OVERRIDES_KEY = 'udyamini_seller_profile_overrides'
export const SELLER_PREFERENCES_KEY = 'udyamini_seller_preferences'
export const ACTIVE_APP_SESSION_KEY = 'udyamini_active_seller_app'

export const DEFAULT_SELLER_PREFERENCES = {
  emailNotifications: true,
  orderNotifications: true,
  productUpdateNotifications: true,
  compactDisplay: false,
}

/**
 * Computes two-letter initials from an SHG name for fallback avatars.
 */
export function getShgInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'SHG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

/**
 * Reads all saved profile overrides mapped by applicationId.
 */
export function readAllSellerProfileOverrides() {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(SELLER_PROFILE_OVERRIDES_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Reads the saved profile override object for a specific SHG applicationId, or null.
 */
export function readProfileOverrideForApp(applicationId) {
  if (!applicationId) return null
  const all = readAllSellerProfileOverrides()
  return all[applicationId] || null
}

/**
 * Saves an SHG profile override strictly under its own applicationId without
 * mutating the original onboarding submission in udyamini_shg_onboarding_submissions.
 * Strips any accidental bank fields before writing to localStorage.
 */
export function saveProfileOverrideForApp(applicationId, profileData) {
  if (typeof window === 'undefined' || !applicationId) return null
  const safePayload = {
    shgName: String(profileData.shgName || '').trim(),
    shgNameOr: String(profileData.shgNameOr || '').trim(),
    descriptionEn: String(profileData.descriptionEn || '').trim(),
    descriptionOr: String(profileData.descriptionOr || '').trim(),
    establishedYear: String(profileData.establishedYear || '').trim(),
    memberCount: String(profileData.memberCount || '').trim(),
    categories: Array.isArray(profileData.categories) ? profileData.categories : [],
    businessEmail: String(profileData.businessEmail || '').trim(),
    businessMobile: String(profileData.businessMobile || '').trim(),
    contactName: String(profileData.contactName || '').trim(),
    mobile: String(profileData.mobile || '').trim(),
    email: String(profileData.email || '').trim(),
    state: String(profileData.state || 'Odisha').trim() || 'Odisha',
    district: String(profileData.district || '').trim(),
    block: String(profileData.block || '').trim(),
    villageTown: String(profileData.villageTown || '').trim(),
    fullAddress: String(profileData.fullAddress || '').trim(),
    pinCode: String(profileData.pinCode || '').trim(),
    profileImage: profileData.profileImage
      ? {
          name: profileData.profileImage.name || '',
          previewUrl: profileData.profileImage.previewUrl || '',
          isLocalObjectUrl: true,
        }
      : null,
    updatedAt: new Date().toISOString(),
  }

  try {
    const all = readAllSellerProfileOverrides()
    all[applicationId] = safePayload
    window.localStorage.setItem(SELLER_PROFILE_OVERRIDES_KEY, JSON.stringify(all))
    window.dispatchEvent(new Event('udyamini-seller-profile-updated'))
    return safePayload
  } catch {
    return null
  }
}

/**
 * Reads safe account preferences for a specific SHG applicationId.
 */
export function readSellerPreferencesForApp(applicationId) {
  if (typeof window === 'undefined' || !applicationId) return { ...DEFAULT_SELLER_PREFERENCES }
  try {
    const raw = window.localStorage.getItem(SELLER_PREFERENCES_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    const entry = parsed && typeof parsed === 'object' ? parsed[applicationId] : null
    return entry && typeof entry === 'object'
      ? { ...DEFAULT_SELLER_PREFERENCES, ...entry }
      : { ...DEFAULT_SELLER_PREFERENCES }
  } catch {
    return { ...DEFAULT_SELLER_PREFERENCES }
  }
}

/**
 * Saves safe account preferences scoped to applicationId.
 */
export function saveSellerPreferencesForApp(applicationId, prefs) {
  if (typeof window === 'undefined' || !applicationId) return DEFAULT_SELLER_PREFERENCES
  const safePrefs = {
    emailNotifications: Boolean(prefs?.emailNotifications),
    orderNotifications: Boolean(prefs?.orderNotifications),
    productUpdateNotifications: Boolean(prefs?.productUpdateNotifications),
    compactDisplay: Boolean(prefs?.compactDisplay),
  }
  try {
    const raw = window.localStorage.getItem(SELLER_PREFERENCES_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    const nextMap = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    nextMap[applicationId] = safePrefs
    window.localStorage.setItem(SELLER_PREFERENCES_KEY, JSON.stringify(nextMap))
    window.dispatchEvent(new Event('udyamini-seller-profile-updated'))
  } catch {
    // Ignore storage write errors gracefully
  }
  return safePrefs
}

/**
 * Merges a raw onboarding submission with any saved override without modifying
 * the original submission in localStorage.
 */
export function resolveSellerProfileFromApp(baseApp) {
  if (!baseApp) return null
  const override = readProfileOverrideForApp(baseApp.applicationId)
  const defaultCats = baseApp.mainCategory ? [baseApp.mainCategory] : []

  const shgName = override?.shgName || baseApp.shgName || ''
  const contactName = override?.contactName || baseApp.contactName || ''
  const district = override?.district || baseApp.district || 'Khordha'
  const block = override?.block || baseApp.block || ''
  const memberCount = override?.memberCount || baseApp.memberCount || ''

  return {
    ...baseApp,
    shgName,
    shgNameOr: override?.shgNameOr ?? baseApp.shgNameOr ?? '',
    descriptionEn: override?.descriptionEn ?? baseApp.shortDescription ?? '',
    descriptionOr: override?.descriptionOr ?? baseApp.descriptionOr ?? '',
    establishedYear: override?.establishedYear ?? baseApp.establishedYear ?? '',
    memberCount,
    categories: override?.categories?.length ? override.categories : defaultCats,
    businessEmail: override?.businessEmail ?? baseApp.email ?? '',
    businessMobile: override?.businessMobile ?? baseApp.mobile ?? '',
    contactName,
    mobile: override?.mobile ?? baseApp.mobile ?? '',
    email: override?.email ?? baseApp.email ?? '',
    state: override?.state || 'Odisha',
    district,
    block,
    villageTown: override?.villageTown ?? baseApp.villageTown ?? '',
    fullAddress: override?.fullAddress ?? baseApp.fullAddress ?? '',
    pinCode: override?.pinCode ?? baseApp.pinCode ?? '',
    profileImage: override?.profileImage ?? null,
    initials: getShgInitials(shgName),
    hasProfileOverride: Boolean(override),
    profileUpdatedAt: override?.updatedAt || '',
  }
}

/**
 * Reads all onboarding submissions merged cleanly with saved seller profile overrides.
 */
export function readResolvedSellerApplications() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ONBOARDING_SUBMISSIONS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.map(resolveSellerProfileFromApp).filter(Boolean)
  } catch {
    return []
  }
}

/**
 * Resolves the active application ID from sessionStorage or falls back to the first application.
 */
export function resolveActiveSellerAppId(applications) {
  if (!Array.isArray(applications) || applications.length === 0) return ''
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_APP_SESSION_KEY)
    if (saved && applications.some((app) => app.applicationId === saved)) {
      return saved
    }
  } catch {
    // Ignore storage read issues
  }
  return applications[0].applicationId
}
