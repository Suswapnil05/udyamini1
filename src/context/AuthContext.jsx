import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextValue'
import { verifyServerSuperAdminAccess } from '../lib/adminAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const DEFAULT_DENIED_STATE = {
  status: isSupabaseConfigured && supabase ? 'loading' : 'unconfigured',
  isAuthenticated: false,
  isSuperAdmin: false,
  role: null,
  user: null,
  verifiedByServer: false,
}

/**
 * Provides server-verified authentication and authorization state without relying
 * on localStorage role flags, hardcoded emails, or unverified client metadata.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(DEFAULT_DENIED_STATE)

  const refreshAuth = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthState({
        status: 'unconfigured',
        isAuthenticated: false,
        isSuperAdmin: false,
        role: null,
        user: null,
        verifiedByServer: false,
      })
      return
    }

    setAuthState((prev) => ({
      ...prev,
      status: 'loading',
      isSuperAdmin: false,
      role: null,
    }))

    const verified = await verifyServerSuperAdminAccess()
    setAuthState(verified)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }

    let cancelled = false
    const syncVerifiedState = async () => {
      const verified = await verifyServerSuperAdminAccess()
      if (!cancelled) {
        setAuthState(verified)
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
  }, [])

  const value = useMemo(
    () => ({
      ...authState,
      isLoading: authState.status === 'loading',
      refreshAuth,
    }),
    [authState, refreshAuth]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
