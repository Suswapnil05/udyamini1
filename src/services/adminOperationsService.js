import { isSupabaseConfigured, supabase } from '../lib/supabase'

/**
 * Authenticates a Super Admin via the server-side `admin-auth-login` Edge Function
 * (supporting username IDs like `udyamini@123` without exposing internal email mappings).
 */
export async function signInSuperAdminWithIdentifier({ identifier, password }) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase environment variables are not configured in this runtime.',
    }
  }

  const cleanId = String(identifier || '').trim()
  const rawPw = String(password || '')

  if (!cleanId || !rawPw) {
    return { ok: false, error: 'Administrator ID and password are required.' }
  }
  if (rawPw === '162890' || rawPw.length < 10) {
    return {
      ok: false,
      error:
        'Weak or placeholder passwords (such as 162890) are not permitted for Super Admin accounts. Use the provisioned strong password.',
    }
  }

  try {
    const { data, error } = await supabase.functions.invoke('admin-auth-login', {
      body: { identifier: cleanId, password: rawPw },
    })

    if (!error && data?.ok && data?.session?.access_token && data?.session?.refresh_token) {
      const { error: sessErr } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      })
      if (sessErr) {
        return { ok: false, error: sessErr.message || 'Unable to establish admin session.' }
      }
      return {
        ok: true,
        adminIdentity: data.adminIdentity || { username: cleanId, role: 'super_admin' },
      }
    }

    // If Edge Function explicitly returned 401/403/429 JSON error
    if (data && data.error) {
      return { ok: false, error: data.error }
    }

    // Edge Function unreachable / not deployed yet: only direct email login can fall back
    const looksLikeEmail = cleanId.includes('@') && cleanId.split('@')[1]?.includes('.')
    if (!looksLikeEmail) {
      return {
        ok: false,
        error:
          'Username login requires the `admin-auth-login` Edge Function and provisioned `admin_identities` mapping on Supabase.',
      }
    }

    const { data: emailSignIn, error: emailErr } = await supabase.auth.signInWithPassword({
      email: cleanId.toLowerCase(),
      password: rawPw,
    })

    if (emailErr || !emailSignIn?.user?.id) {
      return { ok: false, error: 'Invalid administrator credentials.' }
    }

    return { ok: true, usedEmailFallback: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Administrator authentication failed.',
    }
  }
}

