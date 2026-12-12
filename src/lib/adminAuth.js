import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const AUTHORIZED_ADMIN_ROLE = 'super_admin'
export const ADMIN_ROLE_VERIFY_RPC = 'verify_super_admin_access'

/**
 * Verifies the active user's identity and `super_admin` authorization directly
 * against Supabase Auth and a server-side verification RPC.
 *
 * Security guarantees:
 * - Fails closed when Supabase Auth or backend role verification is unconfigured.
 * - Uses `supabase.auth.getUser()` (server JWT verification) instead of local session cache.
 * - Never trusts `localStorage`, `sessionStorage`, `user_metadata`, URL params, or hardcoded emails.
 */
export async function verifyServerSuperAdminAccess() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      isAuthenticated: false,
      isSuperAdmin: false,
      role: null,
      user: null,
      verifiedByServer: false,
    }
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser()
    const user = userData?.user ?? null

    if (userError || !user) {
      return {
        status: 'unauthenticated',
        isAuthenticated: false,
        isSuperAdmin: false,
        role: null,
        user: null,
        verifiedByServer: true,
      }
    }

    // Server-side role verification via SECURITY DEFINER RPC (fails closed if RPC is absent or returns false)
    const { data: roleResult, error: roleError } = await supabase.rpc(ADMIN_ROLE_VERIFY_RPC)

    if (roleError || !roleResult || typeof roleResult !== 'object') {
      return {
        status: 'unauthorized',
        isAuthenticated: true,
        isSuperAdmin: false,
        role: null,
        user: { id: user.id, email: user.email || '' },
        verifiedByServer: false,
      }
    }

    const isVerifiedSuperAdmin =
      roleResult.authorized === true && roleResult.role === AUTHORIZED_ADMIN_ROLE

    return {
      status: isVerifiedSuperAdmin ? 'authorized' : 'unauthorized',
      isAuthenticated: true,
      isSuperAdmin: isVerifiedSuperAdmin,
      role: isVerifiedSuperAdmin ? AUTHORIZED_ADMIN_ROLE : null,
      user: { id: user.id, email: user.email || '' },
      verifiedByServer: true,
    }
  } catch {
    return {
      status: 'error',
      isAuthenticated: false,
      isSuperAdmin: false,
      role: null,
      user: null,
      verifiedByServer: false,
    }
  }
}
