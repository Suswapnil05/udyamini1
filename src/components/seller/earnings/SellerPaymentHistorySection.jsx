import { CreditCard } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr, getPaymentStatusMeta } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate, getPaymentMethodLabel } from '../../../utils/sellerOrderHelpers'

/**
 * Payment & Transaction History ledger showing strictly recorded payment/payout events
 * for the active SHG. Never fabricates transaction IDs or UTR/bank references.
 */
export function SellerPaymentHistorySection({ payments }) {
  const { language, t } = useLanguage()
  const list = Array.isArray(payments) ? payments : []

  return (
    <section
      id="payment-history"
      data-se-payment-history
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
    >
      <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline font-semibold text-xl text-on-surface">
            {t('se_ph_title')}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('se_ph_subtitle')}</p>
        </div>
        <span className="text-xs font-medium text-on-surface-variant tabular-nums">
          {list.length} {t('se_ph_records_lbl')}
        </span>
      </div>

      {list.length === 0 ? (
        <div
          data-se-ph-empty
          className="p-gutter-xl text-center flex flex-col items-center gap-2.5"
        >
          <span className="w-12 h-12 rounded-2xl bg-surface-container text-primary inline-flex items-center justify-center">
            <CreditCard className="w-6 h-6" aria-hidden="true" />
          </span>
          <p className="font-title font-semibold text-lg text-on-surface">
            {t('se_ph_empty_title')}
          </p>
          <p className="text-sm text-on-surface-variant max-w-xl leading-relaxed">
            {t('se_ph_empty_desc')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs uppercase tracking-wide text-on-surface-variant">
                <th className="py-3 pl-3 pr-1.5 font-semibold">{t('se_ph_th_txn_id')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('so_th_order_id')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_ph_th_date')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_ph_th_amount')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_ph_th_method')}</th>
                <th className="py-3 px-1.5 font-semibold">{t('se_ph_th_ref')}</th>
                <th className="py-3 pl-1.5 pr-3 font-semibold text-right">{t('se_th_pay_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {list.map((tx, idx) => {
                const statusMeta = getPaymentStatusMeta(tx.status, t)
                return (
                  <tr
                    key={`${tx.transactionId || tx.orderId || 'tx'}-${idx}`}
                    data-se-tx-row={tx.transactionId || tx.orderId}
                    className="hover:bg-surface-container-low/40 align-middle"
                  >
                    <td className="py-3 pl-3 pr-1.5 font-mono text-xs text-primary whitespace-nowrap">
                      {tx.transactionId || '—'}
                    </td>
                    <td className="py-3 px-1.5 font-label text-xs text-on-surface tabular-nums whitespace-nowrap">
                      {tx.orderId ? `#${tx.orderId}` : '—'}
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatOrderDate(tx.paymentDate, language)}
                    </td>
                    <td className="py-3 px-1.5 font-semibold text-on-surface tabular-nums whitespace-nowrap">
                      {formatInr(tx.amount)}
                    </td>
                    <td className="py-3 px-1.5 text-xs text-on-surface-variant whitespace-nowrap">
                      {getPaymentMethodLabel(tx.paymentMethod, t)}
                    </td>
                    <td className="py-3 px-1.5 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      {tx.referenceNumber || '—'}
                    </td>
                    <td className="py-3 pl-1.5 pr-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
