import {
  ArrowRight,
  ClipboardCheck,
  Database,
  Flag,
  Lock,
  Search,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminFinanceSourceBar } from '../../components/admin/finance/AdminFinanceSourceBar'
import { useAdminDemoFinance } from '../../hooks/useAdminDemoFinance'
import { useLanguage } from '../../hooks/useLanguage'
import { FINANCE_DATA_SOURCE } from '../../services/adminRevenueService'
import {
  fetchAdminSettlementsDirectory,
  SETTLEMENT_STATUS,
} from '../../services/adminSettlementsService'
import { ODISHA_30_DISTRICTS } from '../../services/adminShgsService'
import { formatInr } from '../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../utils/sellerOrderHelpers'

const STL_BADGE_MAP = {
  [SETTLEMENT_STATUS.PAID]: 'bg-primary-container text-on-primary-container border border-primary/35',
  [SETTLEMENT_STATUS.PROCESSING]: 'bg-surface-container text-primary border border-primary/30',
  [SETTLEMENT_STATUS.PENDING]: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [SETTLEMENT_STATUS.FAILED]: 'bg-secondary-container text-error border border-error/40',
  [SETTLEMENT_STATUS.REVERSED]: 'bg-secondary-container text-secondary border border-secondary/45',
}

/**
 * Super Admin — Centralized SHG Earnings & Settlements Monitoring (/admin/settlements).
 * Never fabricates UTRs, exposes bank secrets, or processes real payouts from frontend.
 */
