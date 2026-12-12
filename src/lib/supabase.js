import { createClient } from '@supabase/supabase-js'

const rawSupabaseUrl = String(
  import.meta.env.VITE_SUPABASE_URL ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
).trim()
const rawPublicKey = String(
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
).trim()

function isPlaceholderValue(value) {
  if (!value) return true
  const lower = value.toLowerCase()
  return (
    lower.includes('your-project-ref') ||
    lower.includes('your-supabase-anon') ||
    lower.includes('your_publishable_key')
  )
}

function parseValidHttpUrl(value) {
  if (!value || isPlaceholderValue(value)) return null
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.origin
  } catch {
    return null
  }
}

function isServiceRoleKeyAccident(key) {
  if (!key) return false
  if (key.startsWith('sb_secret_')) return true
  const parts = key.split('.')
  if (parts.length === 3) {
    try {
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
      const payload = JSON.parse(payloadJson)
      return payload?.role === 'service_role'
    } catch {
      return false
    }
  }
  return false
}

const validatedOrigin = parseValidHttpUrl(rawSupabaseUrl)
const hasValidUrl = Boolean(validatedOrigin)
const keyRejectedAsSecret = isServiceRoleKeyAccident(rawPublicKey)
const hasValidPublicKey = Boolean(rawPublicKey) && !isPlaceholderValue(rawPublicKey) && !keyRejectedAsSecret

export const isSupabaseConfigured = hasValidUrl && hasValidPublicKey

export const supabaseConfigStatus = Object.freeze({
  configured: isSupabaseConfigured,
  hasUrl: hasValidUrl,
  hasPublicKey: hasValidPublicKey,
  keyRejectedAsSecret,
  urlOrigin: validatedOrigin,
  keySource: import.meta.env.VITE_SUPABASE_ANON_KEY
    ? 'VITE_SUPABASE_ANON_KEY'
    : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
      ? 'VITE_SUPABASE_PUBLISHABLE_KEY'
      : import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        ? 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
        : import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY'
          : null,
})

if (import.meta.env.DEV) {
  if (keyRejectedAsSecret) {
    console.error(
      '[UDYAMINI] Secret/service_role key detected in frontend environment variables. Remove it immediately and use only a public anon/publishable key.'
    )
  } else if (!isSupabaseConfigured) {
    console.warn(
      '[UDYAMINI] Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are missing or still set to placeholders. Running safely in offline/foundation mode.'
    )
  }
}

const CLIENT_SINGLETON_KEY = '__udyamini_supabase_client__'

function getOrCreateSupabaseClient() {
  if (!isSupabaseConfigured) return null

  const existing = globalThis[CLIENT_SINGLETON_KEY]
  if (existing && existing.url === rawSupabaseUrl && existing.client) {
    return existing.client
  }

  const client = createClient(rawSupabaseUrl, rawPublicKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })

  globalThis[CLIENT_SINGLETON_KEY] = {
    url: rawSupabaseUrl,
    client,
  }

  return client
}

/**
 * Browser-safe singleton Supabase client initialized exclusively with public URL + anon/publishable key.
 * Returns null until valid environment variables are provided so the app shell boots cleanly.
 */
export const supabase = getOrCreateSupabaseClient()

/**
 * Performs a safe, read-only connectivity check that does not require database tables.
 * Distinguishes client initialization from network/Auth endpoint reachability.
 */
export async function verifySupabaseConnectivity() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      configured: false,
      clientInitialized: false,
      reachable: false,
      sessionChecked: false,
      healthStatus: null,
      error: keyRejectedAsSecret
        ? 'Frontend key rejected because it appears to be a secret/service_role key.'
        : 'Supabase environment variables are not configured.',
    }
  }

  try {
    const [{ error: sessionError }, healthResponse] = await Promise.all([
      supabase.auth.getSession(),
      fetch(`${validatedOrigin}/auth/v1/health`, {
        method: 'GET',
        headers: {
          apikey: rawPublicKey,
        },
      }),
    ])

    return {
      configured: true,
      clientInitialized: true,
      reachable: healthResponse.ok,
      sessionChecked: !sessionError,
      healthStatus: healthResponse.status,
      error: sessionError ? sessionError.message : null,
    }
  } catch (err) {
    return {
      configured: true,
      clientInitialized: true,
      reachable: false,
      sessionChecked: false,
      healthStatus: null,
      error: err instanceof Error ? err.message : 'Network connectivity check failed.',
    }
  }
}
