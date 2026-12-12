import { ArrowRight, Heart, Mail, MapPin, Phone, ReceiptText, ShoppingBag, User } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'

/**
 * Customer Dashboard Overview showing local profile summary, demo order KPIs,
 * recent demo orders table, and quick marketplace links.
 */
export function AccountOverviewSection({
  draft,
  demoOrders,
  wishlistCount,
  onNavigateTab,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const totalOrders = demoOrders.length
  const activeOrders = demoOrders.length
  const deliveredOrders = 0
  const recentOrders = demoOrders.slice(0, 5)
  const hasProfile = Boolean(draft.fullName?.trim() || draft.mobile?.trim() || draft.email?.trim())

  const paymentLabelMap = {
    upi: t('pay_opt_upi'),
    card: t('pay_opt_card'),
    cod: t('pay_opt_cod'),
  }

  return (
    <section data-account-section="overview" className="flex flex-col gap-gutter-lg">
      {/* Welcome & Quick Links */}
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="space-y-1 max-w-2xl">
          <span className="font-label text-label-sm text-secondary uppercase tracking-wider font-semibold">
            {t('acct_local_badge')}
          </span>
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-on-surface leading-tight">
            {t('acct_welcome_prefix')}
            {draft.fullName?.trim() ? `, ${draft.fullName.trim()}` : '!'}
          </h1>
          <p className="font-body text-base text-on-surface-variant">{t('acct_welcome_sub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button to="/explore" variant="primary" size="md" className="gap-2">
            <span>{t('acct_explore_cta')}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button to="/cart" variant="outline" size="md" className="gap-2">
            <ShoppingBag className="w-4 h-4" />
            <span>{t('acct_cart_cta')}</span>
          </Button>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-2">
          <span className="font-label text-label-sm text-on-surface-variant">
            {t('acct_stat_total_orders')}
          </span>
          <span data-stat="total-orders" className="font-headline font-bold text-3xl text-primary tabular-nums">
            {totalOrders}
          </span>
          <span className="text-xs text-secondary font-medium">{t('acct_stat_total_sub')}</span>
        </div>

        <div className="bg-tertiary-container/45 border border-mustard/60 rounded-xl p-gutter-md flex flex-col justify-between gap-2">
          <span className="font-label text-label-sm text-on-surface-variant">
            {t('acct_stat_active_orders')}
          </span>
          <span data-stat="active-orders" className="font-headline font-bold text-3xl text-on-surface tabular-nums">
            {activeOrders}
          </span>
          <span className="text-xs text-tertiary font-medium">{t('acct_stat_active_sub')}</span>
        </div>

        <div className="bg-surface-container border border-primary/20 rounded-xl p-gutter-md flex flex-col justify-between gap-2">
          <span className="font-label text-label-sm text-on-surface-variant">
            {t('acct_stat_delivered_orders')}
          </span>
          <span data-stat="delivered-orders" className="font-headline font-bold text-3xl text-primary tabular-nums">
            {deliveredOrders}
          </span>
          <span className="text-xs text-primary font-medium">{t('acct_stat_delivered_sub')}</span>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-2">
          <span className="font-label text-label-sm text-on-surface-variant flex items-center justify-between">
            <span>{t('acct_stat_saved_wishlist')}</span>
            <Heart className="w-4 h-4 text-secondary" />
          </span>
          <span data-stat="wishlist-count" className="font-headline font-bold text-3xl text-secondary tabular-nums">
            {wishlistCount}
          </span>
          <span className="text-xs text-on-surface-variant">{t('acct_stat_saved_sub')}</span>
        </div>
      </div>

      {/* Customer Profile Summary Card */}
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            {t('acct_profile_summary_title')}
          </h2>

          {hasProfile ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-on-surface-variant">
              <span className="font-semibold text-on-surface">{draft.fullName || t('acct_guest_name')}</span>
              {draft.mobile ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  +91 {draft.mobile}
                </span>
              ) : null}
              {draft.email ? (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  {draft.email}
                </span>
              ) : null}
              {draft.district ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-secondary" />
                  {draft.district}, {draft.state || 'Odisha'}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">{t('acct_profile_incomplete')}</p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => onNavigateTab('profile')}
          className="shrink-0"
        >
          {t('acct_edit_profile_btn')}
        </Button>
      </div>

      {/* Recent Demo Orders Table */}
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-gutter-sm">
          <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-primary" />
            {t('acct_recent_orders_title')}
          </h2>
          {demoOrders.length > 0 ? (
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="font-label text-label-lg text-primary hover:underline cursor-pointer"
            >
              {t('acct_view_all_orders')} →
            </button>
          ) : null}
        </div>

        {recentOrders.length === 0 ? (
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-gutter-lg text-center space-y-3">
            <p className="font-display font-bold text-2xl text-on-surface">
              {t('acct_orders_empty_title')}
            </p>
            <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
              {t('acct_orders_empty_desc')}
            </p>
            <div className="pt-1">
              <Button to="/explore" variant="primary" size="md" className="gap-2">
                {t('acct_explore_cta')}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-xs uppercase tracking-wide text-on-surface-variant">
                  <th className="py-2.5 pr-4 font-semibold">{t('acct_th_order_id')}</th>
                  <th className="py-2.5 pr-4 font-semibold">{t('acct_th_date')}</th>
                  <th className="py-2.5 pr-4 font-semibold">{t('acct_th_items')}</th>
                  <th className="py-2.5 pr-4 font-semibold">{t('acct_th_payment')}</th>
                  <th className="py-2.5 pr-4 font-semibold">{t('acct_th_total')}</th>
                  <th className="py-2.5 font-semibold">{t('acct_th_status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {recentOrders.map((order) => {
                  const formattedDate = order.confirmedAt
                    ? new Date(order.confirmedAt).toLocaleDateString(isOr ? 'or-IN' : 'en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '—'
                  const totalQty = (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0)
                  return (
                    <tr key={order.orderId} className="hover:bg-surface-container-low/60">
                      <td className="py-3 pr-4 font-title font-semibold text-primary tabular-nums">
                        {order.orderId}
                      </td>
                      <td className="py-3 pr-4 text-on-surface-variant tabular-nums">{formattedDate}</td>
                      <td className="py-3 pr-4 text-on-surface">
                        {totalQty} {totalQty === 1 ? t('cart_item_singular') : t('cart_items_plural')}
                      </td>
                      <td className="py-3 pr-4 text-on-surface-variant">
                        {paymentLabelMap[order.paymentMethod] || t('pay_opt_upi')}
                      </td>
                      <td className="py-3 pr-4 font-title font-semibold text-on-surface tabular-nums">
                        ₹{(Number(order.totalPayable) || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard/60 text-xs font-semibold">
                          {t('acct_status_demo')}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
