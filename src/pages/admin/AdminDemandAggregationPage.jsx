import { useCallback, useEffect, useState } from 'react'
import { Calendar, Layers, MapPin, PlusCircle, ShieldCheck, TrendingUp } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchAdminAggregatedDemand,
  fetchConfigurableFestivals,
  saveFestivalRecord,
} from '../../services/predictiveDemandService'

/**
 * Super Admin SHG-Wide Demand Aggregation & Odisha Festival Calendar Management (/admin/demand-aggregation).
 * Displays aggregated platform demand and anonymized ingredient observations only;
 * never exposes private SHG recipes, supplier quotes, or confidential purchase records.
 */
export function AdminDemandAggregationPage() {
  const { language, t } = useLanguage()
  const { user } = useAuth()
  const isOr = language === 'or'

  const [festivals, setFestivals] = useState([])
  const [selectedFestivalId, setSelectedFestivalId] = useState('')
  const [aggData, setAggData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [festForm, setFestForm] = useState({
    id: '',
    nameEn: '',
    nameOr: '',
    festivalDate: '2027-10-20',
    year: '2027',
    districtsText: 'Puri, Cuttack, Khordha',
    prepWindowDays: '21',
    demandWindowDays: '10',
    priorityCategoriesText: 'pitha, sweets',
    isVerified: true,
    notesEn: '',
  })
  const [savingFest, setSavingFest] = useState(false)
  const [festMessage, setFestMessage] = useState('')

  const loadData = useCallback(async (festIdOverride) => {
    const festRes = await fetchConfigurableFestivals()
    setFestivals(festRes.festivals)
    const activeId = festIdOverride || festRes.festivals[0]?.id || ''
    setSelectedFestivalId(activeId)
    if (activeId) {
      const agg = await fetchAdminAggregatedDemand(activeId)
      setAggData(agg)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    fetchConfigurableFestivals().then(async (festRes) => {
      if (!active) return
      setFestivals(festRes.festivals)
      const activeId = festRes.festivals[0]?.id || ''
      setSelectedFestivalId(activeId)
      if (activeId) {
        const agg = await fetchAdminAggregatedDemand(activeId)
        if (active) setAggData(agg)
      }
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleSelectFestival = async (nextId) => {
    setSelectedFestivalId(nextId)
    setLoading(true)
    const agg = await fetchAdminAggregatedDemand(nextId)
    setAggData(agg)
    setLoading(false)
  }

  const handleSaveFestival = async (e) => {
    e.preventDefault()
    if (!festForm.nameEn.trim() || !festForm.festivalDate) return
    setSavingFest(true)
    setFestMessage('')
    const res = await saveFestivalRecord({
      userId: user?.id,
      festival: {
        id: festForm.id || undefined,
        nameEn: festForm.nameEn,
        nameOr: festForm.nameOr,
        festivalDate: festForm.festivalDate,
        year: Number(festForm.year),
        regionDistricts: festForm.districtsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        prepWindowDays: Number(festForm.prepWindowDays) || 21,
        demandWindowDays: Number(festForm.demandWindowDays) || 10,
        priorityCategorySlugs: festForm.priorityCategoriesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isVerified: Boolean(festForm.isVerified),
        notesEn: festForm.notesEn,
      },
    })
    setSavingFest(false)
    if (res.ok) {
      setFestMessage(t('adm_dem_fest_saved'))
      setFestForm({
        id: '',
        nameEn: '',
        nameOr: '',
        festivalDate: '2027-10-20',
        year: '2027',
        districtsText: 'Puri, Cuttack, Khordha',
        prepWindowDays: '21',
        demandWindowDays: '10',
        priorityCategoriesText: 'pitha, sweets',
        isVerified: true,
        notesEn: '',
      })
      await loadData(res.festival?.id)
    } else {
      setFestMessage(res.error || 'Failed to save festival')
    }
  }

  const totals = aggData?.totals || {}
  const byProduct = Array.isArray(aggData?.by_product) ? aggData.by_product : []
  const byDistrict = Array.isArray(aggData?.by_district) ? aggData.by_district : []
  const combinedMaterials = Array.isArray(aggData?.combined_materials)
    ? aggData.combined_materials
    : []
  const priceObservations = Array.isArray(aggData?.price_observations)
    ? aggData.price_observations
    : []

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-outline-variant">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('adm_dem_privacy_badge')}</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-on-surface">
            {t('adm_nav_demand_aggregation')}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">{t('adm_dem_subtitle')}</p>
        </div>

        <select
          aria-label={t('pdem_select_festival')}
          value={selectedFestivalId}
          onChange={(e) => handleSelectFestival(e.target.value)}
          className="min-h-[42px] rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-medium"
        >
          {festivals.map((f) => (
            <option key={f.id} value={f.id}>
              {isOr ? f.nameOr : f.nameEn} ({f.festivalDate})
            </option>
          ))}
        </select>
      </div>

      {/* KPI Aggregation Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md">
          <span className="text-xs text-on-surface-variant">{t('adm_dem_kpi_shgs')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            {Number(totals.participating_shgs || 0)}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md">
          <span className="text-xs text-on-surface-variant">{t('adm_dem_kpi_demand')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            {Number(totals.total_demand_units || 0)}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md">
          <span className="text-xs text-on-surface-variant">{t('adm_dem_kpi_produce')}</span>
          <div className="font-display font-bold text-2xl text-primary tabular-nums">
            {Number(totals.total_units_to_produce || 0)}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md">
          <span className="text-xs text-on-surface-variant">{t('adm_dem_kpi_sales')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            ₹{Number(totals.total_expected_sales || 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Combined Raw Material Bulk Opportunities */}
        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
            <div>
              <h2 className="font-headline font-semibold text-lg text-on-surface">
                {t('adm_dem_bulk_title')}
              </h2>
              <p className="text-xs text-on-surface-variant">{t('adm_dem_bulk_sub')}</p>
            </div>
          </div>

          {loading ? (
            <div className="p-gutter-lg text-sm text-on-surface-variant">{t('pdem_loading')}</div>
          ) : combinedMaterials.length === 0 ? (
            <div className="p-gutter-lg text-sm text-on-surface-variant">{t('adm_dem_empty')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase text-on-surface-variant">
                    <th className="py-2.5 px-4">{t('pdem_th_ingredient')}</th>
                    <th className="py-2.5 px-2">SHGs</th>
                    <th className="py-2.5 px-2">{t('pdem_th_total_req')}</th>
                    <th className="py-2.5 px-4">{t('pdem_th_to_procure')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {combinedMaterials.map((mat) => (
                    <tr key={`${mat.ingredient_name}-${mat.unit}`}>
                      <td className="py-2.5 px-4 font-semibold text-on-surface">
                        {mat.ingredient_name}
                      </td>
                      <td className="py-2.5 px-2 tabular-nums">{mat.shg_count}</td>
                      <td className="py-2.5 px-2 tabular-nums">
                        {mat.total_required_qty} {mat.unit}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-container text-on-primary-container tabular-nums">
                          {mat.total_to_procure_qty} {mat.unit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* District-Wise Demand & Anonymized Price Observations */}
        <div className="lg:col-span-5 space-y-gutter-lg">
          <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
              <h2 className="font-headline font-semibold text-lg text-on-surface">
                {t('adm_dem_district_title')}
              </h2>
            </div>
            {byDistrict.length === 0 ? (
              <div className="p-gutter-md text-xs text-on-surface-variant">{t('adm_dem_empty')}</div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {byDistrict.map((d) => (
                  <div key={d.district} className="px-gutter-lg py-2.5 flex justify-between text-sm">
                    <span className="font-medium text-on-surface">
                      {d.district} ({d.shg_count} SHGs)
                    </span>
                    <span className="font-semibold tabular-nums text-primary">
                      {d.total_demand_units} units • ₹
                      {Number(d.total_expected_sales).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" aria-hidden="true" />
              <h2 className="font-headline font-semibold text-lg text-on-surface">
                {t('adm_dem_price_obs_title')}
              </h2>
            </div>
            {priceObservations.length === 0 ? (
              <div className="p-gutter-md text-xs text-on-surface-variant">{t('adm_dem_empty')}</div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {priceObservations.map((po) => (
                  <div
                    key={`${po.ingredient_name}-${po.unit}`}
                    className="px-gutter-lg py-2.5 flex justify-between text-xs"
                  >
                    <span className="font-semibold text-on-surface">
                      {po.ingredient_name} ({po.unit})
                    </span>
                    <span className="tabular-nums text-on-surface-variant">
                      ₹{po.min_price}–₹{po.max_price} (Avg ₹{po.avg_price})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Product-Wise Demand Aggregation */}
      {byProduct.length > 0 ? (
        <section className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
            <h2 className="font-headline font-semibold text-lg text-on-surface">
              {t('adm_dem_product_title')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low text-xs uppercase text-on-surface-variant">
                  <th className="py-2.5 px-4">{t('sp_th_product')}</th>
                  <th className="py-2.5 px-2">{t('sp_th_category')}</th>
                  <th className="py-2.5 px-2">SHGs</th>
                  <th className="py-2.5 px-2">{t('pdem_th_expected_demand')}</th>
                  <th className="py-2.5 px-4">{t('pdem_th_sales_vol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {byProduct.map((p) => (
                  <tr key={p.product_name}>
                    <td className="py-2.5 px-4 font-semibold">{p.product_name}</td>
                    <td className="py-2.5 px-2 text-xs text-on-surface-variant">{p.category_name}</td>
                    <td className="py-2.5 px-2 tabular-nums">{p.shg_count}</td>
                    <td className="py-2.5 px-2 tabular-nums font-semibold">{p.total_demand_units}</td>
                    <td className="py-2.5 px-4 tabular-nums">
                      ₹{Number(p.total_expected_sales).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Configurable Odisha Festival Calendar Manager */}
      <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm">
        <div className="flex items-center gap-2 border-b border-outline-variant pb-3">
          <Calendar className="w-5 h-5 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-headline font-semibold text-lg text-on-surface">
              {t('adm_dem_fest_mgmt_title')}
            </h2>
            <p className="text-xs text-on-surface-variant">{t('adm_dem_fest_mgmt_sub')}</p>
          </div>
        </div>

        {festMessage ? (
          <div className="rounded-lg border border-primary/40 bg-primary-container/30 px-3 py-2 text-xs text-on-surface">
            {festMessage}
          </div>
        ) : null}

        <form onSubmit={handleSaveFestival} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={festForm.nameEn}
            onChange={(e) => setFestForm({ ...festForm, nameEn: e.target.value })}
            placeholder="Festival Name (English)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={festForm.nameOr}
            onChange={(e) => setFestForm({ ...festForm, nameOr: e.target.value })}
            placeholder="ପର୍ବ ନାମ (ଓଡ଼ିଆ)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={festForm.festivalDate}
            onChange={(e) =>
              setFestForm({
                ...festForm,
                festivalDate: e.target.value,
                year: e.target.value.slice(0, 4),
              })
            }
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={festForm.districtsText}
            onChange={(e) => setFestForm({ ...festForm, districtsText: e.target.value })}
            placeholder="Districts (comma separated)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="1"
            value={festForm.prepWindowDays}
            onChange={(e) => setFestForm({ ...festForm, prepWindowDays: e.target.value })}
            placeholder="Prep window (days)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
          />
          <input
            type="number"
            min="1"
            value={festForm.demandWindowDays}
            onChange={(e) => setFestForm({ ...festForm, demandWindowDays: e.target.value })}
            placeholder="Demand window (days)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm tabular-nums"
          />
          <input
            type="text"
            value={festForm.priorityCategoriesText}
            onChange={(e) => setFestForm({ ...festForm, priorityCategoriesText: e.target.value })}
            placeholder="Priority slugs (pitha, sweets)"
            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-xs text-on-surface px-2">
            <input
              type="checkbox"
              checked={festForm.isVerified}
              onChange={(e) => setFestForm({ ...festForm, isVerified: e.target.checked })}
              className="accent-primary"
            />
            <span>Verified Festival Date</span>
          </label>
          <input
            type="text"
            value={festForm.notesEn}
            onChange={(e) => setFestForm({ ...festForm, notesEn: e.target.value })}
            placeholder="Festival notes & seasonal priorities"
            className="sm:col-span-2 lg:col-span-3 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm"
          />
          <Button type="submit" variant="primary" size="md" disabled={savingFest} className="gap-1.5">
            <PlusCircle className="w-4 h-4" />
            <span>{savingFest ? t('pdem_saving') : t('adm_dem_save_fest')}</span>
          </Button>
        </form>
      </section>
    </div>
  )
}
