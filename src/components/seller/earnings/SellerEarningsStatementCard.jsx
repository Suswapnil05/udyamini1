import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, Info } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { buildPrototypeEarningsCsv } from '../../../utils/sellerEarningsHelpers'

/**
 * Downloadable prototype earnings statement generator scoped to the active SHG
 * and user-selected date range. Generates CSV without customer personal details.
 */
export function SellerEarningsStatementCard({ rows, activeApp, commissionConfig, onExported }) {
  const { t } = useLanguage()
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const preview = useMemo(
    () =>
      buildPrototypeEarningsCsv({
        rows,
        activeApp,
        dateFrom,
        dateTo,
        commissionConfig,
      }),
    [rows, activeApp, dateFrom, dateTo, commissionConfig]
  )

  const handleDownloadCsv = () => {
    const blob = new Blob([preview.csvText], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', preview.filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    if (onExported) {
      onExported({ filename: preview.filename, rowCount: preview.rowCount })
    }
  }

  return (
    <section
      data-se-statement-card
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-3">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline font-semibold text-xl text-on-surface">
              {t('se_stmt_title')}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">{t('se_stmt_subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={!activeApp}
          data-se-download-csv
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 disabled:opacity-45 font-label text-label-md cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{t('se_stmt_download_btn')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-3 flex flex-col gap-1">
          <label htmlFor="se-stmt-from" className="text-xs font-semibold text-on-surface-variant">
            {t('so_date_from')}
          </label>
          <input
            id="se-stmt-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="md:col-span-3 flex flex-col gap-1">
          <label htmlFor="se-stmt-to" className="text-xs font-semibold text-on-surface-variant">
            {t('so_date_to')}
          </label>
          <input
            id="se-stmt-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="min-h-[40px] px-2.5 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="md:col-span-6 text-xs text-on-surface-variant space-y-1">
          <p className="font-medium text-on-surface tabular-nums">
            {t('se_stmt_matching_lbl')}: <strong>{preview.rowCount}</strong>{' '}
            {t('se_chart_delivered_orders_lbl')}
          </p>
          <p>{t('se_stmt_privacy_note')}</p>
        </div>
      </div>

      <div className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-2.5 flex items-start gap-2 text-xs text-on-tertiary-container">
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('se_stmt_disclaimer')}</span>
      </div>
    </section>
  )
}