export async function fetchAdminPlatformAnalytics() {
  if (!isSupabaseConfigured || !supabase) return { status: 'unavailable' }

  const [ordersRes, shgsRes, appsRes, prodRes, profRes] = await Promise.all([
    supabase.from('orders').select('id, total_payable, overall_status, placed_at'),
    supabase.from('shgs').select('id, district, verification_status, account_status'),
    supabase.from('shg_applications').select('id, district, status, submitted_at'),
    supabase.from('products').select('id, is_published, moderation_status, stock_quantity'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
  ])

  const orders = Array.isArray(ordersRes.data) ? ordersRes.data : []
  const shgs = Array.isArray(shgsRes.data) ? shgsRes.data : []
  const apps = Array.isArray(appsRes.data) ? appsRes.data : []
  const products = Array.isArray(prodRes.data) ? prodRes.data : []

  const deliveredSales = orders
    .filter((o) => o.overall_status === 'delivered')
    .reduce((sum, o) => sum + (Number(o.total_payable) || 0), 0)

  const districtMap = new Map()
  for (const s of shgs) {
    const dist = s.district || 'Odisha'
    const curr = districtMap.get(dist) || { district: dist, total: 0, approved: 0, active: 0 }
    curr.total += 1
    if (s.verification_status === 'approved') curr.approved += 1
    if (s.account_status === 'active') curr.active += 1
    districtMap.set(dist, curr)
  }

  return {
    status: 'ok',
    metrics: {
      totalCustomers: profRes.count ?? 0,
      totalShgs: shgs.length,
      approvedShgs: shgs.filter((s) => s.verification_status === 'approved').length,
      pendingApplications: apps.filter(
        (a) => a.status === 'pending_review' || a.status === 'under_review'
      ).length,
      totalProducts: products.length,
      publishedProducts: products.filter((p) => p.is_published).length,
      totalOrders: orders.length,
      deliveredOrders: orders.filter((o) => o.overall_status === 'delivered').length,
      deliveredRevenue: deliveredSales,
    },
    districtBreakdown: Array.from(districtMap.values()).sort((a, b) => b.total - a.total),
  }
}

function maskEmail(rawEmail) {
  const s = String(rawEmail || '').trim()
  if (!s.includes('@')) return '—'
  const [local, domain] = s.split('@')
  if (local.length <= 2) return `${local[0] || '*'}*@${domain}`
  return `${local.slice(0, 2)}***@${domain}`
}

function maskMobile(rawMobile) {
  const digits = String(rawMobile || '').replace(/\D/g, '')
  if (digits.length < 6) return digits ? '••••••' : '—'
  return `••••••${digits.slice(-4)}`
}

export async function fetchAdminCustomersDirectory() {
  if (!isSupabaseConfigured || !supabase) return { status: 'unavailable', customers: [] }

  const [profRes, rolesRes, ordersRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, email, mobile, preferred_language, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('user_roles').select('user_id, role').is('revoked_at', null),
    supabase.from('orders').select('customer_user_id, total_payable, overall_status, placed_at'),
  ])

  if (profRes.error) {
    return { status: 'error', error: profRes.error.message, customers: [] }
  }

  const rolesByUser = new Map()
  for (const r of rolesRes.data || []) {
    const arr = rolesByUser.get(r.user_id) || []
    arr.push(r.role)
    rolesByUser.set(r.user_id, arr)
  }

  const ordersByUser = new Map()
  for (const o of ordersRes.data || []) {
    if (!o.customer_user_id) continue
    const curr = ordersByUser.get(o.customer_user_id) || {
      count: 0,
      totalSpend: 0,
      lastOrderAt: null,
    }
    curr.count += 1
    if (o.overall_status !== 'cancelled') {
      curr.totalSpend += Number(o.total_payable) || 0
    }
    if (!curr.lastOrderAt || new Date(o.placed_at) > new Date(curr.lastOrderAt)) {
      curr.lastOrderAt = o.placed_at
    }
    ordersByUser.set(o.customer_user_id, curr)
  }

  const customers = (profRes.data || []).map((p) => {
    const ord = ordersByUser.get(p.id) || { count: 0, totalSpend: 0, lastOrderAt: null }
    return {
      id: p.id,
      fullName: p.full_name || 'UDYAMINI User',
      maskedEmail: maskEmail(p.email),
      maskedMobile: maskMobile(p.mobile),
      language: p.preferred_language || 'en',
      roles: rolesByUser.get(p.id) || ['customer'],
      orderCount: ord.count,
      totalSpend: ord.totalSpend,
      lastOrderAt: ord.lastOrderAt,
      createdAt: p.created_at,
    }
  })

  return { status: 'ok', customers }
}

export async function fetchAdminDeliveryMonitoring() {
  if (!isSupabaseConfigured || !supabase) return { status: 'unavailable', shipments: [] }

  const { data, error } = await supabase
    .from('shg_orders')
    .select(
      'id, order_id, shg_id, status, shipment_status, courier_partner, tracking_id, expected_delivery_date, items_subtotal, updated_at, shgs (name_en, district), orders (order_number, shipping_district, customer_name)'
    )
    .order('updated_at', { ascending: false })
    .limit(150)

  if (error) {
    return { status: 'error', error: error.message, shipments: [] }
  }

  const shipments = (data || []).map((row) => ({
    id: row.id,
    orderNumber: row.orders?.order_number || row.order_id,
    customerName: row.orders?.customer_name || 'Customer',
    destinationDistrict: row.orders?.shipping_district || 'Odisha',
    shgName: row.shgs?.name_en || row.shg_id,
    shgDistrict: row.shgs?.district || 'Odisha',
    orderStatus: row.status,
    shipmentStatus: row.shipment_status || 'new_order',
    courierPartner: row.courier_partner || '—',
    trackingId: row.tracking_id || '—',
    expectedDeliveryDate: row.expected_delivery_date || '',
    subtotal: Number(row.items_subtotal) || 0,
    updatedAt: row.updated_at,
  }))

  return { status: 'ok', shipments }
}

