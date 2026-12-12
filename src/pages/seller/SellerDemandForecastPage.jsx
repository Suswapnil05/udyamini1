import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  Calendar,
  PackageCheck,
  RefreshCw,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DemandForecastOverviewPanel } from '../../components/seller/demand/DemandForecastOverviewPanel'
import { PriceTrendMonitorPanel } from '../../components/seller/demand/PriceTrendMonitorPanel'
import { ProcurementPlannerPanel } from '../../components/seller/demand/ProcurementPlannerPanel'
import { RecipeBomManagerPanel } from '../../components/seller/demand/RecipeBomManagerPanel'
import { Button } from '../../components/ui/Button'
import { readSellerOrders } from '../../data/sellerDashboardData'
import { readAllSellerProducts } from '../../data/sellerProductsData'
import { useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  loadSellerDemandWorkspace,
  recordMaterialPriceQuote,
  saveFestivalProductLink,
  saveProductRecipeBom,
  saveRawMaterialInventoryItem,
  triggerServerForecastGeneration,
  updateProcurementRecommendationAction,
} from '../../services/predictiveDemandService'

const TABS = [
  { id: 'forecast', key: 'pdem_tab_forecast', icon: TrendingUp },
  { id: 'bom', key: 'pdem_tab_bom', icon: Boxes },
  { id: 'prices', key: 'pdem_tab_prices', icon: AlertTriangle },
  { id: 'procurement', key: 'pdem_tab_procurement', icon: ShoppingCart },
]

/**
 * Seller Predictive Demand Engine (/seller/demand-forecast)
 * Festival demand forecasting, BOM raw-material planning, price monitoring, and procurement planner.
 */
