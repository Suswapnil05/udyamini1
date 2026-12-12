import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * District-wise SHG distribution view supporting all 30 Odisha districts.
 * Renders interactive Approved vs Pending breakdown bars when data is loaded,
 * and allows clicking any district to filter the SHG directory directly.
 */
export function AdminShgsDistrictSection({
  status,
  districtStats,
  activeDistrict,
  isDemo,
  onSelectDistrict,
}) {
  const { t } = useLanguage()
  const [showAll30, setShowAll30] = useState(false)

  const populated = districtStats.filter((d) => d.total > 0)
  const displayRows = showAll30 ? districtStats : populated
  const maxCount = Math.max(1, ...displayRows.map((d) => d.total))

  return (
    <section
      data-adms-district-section
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_dist_section_title')}</span>
            {isDemo && status === 'ok' ? (
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold uppercase border border-mustard/60">
                {t('adm_demo_short')}
              </span>
            ) : null}
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adms_dist_section_sub')}</p>
        </div>

        {status === 'ok' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                <span>{t('adm_app_approved')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-mustard inline-block" />
                <span>{t('adm_app_pending')}</span>
              </span>
            </div>

            <button
              type="button"
              data-adms-toggle-30-districts
              onClick={() => setShowAll30((v) => !v)}
              className="px-3 py-1 rounded-lg border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-medium cursor-pointer"
            >
              {showAll30 ? t('adms_show_active_dist') : t('adms_show_all_30')}
            </button>
          </div>
        ) : null}
      </div>

      {status !== 'ok' ? (
        <div
          data-adms-district-unavailable
          className="rounded-xl border border-dashed border-outline bg-surface-container-low p-6 text-center text-xs text-on-surface-variant"
        >
          {t('adms_dist_unavail_msg')}
        </div>
      ) : displayRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline bg-surface-container-low p-6 text-center text-xs text-on-surface-variant">
          {t('adms_dist_empty_msg')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayRows.map((row) => {
            const isSelected = activeDistrict === row.district
            const appPct = row.total > 0 ? Math.round((row.approved / maxCount) * 100) : 0
            const penPct = row.total > 0 ? Math.round((row.pending / maxCount) * 100) : 0

            return (
              <button
                key={row.district}
                type="button"
                data-adms-district-card={row.district}
                onClick={() => onSelectDistrict(isSelected ? 'all' : row.district)}
                className={`text-left rounded-xl border p-3 space-y-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-primary bg-primary-container/35'
                    : 'border-outline-variant bg-surface-container-low/50 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-on-surface">{row.district}</span>
                  <span className="tabular-nums font-bold text-primary">
                    {row.total} {t('adm_shg_unit')}
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-surface-container-highest overflow-hidden flex">
                  {appPct > 0 ? (
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${appPct}%` }}
                      title={`${t('adm_app_approved')}: ${row.approved}`}
                    />
                  ) : null}
                  {penPct > 0 ? (
                    <div
                      className="h-full bg-mustard"
                      style={{ width: `${penPct}%` }}
                      title={`${t('adm_app_pending')}: ${row.pending}`}
                    />
                  ) : null}
                </div>

                <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                  <span>
                    {t('adm_app_approved')}: <strong className="text-on-surface">{row.approved}</strong>
                  </span>
                  <span>
                    {t('adm_app_pending')}: <strong className="text-on-surface">{row.pending}</strong>
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
