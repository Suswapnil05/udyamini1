import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Building2,
  Eye,
  Info,
  Loader2,
  PlusCircle,
  RotateCcw,
  Search,
  SearchX,
  Ticket,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  SellerTicketPriorityBadge,
  SellerTicketStatusBadge,
} from '../../components/seller/support/SellerTicketBadges'
import {
  readSupportTicketsForApplication,
  SUPPORT_CATEGORIES,
} from '../../data/sellerSupportData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchSupportTicketsFromSupabase } from '../../services/sellerSupportService'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'
import {
  filterAndSortSupportTickets,
  getSupportCategoryLabel,
} from '../../utils/sellerSupportValidation'

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  category: 'all',
  sortBy: 'newest',
}

/**
 * Seller My Support Tickets list (/seller/support/tickets) isolated by active SHG application ID.
 */
export function SellerSupportTicketsPage() {
  const { language, t } = useLanguage()
  const {
    useBackend,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [backendTickets, setBackendTickets] = useState([])
  const [loading, setLoading] = useState(Boolean(useBackend && activeShgId))

  useEffect(() => {
    let ignore = false
    if (!useBackend || !activeShgId) {
      queueMicrotask(() => {
        if (!ignore) {
          setBackendTickets([])
          setLoading(false)
        }
      })
      return () => {
        ignore = true
      }
    }
    queueMicrotask(() => {
      if (!ignore) setLoading(true)
    })
    fetchSupportTicketsFromSupabase(activeShgId)
      .then((list) => {
        if (!ignore) setBackendTickets(list)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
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

  const filteredTickets = useMemo(
    () => filterAndSortSupportTickets(tickets, filters),
    [tickets, filters]
  )

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setFilters(DEFAULT_FILTERS)
  }

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.status !== 'all' || filters.category !== 'all'
  )

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <Link
            to="/seller/support"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline w-fit"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('ssup_back_to_support')}</span>
          </Link>
          <h1 className="font-headline font-bold text-3xl text-on-surface">
            {t('ssup_my_tickets_title')}
          </h1>
          <p className="text-sm text-on-surface-variant">{t('ssup_tickets_sub')}</p>
        </div>

        <Link
          to="/seller/support/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 text-sm font-semibold shrink-0"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('ssup_raise_ticket_btn')}</span>
        </Link>
      </section>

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
              <label htmlFor="ssup-tkt-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
                {t('so_switch_shg_label')}
              </label>
              <select
                id="ssup-tkt-shg-switcher"
                value={activeAppId}
                onChange={(e) => handleSelectApp(e.target.value)}
                data-ssup-tkt-shg-switcher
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

      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {useBackend
            ? language === 'or'
              ? 'ଏହି ଟିକେଟ୍ ତାଲିକା ଆପଣଙ୍କ Supabase SHG ଆକାଉଣ୍ଟ ସହିତ ସଂଯୁକ୍ତ ଅଟେ।'
              : 'Support tickets are securely stored in Supabase under your SHG workspace.'
            : t('ssup_ticket_proto_notice')}
        </span>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-outline-variant bg-surface p-6 flex items-center justify-center gap-2 text-sm text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
          <span>{language === 'or' ? 'ଟିକେଟ୍ ଲୋଡ୍ ହେଉଛି...' : 'Loading tickets...'}</span>
        </div>
      ) : null}

      {/* Filters Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md space-y-3 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5 flex flex-col gap-1">
            <label htmlFor="ssup-tkt-search" className="text-xs font-semibold text-on-surface-variant">
              {t('ssup_tkt_search_label')}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ssup-tkt-search"
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder={t('ssup_tkt_search_ph')}
                className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="ssup-tkt-status" className="text-xs font-semibold text-on-surface-variant">
              {t('ssup_th_status')}
            </label>
            <select
              id="ssup-tkt-status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">{t('se_pay_status_all')}</option>
              <option value="open">{t('ssup_status_open')}</option>
              <option value="in-progress">{t('ssup_status_in_progress')}</option>
              <option value="resolved">{t('ssup_status_resolved')}</option>
            </select>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1">
            <label htmlFor="ssup-tkt-cat" className="text-xs font-semibold text-on-surface-variant">
              {t('ssup_th_category')}
            </label>
            <select
              id="ssup-tkt-cat"
              value={filters.category}
              onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
              className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">{t('ssup_cat_all_opt')}</option>
              {SUPPORT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {t(cat.labelKey)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <label htmlFor="ssup-tkt-sort" className="text-xs font-semibold text-on-surface-variant">
              {t('so_sort_label')}
            </label>
            <select
              id="ssup-tkt-sort"
              value={filters.sortBy}
              onChange={(e) => setFilters((p) => ({ ...p, sortBy: e.target.value }))}
              className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="newest">{t('so_sort_newest')}</option>
              <option value="oldest">{t('so_sort_oldest')}</option>
            </select>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              data-ssup-tkt-clear
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary text-xs font-semibold text-primary cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('so_clear_filters')}</span>
            </button>
          </div>
        ) : null}
      </section>

      {tickets.length === 0 ? (
        <section
          data-ssup-tkt-empty
          className="bg-surface border border-dashed border-outline rounded-2xl p-section text-center flex flex-col items-center gap-3"
        >
          <span className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <Ticket className="w-7 h-7" aria-hidden="true" />
          </span>
          <h2 className="font-headline font-bold text-2xl text-on-surface">
            {t('ssup_tickets_empty_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-lg">
            {t('ssup_tickets_empty_desc')}
          </p>
          <Link
            to="/seller/support/new"
            className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t('ssup_raise_ticket_btn')}</span>
          </Link>
        </section>
      ) : filteredTickets.length === 0 ? (
        <section
          data-ssup-tkt-no-match
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
        >
          <span className="w-11 h-11 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
            <SearchX className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="font-title font-semibold text-lg text-on-surface">
            {t('ssup_tkt_no_match_title')}
          </h2>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="px-4 py-2 rounded-lg border border-primary text-primary text-xs font-semibold cursor-pointer"
          >
            {t('so_clear_filters')}
          </button>
        </section>
      ) : (
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
                  <th className="py-3 pl-3 pr-1.5 font-semibold">{t('ssup_th_ticket_id')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_subject')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_category')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_priority')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_created')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_updated')}</th>
                  <th className="py-3 px-1.5 font-semibold">{t('ssup_th_status')}</th>
                  <th className="py-3 pl-1.5 pr-3 font-semibold text-right">{t('so_th_action')}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-variant">
                {filteredTickets.map((tkt) => (
                  <tr
                    key={tkt.ticketId}
                    data-ssup-ticket-row={tkt.ticketId}
                    className="hover:bg-surface-container-low/40 align-middle"
                  >
                    <td className="py-3 pl-3 pr-1.5 font-label text-xs font-semibold text-primary tabular-nums whitespace-nowrap">
                      #{tkt.ticketId}
                    </td>
                    <td className="py-3 px-1.5 max-w-[195px]">
                      <p className="font-medium text-on-surface truncate">{tkt.subject}</p>
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant whitespace-nowrap">
                      {getSupportCategoryLabel(tkt.category, t)}
                    </td>
                    <td className="py-3 px-1.5 whitespace-nowrap">
                      <SellerTicketPriorityBadge priority={tkt.priority} />
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatOrderDate(tkt.createdAt, language)}
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatOrderDate(tkt.updatedAt, language)}
                    </td>
                    <td className="py-3 px-1.5 whitespace-nowrap">
                      <SellerTicketStatusBadge status={tkt.status} ticketId={tkt.ticketId} />
                    </td>
                    <td className="py-3 pl-1.5 pr-3 text-right whitespace-nowrap">
                      <Link
                        to={`/seller/support/tickets/${encodeURIComponent(tkt.ticketId)}`}
                        data-ssup-view-ticket={tkt.ticketId}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('so_view_details')}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
