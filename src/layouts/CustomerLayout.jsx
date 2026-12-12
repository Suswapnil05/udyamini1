import { Link, Outlet } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { UdyaminiChatbotWidget } from '../components/chatbot/UdyaminiChatbotWidget'
import { CustomerFooter } from '../components/navigation/CustomerFooter'
import { CustomerNavbar } from '../components/navigation/CustomerNavbar'
import { useCart } from '../hooks/useCart'
import { useLanguage } from '../hooks/useLanguage'

/**
 * Shared layout shell for all customer-facing marketplace routes.
 */
export function CustomerLayout() {
  const { lastAddedItem } = useCart()
  const { language, t } = useLanguage()

  return (
    <div className="min-h-screen w-full max-w-full flex flex-col bg-surface text-on-surface overflow-x-clip">
      <CustomerNavbar />
      <main className="flex-1 w-full min-w-0">
        <Outlet />
      </main>
      <CustomerFooter />

      {lastAddedItem && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-gutter-lg right-gutter-md sm:right-gutter-lg z-40 flex items-center gap-gutter-sm rounded-xl border border-primary bg-surface px-gutter-md py-gutter-sm shadow-[var(--shadow-tactile)]"
        >
          <CheckCircle2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-primary">{t('toast_added_to_cart')}</span>
            <span className="font-title text-label-lg text-on-surface">
              {language === 'or' && lastAddedItem.nameOr ? lastAddedItem.nameOr : lastAddedItem.name}
            </span>
          </div>
          <Link
            to="/cart"
            className="ml-gutter-xs px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
          >
            {t('toast_view_cart')}
          </Link>
        </div>
      )}

      <UdyaminiChatbotWidget />
    </div>
  )
}
