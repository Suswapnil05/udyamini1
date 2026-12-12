/**
 * Trusted operator-only provisioning script for the UDYAMINI Super Admin (`udyamini@123`).
 * NEVER import or execute this in browser/Vite code; run only with SUPABASE_SERVICE_ROLE_KEY.
 *
 * Usage:
 *   set SUPABASE_URL=https://tufsaxdpfsphixyoqwbs.supabase.co
 *   set SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
 *   set ADMIN_PASSWORD=<strong-unique-password>
 *   node scripts/provision-super-admin.mjs
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
const adminUsername = String(process.env.ADMIN_USERNAME || 'udyamini@123').trim()
const adminAuthEmail = String(process.env.ADMIN_AUTH_EMAIL || 'superadmin@udyamini.in')
  .trim()
  .toLowerCase()
const adminPassword = String(process.env.ADMIN_PASSWORD || '')
const adminDisplayName = String(process.env.ADMIN_DISPLAY_NAME || 'UDYAMINI Super Admin').trim()

function assertStrongAdminPassword(pw) {
  if (!pw || pw === '162890') {
    throw new Error(
      'Refusing weak or requested placeholder password (162890). Provide a strong unique ADMIN_PASSWORD (>= 12 chars with uppercase, lowercase, digit, and special character).'
    )
  }
  const ok =
    pw.length >= 12 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /\d/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  if (!ok) {
    throw new Error(
      'ADMIN_PASSWORD must be at least 12 characters and include uppercase, lowercase, digit, and special character.'
    )
  }
}

async function main() {
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.')
  }
  assertStrongAdminPassword(adminPassword)

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // 1. Check if mapped admin identity already exists
  const { data: existingIdentity } = await supabaseAdmin
    .from('admin_identities')
    .select('user_id, auth_email')
    .ilike('username', adminUsername)
    .maybeSingle()

  let userId = existingIdentity?.user_id || null

  if (!userId) {
    const { data: listRes, error: listErr } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    })
    if (listErr) throw listErr
    const matchedUser = listRes?.users?.find(
      (u) => String(u.email || '').toLowerCase() === adminAuthEmail
    )
    userId = matchedUser?.id || null
  }

  if (!userId) {
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: adminAuthEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: adminDisplayName,
        admin_username: adminUsername,
      },
    })
    if (createErr || !created?.user?.id) {
      throw new Error(`Failed creating auth user: ${createErr?.message || 'unknown error'}`)
    }
    userId = created.user.id
  } else {
    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: adminDisplayName,
        admin_username: adminUsername,
      },
    })
    if (updateErr) throw updateErr
  }

  // 2. Ensure profile row
  const { error: profErr } = await supabaseAdmin.from('profiles').upsert(
    {
      id: userId,
      full_name: adminDisplayName,
      email: adminAuthEmail,
      preferred_language: 'en',
    },
    { onConflict: 'id' }
  )
  if (profErr) throw profErr

  // 3. Ensure super_admin role in user_roles (never revoking without service_role)
  const { data: activeSuperRole } = await supabaseAdmin
    .from('user_roles')
    .select('id')
    .eq('user_id', userId)
    .eq('role', 'super_admin')
    .is('revoked_at', null)
    .maybeSingle()

  if (!activeSuperRole) {
    const { error: roleErr } = await supabaseAdmin.from('user_roles').insert({
      user_id: userId,
      role: 'super_admin',
      granted_by: userId,
    })
    if (roleErr) throw roleErr
  }

  // 4. Upsert private username-to-auth mapping
  const { error: idErr } = await supabaseAdmin.from('admin_identities').upsert(
    {
      user_id: userId,
      username: adminUsername,
      auth_email: adminAuthEmail,
      display_name: adminDisplayName,
      is_active: true,
      created_by: 'provision_super_admin_script',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'username' }
  )
  if (idErr) throw idErr

  // 5. Write immutable audit log
  const { error: auditErr } = await supabaseAdmin.from('admin_audit_logs').insert({
    actor_user_id: userId,
    actor_username: adminUsername,
    action: 'provision_super_admin',
    target_type: 'user_role',
    target_id: userId,
    details: { username: adminUsername, role: 'super_admin', verified: true },
  })
  if (auditErr) throw auditErr

  console.log(
    JSON.stringify({
      ok: true,
      userId,
      username: adminUsername,
      role: 'super_admin',
      audited: true,
    })
  )
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message)
  process.exit(1)
})
