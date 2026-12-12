import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextValue'
import { verifyServerSuperAdminAccess } from '../lib/adminAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const EMPTY_AUTH_EXTRAS = {
  profile: null,
  roles: [],
  shgs: [],
  applications: [],
}

const DEFAULT_DENIED_STATE = {
  status: isSupabaseConfigured && supabase ? 'loading' : 'unconfigured',
  isAuthenticated: false,
  isSuperAdmin: false,
  role: null,
  user: null,
  verifiedByServer: false,
  ...EMPTY_AUTH_EXTRAS,
}

async function fetchUserContextExtras(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return EMPTY_AUTH_EXTRAS
  }

  try {
    const [profileRes, rolesRes, shgsRes, appsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase
        .from('user_roles')
        .select('role, granted_at')
        .eq('user_id', userId)
        .is('revoked_at', null),
      supabase
        .from('shgs')
        .select('*')
        .eq('owner_user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('shg_applications')
        .select('*')
        .eq('applicant_user_id', userId)
        .order('submitted_at', { ascending: false }),
    ])

    return {
      profile: profileRes.data || null,
      roles: Array.isArray(rolesRes.data) ? rolesRes.data.map((r) => r.role) : [],
      shgs: Array.isArray(shgsRes.data) ? shgsRes.data : [],
      applications: Array.isArray(appsRes.data) ? appsRes.data : [],
    }
  } catch {
    return EMPTY_AUTH_EXTRAS
  }
}

/**
 * Provides server-verified authentication and authorization state without relying
 * on localStorage role flags, hardcoded emails, or unverified client metadata.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(DEFAULT_DENIED_STATE)

  const resolveFullAuthState = useCallback(async () => {
    const verified = await verifyServerSuperAdminAccess()
    if (!verified.isAuthenticated || !verified.user?.id) {
      return { ...verified, ...EMPTY_AUTH_EXTRAS }
    }
    const extras = await fetchUserContextExtras(verified.user.id)
    return {
      ...verified,
      ...extras,
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthState({
        status: 'unconfigured',
        isAuthenticated: false,
        isSuperAdmin: false,
        role: null,
        user: null,
        verifiedByServer: false,
        ...EMPTY_AUTH_EXTRAS,
      })
      return
    }

    setAuthState((prev) => ({
      ...prev,
      status: 'loading',
      isSuperAdmin: false,
      role: null,
    }))

    const nextState = await resolveFullAuthState()
    setAuthState(nextState)
  }, [resolveFullAuthState])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }

    let cancelled = false
    const syncVerifiedState = async () => {
      const nextState = await resolveFullAuthState()
      if (!cancelled) {
        setAuthState(nextState)
      }
    }

    syncVerifiedState()

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(() => {
      // Never trust session object claims directly; always re-verify with server.
      syncVerifiedState()
    })

    return () => {
      cancelled = true
      subscriptionData?.subscription?.unsubscribe()
    }
  }, [resolveFullAuthState])

  const signInWithPassword = useCallback(
    async ({ email, password }) => {
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Supabase authentication is not configured.' }
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(email || '').trim(),
        password: String(password || ''),
      })
      if (error) {
        return { ok: false, error: error.message }
      }
      await refreshAuth()
      return { ok: true, user: data?.user || null }
    },
    [refreshAuth]
  )

  const signUpCustomer = useCallback(
    async ({ email, password, fullName, mobile }) => {
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Supabase authentication is not configured.' }
      }
      const { data, error } = await supabase.auth.signUp({
        email: String(email || '').trim(),
        password: String(password || ''),
        options: {
          data: {
            full_name: String(fullName || '').trim(),
            mobile: String(mobile || '').trim(),
          },
        },
      })
      if (error) {
        return { ok: false, error: error.message }
      }
      if (data?.session) {
        await refreshAuth()
      }
      return {
        ok: true,
        user: data?.user || null,
        needsEmailConfirmation: Boolean(data?.user && !data?.session),
      }
    },
    [refreshAuth]
  )

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return
    await supabase.auth.signOut()
    setAuthState({
      status: 'unauthenticated',
      isAuthenticated: false,
      isSuperAdmin: false,
      role: null,
      user: null,
      verifiedByServer: true,
      ...EMPTY_AUTH_EXTRAS,
    })
  }, [])

  const isSeller = useMemo(
    () =>
      authState.isAuthenticated &&
      (authState.roles.includes('seller') || authState.shgs.length > 0),
    [authState.isAuthenticated, authState.roles, authState.shgs]
  )

  const value = useMemo(
    () => ({
      ...authState,
      isSeller,
      isLoading: authState.status === 'loading',
      refreshAuth,
      signInWithPassword,
      signUpCustomer,
      signOut,
    }),
    [authState, isSeller, refreshAuth, signInWithPassword, signUpCustomer, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