export function SellerDemandForecastPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'
  const { useBackend, user, activeAppId, activeShgId } = useActiveSellerWorkspace()

  const [activeTab, setActiveTab] = useState('forecast')
  const [selectedFestivalId, setSelectedFestivalId] = useState('')
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [recalculating, setRecalculating] = useState(false)

  const refreshWorkspace = useCallback(
    async (festivalIdOverride) => {
      const targetFestId = festivalIdOverride ?? selectedFestivalId
      const localProducts = useBackend ? [] : readAllSellerProducts()
      const localOrders = useBackend ? [] : readSellerOrders(activeAppId)
      const data = await loadSellerDemandWorkspace({
        shgId: activeShgId || activeAppId || 'local',
        festivalId: targetFestId,
        localProducts,
        localOrders,
      })
      setWorkspace(data)
      if (!targetFestId && data.selectedFestival?.id) {
        setSelectedFestivalId(data.selectedFestival.id)
      }
      setLoading(false)
    },
    [selectedFestivalId, useBackend, activeAppId, activeShgId]
  )

  useEffect(() => {
    let active = true
    const run = async () => {
      if (active) await refreshWorkspace(selectedFestivalId)
    }
    run()
    return () => {
      active = false
    }
  }, [refreshWorkspace, selectedFestivalId])

  const handleRecalculate = async () => {
    if (!workspace?.selectedFestival?.id) return
    setRecalculating(true)
    await triggerServerForecastGeneration({ festivalId: workspace.selectedFestival.id })
    await refreshWorkspace(workspace.selectedFestival.id)
    setRecalculating(false)
  }

  const shgScopeId = activeShgId || activeAppId || 'local'
  const forecasts = workspace?.forecasts || []
  const totalDemandUnits = forecasts.reduce((s, f) => s + (Number(f.expectedDemandUnits) || 0), 0)
  const totalProduceUnits = forecasts.reduce(
    (s, f) => s + (Number(f.expectedUnitsToProduce) || 0),
    0
  )
  const totalSalesVolume = forecasts.reduce((s, f) => s + (Number(f.expectedSalesVolume) || 0), 0)
  const totalShortageCount = (workspace?.materialRequirements || []).filter(
    (m) => m.toProcure > 0
  ).length
  const totalBudget = (workspace?.recommendations || []).reduce(
    (s, r) => s + (Number(r.estimatedBudget) || 0),
    0
  )

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('pdem_badge')}</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
            {t('pdem_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-2xl">
            {t('pdem_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label={t('pdem_select_festival')}
            value={workspace?.selectedFestival?.id || selectedFestivalId}
            onChange={(e) => {
              setSelectedFestivalId(e.target.value)
              setLoading(true)
            }}
            className="min-h-[42px] rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-medium text-on-surface focus:border-primary focus:outline-none"
          >
            {(workspace?.festivals || []).map((fest) => (
              <option key={fest.id} value={fest.id}>
                {isOr ? fest.nameOr : fest.nameEn} ({fest.festivalDate})
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleRecalculate}
            disabled={recalculating || loading}
            className="gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${recalculating ? 'animate-spin' : ''}`} />
            <span>{recalculating ? t('pdem_recalculating') : t('pdem_recalculate')}</span>
          </Button>

          <Link
            to="/seller/business-saathi?topic=demand"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-primary/40 bg-surface-container text-primary hover:bg-primary hover:text-on-primary text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('pdem_ask_saathi')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1">
          <span className="text-xs text-on-surface-variant">{t('pdem_kpi_demand')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            {totalDemandUnits} {isOr ? 'ୟୁନିଟ୍' : 'units'}
          </div>
          <span className="text-[11px] text-primary">
            {isOr ? `ଉତ୍ପାଦନ: ${totalProduceUnits} ୟୁନିଟ୍` : `To produce: ${totalProduceUnits} units`}
          </span>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1">
          <span className="text-xs text-on-surface-variant">{t('pdem_kpi_sales')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            ₹{totalSalesVolume.toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-on-surface-variant">
            {forecasts.length} {isOr ? 'ସାମଗ୍ରୀ ବିଶ୍ଳେଷିତ' : 'products analyzed'}
          </span>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1">
          <span className="text-xs text-on-surface-variant">{t('pdem_kpi_shortages')}</span>
          <div className="font-display font-bold text-2xl text-secondary tabular-nums">
            {totalShortageCount}
          </div>
          <span className="text-[11px] text-on-surface-variant">
            {totalBudget > 0
              ? `${isOr ? 'ଆନୁମାନିକ ବଜେଟ୍:' : 'Est. budget:'} ₹${totalBudget.toLocaleString('en-IN')}`
              : t('pdem_kpi_add_quotes')}
          </span>
        </div>

        <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md space-y-1">
          <span className="text-xs text-on-surface-variant">{t('pdem_kpi_alerts')}</span>
          <div className="font-display font-bold text-2xl text-on-surface tabular-nums">
            {(workspace?.alerts || []).length}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-primary">
            <PackageCheck className="w-3.5 h-3.5" />
            <span>{t('pdem_kpi_bom_ready')}</span>
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label={t('pdem_title')}
        className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-2"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isSelected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-label text-sm transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{t(tab.key)}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center text-sm text-on-surface-variant">
          {t('pdem_loading')}
        </div>
      ) : (
        <>
          {activeTab === 'forecast' ? (
            <DemandForecastOverviewPanel
              festival={workspace?.selectedFestival}
              forecasts={forecasts}
              onSaveFestivalLink={async (link) => {
                const res = await saveFestivalProductLink({ shgId: shgScopeId, ...link })
                await refreshWorkspace()
                return res
              }}
            />
          ) : null}

          {activeTab === 'bom' ? (
            <RecipeBomManagerPanel
              products={workspace?.products || []}
              recipes={workspace?.recipes || []}
              inventory={workspace?.inventory || []}
              materialRequirements={workspace?.materialRequirements || []}
              onSaveRecipe={async ({ productId, ingredients }) => {
                const res = await saveProductRecipeBom({
                  shgId: shgScopeId,
                  productId,
                  ingredients,
                })
                await refreshWorkspace()
                return res
              }}
              onSaveInventory={async (item) => {
                const res = await saveRawMaterialInventoryItem({ shgId: shgScopeId, item })
                await refreshWorkspace()
                return res
              }}
            />
          ) : null}

          {activeTab === 'prices' ? (
            <PriceTrendMonitorPanel
              priceHistory={workspace?.priceHistory || []}
              alerts={workspace?.alerts || []}
              onAddPriceQuote={async (entry) => {
                const res = await recordMaterialPriceQuote({
                  shgId: shgScopeId,
                  userId: user?.id,
                  entry,
                })
                await refreshWorkspace()
                return res
              }}
            />
          ) : null}

          {activeTab === 'procurement' ? (
            <ProcurementPlannerPanel
              recommendations={workspace?.recommendations || []}
              procurementRecords={workspace?.procurementRecords || []}
              onUpdateRecommendation={async (params) => {
                const res = await updateProcurementRecommendationAction({
                  shgId: shgScopeId,
                  userId: user?.id,
                  ...params,
                })
                await refreshWorkspace()
                return res
              }}
            />
          ) : null}
        </>
      )}
    </div>
  )
}
