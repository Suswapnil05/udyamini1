import { normalizeIndianMobile } from './checkoutValidation'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/

/**
 * Evaluates password complexity for UDYAMINI registration and password reset forms.
 */
export function evaluatePasswordStrength(password) {
  const raw = String(password || '')
  const hasMinLen = raw.length >= 8
  const hasLetter = /[A-Za-z]/.test(raw)
  const hasDigit = /\d/.test(raw)
  const hasSpecialOrUpper = /[A-Z]/.test(raw) || /[^A-Za-z0-9]/.test(raw)

  let score = 0
  if (raw.length >= 6) score += 1
  if (hasMinLen && hasLetter && hasDigit) score += 1
  if (raw.length >= 10 && hasLetter && hasDigit && hasSpecialOrUpper) score += 1

  const meetsMinimum = hasMinLen && hasLetter && hasDigit
  const labelKey = score >= 3 ? 'auth_pw_strong' : score === 2 ? 'auth_pw_fair' : 'auth_pw_weak'

  return { score, labelKey, meetsMinimum }
}

/**
 * Maps raw Supabase Auth messages to friendly localized translation keys without exposing
 * internal tokens or technical details.
 */
export function mapSupabaseAuthErrorKey(rawMessage, rawCode = '') {
  const msg = String(rawMessage || '').toLowerCase()
  const code = String(rawCode || '').toLowerCase()
  if (!msg && !code) return 'auth_err_generic'
  if (code === 'invalid_credentials' || msg.includes('invalid login') || msg.includes('invalid credentials')) {
    return 'auth_err_invalid_creds'
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed') || msg.includes('confirm your email')) {
    return 'auth_err_email_unconfirmed'
  }
  if (
    code === 'email_address_invalid' ||
    (msg.includes('email') && msg.includes('is invalid')) ||
    msg.includes('unable to validate email')
  ) {
    return 'auth_err_invalid_signup_email'
  }
  if (
    code === 'user_already_exists' ||
    msg.includes('already registered') ||
    msg.includes('user already exists') ||
    msg.includes('already been registered')
  ) {
    return 'auth_err_duplicate_email'
  }
  if (
    code === 'signup_disabled' ||
    msg.includes('signups not allowed') ||
    msg.includes('signup is disabled') ||
    msg.includes('signups are disabled')
  ) {
    return 'auth_err_signup_disabled'
  }
  if (code === 'over_email_send_rate_limit' || msg.includes('email rate limit')) {
    return 'auth_err_email_rate_limit'
  }
  if (code === 'over_request_rate_limit' || msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'auth_err_rate_limit'
  }
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('timeout')) {
    return 'auth_err_network'
  }
  if (msg.includes('different from the old') || msg.includes('same password')) {
    return 'auth_err_same_pw'
  }
  if (msg.includes('password') && (msg.includes('weak') || msg.includes('least'))) {
    return 'auth_err_weak_pw'
  }
  return 'auth_err_generic'
}

export function validateLoginForm({ email, password }) {
  const errors = {}
  if (!EMAIL_RE.test(String(email || '').trim())) {
    errors.email = 'auth_val_email'
  }
  if (!String(password || '')) {
    errors.password = 'auth_val_password_required'
  }
  return errors
}

export function validateCustomerSignUpForm({
  fullName,
  email,
  mobile,
  password,
  confirmPassword,
  acceptTerms,
  acceptPrivacy,
}) {
  const errors = {}
  if (String(fullName || '').trim().length < 2) {
    errors.fullName = 'auth_val_name'
  }
  if (!EMAIL_RE.test(String(email || '').trim())) {
    errors.email = 'auth_val_email'
  }
  const normalizedMobile = normalizeIndianMobile(mobile)
  if (!INDIAN_MOBILE_RE.test(normalizedMobile)) {
    errors.mobile = 'auth_val_mobile'
  }
  if (!evaluatePasswordStrength(password).meetsMinimum) {
    errors.password = 'auth_val_password_min'
  }
  if (String(confirmPassword || '') !== String(password || '')) {
    errors.confirmPassword = 'auth_val_confirm_mismatch'
  }
  if (!acceptTerms) {
    errors.acceptTerms = 'auth_val_terms'
  }
  if (!acceptPrivacy) {
    errors.acceptPrivacy = 'auth_val_privacy'
  }
  return { errors, normalizedMobile }
}

