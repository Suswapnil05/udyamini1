import { isSupabaseConfigured, supabase } from '../lib/supabase'

function mapDbNotification(row) {
  return {
    id: row.id,
    shgId: row.shg_id,
    applicationId: row.shg_id,
    category: row.category || 'platform',
    eventKey: row.event_key,
    titleEn: row.title_en,
    titleOr: row.title_or || row.title_en,
    descriptionEn: row.body_en,
    descriptionOr: row.body_or || row.body_en,
    actionUrl: row.action_url || '',
    isRead: Boolean(row.is_read),
    isArchived: Boolean(row.is_archived),
    createdAt: row.created_at,
    isAnnouncement: false,
    fromSupabase: true,
  }
}

export async function fetchSellerNotificationsFromSupabase({ userId, shgId }) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { notifications: [], announcements: [] }
  }

  let notifQuery = supabase
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (shgId) {
    notifQuery = notifQuery.or(`shg_id.eq.${shgId},shg_id.is.null`)
  }

  const [notifRes, annRes] = await Promise.all([
    notifQuery,
    supabase
      .from('platform_announcements')
      .select('*')
      .eq('is_active', true)
      .order('published_at', { ascending: false })
      .limit(10),
  ])

  const notifications =
    !notifRes.error && Array.isArray(notifRes.data)
      ? notifRes.data.map(mapDbNotification)
      : []

  const announcements =
    !annRes.error && Array.isArray(annRes.data)
      ? annRes.data.map((a) => ({
          id: `ann-${a.id}`,
          category: 'platform',
          titleEn: a.title_en,
          titleOr: a.title_or || a.title_en,
          descriptionEn: a.body_en,
          descriptionOr: a.body_or || a.body_en,
          createdAt: a.published_at,
          isRead: true,
          isAnnouncement: true,
          fromSupabase: true,
        }))
      : []

  return { notifications, announcements }
}

export async function countUnreadSellerNotificationsFromSupabase({ userId, shgId }) {
  if (!isSupabaseConfigured || !supabase || !userId) return 0
  let query = supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_user_id', userId)
    .eq('is_archived', false)
    .eq('is_read', false)

  if (shgId) {
    query = query.or(`shg_id.eq.${shgId},shg_id.is.null`)
  }
  const { count, error } = await query
  return error ? 0 : Number(count) || 0
}

export async function markSellerNotificationReadRpc({ shgId = null, notificationId = null }) {
  if (!isSupabaseConfigured || !supabase) return { ok: false }
  const { data, error } = await supabase.rpc('mark_seller_notifications_read', {
    p_shg_id: notificationId ? null : shgId,
    p_notification_id: notificationId,
  })
  if (error) return { ok: false, error: error.message }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('udyamini-seller-notifications-updated'))
  }
  return { ok: true, count: Number(data) || 0 }
}

export async function archiveSellerNotificationsRpc({ shgId = null, notificationId = null }) {
  if (!isSupabaseConfigured || !supabase) return { ok: false }
  const { data, error } = await supabase.rpc('archive_seller_notifications', {
    p_shg_id: notificationId ? null : shgId,
    p_notification_id: notificationId,
  })
  if (error) return { ok: false, error: error.message }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('udyamini-seller-notifications-updated'))
  }
  return { ok: true, count: Number(data) || 0 }
}
