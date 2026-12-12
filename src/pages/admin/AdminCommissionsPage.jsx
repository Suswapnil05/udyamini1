import { Calculator, Database, Lock, Percent, Plus, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminFinanceSourceBar } from '../../components/admin/finance/AdminFinanceSourceBar'
import { useAdminDemoFinance } from '../../hooks/useAdminDemoFinance'
import { useLanguage } from '../../hooks/useLanguage'
import {
  calculateCommissionPreview,
  COMMISSION_POLICY_TYPES,
  fetchAdminCommissionsData,
  POLICY_STATUS,
} from '../../services/adminCommissionsService'
import { FINANCE_DATA_SOURCE } from '../../services/adminRevenueService'
import { formatInr } from '../../utils/sellerEarningsHelpers'

/**
 * Super Admin — Commission Policy Overview, Interactive Preview Calculator & Safe Policy Editor
 * (/admin/commissions). Never auto-activates fees or modifies historical orders.
 */
export function AdminCommissionsPage() {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const demoCtx = useAdminDemoFinance()

  const initialSource = searchParams.get('source')
  const [dataSource, setDataSource] = useState(
    initialSource === FINANCE_DATA_SOURCE.ILLUSTRATIVE_DEMO ||
      initialSource === FINANCE_DATA_SOURCE.LOCAL_PROTOTYPE
      ? initialSource
      : FINANCE_DATA_SOURCE.LIVE_BACKEND
  )

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource)
    const next = new URLSearchParams(searchParams)
    if (nextSource === FINANCE_DATA_SOURCE.LIVE_BACKEND) next.delete('source')
    else next.set('source', nextSource)
    setSearchParams(next, { replace: true })
  }

  const bundle = useMemo(
    () =>
      fetchAdminCommissionsData({
        dataSource,
        demoPolicies: demoCtx?.demoPolicies,
      }),
    [dataSource, demoCtx?.demoPolicies]
  )

  // Interactive Calculator State
  const [calcValue, setCalcValue] = useState('2000')
  const [calcType, setCalcType] = useState(COMMISSION_POLICY_TYPES.PERCENTAGE)
  const [calcRate, setCalcRate] = useState('5')
  const [calcDeductions, setCalcDeductions] = useState('0')

  const calcResult = useMemo(
    () =>
      calculateCommissionPreview({
        orderItemValue: calcValue,
        commissionType: calcType,
        rateOrAmount: calcRate,
        otherDeductions: calcDeductions,
      }),
    [calcValue, calcType, calcRate, calcDeductions]
  )

  // Policy Editor State
  const [policyName, setPolicyName] = useState('')
  const [policyType, setPolicyType] = useState(COMMISSION_POLICY_TYPES.PERCENTAGE)
  const [policyRate, setPolicyRate] = useState('5')
  const [policyScope, setPolicyScope] = useState('')
  const [policyDate, setPolicyDate] = useState('')
  const [policyDesc, setPolicyDesc] = useState('')
  const [policyStatus, setPolicyStatus] = useState(POLICY_STATUS.INACTIVE)
  const [formErr, setFormErr] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  const handleRequestSavePolicy = (e) => {
    e.preventDefault()
    if (!bundle.canMutate) return
    setFormErr('')
    setSavedNotice('')

    if (policyName.trim().length < 3) {
      setFormErr(t('admfin_comm_err_name'))
      return
    }
    const rNum = Number(policyRate)
    if (policyRate === '' || Number.isNaN(rNum) || rNum < 0) {
      setFormErr(t('admfin_comm_err_rate'))
      return
    }
    setConfirmOpen(true)
  }

  const handleConfirmDemoPolicy = () => {
    if (!bundle.canMutate) return
    demoCtx?.upsertDemoPolicy({
      name: policyName.trim(),
      type: policyType,
      rateOrAmount: Number(policyRate) || 0,
      unit: policyType === COMMISSION_POLICY_TYPES.FIXED_PER_ORDER ? 'inr' : 'percent',
      scopeLabel: policyScope.trim() || 'Demo Scope',
      effectiveDate: policyDate || new Date().toISOString().slice(0, 10),
      status: policyStatus,
      description: policyDesc.trim(),
    })
    setConfirmOpen(false)
    setSavedNotice(t('admfin_comm_demo_saved'))
    setPolicyName('')
    setPolicyScope('')
    setPolicyDesc('')
  }

  const active = bundle.activePolicy
  const unavail = t('sa_unavailable')

  return (
    <div className="space-y-gutter-lg" data-admfin-commissions-page>
      <AdminFinanceSourceBar
        title={t('adm_nav_commissions')}
        subtitle={t('admfin_comm_sub')}
        dataSource={dataSource}
        onSourceChange={handleSourceChange}
      />

      {/* Current Commission Policy Overview */}
      <section
        data-admfin-comm-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <Percent className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('admfin_comm_ov_title')}</span>
          </h2>
          <span
            data-admfin-comm-status
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              active
                ? 'bg-primary-container text-on-primary-container border-primary/35'
                : 'bg-tertiary-container text-on-tertiary-container border-mustard/60'
            }`}
          >
            {bundle.status === 'unavailable'
              ? unavail
              : active
                ? active.name
                : t('admo_not_configured')}
          </span>
        </div>

        {bundle.status === 'unavailable' ? (
          <div data-admfin-comm-unavail className="py-4 text-center space-y-1.5">
            <Database className="w-6 h-6 text-primary mx-auto" aria-hidden="true" />
            <p className="font-semibold text-sm text-on-surface">{t('admfin_comm_unavail_title')}</p>
            <p className="text-xs text-on-surface-variant max-w-lg mx-auto">
              {t('admfin_comm_unavail_desc')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {bundle.policies.length === 0 ? (
              <p className="md:col-span-3 text-xs text-on-surface-variant">
                {t('admfin_comm_none_local')}
              </p>
            ) : (
              bundle.policies.map((pol) => (
                <article
                  key={pol.id}
                  data-admfin-pol-card={pol.id}
                  className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-on-surface">{pol.name}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-surface border border-outline-variant text-primary shrink-0">
                      {t(`admfin_pol_st_${pol.status}`)}
                    </span>
                  </div>
                  <p className="font-headline font-bold text-xl text-primary tabular-nums">
                    {pol.unit === 'percent' ? `${pol.rateOrAmount}%` : formatInr(pol.rateOrAmount)}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    {t(`admfin_pol_type_${pol.type}`)} • {pol.scopeLabel}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">{pol.description}</p>
                </article>
              ))
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Interactive Commission Calculator Preview */}
        <section
          data-admfin-calc
          className="lg:col-span-5 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
            <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>{t('admfin_calc_title')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded bg-tertiary-container border border-mustard/60 text-on-tertiary-container text-[10px] font-bold uppercase">
              {t('admfin_calc_preview_tag')}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-on-surface">{t('admfin_calc_item_val')}</span>
              <input
                type="number"
                min={0}
                data-admfin-calc-val
                value={calcValue}
                onChange={(e) => setCalcValue(e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_calc_type')}</span>
                <select
                  data-admfin-calc-type
                  value={calcType}
                  onChange={(e) => setCalcType(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs text-on-surface"
                >
                  <option value={COMMISSION_POLICY_TYPES.PERCENTAGE}>
                    {t('admfin_pol_type_percentage')}
                  </option>
                  <option value={COMMISSION_POLICY_TYPES.FIXED_PER_ORDER}>
                    {t('admfin_pol_type_fixed_per_order')}
                  </option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-on-surface">
                  {calcType === COMMISSION_POLICY_TYPES.FIXED_PER_ORDER
                    ? t('admfin_calc_fixed_inr')
                    : t('admfin_calc_rate_pct')}
                </span>
                <input
                  type="number"
                  min={0}
                  data-admfin-calc-rate
                  value={calcRate}
                  onChange={(e) => setCalcRate(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-on-surface">{t('admfin_calc_deductions')}</span>
              <input
                type="number"
                min={0}
                data-admfin-calc-ded
                value={calcDeductions}
                onChange={(e) => setCalcDeductions(e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs text-on-surface"
              />
            </label>
          </div>

          <dl
            data-admfin-calc-out
            className="rounded-xl border border-outline-variant bg-surface-container-low/70 p-3.5 space-y-2 text-xs tabular-nums"
          >
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admfin_calc_out_elig')}</dt>
              <dd className="font-semibold text-on-surface">
                {formatInr(calcResult.eligibleOrderValue)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">{t('admfin_calc_out_comm')}</dt>
              <dd data-admfin-calc-comm className="font-bold text-secondary">
                {formatInr(calcResult.platformCommission)}
              </dd>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-outline-variant">
              <dt className="font-semibold text-on-surface">{t('admfin_calc_out_shg')}</dt>
              <dd data-admfin-calc-shg className="font-bold text-primary text-sm">
                {formatInr(calcResult.shgBeforeDeductions)}
              </dd>
            </div>
            {calcResult.otherDeductions > 0 ? (
              <div className="flex justify-between">
                <dt className="text-on-surface-variant">{t('admfin_calc_out_net')}</dt>
                <dd className="font-semibold text-on-surface">
                  {formatInr(calcResult.netAfterDeductions)}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        {/* Policy Editor Form (Safeguarded) */}
        <section
          data-admfin-pol-editor
          className="lg:col-span-7 bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
            <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
              {!bundle.canMutate ? <Lock className="w-4 h-4 text-tertiary" aria-hidden="true" /> : null}
              <span>{t('admfin_pol_editor_title')}</span>
            </h2>
          </div>

          {!bundle.canMutate ? (
            <div
              data-admfin-comm-locked
              className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3.5 text-xs text-on-tertiary-container flex items-start gap-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{t('admfin_comm_locked_desc')}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-mustard/70 bg-tertiary-container/50 p-3 text-[11px] text-on-tertiary-container">
              <strong>{t('adma_demo_action_badge')}: </strong>
              {t('admfin_comm_demo_warn')}
            </div>
          )}

          {savedNotice ? (
            <p
              data-admfin-comm-saved
              role="status"
              className="rounded-lg border border-primary/30 bg-primary-container/50 px-3 py-2 text-xs font-medium text-primary"
            >
              {savedNotice}
            </p>
          ) : null}

          <form onSubmit={handleRequestSavePolicy} className="space-y-3 text-xs" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_pol_name')} *</span>
                <input
                  type="text"
                  data-admfin-pol-name
                  disabled={!bundle.canMutate}
                  value={policyName}
                  onChange={(e) => setPolicyName(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs disabled:opacity-55"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_calc_type')}</span>
                <select
                  data-admfin-pol-type
                  disabled={!bundle.canMutate}
                  value={policyType}
                  onChange={(e) => setPolicyType(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs disabled:opacity-55"
                >
                  {Object.values(COMMISSION_POLICY_TYPES).map((pt) => (
                    <option key={pt} value={pt}>
                      {t(`admfin_pol_type_${pt}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_pol_rate')} *</span>
                <input
                  type="number"
                  min={0}
                  data-admfin-pol-rate
                  disabled={!bundle.canMutate}
                  value={policyRate}
                  onChange={(e) => setPolicyRate(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs disabled:opacity-55"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_pol_date')}</span>
                <input
                  type="date"
                  disabled={!bundle.canMutate}
                  value={policyDate}
                  onChange={(e) => setPolicyDate(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs disabled:opacity-55"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admfin_pol_scope')}</span>
                <input
                  type="text"
                  disabled={!bundle.canMutate}
                  value={policyScope}
                  onChange={(e) => setPolicyScope(e.target.value)}
                  placeholder="e.g., Sambalpuri Weavers or Handloom"
                  className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs disabled:opacity-55"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-on-surface">{t('admc_col_status')}</span>
                <select
                  disabled={!bundle.canMutate}
                  value={policyStatus}
                  onChange={(e) => setPolicyStatus(e.target.value)}
                  className="w-full rounded-lg border border-outline bg-surface px-2.5 py-2 text-xs disabled:opacity-55"
                >
                  <option value={POLICY_STATUS.INACTIVE}>{t('admfin_pol_st_inactive')}</option>
                  <option value={POLICY_STATUS.SCHEDULED}>{t('admfin_pol_st_scheduled')}</option>
                  <option value={POLICY_STATUS.ACTIVE}>{t('admfin_pol_st_active')}</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-on-surface">{t('admfin_pol_desc')}</span>
              <textarea
                rows={2}
                disabled={!bundle.canMutate}
                value={policyDesc}
                onChange={(e) => setPolicyDesc(e.target.value)}
                className="w-full rounded-lg border border-outline bg-surface px-3 py-2 text-xs disabled:opacity-55"
              />
            </label>

            {formErr ? (
              <p data-admfin-comm-err className="text-xs font-medium text-error">
                {formErr}
              </p>
            ) : null}

            {confirmOpen ? (
              <div
                data-admfin-comm-confirm
                className="rounded-xl border border-mustard bg-tertiary-container/60 p-3 space-y-2"
              >
                <p className="font-semibold text-on-tertiary-container">
                  {t('admfin_comm_confirm_msg')}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-admfin-comm-confirm-yes
                    onClick={handleConfirmDemoPolicy}
                    className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-semibold cursor-pointer"
                  >
                    {t('admc_confirm_save_btn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface text-[11px] font-semibold cursor-pointer"
                  >
                    {t('admfin_cancel_btn')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                data-admfin-comm-submit
                disabled={!bundle.canMutate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary font-semibold text-xs hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('admfin_comm_save_btn')}</span>
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}
