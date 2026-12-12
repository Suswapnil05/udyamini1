import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { DEFAULT_SELLER_PREFERENCES } from '../data/sellerSettingsData'
import {
  resolvePublicStorageUrl,
  STORAGE_BUCKETS,
  uploadUserAvatar,
} from './storageService'

export async function fetchSellerPreferencesFromSupabase(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { ...DEFAULT_SELLER_PREFERENCES }
  }
  const { data, error } = await supabase
    .from('seller_preferences')
    .select('*')
    .eq('shg_id', shgId)
    .maybeSingle()

  if (error || !data) {
    return { ...DEFAULT_SELLER_PREFERENCES }
  }
  return {
    emailNotifications: Boolean(data.email_notifications),
    orderNotifications: Boolean(data.order_notifications),
    productUpdateNotifications: Boolean(data.product_update_notifications),
    compactDisplay: Boolean(data.compact_display),
  }
}

export function resolveSellerAvatarUrl(profileImagePath) {
  if (!profileImagePath) return ''
  return resolvePublicStorageUrl(STORAGE_BUCKETS.USER_AVATARS, profileImagePath)
}

/**
 * Persists authenticated seller's SHG profile, preferences, user preferred language,
 * and optional avatar image cleanly to Supabase without touching verification/account status.
 */
export async function saveSellerSettingsToSupabase({
  userId,
  shgId,
  form,
  preferences,
  preferredLanguage,
  avatarFile,
  removeAvatar = false,
}) {
  if (!isSupabaseConfigured || !supabase || !userId || !shgId) {
    return { ok: false, error: 'Verified SHG ownership and authentication are required.' }
  }

  let nextProfileImagePath = removeAvatar ? '' : form.profileImagePath || ''
  if (avatarFile) {
    const uploaded = await uploadUserAvatar({ userId, file: avatarFile })
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error || 'Avatar upload failed.' }
    }
    nextProfileImagePath = uploaded.storagePath
  }

  // Update only permitted SHG columns (RLS + protect_shg_governance_fields trigger block status escalation)
  const { error: shgErr } = await supabase
    .from('shgs')
    .update({
      name_en: String(form.shgName || '').trim(),
      name_or: String(form.shgNameOr || '').trim(),
      description_en: String(form.descriptionEn || '').trim(),
      description_or: String(form.descriptionOr || '').trim(),
      established_year: form.establishedYear ? Number(form.establishedYear) : null,
      member_count: form.memberCount ? Number(form.memberCount) : null,
      categories: Array.isArray(form.categories) ? form.categories : [],
      business_email: String(form.businessEmail || '').trim(),
      business_mobile: String(form.businessMobile || '').trim(),
      contact_name: String(form.contactName || '').trim(),
      state: String(form.state || 'Odisha').trim() || 'Odisha',
      district: String(form.district || '').trim(),
      block: String(form.block || '').trim(),
      village_town: String(form.villageTown || '').trim(),
      full_address: String(form.fullAddress || '').trim(),
      pin_code: String(form.pinCode || '').trim(),
      profile_image_path: nextProfileImagePath,
    })
    .eq('id', shgId)
    .eq('owner_user_id', userId)

  if (shgErr) {
    return { ok: false, error: shgErr.message }
  }

  // Upsert SHG notification & UI preferences
  const { error: prefErr } = await supabase.from('seller_preferences').upsert(
    {
      shg_id: shgId,
      email_notifications: Boolean(preferences.emailNotifications),
      order_notifications: Boolean(preferences.orderNotifications),
      product_update_notifications: Boolean(preferences.productUpdateNotifications),
      compact_display: Boolean(preferences.compactDisplay),
    },
    { onConflict: 'shg_id' }
  )

  if (prefErr) {
    return { ok: false, error: prefErr.message }
  }

  // Persist user profile contact & preferred language
  const { error: profErr } = await supabase
    .from('profiles')
    .update({
      full_name: String(form.contactName || '').trim(),
      mobile: String(form.mobile || '').trim(),
      preferred_language: preferredLanguage === 'or' ? 'or' : 'en',
      ...(avatarFile || removeAvatar ? { avatar_path: nextProfileImagePath } : {}),
    })
    .eq('id', userId)

  if (profErr) {
    return { ok: false, error: profErr.message }
  }

  return {
    ok: true,
    profileImagePath: nextProfileImagePath,
    profileImageUrl: resolveSellerAvatarUrl(nextProfileImagePath),
  }
}
