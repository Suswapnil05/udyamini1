import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Building2,
  Compass,
  HelpCircle,
  Info,
  LifeBuoy,
  Package,
  PlusCircle,
  Search,
  Settings,
  Ticket,
  Truck,
  Wallet,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerSupportFaqAccordion } from '../../components/seller/support/SellerSupportFaqAccordion'
import { SellerTicketStatusBadge } from '../../components/seller/support/SellerTicketBadges'
import {
  readSupportTicketsForApplication,
  SUPPORT_CATEGORIES,
} from '../../data/sellerSupportData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchSupportTicketsFromSupabase } from '../../services/sellerSupportService'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'

const CATEGORY_ICONS = {
  Compass,
  Package,
  Truck,
  Wallet,
  Settings,
  Wrench,
}

/**
 * Seller Help & Support Centre (/seller/support) featuring category quick cards,
 * searchable 20-item bilingual FAQ accordion, active SHG ticket summary,
 * and honest prototype support contact guidance.
 */
export function SellerSupportPage() {
  const { language, t } = useLanguage()
  const {
    useBackend,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [backendTickets, setBackendTickets] = useState([])

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId) {
      queueMicrotask(() => {
        if (!ignore) setBackendTickets([])
      })
      return () => {
        ignore = true
      }
    }
    fetchSupportTicketsFromSupabase(activeShgId).then((list) => {
      if (!ignore) setBackendTickets(list)
    })
    return () => {
      ignore = true
    }
  }, [useBackend, activeShgId])

  const localTickets = useMemo(
    () => (!useBackend ? readSupportTicketsForApplication(activeAppId) : []),
    [useBackend, activeAppId]
  )
  const tickets = useBackend ? backendTickets : localTickets
  const recentTickets = tickets.slice(0, 3)

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('ssup_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('ssup_page_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/seller/support/tickets"
            data-ssup-view-tickets-cta
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-primary text-primary hover:bg-surface-container text-sm font-semibold"
          >
            <Ticket className="w-4 h-4" aria-hidden="true" />
            <span>{t('ssup_my_tickets_btn')}</span>
          </Link>

          <Link
            to="/seller/support/new"
            data-ssup-raise-ticket-cta
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t('ssup_raise_ticket_btn')}</span>
          </Link>
        </div>
      </section>

      {/* Active SHG Switcher + Welcome Banner */}
      <div className="space-y-3">
        {activeApp ? (
          <section className="bg-surface border border-outline-variant rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-on-surface-variant">{t('ssup_active_shg_label')}</p>
                <p className="font-title font-semibold text-sm text-on-surface truncate">
                  {activeApp.shgName} • {activeApp.district} ({activeApp.applicationId})
                </p>
              </div>
            </div>

            {applications.length > 1 ? (
              <div className="flex items-center gap-2">
                <label htmlFor="ssup-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                  {t('so_switch_shg_label')}
                </label>
                <select
                  id="ssup-shg-switcher"
                  value={activeAppId}
                  onChange={(e) => handleSelectApp(e.target.value)}
                  data-ssup-shg-switcher
                  className="min-h-[36px] px-3 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
                >
                  {applications.map((app) => (
                    <option key={app.applicationId} value={app.applicationId}>
                      {app.shgName} ({app.applicationId})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Welcome / Help Banner + Search Input */}
        <section
          data-ssup-welcome-banner
          className="bg-surface-container border border-primary/20 rounded-2xl p-gutter-lg space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <LifeBuoy className="w-4 h-4" aria-hidden="true" />
                <span>{t('ssup_banner_eyebrow')}</span>
              </span>
              <h2 className="font-headline font-bold text-2xl text-on-surface">
                {t('ssup_banner_title')}
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {t('ssup_banner_desc')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[260px]">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ssup-faq-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('ssup_search_ph')}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            {selectedCategory !== 'all' || searchQuery.trim() ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setSearchQuery('')
                }}
                data-ssup-clear-faq-filter
                className="min-h-[44px] px-4 rounded-xl border border-outline-variant bg-surface hover:border-primary text-xs font-semibold text-primary cursor-pointer"
              >
                {t('ssup_faq_reset_btn')}
              </button>
            ) : null}
          </div>
        </section>

        <div
          role="note"
          className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
        >
          <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('ssup_proto_limitation_notice')}</span>
        </div>
      </div>

      {/* 6 Support Category Cards */}
      <section aria-label={t('ssup_categories_title')} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('ssup_categories_title')}
          </h2>
          {selectedCategory !== 'all' ? (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {t('ssup_show_all_cats')}
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {SUPPORT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || HelpCircle
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                data-ssup-cat-card={cat.id}
                className={`rounded-2xl border p-gutter-md text-left flex items-start gap-3.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-container/60 border-primary shadow-sm'
                    : 'bg-surface border-outline-variant hover:border-primary'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <h3 className="font-title font-semibold text-base text-on-surface">
                    {t(cat.labelKey)}
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {t(`${cat.labelKey}_desc`)}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Searchable FAQ Accordion */}
      <section aria-label={t('ssup_faq_section_title')} className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('ssup_faq_section_title')}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('ssup_faq_section_sub')}</p>
        </div>

        <SellerSupportFaqAccordion
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onResetFilter={() => {
            setSelectedCategory('all')
            setSearchQuery('')
          }}
        />
      </section>

      {/* My Support Tickets Summary + Contact Support Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section
          data-ssup-tickets-preview
          className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col justify-between gap-4 shadow-sm"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2">
              <h2 className="font-headline font-semibold text-xl text-on-surface">
                {t('ssup_my_tickets_title')}
              </h2>
              <Link
                to="/seller/support/tickets"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>{t('ssup_view_all_tickets')}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentTickets.length === 0 ? (
              <div className="py-4 text-center space-y-2">
                <p className="font-title font-semibold text-base text-on-surface">
                  {t('ssup_tickets_empty_title')}
                </p>
                <p className="text-xs sm:text-sm text-on-surface-variant max-w-md mx-auto">
                  {t('ssup_tickets_empty_desc')}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {recentTickets.map((tkt) => (
                  <Link
                    key={tkt.ticketId}
                    to={`/seller/support/tickets/${encodeURIComponent(tkt.ticketId)}`}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-surface-container-low/50 rounded-lg px-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-title font-semibold text-sm text-on-surface truncate">
                        {tkt.subject}
                      </p>
                      <p className="text-[11px] text-on-surface-variant tabular-nums">
                        #{tkt.ticketId} • {formatOrderDate(tkt.createdAt, language)}
                      </p>
                    </div>
                    <SellerTicketStatusBadge status={tkt.status} ticketId={tkt.ticketId} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-on-surface-variant">
              {tickets.length} {t('ssup_tickets_saved_lbl')}
            </span>
            <Link
              to="/seller/support/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90"
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('ssup_raise_ticket_btn')}</span>
            </Link>
          </div>
        </section>

        <section
          data-ssup-contact-card
          className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <h2 className="font-headline font-semibold text-xl text-on-surface border-b border-outline-variant pb-2">
              {t('ssup_contact_title')}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {t('ssup_contact_guidance')}
            </p>
            <div className="rounded-xl border border-outline-variant bg-surface p-3.5 space-y-1.5 text-xs">
              <p className="font-semibold text-primary">{t('ssup_contact_proto_label')}</p>
              <p data-ssup-official-contact-note className="text-on-surface font-medium">
                {t('ssup_official_contact_soon')}
              </p>
            </div>
          </div>

          <Link
            to="/seller/support/new"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-primary text-primary hover:bg-surface font-label text-label-md"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t('ssup_contact_form_cta')}</span>
          </Link>
        </section>
      </div>
    </div>
  )
}