export function validateSellerSignUpForm(values) {
  const { errors: baseErrors, normalizedMobile } = validateCustomerSignUpForm(values)
  const errors = { ...baseErrors }

  if (String(values.shgName || '').trim().length < 3) {
    errors.shgName = 'auth_val_shg_name'
  }
  if (!String(values.district || '').trim()) {
    errors.district = 'auth_val_district'
  }
  if (String(values.block || '').trim().length < 2) {
    errors.block = 'auth_val_block'
  }
  if (String(values.village || '').trim().length < 2) {
    errors.village = 'auth_val_village'
  }
  const membersNum = Number(values.memberCount)
  if (!Number.isInteger(membersNum) || membersNum < 2 || membersNum > 100) {
    errors.memberCount = 'auth_val_members'
  }
  if (!String(values.primaryCategory || '').trim()) {
    errors.primaryCategory = 'auth_val_category'
  }
  if (!values.authorizedRep) {
    errors.authorizedRep = 'auth_val_authorized'
  }

  return { errors, normalizedMobile }
}

export function validateForgotPasswordEmail(email) {
  const errors = {}
  if (!EMAIL_RE.test(String(email || '').trim())) {
    errors.email = 'auth_val_email'
  }
  return errors
}

export function validateResetPasswordForm({ password, confirmPassword }) {
  const errors = {}
  if (!evaluatePasswordStrength(password).meetsMinimum) {
    errors.password = 'auth_val_password_min'
  }
  if (String(confirmPassword || '') !== String(password || '')) {
    errors.confirmPassword = 'auth_val_confirm_mismatch'
  }
  return errors
}

/**
 * Resolves verified SHG seller portal eligibility strictly from server-loaded
 * `shgs`, `shg_applications`, and `super_admin` verification state.
 */
export function resolveSellerStatusFromRecords({ isSuperAdmin = false, shgs = [], applications = [] }) {
  const safeShgs = Array.isArray(shgs) ? shgs : []
  const safeApps = Array.isArray(applications) ? applications : []

  const approvedActiveShg = safeShgs.find(
    (s) => s.verification_status === 'approved' && s.account_status === 'active'
  )
  if (approvedActiveShg) {
    return { state: 'approved', shg: approvedActiveShg, application: safeApps[0] || null }
  }

  const suspendedShg = safeShgs.find((s) => s.account_status === 'suspended')
  if (suspendedShg) {
    return { state: 'suspended', shg: suspendedShg, application: safeApps[0] || null }
  }

  const latestApp = safeApps[0] || null
  if (latestApp) {
    if (latestApp.status === 'pending_review' || latestApp.status === 'under_review') {
      return { state: 'pending', shg: safeShgs[0] || null, application: latestApp }
    }
    if (latestApp.status === 'correction_requested') {
      return { state: 'correction_requested', shg: safeShgs[0] || null, application: latestApp }
    }
    if (latestApp.status === 'rejected') {
      return { state: 'rejected', shg: safeShgs[0] || null, application: latestApp }
    }
    if (latestApp.status === 'approved') {
      const pendingShg = safeShgs[0] || null
      return {
        state: pendingShg?.verification_status === 'approved' ? 'approved' : 'pending',
        shg: pendingShg,
        application: latestApp,
      }
    }
  }

  if (isSuperAdmin) {
    return { state: 'approved', shg: safeShgs[0] || null, application: null }
  }

  return { state: 'none', shg: null, application: null }
}
