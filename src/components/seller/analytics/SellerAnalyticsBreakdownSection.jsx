import { CheckCircle2, Info, PieChart, ReceiptText } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatInr } from '../../../utils/sellerEarningsHelpers'

/**
 * Side-by-side Section 4 (7-Category Expense Breakdown Preview) and Section 5
 * (Sales Performance vs Confirmed Paid Transactions distinction).
 */
export function SellerAnalyticsBreakdownSection({ expenseBreakdown, salesPerformance }) {
  const { t } = useLanguage()

  const orderMetrics = [
    { id: 'completed', label: t('sa_sp_completed'), value: salesPerformance.completedOrders, tone: 'bg-primary-container/50 border-primary/30 text-primary' },
    { id: 'processing', label: t('sa_sp_processing'), value: salesPerformance.processingOrders, tone: 'bg-tertiary-container/45 border-mustard/60 text-on-tertiary-container' },
    { id: 'shipped', label: t('sa_sp_shipped'), value: salesPerformance.shippedOrders, tone: 'bg-surface-container border-primary/25 text-primary' },
    { id: 'cancelled', label: t('sa_sp_cancelled'), value: salesPerformance.cancelledOrders, tone: 'bg-surface-container-highest border-outline-variant text-error' },
    { id: 'units', label: t('sa_kpi_units'), value: salesPerformance.unitsSold, tone: 'bg-surface-container-low border-outline-variant text-on-surface' },
    {
      id: 'aov',
      label: t('sa_kpi_aov'),
      value: salesPerformance.aov !== null ? formatInr(salesPerformance.aov) : t('sa_unavailable'),
      tone: 'bg-surface-container-low border-outline-variant text-on-surface',
    },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
      {/* SECTION 4 — EXPENSE BREAKDOWN PREVIEW */}
      <section
        data-sa-expense-breakdown
        className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col justify-between gap-4 shadow-sm"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
            <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
              <PieChart className="w-4 h-4 text-secondary" aria-hidden="true" />
              <span>{t('sa_exp_section_title')}</span>
            </h2>
            {expenseBreakdown.hasExpenses ? (
              <span className="text-xs font-semibold text-secondary tabular-nums">
                {formatInr(expenseBreakdown.totalExpenses)}
              </span>
            ) : null}
          </div>

          {!expenseBreakdown.hasExpenses ? (
            <div
              data-sa-expense-empty
              className="rounded-xl border border-dashed border-outline bg-surface-container-low p-gutter-md space-y-2.5"
            >
              <p className="font-title font-semibold text-sm text-on-surface">
                {t('sa_exp_empty_title')}
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t('sa_exp_empty_desc')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {expenseBreakdown.categories.map((cat) => (
                  <span
                    key={cat.id}
                    className="px-2 py-0.5 rounded-full bg-surface border border-outline-variant text-[11px] text-on-surface-variant"
                  >
                    {t(cat.labelKey)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {expenseBreakdown.categories.map((cat) => (
                <div key={cat.id} data-sa-exp-cat={cat.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-on-surface">{t(cat.labelKey)}</span>
                    <span className="tabular-nums text-on-surface-variant">
                      {formatInr(cat.amount)} ({cat.sharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full rounded-full bg-terracotta"
                      style={{ width: `${Math.min(100, cat.sharePercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[11px] text-on-surface-variant flex items-start gap-1.5 pt-2 border-t border-outline-variant">
          <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('sa_exp_honest_note')}</span>
        </p>
      </section>

      {/* SECTION 5 — SALES PERFORMANCE */}
      <section
        data-sa-sales-performance
        className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-gutter-lg flex flex-col justify-between gap-4 shadow-sm"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
            <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{t('sa_sp_section_title')}</span>
            </h2>
            <span className="text-xs text-on-surface-variant">{t('sa_sp_orders_label')}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
            {orderMetrics.map((m) => (
              <div
                key={m.id}
                data-sa-sp={m.id}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-1 ${m.tone}`}
              >
                <span className="text-[11px] font-semibold text-on-surface-variant leading-tight">
                  {m.label}
                </span>
                <span className="font-headline font-bold text-2xl tabular-nums">{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Strict Order vs Paid Transaction Distinction Box */}
        <div
          data-sa-paid-distinction
          className="rounded-xl border border-primary/25 bg-surface-container p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-0.5">
            <p className="font-title font-semibold text-on-surface flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{t('sa_sp_paid_distinction_title')}</span>
            </p>
            <p className="text-on-surface-variant">{t('sa_sp_paid_distinction_desc')}</p>
          </div>
          <div className="text-right tabular-nums shrink-0">
            <p className="font-headline font-bold text-lg text-primary">
              {formatInr(salesPerformance.collectedPayments)}
            </p>
            <p className="text-[11px] text-on-surface-variant">
              {salesPerformance.paidRecordsCount} {t('sa_sp_paid_tx_count')}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