export function AdminSettlementsPage() {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const demoCtx = useAdminDemoFinance()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : FINANCE_DATA_SOURCE.LIVE_BACKEND
  )

  const [search, setSearch] = useState('')
  const [shgFilter, setShgFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [amountFilter, setAmountFilter] = useState('all')
  const [selectedRef, setSelectedRef] = useState(null)
  const [reviewNote, setReviewNote] = useState('')
  const [reviewNotice, setReviewNotice] = useState('')
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    setSelectedRef(null)
    const next = new URLSearchParams(searchParams)
    if (nextSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminSettlementsDirectory({
        dataSource,
        demoNotes: demoCtx?.demoSettlementNotes,
        referenceMs: renderedAtMs,
      }),
    [dataSource, demoCtx?.demoSettlementNotes, renderedAtMs]
  )

  const shgOptions = useMemo(() => {
    const names = new Set(bundle.settlements.map((s) => s.shgName).filter(Boolean))
    return Array.from(names).sort()
  }, [bundle.settlements])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bundle.settlements.filter((s) => {
      if (shgFilter !== 'all' && s.shgName !== shgFilter) return false
      if (districtFilter !== 'all' && s.district !== districtFilter) return false
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (
        methodFilter !== 'all' &&
        String(s.paymentMethod || '').toLowerCase() !== methodFilter
      ) {
        return false
      }
      const amt = s.netSettlementAmount || 0
      if (amountFilter === 'under_1000' && amt >= 1000) return false
      if (amountFilter === 'above_1000' && amt < 1000) return false
      if (!q) return true
      return (
        s.settlementRef.toLowerCase().includes(q) ||
        s.shgName.toLowerCase().includes(q) ||
        String(s.applicationId || '').toLowerCase().includes(q) ||
        String(s.transactionRef || '').toLowerCase().includes(q)
      )
    })
  }, [bundle.settlements, search, shgFilter, districtFilter, statusFilter, methodFilter, amountFilter])

  const selectedSettlement =
    filteredRows.find((r) => r.settlementRef === selectedRef) ||
    bundle.settlements.find((r) => r.settlementRef === selectedRef) ||
    null

  const unavail = t('sa_unavailable')

  const handleReviewAction = (flagged) => {
    if (!bundle.canReviewDemo || !selectedSettlement) return
    if (reviewNote.trim().length < 3) return
    demoCtx?.recordDemoSettlementReview(selectedSettlement.settlementRef, {
      flagged,
      note: reviewNote.trim(),
    })
    setReviewNotice(t('admfin_stl_demo_reviewed'))
    setReviewNote('')
  }

  return (
    <div className="space-y-gutter-lg" data-admfin-settlements-page>
      <AdminFinanceSourceBar
        title={t('adm_nav_shg_earnings')}
        subtitle={t('admfin_stl_sub')}
        dataSource={dataSource}
        onSourceChange={handleSourceChange}
      />

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
        {[
          { id: 'count', label: t('admfin_stl_kpi_cnt'), val: bundle.summary.totalCount, isCurr: false },
          { id: 'paid', label: t('admfin_kpi_settled'), val: bundle.summary.paidAmount, isCurr: true },
          { id: 'pending', label: t('admfin_kpi_pend_settled'), val: bundle.summary.pendingAmount, isCurr: true },
          { id: 'failed', label: t('admfin_stl_kpi_failed'), val: bundle.summary.failedCount, isCurr: false },
        ].map((c) => (
          <article
            key={c.id}
            data-admfin-stl-kpi={c.id}
            className="rounded-2xl border border-outline-variant bg-surface p-gutter-md space-y-1.5"
          >
            <p className="text-[11px] font-semibold text-on-surface-variant">{c.label}</p>
            <p
              data-admfin-stl-kpi-val={c.id}
              className={`font-headline font-bold tabular-nums ${
                c.val === null ? 'text-lg text-tertiary' : 'text-2xl text-on-surface'
              }`}
            >
              {c.val === null ? unavail : c.isCurr ? formatInr(c.val) : String(c.val)}
            </p>
          </article>
        ))}
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 shadow-sm">
        <div className="relative lg:col-span-3 flex items-center">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            data-admfin-stl-search
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admfin_stl_search_ph')}
            className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          data-admfin-stl-filter-shg
          value={shgFilter}
          onChange={(e) => setShgFilter(e.target.value)}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_shgs')}</option>
          {shgOptions.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <select
          data-admfin-stl-filter-dist
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('adms_all_30_dists')}</option>
          {ODISHA_30_DISTRICTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          data-admfin-stl-filter-status
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admc_filter_all_st')}</option>
          {Object.values(SETTLEMENT_STATUS).map((st) => (
            <option key={st} value={st}>{t(`admfin_stl_st_${st}`)}</option>
          ))}
        </select>
        <select
          data-admfin-stl-filter-method
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="lg:col-span-1 rounded-lg border border-outline bg-surface px-2 py-2 text-xs"
        >
          <option value="all">{t('admo_all_methods')}</option>
          <option value="neft">NEFT</option>
          <option value="imps">IMPS</option>
        </select>
        <select
          data-admfin-stl-filter-amt
          value={amountFilter}
          onChange={(e) => setAmountFilter(e.target.value)}
          className="lg:col-span-2 rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_amounts')}</option>
          <option value="under_1000">&lt; ₹1,000</option>
          <option value="above_1000">≥ ₹1,000</option>
        </select>
      </section>

      {bundle.status === 'unavailable' ? (
        <section
          data-admfin-stl-unavail
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admfin_stl_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admfin_stl_unavail_desc')}
          </p>
        </section>
      ) : filteredRows.length === 0 ? (
        <section
          data-admfin-stl-empty
          className="bg-surface border border-dashed border-outline rounded-2xl p-gutter-xl text-center space-y-2"
        >
          <Wallet className="w-6 h-6 text-on-surface-variant mx-auto" aria-hidden="true" />
          <p className="font-title font-semibold text-base text-on-surface">{t('admfin_stl_empty')}</p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <section className="lg:col-span-8 bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table data-admfin-stl-table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low/70 text-[10px] uppercase text-on-surface-variant">
                    <th className="py-3 pl-3 pr-2 font-semibold">{t('admfin_col_stl_ref')}</th>
                    <th className="py-3 px-2 font-semibold">{t('admsf_col_shg_app')}</th>
                    <th className="py-3 px-2 font-semibold text-right">{t('admfin_col_elig')}</th>
                    <th className="py-3 px-2 font-semibold text-right">{t('admfin_col_comm')}</th>
                    <th className="py-3 px-2 font-semibold text-right">{t('admfin_col_net_stl')}</th>
                    <th className="py-3 px-2 font-semibold">{t('admc_col_status')}</th>
                    <th className="py-3 pl-2 pr-3 text-right font-semibold">{t('adma_col_action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredRows.map((s) => (
                    <tr
                      key={s.settlementRef}
                      data-admfin-stl-row={s.settlementRef}
                      className={selectedRef === s.settlementRef ? 'bg-primary-container/25' : ''}
                    >
                      <td className="py-2.5 pl-3 pr-2 max-w-[160px]">
                        <p className="font-mono font-semibold text-on-surface truncate">
                          {s.settlementRef}
                        </p>
                        <p className="text-[10px] font-mono text-on-surface-variant truncate">
                          TX: {s.transactionRef || unavail}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 max-w-[165px]">
                        <Link
                          to={`/admin/shgs/${encodeURIComponent(s.shgId)}?source=${encodeURIComponent(dataSource)}`}
                          className="font-semibold text-primary hover:underline block truncate"
                        >
                          {s.shgName}
                        </Link>
                        <span className="text-[10px] font-mono text-on-surface-variant">{s.applicationId}</span>
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{formatInr(s.eligibleEarnings)}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-secondary">
                        {s.commissionDeduction !== null ? formatInr(s.commissionDeduction) : t('admo_not_configured')}
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold text-primary tabular-nums">
                        {formatInr(s.netSettlementAmount)}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${STL_BADGE_MAP[s.status] || STL_BADGE_MAP.pending}`}>
                          {t(`admfin_stl_st_${s.status}`)}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 pr-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          data-admfin-stl-inspect={s.settlementRef}
                          onClick={() => {
                            setSelectedRef(s.settlementRef)
                            setReviewNotice('')
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/40 bg-surface-container text-primary text-[11px] font-semibold hover:bg-primary hover:text-on-primary cursor-pointer"
                        >
                          <span>{t('adma_view_btn')}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Settlement Detail & Safe Review Sidebar */}
          <aside
            data-admfin-stl-detail
            className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm lg:sticky lg:top-[84px]"
          >
            {!selectedSettlement ? (
              <p className="text-xs text-on-surface-variant">{t('admfin_stl_select_hint')}</p>
            ) : (
              <>
                <div className="pb-2 border-b border-outline-variant space-y-1">
                  <p className="font-mono text-xs font-bold text-primary">
                    {selectedSettlement.settlementRef}
                  </p>
                  <h2 className="font-headline font-semibold text-lg text-on-surface">
                    {selectedSettlement.shgName}
                  </h2>
                  <p className="text-[11px] text-on-surface-variant">
                    {selectedSettlement.district} • {selectedSettlement.applicationId}
                  </p>
                </div>

                <dl className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admfin_col_elig')}</dt>
                    <dd className="font-semibold">{formatInr(selectedSettlement.eligibleEarnings)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admfin_col_comm')}</dt>
                    <dd className="text-secondary">
                      {selectedSettlement.commissionDeduction !== null
                        ? formatInr(selectedSettlement.commissionDeduction)
                        : t('admo_not_configured')}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admfin_col_net_stl')}</dt>
                    <dd className="font-bold text-primary">{formatInr(selectedSettlement.netSettlementAmount)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admo_fld_pay_method')}</dt>
                    <dd>{selectedSettlement.paymentMethod || unavail}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-on-surface-variant">{t('admo_fld_tx_ref')}</dt>
                    <dd className="font-mono">{selectedSettlement.transactionRef || unavail}</dd>
                  </div>
                </dl>

                {/* Related Orders */}
                <div className="pt-2 border-t border-outline-variant space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-on-surface-variant">
                    {t('admfin_rel_orders')}
                  </p>
                  {selectedSettlement.relatedOrders.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">—</p>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {selectedSettlement.relatedOrders.map((ro) => (
                        <li key={ro.orderId} className="flex items-center justify-between">
                          <Link
                            to={`/admin/orders/${encodeURIComponent(ro.orderId)}?source=${encodeURIComponent(dataSource)}`}
                            className="font-mono font-semibold text-primary hover:underline"
                          >
                            {ro.orderId}
                          </Link>
                          <span className="tabular-nums">{formatInr(ro.shgSubtotal)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Settlement History */}
                {selectedSettlement.history.length > 0 ? (
                  <div className="pt-2 border-t border-outline-variant space-y-1.5">
                    <p className="text-[11px] font-bold uppercase text-on-surface-variant">
                      {t('admfin_stl_history')}
                    </p>
                    <ul className="space-y-1 text-[11px]">
                      {selectedSettlement.history.map((h) => (
                        <li key={h.id} className="rounded border border-outline-variant bg-surface-container-low px-2.5 py-1.5">
                          <span className="font-mono font-semibold uppercase text-primary">{h.status}</span>{' '}
                          • {h.timestamp ? formatOrderDate(h.timestamp, language, true) : ''}
                          <p className="text-on-surface mt-0.5">{h.noteText || (h.noteKey ? t(h.noteKey) : '')}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Locked / Demo Review Actions */}
                <div className="pt-2 border-t border-outline-variant space-y-2 text-xs">
                  {!bundle.canReviewDemo ? (
                    <p data-admfin-stl-locked className="text-[11px] text-on-tertiary-container bg-tertiary-container/50 border border-mustard/60 rounded-lg p-2.5 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t('admfin_stl_locked_note')}</span>
                    </p>
                  ) : null}

                  {reviewNotice ? (
                    <p className="text-xs font-medium text-primary bg-primary-container/50 rounded-lg px-2.5 py-1.5">
                      {reviewNotice}
                    </p>
                  ) : null}

                  <textarea
                    rows={2}
                    disabled={!bundle.canReviewDemo}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder={t('adma_notes_ph')}
                    className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs disabled:opacity-50"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!bundle.canReviewDemo}
                      onClick={() => handleReviewAction(false)}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-primary text-on-primary text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('admfin_stl_btn_review')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!bundle.canReviewDemo}
                      onClick={() => handleReviewAction(true)}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-error/40 bg-secondary-container/50 text-error text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('admfin_stl_btn_flag')}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
