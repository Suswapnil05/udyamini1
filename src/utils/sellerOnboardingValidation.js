import { normalizeIndianMobile } from './checkoutValidation'

export const PHOTO_MAX_BYTES = 2 * 1024 * 1024 // 2 MB
export const CERT_MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export const ACCEPTED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ACCEPTED_CERT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

export const CURRENT_YEAR = new Date().getFullYear()

/**
 * Validates prototype document uploads by MIME type and file size limit.
 * Does not generate or store fake remote/Supabase URLs.
 */
export function validateUploadedFile(file, kind) {
  if (!file) return { valid: false, errorKey: 'val_onb_file_invalid' }

  const isPhoto = kind === 'photo'
  const allowedTypes = isPhoto ? ACCEPTED_PHOTO_TYPES : ACCEPTED_CERT_TYPES
  const maxBytes = isPhoto ? PHOTO_MAX_BYTES : CERT_MAX_BYTES

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      errorKey: isPhoto ? 'val_onb_photo_type' : 'val_onb_cert_type',
    }
  }

  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      errorKey: isPhoto ? 'val_onb_photo_size' : 'val_onb_cert_size',
    }
  }

  return { valid: true, errorKey: '' }
}

/**
 * Validates all 5 sections of the SHG Seller Onboarding form.
 */
export function validateOnboardingDraft(draft) {
  const errors = {}

  // Section 1: SHG Information
  if (String(draft?.shgName || '').trim().length < 3) {
    errors.shgName = 'val_onb_shg_name'
  }

  const yearNum = Number(draft?.establishedYear)
  if (
    !draft?.establishedYear ||
    !Number.isInteger(yearNum) ||
    yearNum < 1980 ||
    yearNum > CURRENT_YEAR
  ) {
    errors.establishedYear = 'val_onb_year'
  }

  const membersNum = Number(draft?.memberCount)
  if (
    !draft?.memberCount ||
    !Number.isInteger(membersNum) ||
    membersNum < 2 ||
    membersNum > 100
  ) {
    errors.memberCount = 'val_onb_members'
  }

  if (!String(draft?.shgCategory || '').trim()) {
    errors.shgCategory = 'val_onb_shg_category'
  }

  // Section 2: Primary Contact Information
  if (String(draft?.contactName || '').trim().length < 2) {
    errors.contactName = 'val_onb_contact_name'
  }

  const normalizedMobile = normalizeIndianMobile(draft?.mobile)
  if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
    errors.mobile = 'val_mobile'
  }

  const email = String(draft?.email || '').trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'val_email'
  }

  // Section 3: Location Details
  if (!String(draft?.district || '').trim()) {
    errors.district = 'val_district'
  }
  if (String(draft?.block || '').trim().length < 2) {
    errors.block = 'val_onb_block'
  }
  if (String(draft?.gramPanchayat || '').trim().length < 2) {
    errors.gramPanchayat = 'val_onb_gp'
  }
  if (String(draft?.villageTown || '').trim().length < 2) {
    errors.villageTown = 'val_onb_village'
  }
  if (String(draft?.fullAddress || '').trim().length < 5) {
    errors.fullAddress = 'val_address'
  }
  if (!/^[1-9]\d{5}$/.test(String(draft?.pinCode || '').trim())) {
    errors.pinCode = 'val_pin'
  }

  // Section 4: Business Information
  if (!String(draft?.mainCategory || '').trim()) {
    errors.mainCategory = 'val_onb_main_cat'
  }
  if (String(draft?.productsToSell || '').trim().length < 3) {
    errors.productsToSell = 'val_onb_products'
  }
  if (String(draft?.shortDescription || '').trim().length < 15) {
    errors.shortDescription = 'val_onb_desc'
  }

  // Section 5: Confirmation / Prototype Documents
  if (!draft?.declarationAccepted) {
    errors.declarationAccepted = 'val_onb_declaration'
  }

  return errors
}

/**
 * Generates a unique prototype SHG onboarding application ID.
 */
export function generateShgApplicationId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000)
  return `UDY-SHG-DEMO-${CURRENT_YEAR}-${randomDigits}`
}
