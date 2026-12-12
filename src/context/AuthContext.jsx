import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextValue'
import { ONBOARDING_DRAFT_STORAGE_KEY, DEFAULT_ONBOARDING_DRAFT } from '../data/sellerOnboardingData'
import { verifyServerSuperAdminAccess } from '../lib/adminAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { mapSupabaseAuthErrorKey, resolveSellerStatusFromRecords } from '../utils/authValidation'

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

async function fetchUserContextExtras(userId, authUser = null) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return EMPTY_AUTH_EXTRAS
  }

  try {
    let [profileRes, rolesRes, shgsRes, appsRes] = await Promise.all([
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

    // Safely recover missing profile or baseline customer role for pre-existing or newly confirmed users.
    const missingProfile = !profileRes.data
    const missingRoles = !Array.isArray(rolesRes.data) || rolesRes.data.length === 0
    if (missingProfile || missingRoles) {
      const meta = authUser?.user_metadata || {}
      await supabase.rpc('ensure_own_profile_and_role', {
        p_full_name: meta.full_name || null,
        p_mobile: meta.mobile || null,
      })
      const [recoveredProfileRes, recoveredRolesRes] = await Promise.all([
        missingProfile ? supabase.from('profiles').select('*').eq('id', userId).maybeSingle() : Promise.resolve(profileRes),
        missingRoles
          ? supabase
              .from('user_roles')
              .select('role, granted_at')
              .eq('user_id', userId)
              .is('revoked_at', null)
          : Promise.resolve(rolesRes),
      ])
      profileRes = recoveredProfileRes
      rolesRes = recoveredRolesRes
    }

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

function saveStep1SellerOnboardingPrefill(payload) {
  if (typeof window === 'undefined') return
  try {
    const existingRaw = window.localStorage.getItem(ONBOARDING_DRAFT_STORAGE_KEY)
    const existing = existingRaw ? JSON.parse(existingRaw) : {}
    // Only non-sensitive SHG profile/location prefill; NEVER store passwords or tokens.
    const nextDraft = {
      ...DEFAULT_ONBOARDING_DRAFT,
      ...(existing && typeof existing === 'object' ? existing : {}),
      shgName: String(payload.shgName || '').trim(),
      contactName: String(payload.fullName || '').trim(),
      mobile: String(payload.mobile || '').trim(),
      email: String(payload.email || '').trim(),
      district: String(payload.district || 'Puri').trim(),
      block: String(payload.block || '').trim(),
      gramPanchayat: String(payload.village || '').trim(),
      villageTown: String(payload.village || '').trim(),
      memberCount: String(payload.memberCount || ''),
      mainCategory: String(payload.primaryCategory || ''),
    }
    window.localStorage.setItem(ONBOARDING_DRAFT_STORAGE_KEY, JSON.stringify(nextDraft))
  } catch {
    // Ignore storage write failure gracefully
  }
}

/**
 * Provides server-verified authentication, customer/seller flows, password recovery,
 * and strict database-backed seller status without frontend role spoofing.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(DEFAULT_DENIED_STATE)
  const [hasPasswordRecovery, setHasPasswordRecovery] = useState(false)

  const resolveFullAuthState = useCallback(async () => {
    const verified = await verifyServerSuperAdminAccess()
    if (!verified.isAuthenticated || !verified.user?.id) {
      return { ...verified, ...EMPTY_AUTH_EXTRAS }
    }
    const { data: authUserWrap } = await supabase.auth.getUser()
    const extras = await fetchUserContextExtras(verified.user.id, authUserWrap?.user || null)
    return {
      ...verified,
      ...extras,
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      const fallbackState = {
        status: 'unconfigured',
        isAuthenticated: false,
        isSuperAdmin: false,
        role: null,
        user: null,
        verifiedByServer: false,
        ...EMPTY_AUTH_EXTRAS,
      }
      setAuthState(fallbackState)
      return fallbackState
    }

    setAuthState((prev) => ({
      ...prev,
      status: 'loading',
      isSuperAdmin: false,
      role: null,
    }))

    const nextState = await resolveFullAuthState()
    setAuthState(nextState)
    return nextState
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

    const { data: subscriptionData } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setHasPasswordRecovery(true)
      } else if (event === 'SIGNED_OUT') {
        setHasPasswordRecovery(false)
      }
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
        return {
          ok: false,
          errorKey: 'auth_unconfigured_banner',
          error: 'Supabase authentication is not configured.',
        }
      }
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: String(email || '').trim(),
          password: String(password || ''),
        })
        if (error) {
          return {
            ok: false,
            errorKey: mapSupabaseAuthErrorKey(error.message, error.code),
            error: error.message,
          }
        }
        const refreshed = await refreshAuth()
        const sellerStatus = resolveSellerStatusFromRecords(refreshed)
        return {
          ok: true,
          user: data?.user || null,
          isSuperAdmin: Boolean(refreshed.isSuperAdmin),
          sellerStatus,
        }
      } catch (err) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
          error: err instanceof Error ? err.message : 'Sign in failed.',
        }
      }
    },
    [refreshAuth]
  )

  const signUpCustomer = useCallback(
    async ({ email, password, fullName, mobile }) => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          errorKey: 'auth_unconfigured_banner',
          error: 'Supabase authentication is not configured.',
        }
      }
      const cleanEmail = String(email || '').trim().toLowerCase()
      const cleanName = String(fullName || '').trim()
      const cleanMobile = String(mobile || '').trim()
      const redirectUrl =
        typeof window !== 'undefined' ? `${window.location.origin}/auth?verified=1` : undefined

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: String(password || ''),
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: cleanName,
              mobile: cleanMobile,
              account_intent: 'customer',
            },
          },
        })
        if (error) {
          return {
            ok: false,
            errorKey: mapSupabaseAuthErrorKey(error.message, error.code),
            error: error.message,
          }
        }
        // Supabase returns empty identities when registering an already-confirmed email with enumeration protection off/on
        if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
          return {
            ok: false,
            errorKey: 'auth_err_duplicate_email',
            error: 'Account already exists.',
          }
        }

        if (data?.session && data?.user?.id) {
          const { error: syncErr } = await supabase.rpc('ensure_own_profile_and_role', {
            p_full_name: cleanName,
            p_mobile: cleanMobile,
          })
          if (syncErr) {
            await supabase
              .from('profiles')
              .upsert(
                { id: data.user.id, full_name: cleanName, mobile: cleanMobile, email: cleanEmail },
                { onConflict: 'id' }
              )
          }
          await refreshAuth()
        }
        return {
          ok: true,
          email: cleanEmail,
          user: data?.user || null,
          needsEmailConfirmation: Boolean(data?.user && !data?.session),
        }
      } catch (err) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
          error: err instanceof Error ? err.message : 'Registration failed.',
        }
      }
    },
    [refreshAuth]
  )

  const signUpSeller = useCallback(
    async ({
      email,
      password,
      fullName,
      mobile,
      shgName,
      district,
      block,
      village,
      memberCount,
      primaryCategory,
    }) => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          errorKey: 'auth_unconfigured_banner',
          error: 'Supabase authentication is not configured.',
        }
      }

      const cleanEmail = String(email || '').trim().toLowerCase()
      const cleanName = String(fullName || '').trim()
      const cleanMobile = String(mobile || '').trim()
      const redirectUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/auth?type=seller&verified=1`
          : undefined

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: String(password || ''),
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: cleanName,
              mobile: cleanMobile,
              account_intent: 'seller',
              shg_name_hint: String(shgName || '').trim(),
              shg_district_hint: String(district || '').trim(),
            },
          },
        })

        if (error) {
          return {
            ok: false,
            errorKey: mapSupabaseAuthErrorKey(error.message, error.code),
            error: error.message,
          }
        }
        if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
          return {
            ok: false,
            errorKey: 'auth_err_duplicate_email',
            error: 'Account already exists.',
          }
        }

        // Prefill Step 2 (/seller/onboarding) draft without storing password or tokens
        saveStep1SellerOnboardingPrefill({
          email: cleanEmail,
          fullName: cleanName,
          mobile: cleanMobile,
          shgName,
          district,
          block,
          village,
          memberCount,
          primaryCategory,
        })

        if (data?.session && data?.user?.id) {
          const { error: syncErr } = await supabase.rpc('ensure_own_profile_and_role', {
            p_full_name: cleanName,
            p_mobile: cleanMobile,
          })
          if (syncErr) {
            await supabase
              .from('profiles')
              .upsert(
                { id: data.user.id, full_name: cleanName, mobile: cleanMobile, email: cleanEmail },
                { onConflict: 'id' }
              )
          }
          await refreshAuth()
        }

        return {
          ok: true,
          email: cleanEmail,
          user: data?.user || null,
          needsEmailConfirmation: Boolean(data?.user && !data?.session),
        }
      } catch (err) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
          error: err instanceof Error ? err.message : 'Seller registration failed.',
        }
      }
    },
    [refreshAuth]
  )

  const resendVerificationEmail = useCallback(async ({ email, accountType = 'customer' }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        errorKey: 'auth_unconfigured_banner',
        error: 'Supabase authentication is not configured.',
      }
    }
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!cleanEmail) {
      return {
        ok: false,
        errorKey: 'auth_val_email',
        error: 'Please enter a valid email address.',
      }
    }
    const redirectUrl =
      typeof window !== 'undefined'
        ? accountType === 'seller'
          ? `${window.location.origin}/auth?type=seller&verified=1`
          : `${window.location.origin}/auth?verified=1`
        : undefined

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      })
      if (error) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(error.message, error.code),
          error: error.message,
        }
      }
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
        error: err instanceof Error ? err.message : 'Unable to resend verification email.',
      }
    }
  }, [])

  const requestPasswordReset = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        errorKey: 'auth_unconfigured_banner',
        error: 'Supabase authentication is not configured.',
      }
    }
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(String(email || '').trim(), {
        redirectTo,
      })
      if (error) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(error.message),
          error: error.message,
        }
      }
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
        error: err instanceof Error ? err.message : 'Password reset request failed.',
      }
    }
  }, [])

  const updatePassword = useCallback(
    async (newPassword) => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          errorKey: 'auth_unconfigured_banner',
          error: 'Supabase authentication is not configured.',
        }
      }
      try {
        const { data, error } = await supabase.auth.updateUser({
          password: String(newPassword || ''),
        })
        if (error) {
          return {
            ok: false,
            errorKey: mapSupabaseAuthErrorKey(error.message, error.code),
            error: error.message,
          }
        }
        setHasPasswordRecovery(false)
        await refreshAuth()
        return { ok: true, user: data?.user || null }
      } catch (err) {
        return {
          ok: false,
          errorKey: mapSupabaseAuthErrorKey(err instanceof Error ? err.message : ''),
          error: err instanceof Error ? err.message : 'Password update failed.',
        }
      }
    },
    [refreshAuth]
  )

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return
    await supabase.auth.signOut()
    setHasPasswordRecovery(false)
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

  const sellerStatusInfo = useMemo(
    () =>
      resolveSellerStatusFromRecords({
        isSuperAdmin: authState.isSuperAdmin,
        shgs: authState.shgs,
        applications: authState.applications,
      }),
    [authState.isSuperAdmin, authState.shgs, authState.applications]
  )

  const isSeller = useMemo(
    () =>
      authState.isAuthenticated &&
      (sellerStatusInfo.state === 'approved' || authState.roles.includes('seller')),
    [authState.isAuthenticated, sellerStatusInfo.state, authState.roles]
  )

  const value = useMemo(
    () => ({
      ...authState,
      isSeller,
      sellerStatusInfo,
      hasPasswordRecovery,
      isLoading: authState.status === 'loading',
      refreshAuth,
      signInWithPassword,
      signUpCustomer,
      signUpSeller,
      resendVerificationEmail,
      requestPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      authState,
      isSeller,
      sellerStatusInfo,
      hasPasswordRecovery,
      refreshAuth,
      signInWithPassword,
      signUpCustomer,
      signUpSeller,
      resendVerificationEmail,
      requestPasswordReset,
      updatePassword,
      signOut,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