export async function fetchAdminOperationsFeeds() {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'unavailable', tickets: [], announcements: [], notifications: [] }
  }

  const [ticketsRes, annRes, notifRes] = await Promise.all([
    supabase
      .from('support_tickets')
      .select('id, ticket_code, source, category, priority, subject, description, status, created_at, updated_at, shgs (name_en)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('platform_announcements')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(50),
    supabase
      .from('notifications')
      .select('id, category, title_en, body_en, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(60),
  ])

  return {
    status: 'ok',
    tickets: ticketsRes.data || [],
    announcements: annRes.data || [],
    notifications: notifRes.data || [],
  }
}

export async function publishAdminAnnouncement({ titleEn, bodyEn, titleOr = '', bodyOr = '' }) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase not configured.' }
  }
  const { data, error } = await supabase.rpc('admin_publish_announcement', {
    p_title_en: titleEn,
    p_body_en: bodyEn,
    p_title_or: titleOr,
    p_body_or: bodyOr,
    p_is_active: true,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, announcement: data }
}

export async function updateAdminSupportTicket({ ticketId, status, adminNote = '' }) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase not configured.' }
  }
  const { data, error } = await supabase.rpc('admin_update_support_ticket_status', {
    p_ticket_id: ticketId,
    p_status: status,
    p_admin_note: adminNote,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, ticket: data }
}

export async function fetchAdminCmsAndSystem() {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'unavailable', cmsItems: [], settings: [], auditLogs: [], roles: [] }
  }

  const [cmsRes, settingsRes, auditRes, rolesRes] = await Promise.all([
    supabase.from('platform_cms_items').select('*').order('display_order', { ascending: true }),
    supabase.from('platform_settings').select('*').order('setting_key', { ascending: true }),
    supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
    supabase
      .from('user_roles')
      .select('id, user_id, role, granted_at, revoked_at')
      .order('granted_at', { ascending: false })
      .limit(100),
  ])

  return {
    status: 'ok',
    cmsItems: cmsRes.data || [],
    settings: settingsRes.data || [],
    auditLogs: auditRes.data || [],
    roles: rolesRes.data || [],
  }
}

export async function createAdminCmsItem(payload) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured.' }
  const { data, error } = await supabase
    .from('platform_cms_items')
    .insert({
      section_type: payload.sectionType,
      slug: payload.slug || '',
      title_en: payload.titleEn,
      title_or: payload.titleOr || '',
      subtitle_en: payload.subtitleEn || '',
      subtitle_or: payload.subtitleOr || '',
      image_url: payload.imageUrl || '',
      target_url: payload.targetUrl || '',
      display_order: Number(payload.displayOrder) || 1,
      is_active: true,
    })
    .select('*')
    .single()

  if (error) return { ok: false, error: error.message }
  await supabase.rpc('log_admin_audit_event', {
    p_action: 'create_platform_cms_item',
    p_target_type: 'platform_cms_item',
    p_target_id: data.id,
    p_details: { section_type: data.section_type, title_en: data.title_en },
  })
  return { ok: true, item: data }
}

export async function saveAdminPlatformSetting({ settingKey, settingValue, description }) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured.' }
  const { data, error } = await supabase.rpc('admin_upsert_platform_setting', {
    p_setting_key: settingKey,
    p_setting_value: settingValue,
    p_description: description || null,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, setting: data }
}
