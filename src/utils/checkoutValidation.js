/**
 * Normalizes a 10-digit Indian mobile input, stripping optional +91, leading 0, or spaces.
 */
export function normalizeIndianMobile(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1)
  }
  return digits
}

/**
 * Validates Stage A checkout contact and Odisha delivery address fields.
 */
export function validateCheckoutDraft(draft) {
  const errors = {}
  const fullName = String(draft?.fullName || '').trim()
  const normalizedMobile = normalizeIndianMobile(draft?.mobile)
  const email = String(draft?.email || '').trim()
  const addressLine = String(draft?.addressLine || '').trim()
  const district = String(draft?.district || '').trim()
  const state = String(draft?.state || '').trim()
  const pinCode = String(draft?.pinCode || '').trim()

  if (fullName.length < 2) {
    errors.fullName = 'val_full_name'
  }
  if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
    errors.mobile = 'val_mobile'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'val_email'
  }
  if (addressLine.length < 5) {
    errors.addressLine = 'val_address'
  }
  if (!district) {
    errors.district = 'val_district'
  }
  if (state.length < 2) {
    errors.state = 'val_state'
  }
  if (!/^[1-9]\d{5}$/.test(pinCode)) {
    errors.pinCode = 'val_pin'
  }

  return errors
}
