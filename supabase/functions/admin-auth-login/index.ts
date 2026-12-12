import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const RATE_WINDOW_MS = 15 * 60 * 1000
const RATE_MAX_ATTEMPTS = 10
const rateBucket = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const existing = rateBucket.get(key)
  if (!existing || existing.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true
  }
  if (existing.count >= RATE_MAX_ATTEMPTS) {
    return false
  }
  existing.count += 1
  return true
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || serviceRoleKey
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'Server authentication environment is not configured.' }, 500)
  }

  let body: { identifier?: string; password?: string } = {}
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid request payload.' }, 400)
  }

  const rawIdentifier = String(body.identifier || '').trim()
  const password = String(body.password || '')
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  const userAgent = (req.headers.get('user-agent') || '').slice(0, 240)

  if (!rawIdentifier || !password || rawIdentifier.length > 160 || password.length > 256) {
    return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
  }

  if (!checkRateLimit(`${clientIp}::${rawIdentifier.toLowerCase()}`)) {
    return jsonResponse(
      { ok: false, error: 'Too many sign-in attempts. Please wait 15 minutes before retrying.' },
      429
    )
  }

  // Explicitly reject weak/placeholder six-digit passwords server-side
  if (password === '162890' || password.length < 10) {
    return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const supabaseAuthClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // 1. Resolve username (e.g. udyamini@123) securely via server-side mapping
  let authEmailToVerify = ''
  let matchedUsername = rawIdentifier
  let mappedUserId: string | null = null

  const { data: identityRow } = await supabaseAdmin
    .from('admin_identities')
    .select('user_id, username, auth_email, display_name, is_active')
    .ilike('username', rawIdentifier)
    .maybeSingle()

  if (identityRow) {
    if (!identityRow.is_active) {
      return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
    }
    authEmailToVerify = String(identityRow.auth_email || '').trim()
    matchedUsername = identityRow.username
    mappedUserId = identityRow.user_id
  } else if (rawIdentifier.includes('@') && rawIdentifier.includes('.')) {
    authEmailToVerify = rawIdentifier.toLowerCase()
  } else {
    return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
  }

  // 2. Verify credentials with Supabase Auth
  const { data: signInData, error: signInError } = await supabaseAuthClient.auth.signInWithPassword({
    email: authEmailToVerify,
    password,
  })

  if (signInError || !signInData?.session || !signInData?.user?.id) {
    await supabaseAdmin.from('admin_audit_logs').insert({
      actor_user_id: mappedUserId,
      actor_username: matchedUsername,
      action: 'admin_login_failed',
      target_type: 'auth',
      target_id: mappedUserId || 'unknown',
      details: { reason: 'invalid_credentials' },
      ip_address: clientIp,
      user_agent: userAgent,
    })
    return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
  }

  const signedInUserId = signInData.user.id

  // 3. Verify server-side super_admin role in user_roles (never trust metadata/client)
  const { data: roleRows } = await supabaseAdmin
    .from('user_roles')
    .select('role')
    .eq('user_id', signedInUserId)
    .eq('role', 'super_admin')
    .is('revoked_at', null)

  if (!Array.isArray(roleRows) || roleRows.length === 0) {
    await supabaseAdmin.from('admin_audit_logs').insert({
      actor_user_id: signedInUserId,
      actor_username: matchedUsername,
      action: 'admin_login_denied_non_admin',
      target_type: 'auth',
      target_id: signedInUserId,
      details: { reason: 'missing_super_admin_role' },
      ip_address: clientIp,
      user_agent: userAgent,
    })
    return jsonResponse({ ok: false, error: 'Invalid administrator credentials.' }, 401)
  }

  // 4. Record successful admin login & return only active session tokens (never internal mapping)
  await Promise.all([
    supabaseAdmin
      .from('admin_identities')
      .update({ last_login_at: new Date().toISOString() })
      .eq('user_id', signedInUserId),
    supabaseAdmin.from('admin_audit_logs').insert({
      actor_user_id: signedInUserId,
      actor_username: matchedUsername,
      action: 'admin_login_success',
      target_type: 'auth',
      target_id: signedInUserId,
      details: { login_method: identityRow ? 'admin_username' : 'admin_email' },
      ip_address: clientIp,
      user_agent: userAgent,
    }),
  ])

  return jsonResponse({
    ok: true,
    session: {
      access_token: signInData.session.access_token,
      refresh_token: signInData.session.refresh_token,
      expires_in: signInData.session.expires_in,
      expires_at: signInData.session.expires_at,
    },
    adminIdentity: {
      username: identityRow?.username || matchedUsername,
      displayName: identityRow?.display_name || 'UDYAMINI Super Admin',
      role: 'super_admin',
    },
  })
})
