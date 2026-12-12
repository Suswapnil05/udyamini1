import { ArrowUpDown, Building2, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

const STATUS_STYLE = {
  approved: 'bg-primary-container text-on-primary-container border border-primary/30',
  under_review: 'bg-surface-container text-primary border border-primary/25',
  pending: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  rejected: 'bg-secondary-container text-error border border-error/35',
}

/**
 * Step 6 — Searchable & Sortable Top Performing SHGs table.
 * Clearly distinguishes Marketplace Sales from Actual Paid Settlements and renders
 * "Unavailable" whenever settlement or product fields are absent.
 */
export function AdminTopShgsTable({ rows, isIllustrativeDemo }) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('sales_desc')

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = rows.filter(
      (r) =>
        !q ||
        r.shgName.toLowerCase().includes(q) ||
        r.district.toLowerCase().includes(q)
    )
    return [...base].sort((a, b) => {
      if (sortBy === 'sales_desc') return (b.marketplaceSales ?? -1) - (a.marketplaceSales ?? -1)
      if (sortBy === 'sales_asc') return (a.marketplaceSales ?? -1) - (b.marketplaceSales ?? -1)
      if (sortBy === 'orders_desc') return (b.ordersCount ?? -1) - (a.ordersCount ?? -1)
      if (sortBy === 'paid_desc') {
        return (b.actualPaidSettlements ?? -1) - (a.actualPaidSettlements ?? -1)
      }
      return a.shgName.localeCompare(b.shgName)
    })
  }, [rows, query, sortBy])

  return (
    <section
      data-adm-top-shgs
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="px-4 py-3.5 border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adm_top_shgs_title')}</span>
            {isIllustrativeDemo ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adm_top_shgs_sub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-adm-shg-search
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('adm_shg_search_ph')}
              aria-label={t('adm_shg_search_ph')}
              className="rounded-lg border border-outline-variant bg-surface pl-8 pr-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            <ArrowUpDown className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <select
              data-adm-shg-sort
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={t('adm_shg_sort_aria')}
              className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="sales_desc">{t('adm_sort_sales_desc')}</option>
              <option value="sales_asc">{t('adm_sort_sales_asc')}</option>
              <option value="orders_desc">{t('adm_sort_orders_desc')}</option>
              <option value="paid_desc">{t('adm_sort_paid_desc')}</option>
              <option value="name_asc">{t('adm_sort_name_asc')}</option>
            </select>
          </label>
        </div>
      </div>

      {rows.length === 0 ? (
        <div
          data-adm-top-shgs-empty
          className="p-gutter-xl text-center space-y-2 bg-surface-container-low/35"
        >
          <p className="font-title font-semibold text-base text-on-surface">
            {t('adm_top_shgs_empty_title')}
          </p>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-xl mx-auto">
            {t('adm_top_shgs_empty_desc')}
          </p>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="p-gutter-lg text-center text-xs text-on-surface-variant">
          {t('adm_shg_no_match')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[11px] uppercase tracking-wide text-on-surface-variant">
                <th className="py-2.5 pl-4 pr-2 font-semibold">{t('adm_col_shg_name')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('adm_col_district')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('adm_col_products')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('adm_col_orders')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('adm_col_mkt_sales')}</th>
                <th className="py-2.5 px-2 font-semibold">{t('adm_col_paid_settle')}</th>
                <th className="py-2.5 pl-2 pr-4 font-semibold text-right">{t('adm_col_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredRows.map((row) => (
                <tr key={row.id} data-adm-shg-row={row.id} className="hover:bg-surface-container-low/40">
                  <td className="py-2.5 pl-4 pr-2 font-medium text-on-surface">{row.shgName}</td>
                  <td className="py-2.5 px-2 text-on-surface-variant">{row.district}</td>
                  <td className="py-2.5 px-2 tabular-nums text-on-surface">
                    {row.totalProducts ?? t('sa_unavailable')}
                  </td>
                  <td className="py-2.5 px-2 tabular-nums text-on-surface">
                    {row.ordersCount ?? t('sa_unavailable')}
                  </td>
                  <td className="py-2.5 px-2 tabular-nums font-semibold text-primary">
                    {row.marketplaceSales !== null
                      ? formatInr(row.marketplaceSales)
                      : t('sa_unavailable')}
                  </td>
                  <td className="py-2.5 px-2 tabular-nums font-medium text-on-surface">
                    {row.actualPaidSettlements !== null ? (
                      formatInr(row.actualPaidSettlements)
                    ) : (
                      <span className="text-tertiary font-semibold">{t('sa_unavailable')}</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        STATUS_STYLE[row.applicationStatus] || STATUS_STYLE.pending
                      }`}
                    >
                      {t(`adm_app_${row.applicationStatus}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
