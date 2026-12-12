import { normalizeIndianMobile } from './checkoutValidation'
import { CURRENT_YEAR, validateUploadedFile } from './sellerOnboardingValidation'

export function validateSellerProfileImage(file) {
  return validateUploadedFile(file, 'photo')
}

/**
 * Validates Seller Profile & Business Settings editable fields (business, contact, address).
 * Never stores or validates raw bank account credentials.
 */
export function validateSellerSettingsForm(form) {
  const errors = {}

  if (String(form?.shgName || '').trim().length < 3) {
    errors.shgName = 'val_onb_shg_name'
  }

  if (String(form?.descriptionEn || '').trim().length < 15) {
    errors.descriptionEn = 'val_onb_desc'
  }

  const yearNum = Number(form?.establishedYear)
  if (
    !form?.establishedYear ||
    !Number.isInteger(yearNum) ||
    yearNum < 1980 ||
    yearNum > CURRENT_YEAR
  ) {
    errors.establishedYear = 'val_onb_year'
  }

  const membersNum = Number(form?.memberCount)
  if (
    !form?.memberCount ||
    !Number.isInteger(membersNum) ||
    membersNum < 2 ||
    membersNum > 100
  ) {
    errors.memberCount = 'val_onb_members'
  }

  if (!Array.isArray(form?.categories) || form.categories.length === 0) {
    errors.categories = 'val_ss_categories'
  }

  const bizEmail = String(form?.businessEmail || '').trim()
  if (bizEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bizEmail)) {
    errors.businessEmail = 'val_email'
  }

  const normalizedBizMobile = normalizeIndianMobile(form?.businessMobile)
  if (!/^[6-9]\d{9}$/.test(normalizedBizMobile)) {
    errors.businessMobile = 'val_mobile'
  }

  // Primary contact & address
  if (String(form?.contactName || '').trim().length < 2) {
    errors.contactName = 'val_onb_contact_name'
  }

  const normalizedContactMobile = normalizeIndianMobile(form?.mobile)
  if (!/^[6-9]\d{9}$/.test(normalizedContactMobile)) {
    errors.mobile = 'val_mobile'
  }

  const contactEmail = String(form?.email || '').trim()
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.email = 'val_email'
  }

  if (!String(form?.district || '').trim()) {
    errors.district = 'val_district'
  }
  if (String(form?.block || '').trim().length < 2) {
    errors.block = 'val_onb_block'
  }
  if (String(form?.villageTown || '').trim().length < 2) {
    errors.villageTown = 'val_onb_village'
  }
  if (String(form?.fullAddress || '').trim().length < 5) {
    errors.fullAddress = 'val_address'
  }
  if (!/^[1-9]\d{5}$/.test(String(form?.pinCode || '').trim())) {
    errors.pinCode = 'val_pin'
  }

  return errors
}
