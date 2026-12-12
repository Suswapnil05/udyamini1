import { useState } from 'react'
import { AlertTriangle, Calendar, CheckCircle2, Info, SlidersHorizontal } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

const CONFIDENCE_BADGE_MAP = {
  high: 'bg-primary-container text-on-primary-container',
  medium: 'bg-tertiary-container text-on-tertiary-container',
  low: 'bg-surface-container text-on-surface-variant border border-outline-variant',
  scenario_estimate: 'bg-secondary-container text-on-secondary-container',
}

/**
 * Displays festival metadata, forecast confidence/limitations disclosure,
 * product-level demand forecasts, and configurable festival-to-product priority links.
 */
export function DemandForecastOverviewPanel({
  festival,
  forecasts = [],
  onSaveFestivalLink,
}) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const [savingProductId, setSavingProductId] = useState('')

  const hasInsufficientHistory = forecasts.some((f) => f.dataAvailability === 'insufficient_history')
  const confidenceSummary = forecasts.some((f) => f.confidenceLevel === 'high')
    ? 'high'
    : forecasts.some((f) => f.confidenceLevel === 'medium')
      ? 'medium'
      : forecasts.some((f) => f.confidenceLevel === 'low')
        ? 'low'
        : 'scenario_estimate'

  const handleTogglePriority = async (fc) => {
    if (!onSaveFestivalLink || !festival) return
    setSavingProductId(fc.productId)
    const nextPriority = !fc.isFestivalPriority
    await onSaveFestivalLink({
      festivalId: festival.id,
      productId: fc.productId,
      isPriority: nextPriority,
      seasonalMultiplier: nextPriority ? 1.5 : 1.0,
    })
    setSavingProductId('')
  }

  return (
    <div className="space-y-gutter-lg">
      {festival ? (
        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
                <h2 className="font-headline font-semibold text-xl text-on-surface">
                  {isOr ? festival.nameOr : festival.nameEn} ({festival.year})
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    festival.isVerified
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-tertiary-container text-on-tertiary-container'
                  }`}
                >
                  {festival.isVerified
                    ? isOr
                      ? 'ଯାଞ୍ଚିତ ପର୍ବ ତାରିଖ'
                      : 'Verified Date'
                    : isOr
                      ? 'ତାରିଖ ଯାଞ୍ଚ ବାକି'
                      : 'Unverified Date'}
                </span>
              </div>
              <p className="text-sm text-on-surface-variant">
                {isOr ? festival.notesOr || festival.notesEn : festival.notesEn}
              </p>
            </div>

            <div className="text-xs text-on-surface-variant space-y-1 bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5">
              <div>
                <strong>{t('pdem_fest_date')}:</strong> {festival.festivalDate}
              </div>
              <div>
                <strong>{t('pdem_prep_window')}:</strong> {festival.prepWindowDays}{' '}
                {isOr ? 'ଦିନ' : 'days'}
              </div>
              <div>
                <strong>{t('pdem_demand_period')}:</strong> {festival.demandWindowDays}{' '}
                {isOr ? 'ଦିନ' : 'days'}
              </div>
              <div>
                <strong>{t('pdem_districts_label')}:</strong>{' '}
                {(festival.regionDistricts || []).join(', ')}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Transparency & Data Availability Notice */}
      <div
        className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-xs ${
          hasInsufficientHistory
            ? 'border-mustard bg-tertiary-container/50 text-on-tertiary-container'
            : 'border-outline-variant bg-surface-container-low text-on-surface-variant'
        }`}
      >
        {hasInsufficientHistory ? (
          <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-on-surface">
              {t('pdem_confidence_label')}:{' '}
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-[11px] ${
                  CONFIDENCE_BADGE_MAP[confidenceSummary] || CONFIDENCE_BADGE_MAP.scenario_estimate
                }`}
              >
                {t(`pdem_conf_${confidenceSummary}`)}
              </span>
            </span>
          </div>
          <p className="leading-relaxed">
            {hasInsufficientHistory ? t('pdem_scenario_disclaimer') : t('pdem_history_note')}
          </p>
        </div>
      </div>

      {/* Product Demand Forecast Table */}
      <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-headline font-semibold text-lg text-on-surface">
              {t('pdem_prod_forecast_title')}
            </h3>
            <p className="text-xs text-on-surface-variant">{t('pdem_prod_forecast_sub')}</p>
          </div>
        </div>

        {forecasts.length === 0 ? (
          <div className="p-gutter-xl text-center text-sm text-on-surface-variant">
            {t('pdem_no_products')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase tracking-wide text-on-surface-variant">
                  <th className="py-3 px-4 font-semibold">{t('sp_th_product')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_priority')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_history')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_expected_demand')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_to_produce')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_sales_vol')}</th>
                  <th className="py-3 px-2 font-semibold">{t('pdem_th_peak_window')}</th>
                  <th className="py-3 px-4 font-semibold">{t('pdem_confidence_label')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {forecasts.map((fc) => (
                  <tr key={fc.productId} className="hover:bg-surface-container-low/40 align-middle">
                    <td className="py-3 px-4 max-w-[220px]">
                      <div className="flex flex-col">
                        <span className="font-title font-semibold text-on-surface truncate">
                          {isOr && fc.productNameOr ? fc.productNameOr : fc.productName}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          {fc.fulfillmentType === 'made_to_order'
                            ? isOr
                              ? 'ଅର୍ଡର ଅନୁଯାୟୀ (MTO)'
                              : 'Made-to-Order'
                            : isOr
                              ? `ଷ୍ଟକ୍: ${fc.currentFinishedStock}`
                              : `In-Stock (${fc.currentFinishedStock} avail.)`}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-2">
                      <button
                        type="button"
                        disabled={savingProductId === fc.productId}
                        onClick={() => handleTogglePriority(fc)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                          fc.isFestivalPriority
                            ? 'bg-primary-container text-on-primary-container border-primary/30'
                            : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
                        }`}
                      >
                        {fc.isFestivalPriority ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {fc.isFestivalPriority
                            ? `${fc.seasonalMultiplier}× ${isOr ? 'ପ୍ରାଥମିକ' : 'Priority'}`
                            : isOr
                              ? 'ସାଧାରଣ'
                              : 'Standard'}
                        </span>
                      </button>
                    </td>

                    <td className="py-3 px-2 text-xs tabular-nums text-on-surface-variant">
                      <div>
                        {isOr ? 'ମୋଟ:' : 'Past:'} <strong>{fc.historicalUnits}</strong>
                      </div>
                      <div>
                        {isOr ? 'ପାଇପଲାଇନ୍:' : 'Pipeline:'} <strong>{fc.pipelineUnits}</strong>
                      </div>
                    </td>

                    <td className="py-3 px-2 font-title font-semibold tabular-nums text-on-surface">
                      {fc.expectedDemandUnits} {isOr ? 'ୟୁନିଟ୍' : 'units'}
                    </td>

                    <td className="py-3 px-2 font-title font-semibold tabular-nums text-primary">
                      {fc.expectedUnitsToProduce} {isOr ? 'ୟୁନିଟ୍' : 'units'}
                    </td>

                    <td className="py-3 px-2 font-title font-semibold tabular-nums text-on-surface">
                      ₹{Number(fc.expectedSalesVolume).toLocaleString('en-IN')}
                    </td>

                    <td className="py-3 px-2 text-xs text-on-surface-variant whitespace-nowrap">
                      {fc.peakDemandStart} → {fc.peakDemandEnd}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={`inline-flex w-fit px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            CONFIDENCE_BADGE_MAP[fc.confidenceLevel] ||
                            CONFIDENCE_BADGE_MAP.scenario_estimate
                          }`}
                        >
                          {t(`pdem_conf_${fc.confidenceLevel}`)}
                        </span>
                        <span className="text-[11px] text-on-surface-variant">
                          {t(`pdem_data_${fc.dataAvailability}`)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
