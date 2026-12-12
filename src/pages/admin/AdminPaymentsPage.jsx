import {
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  IndianRupee,
  Lock,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminFinanceSourceBar } from '../../components/admin/finance/AdminFinanceSourceBar'
import { AdminPaymentStatusBadge } from '../../components/admin/orders/OrderStatusBadges'
import { PAYMENT_STATUS } from '../../data/sellerEarningsData'
import { useAdminDemoFinance } from '../../hooks/useAdminDemoFinance'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchAdminPaymentsAndRefunds } from '../../services/adminPaymentsService'
import { FINANCE_DATA_SOURCE, REFUND_STATUS } from '../../services/adminRevenueService'
import { formatInr } from '../../utils/sellerEarningsHelpers'
import { formatOrderDate, getPaymentMethodLabel } from '../../utils/sellerOrderHelpers'

const REFUND_BADGE_MAP = {
  [REFUND_STATUS.COMPLETED]: 'bg-primary-container text-on-primary-container border border-primary/35',
  [REFUND_STATUS.PROCESSING]: 'bg-surface-container text-primary border border-primary/30',
  [REFUND_STATUS.REQUESTED]: 'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [REFUND_STATUS.FAILED]: 'bg-secondary-container text-error border border-error/40',
}

/**
 * Super Admin — Payment Transactions & Refund Monitoring (/admin/payments).
 * Never reveals card numbers, CVV, UPI PINs, or treats delivery status as payment status.
 */
