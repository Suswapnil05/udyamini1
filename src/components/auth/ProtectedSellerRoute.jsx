import { Lock, ShieldCheck } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { CustomerFooter } from '../navigation/CustomerFooter'
import { CustomerNavbar } from '../navigation/CustomerNavbar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

/**
 * Route guard for `/seller/*` requiring an authenticated Supabase Auth session
 * when centralized Supabase backend is configured.
 */
export function ProtectedSellerRoute({ children }) {
  const { isLoading, isAuthenticated } = useAuth()
  const { language } = useLanguage()
  const location = useLocation()
  const isOr = language === 'or'

  if (!isSupabaseConfigured) {
    return children
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <CustomerNavbar />
        <main className="flex-1 max-w-3xl mx-auto px-gutter-md py-section">
          <Card variant="tonal" padding="xl" className="space-y-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-primary uppercase">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{isOr ? 'ସେସନ୍ ଯାଞ୍ଚ ଚାଲିଛି...' : 'Checking seller session...'}</span>
            </span>
          </Card>
        </main>
        <CustomerFooter />
      </div>
    )
  }

  if (!isAuthenticated) {
    const redirectTarget = encodeURIComponent(`${location.pathname}${location.search}`)
    return (
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <CustomerNavbar />
        <main className="flex-1 max-w-3xl mx-auto px-gutter-md py-section">
          <Card variant="tonal" padding="xl" className="flex flex-col items-start gap-gutter-md">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-primary font-label text-label-sm uppercase">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{isOr ? 'ବିକ୍ରେତା ପୋର୍ଟାଲ୍ ସୁରକ୍ଷା' : 'Seller Portal Access'}</span>
            </span>
            <h1 className="font-display text-headline-md text-on-surface">
              {isOr
                ? 'SHG ବିକ୍ରେତା ପୋର୍ଟାଲ୍ ଦେଖିବା ପାଇଁ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ'
                : 'Sign in to access the SHG Seller Portal'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {isOr
                ? 'ଆପଣଙ୍କ SHG ଆବେଦନ, ଉତ୍ପାଦ ଏବଂ ଅର୍ଡରଗୁଡ଼ିକ ଆପଣଙ୍କ ପ୍ରମାଣିତ ଆକାଉଣ୍ଟ ସହିତ ସୁରକ୍ଷିତ ଭାବେ ସଂଯୁକ୍ତ।'
                : 'Your SHG applications, products, and orders are securely scoped to your authenticated UDYAMINI account.'}
            </p>
            <div className="flex flex-wrap gap-gutter-sm">
              <Button to={`/auth?redirect=${redirectTarget}`} variant="primary">
                {isOr ? 'ସାଇନ୍ ଇନ୍ / ପଞ୍ଜୀକରଣ' : 'Sign In / Register'}
              </Button>
              <Button to="/seller/onboarding" variant="outline">
                {isOr ? 'SHG ଅନ୍‌ବୋର୍ଡିଂ' : 'SHG Onboarding'}
              </Button>
            </div>
          </Card>
        </main>
        <CustomerFooter />
      </div>
    )
  }

  return children
}
