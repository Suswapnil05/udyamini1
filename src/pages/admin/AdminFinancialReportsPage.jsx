import { Database, Download, FileSpreadsheet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminFinanceSourceBar } from '../../components/admin/finance/AdminFinanceSourceBar'
import { PAYMENT_STATUS } from '../../data/sellerEarningsData'
import { useLanguage } from '../../hooks/useLanguage'
import {
  buildAdminFinancialReport,
  buildFinancialReportCsv,
  REPORT_TYPES,
} from '../../services/adminFinancialReportsService'
import { getProductCategoryLabel } from '../../services/adminProductsService'
import {
  FINANCE_DATA_SOURCE,
  FINANCE_DATE_PRESETS,
} from '../../services/adminRevenueService'
import { SETTLEMENT_STATUS } from '../../services/adminSettlementsService'

/**
 * Super Admin — Financial Reports & UTF-8 BOM CSV Exports (/admin/financial-reports).
 * Supports 8 financial report types, excludes customer PII, and never exports Unavailable values as 0.
 */
export function AdminFinancialReportsPage() {
  const { language, t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : FINANCE_DATA_SOURCE.LIVE_BACKEND
  )

  const [reportType, setReportType] = useState('marketplace_sales')
  const [preset, setPreset] = useState('all_time')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [shgFilter, setShgFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all')
  const [settlementStatusFilter, setSettlementStatusFilter] = useState('all')
  const [exportMsg, setExportMsg] = useState('')
  const [renderedAtMs] = useState(() => Date.now())

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    setExportMsg('')
    const next = new URLSearchParams(searchParams)
    if (nextSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const report = useMemo(
    () =>
      buildAdminFinancialReport({
        dataSource,
        reportType,
        preset,
        customFrom,
        customTo,
        shgFilter,
        districtFilter,
        categoryFilter,
        paymentStatusFilter,
        settlementStatusFilter,
        language,
        referenceMs: renderedAtMs,
      }),
    [
      dataSource,
      reportType,
      preset,
      customFrom,
      customTo,
      shgFilter,
      districtFilter,
      categoryFilter,
      paymentStatusFilter,
      settlementStatusFilter,
      language,
      renderedAtMs,
    ]
  )

  const activeReportMeta = REPORT_TYPES.find((r) => r.id === reportType) || REPORT_TYPES[0]
  const canExport = report.status === 'ok' && report.rows.length > 0

  const handleExport = () => {
    if (!canExport) return
    const reportTitle = t(activeReportMeta.labelKey)
    const rangeLabel =
      preset === 'custom' && (customFrom || customTo)
        ? `${customFrom || '...'} to ${customTo || '...'}`
        : t(FINANCE_DATE_PRESETS.find((p) => p.id === preset)?.key || 'sa_range_all')

    const csv = buildFinancialReportCsv({
      reportTitle,
      dataSource,
      dateRangeLabel: rangeLabel,
      headers: report.headers,
      rows: report.rows,
    })

    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `udyamini-${reportType}-${dataSource}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      // Headless download fallback
    }
    setExportMsg(
      t('admfin_rep_exported')
        .replace('{title}', reportTitle)
        .replace('{count}', String(report.rows.length))
    )
  }

  return (
    <div className="space-y-gutter-lg" data-admfin-reports-page>
      <AdminFinanceSourceBar
        title={t('adm_nav_fin_reports')}
        subtitle={t('admfin_rep_sub')}
        dataSource={dataSource}
        onSourceChange={handleSourceChange}
        rightExtra={
          <button
            type="button"
            data-admfin-rep-export-btn
            disabled={!canExport}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('admo_export_btn')}</span>
          </button>
        }
      />

      {exportMsg ? (
        <div
          data-admfin-rep-export-status
          role="status"
          className="rounded-xl border border-primary/30 bg-primary-container/50 px-4 py-2 text-xs text-primary font-medium"
        >
          {exportMsg}
        </div>
      ) : null}

      {/* 8 Report Selector Tabs */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            data-admfin-rep-type={rt.id}
            onClick={() => {
              setReportType(rt.id)
              setExportMsg('')
            }}
            className={`px-3 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
              reportType === rt.id
                ? 'bg-primary text-on-primary border-primary shadow-sm'
                : 'bg-surface border-outline-variant text-on-surface hover:border-primary'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t(rt.labelKey)}</span>
          </button>
        ))}
      </section>

      {/* Filters Toolbar */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 shadow-sm">
        <select
          data-admfin-rep-date
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          {FINANCE_DATE_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{t(p.key)}</option>
          ))}
        </select>

        <select
          data-admfin-rep-shg
          value={shgFilter}
          onChange={(e) => setShgFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_shgs')}</option>
          {report.shgOptions.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        <select
          data-admfin-rep-dist
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('adms_all_30_dists')}</option>
          {report.districtOptions.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          data-admfin-rep-cat
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('filter_all_categories')}</option>
          {report.categoryOptions.map((c) => (
            <option key={c} value={c}>{getProductCategoryLabel(c, language)}</option>
          ))}
        </select>

        <select
          data-admfin-rep-pay
          value={paymentStatusFilter}
          onChange={(e) => setPaymentStatusFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admo_all_pay_st')}</option>
          {Object.values(PAYMENT_STATUS).map((ps) => (
            <option key={ps} value={ps}>{t(`admo_pay_${ps}`)}</option>
          ))}
        </select>

        <select
          data-admfin-rep-stl
          value={settlementStatusFilter}
          onChange={(e) => setSettlementStatusFilter(e.target.value)}
          className="rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs"
        >
          <option value="all">{t('admfin_rep_all_stl')}</option>
          {Object.values(SETTLEMENT_STATUS).map((ss) => (
            <option key={ss} value={ss}>{t(`admfin_stl_st_${ss}`)}</option>
          ))}
        </select>

        {preset === 'custom' ? (
          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-2 text-xs pt-1">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-xs"
            />
            <span>—</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-outline bg-surface px-2.5 py-1 text-xs"
            />
          </div>
        ) : null}
      </section>

      {report.status === 'unavailable' ? (
        <section
          data-admfin-rep-unavail
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center space-y-3 shadow-sm"
        >
          <Database className="w-7 h-7 text-primary mx-auto" aria-hidden="true" />
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('admfin_rep_unavail_title')}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
            {t('admfin_rep_unavail_desc')}
          </p>
        </section>
      ) : (
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low/60 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-on-surface">{t(activeReportMeta.labelKey)}</span>
            <span className="text-on-surface-variant tabular-nums">
              {t('admfin_rep_row_count').replace('{count}', String(report.rows.length))}
            </span>
          </div>

          {report.rows.length === 0 ? (
            <p className="p-gutter-lg text-xs text-on-surface-variant">{t('admfin_rep_empty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table data-admfin-rep-table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low/40 text-[10px] uppercase text-on-surface-variant">
                    {report.headers.map((h) => (
                      <th key={h} className="py-2.5 px-3 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {report.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-2.5 px-3 whitespace-nowrap">
                          {String(cell ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