export function AdminPaymentsPage() {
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
  const [statusFilter, setStatusFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all')
  const [refundStatusFilter, setRefundStatusFilter] = useState('all')
  const [selectedPayId, setSelectedPayId] = useState(null)
  const [refundNoteInputs, setRefundNoteInputs] = useState({})
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    setSelectedPayId(null)
    const next = new URLSearchParams(searchParams)
    if (nextSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminPaymentsAndRefunds({
        dataSource,
        demoRefundNotes: demoCtx?.demoRefundNotes,
        referenceMs: renderedAtMs,
      }),
    [dataSource, demoCtx?.demoRefundNotes, renderedAtMs]
  )

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bundle.payments.filter((p) => {
      if (statusFilter !== 'all' && p.paymentStatus !== statusFilter) return false
      if (
        methodFilter !== 'all' &&
        String(p.paymentMethod || '').toLowerCase() !== methodFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        String(p.transactionRef || '').toLowerCase().includes(q) ||
        String(p.orderId || '').toLowerCase().includes(q) ||
        String(p.shgSummary || '').toLowerCase().includes(q) ||
        String(p.customerRef || '').toLowerCase().includes(q)
      )
    })
  }, [bundle.payments, search, statusFilter, methodFilter])

  const filteredRefunds = useMemo(
    () =>
      bundle.refunds.filter((r) => {
        if (refundStatusFilter !== 'all' && r.status !== refundStatusFilter) return false
        return true
      }),
    [bundle.refunds, refundStatusFilter]
  )

  const selectedPayment =
    bundle.payments.find((p) => p.paymentId === selectedPayId) || null
  const unavail = t('sa_unavailable')
  const s = bundle.summary

  const kpiCards = [
    { id: 'total', label: t('admfin_pay_kpi_total'), val: s.totalRecords, isCurr: false, icon: CreditCard },
    { id: 'success', label: t('admfin_pay_kpi_ok'), val: s.successfulCount, isCurr: false, icon: CheckCircle2 },
    { id: 'pending', label: t('admfin_pay_kpi_pend'), val: s.pendingCount, isCurr: false, icon: Clock },
    { id: 'failed', label: t('admfin_pay_kpi_fail'), val: s.failedCount, isCurr: false, icon: XCircle },
    { id: 'collected', label: t('admfin_kpi_collections'), val: s.totalCollected, isCurr: true, icon: IndianRupee },
    { id: 'refunds', label: t('admfin_kpi_refunds'), val: s.totalRefundAmount, isCurr: true, icon: RotateCcw },
  ]

  return (
    <div className="space-y-gutter-lg" data-admfin-payments-page>
      <AdminFinanceSourceBar
        title={t('adm_nav_payments')}
        subtitle={t('admfin_pay_sub')}
        dataSource={dataSource}
        onSourceChange={handleSourceChange}
      />

      {/* 6 Payment KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm">
        {kpiCards.map((c) => {
          const Icon = c.icon
          return (
            <article
              key={c.id}
              data-admfin-pay-kpi={c.id}
              className="rounded-2xl border border-outline-variant bg-surface p-gutter-md flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </div>
              <p
                data-admfin-pay-kpi-val={c.id}
                className={`font-headline font-bold tabular-nums ${
                  c.val === null ? 'text-lg text-tertiary' : 'text-2xl text-on-surface'
                }`}
              >
                {c.val === null ? unavail : c.isCurr ? formatInr(c.val) : String(c.val)}
              </p>
            </article>
          )
        })}
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-2.5 shadow-sm">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            data-admfin-pay-search
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admfin_pay_search_ph')}
            className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          data-admfin-pay-filter-status
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_pay_st')}</option>
          {Object.values(PAYMENT_STATUS).map((st) => (
            <option key={st} value={st}>{t(`admo_pay_${st}`)}</option>
          ))}
        </select>
        <select
          data-admfin-pay-filter-method
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_methods')}</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="cod">COD</option>
        </select>
      </section>

      {bundle.status === 'unavailable' ? (
        <section
          data-admfin-pay-unavail
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admfin_pay_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admfin_pay_unavail_desc')}
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <section className="lg:col-span-8 bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
              {filteredPayments.length === 0 ? (
                <p className="p-gutter-lg text-xs text-on-surface-variant">{t('admfin_pay_empty')}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table data-admfin-pay-table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low/70 text-[10px] uppercase text-on-surface-variant">
                        <th className="py-3 pl-3 pr-2 font-semibold">{t('admo_fld_tx_ref')}</th>
                        <th className="py-3 px-2 font-semibold">{t('admfin_col_order_id')}</th>
                        <th className="py-3 px-2 font-semibold">{t('admo_fld_pay_method')}</th>
                        <th className="py-3 px-2 font-semibold text-right">{t('admo_col_amount')}</th>
                        <th className="py-3 px-2 font-semibold">{t('admo_col_payment')}</th>
                        <th className="py-3 px-2 font-semibold">{t('admfin_col_ref_st')}</th>
                        <th className="py-3 pl-2 pr-3 text-right font-semibold">{t('adma_col_action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {filteredPayments.map((p) => (
                        <tr key={p.paymentId} data-admfin-pay-row={p.paymentId}>
                          <td className="py-2.5 pl-3 pr-2 font-mono text-[11px] font-semibold">
                            {p.transactionRef || unavail}
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            <Link
                              to={`/admin/orders/${encodeURIComponent(p.orderId)}?source=${encodeURIComponent(dataSource)}`}
                              className="text-primary font-semibold hover:underline"
                            >
                              {p.orderId}
                            </Link>
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {p.paymentMethod ? getPaymentMethodLabel(p.paymentMethod, t) : unavail}
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold tabular-nums">
                            {formatInr(p.amount)}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {p.paymentStatus ? (
                              <AdminPaymentStatusBadge status={p.paymentStatus} />
                            ) : (
                              unavail
                            )}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {p.refundStatus ? (
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${REFUND_BADGE_MAP[p.refundStatus] || ''}`}>
                                {t(`admfin_ref_st_${p.refundStatus}`)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2.5 pl-2 pr-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              data-admfin-pay-inspect={p.paymentId}
                              onClick={() => setSelectedPayId(p.paymentId)}
                              className="px-2.5 py-1 rounded-lg border border-primary/40 bg-surface-container text-primary text-[11px] font-semibold hover:bg-primary hover:text-on-primary cursor-pointer"
                            >
                              {t('adma_view_btn')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Transaction Details */}
            <aside
              data-admfin-pay-detail
              className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
            >
              {!selectedPayment ? (
                <p className="text-xs text-on-surface-variant">{t('admfin_pay_select_hint')}</p>
              ) : (
                <>
                  <h2 className="font-headline font-semibold text-lg text-on-surface border-b border-outline-variant pb-2">
                    {selectedPayment.transactionRef || unavail}
                  </h2>
                  <dl className="space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">{t('admfin_col_order_id')}</dt>
                      <dd className="font-mono font-semibold text-primary">{selectedPayment.orderId}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">{t('admo_col_customer')}</dt>
                      <dd>{selectedPayment.customerRef}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">{t('admo_col_amount')}</dt>
                      <dd className="font-bold">{formatInr(selectedPayment.amount)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-on-surface-variant">{t('admo_fld_paid_at')}</dt>
                      <dd>
                        {selectedPayment.paymentTimestamp
                          ? formatOrderDate(selectedPayment.paymentTimestamp, language, true)
                          : unavail}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant">
                    {t('admfin_pay_pci_guard')}
                  </p>
                </>
              )}
            </aside>
          </div>

          {/* Section 7: Refund Monitoring */}
          <section
            data-admfin-refunds-sec
            className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="p-gutter-lg border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('admfin_ref_sec_title')}</span>
                </h2>
                <p className="text-xs text-on-surface-variant">{t('admfin_ref_sec_sub')}</p>
              </div>

              <select
                data-admfin-ref-filter-status
                value={refundStatusFilter}
                onChange={(e) => setRefundStatusFilter(e.target.value)}
                className="rounded-lg border border-outline bg-surface px-3 py-1.5 text-xs"
              >
                <option value="all">{t('admfin_ref_all_st')}</option>
                {Object.values(REFUND_STATUS).map((rs) => (
                  <option key={rs} value={rs}>{t(`admfin_ref_st_${rs}`)}</option>
                ))}
              </select>
            </div>

            {filteredRefunds.length === 0 ? (
              <p className="p-gutter-lg text-xs text-on-surface-variant">{t('admfin_ref_empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table data-admfin-ref-table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-container-low/60 text-[10px] uppercase text-on-surface-variant">
                      <th className="py-2.5 pl-4 pr-2 font-semibold">{t('admfin_col_ref_id')}</th>
                      <th className="py-2.5 px-2 font-semibold">{t('admfin_col_order_id')}</th>
                      <th className="py-2.5 px-2 font-semibold">{t('admfin_col_orig_pay')}</th>
                      <th className="py-2.5 px-2 font-semibold text-right">{t('admo_col_amount')}</th>
                      <th className="py-2.5 px-2 font-semibold">{t('admfin_col_reason')}</th>
                      <th className="py-2.5 px-2 font-semibold">{t('admc_col_status')}</th>
                      <th className="py-2.5 px-2 font-semibold">{t('admfin_col_req_date')}</th>
                      <th className="py-2.5 pl-2 pr-4 font-semibold">{t('admfin_col_inv_note')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filteredRefunds.map((r) => (
                      <tr key={r.refundId} data-admfin-ref-row={r.refundId}>
                        <td className="py-2.5 pl-4 pr-2 font-mono font-semibold">{r.refundId}</td>
                        <td className="py-2.5 px-2 font-mono text-primary font-semibold">{r.orderId}</td>
                        <td className="py-2.5 px-2 font-mono text-[11px]">{r.originalPaymentRef}</td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums">{formatInr(r.amount)}</td>
                        <td className="py-2.5 px-2 max-w-[200px]">{r.reason}</td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${REFUND_BADGE_MAP[r.status] || ''}`}>
                            {t(`admfin_ref_st_${r.status}`)}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          {formatOrderDate(r.requestedAt, language)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 min-w-[210px]">
                          {bundle.canMutate ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                data-admfin-ref-note-input={r.refundId}
                                value={refundNoteInputs[r.refundId] ?? (r.adminInvestigationNote || '')}
                                onChange={(e) =>
                                  setRefundNoteInputs((prev) => ({
                                    ...prev,
                                    [r.refundId]: e.target.value,
                                  }))
                                }
                                placeholder={t('adma_notes_ph')}
                                className="flex-1 rounded border border-outline bg-surface px-2 py-1 text-[11px]"
                              />
                              <button
                                type="button"
                                data-admfin-ref-note-btn={r.refundId}
                                onClick={() => {
                                  const txt = String(refundNoteInputs[r.refundId] || '').trim()
                                  if (txt.length >= 3) demoCtx?.recordDemoRefundNote(r.refundId, txt)
                                }}
                                className="px-2 py-1 rounded bg-primary text-on-primary text-[10px] font-semibold cursor-pointer"
                              >
                                {t('admfin_save_note_short')}
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              <span>{t('admfin_locked_short')}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
