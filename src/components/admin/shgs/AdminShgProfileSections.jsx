import {
  Building2,
  Calendar,
  History,
  IndianRupee,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { resolveProductCategoryText } from '../../../services/adminShgsService'
import { formatInr } from '../../../utils/sellerEarningsHelpers'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'
import {
  ApplicationStatusBadge,
  DataSourceBadge,
} from '../applications/ApplicationStatusBadge'
import { ShgAccountStatusBadge } from './AdminShgsDirectoryTable'

function InfoItem({ label, value }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
        {label}
      </p>
      <p className="text-xs sm:text-sm font-medium text-on-surface break-words">{value || '—'}</p>
    </div>
  )
}

/**
 * Displays Sections A through G of `/admin/shgs/:id`:
 * SHG Overview, Business Information, Primary Contact, Marketplace Performance,
 * SHG-Owned Products, Non-PII SHG Order Summaries, and Verification/Account History.
 */
export function AdminShgProfileSections({ shg, meta, accountStatus, extraHistory }) {
  const { language, t } = useLanguage()
  const [imgFailed, setImgFailed] = useState(false)

  const unavail = t('sa_unavailable')
  const perf = shg.performance
  const allHistory = [...(shg.history || []), ...(extraHistory || [])]
  const showAvatar = Boolean(shg.profileImageUrl && !imgFailed)

  return (
    <div className="space-y-gutter-lg">
      {/* SECTION A — SHG OVERVIEW */}
      <section
        data-adms-sec-overview
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-outline-variant">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-2xl border border-outline-variant bg-primary-container text-on-primary-container overflow-hidden flex items-center justify-center shrink-0">
              {showAvatar ? (
                <img
                  src={shg.profileImageUrl}
                  alt={shg.shgName}
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building2 className="w-7 h-7 text-primary" aria-hidden="true" />
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface">
                  {shg.shgId}
                </span>
                <DataSourceBadge dataSource={shg.dataSource} />
                <ApplicationStatusBadge status={shg.verificationStatus} />
                <ShgAccountStatusBadge status={accountStatus} />
              </div>
              <h1 className="font-headline font-bold text-2xl sm:text-3xl text-on-surface">
                {shg.shgName}
              </h1>
              <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>
                  {shg.district}
                  {shg.block ? ` • ${shg.block}` : ''}
                  {shg.villageTown ? ` • ${shg.villageTown}` : ''}
                </span>
              </p>
            </div>
          </div>

          <div className="text-xs text-on-surface-variant flex items-center gap-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>
              {t('adms_col_reg_date')}:{' '}
              <strong className="text-on-surface">
                {shg.registeredAt ? formatOrderDate(shg.registeredAt, language) : '—'}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <InfoItem label={t('adms_fld_app_id')} value={shg.applicationId} />
          <InfoItem label={t('adma_fld_shg_type')} value={meta.shgTypeLabel} />
          <InfoItem label={t('adma_fld_members')} value={shg.memberCount || '—'} />
        </div>
      </section>

      {/* SECTIONS B & C — BUSINESS INFORMATION + PRIMARY CONTACT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <section
          data-adms-sec-business
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
        >
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <Users className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_sec_business')}</span>
          </h2>
          <div className="space-y-3">
            <InfoItem label={t('adma_fld_description')} value={shg.descriptionEn} />
            <div className="grid grid-cols-2 gap-3">
              <InfoItem label={t('adma_fld_est_year')} value={shg.establishedYear || '—'} />
              <InfoItem label={t('adma_fld_members')} value={shg.memberCount || '—'} />
            </div>
            <InfoItem
              label={t('adms_fld_main_cats')}
              value={(meta.categoryLabels || []).join(', ') || '—'}
            />
            <InfoItem
              label={t('adms_fld_biz_contact')}
              value={[shg.businessMobile, shg.businessEmail].filter(Boolean).join(' • ') || '—'}
            />
          </div>
        </section>

        <section
          data-adms-sec-contact
          className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
        >
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
            <Phone className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_sec_contact')}</span>
          </h2>
          <div className="space-y-3">
            <InfoItem label={t('adma_fld_contact_person')} value={shg.contactName} />
            <InfoItem label={t('adma_fld_mobile')} value={shg.mobile || '—'} />
            <InfoItem label={t('adma_fld_email')} value={shg.email || t('adma_not_provided')} />
            <InfoItem
              label={t('adma_fld_address')}
              value={[shg.fullAddress, shg.pinCode ? `PIN ${shg.pinCode}` : ''].filter(Boolean).join(', ') || '—'}
            />
          </div>
        </section>
      </div>

      {/* SECTION D — MARKETPLACE PERFORMANCE */}
      <section
        data-adms-sec-performance
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <div className="pb-2 border-b border-outline-variant space-y-0.5">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_sec_performance')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('adms_sec_perf_note')}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { id: 'pub_products', label: t('adms_perf_pub_prod'), val: String(perf.publishedProductsCount) },
            { id: 'total_orders', label: t('adms_perf_total_ord'), val: String(perf.totalOrders) },
            { id: 'deliv_orders', label: t('adms_perf_deliv_ord'), val: String(perf.deliveredOrders) },
            { id: 'canc_orders', label: t('adms_perf_canc_ord'), val: String(perf.cancelledOrders) },
            {
              id: 'gross_sales',
              label: t('adms_perf_gross_sales'),
              val: perf.grossMarketplaceSales !== null ? formatInr(perf.grossMarketplaceSales) : unavail,
              muted: perf.grossMarketplaceSales === null,
            },
            {
              id: 'paid_settle',
              label: t('adms_perf_paid_settle'),
              val: perf.actualPaidSettlements !== null ? formatInr(perf.actualPaidSettlements) : unavail,
              muted: perf.actualPaidSettlements === null,
            },
            {
              id: 'pend_settle',
              label: t('adms_perf_pend_settle'),
              val: perf.pendingSettlements !== null ? formatInr(perf.pendingSettlements) : unavail,
              muted: perf.pendingSettlements === null,
            },
          ].map((m) => (
            <div
              key={m.id}
              data-adms-perf={m.id}
              className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 space-y-1"
            >
              <p className="text-[11px] font-semibold text-on-surface-variant leading-tight">
                {m.label}
              </p>
              <p
                className={`font-headline font-bold tabular-nums ${
                  m.muted ? 'text-base text-tertiary' : 'text-xl text-on-surface'
                }`}
              >
                {m.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION E — SHG PRODUCTS */}
      <section
        data-adms-sec-products
        className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
      >
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_sec_products')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {shg.products.length} {t('sa_tp_count_label')}
          </span>
        </div>

        {shg.products.length === 0 ? (
          <p data-adms-products-empty className="p-6 text-center text-xs text-on-surface-variant">
            {t('adms_products_empty')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[11px] uppercase tracking-wide text-on-surface-variant">
                  <th className="py-2.5 pl-4 pr-2 font-semibold">{t('sa_tp_col_product')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('bs_dw_category')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('adms_col_price')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('sa_tp_col_stock')}</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">{t('adms_col_pub_status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {shg.products.map((p) => (
                  <tr key={p.id} data-adms-product-row={p.id}>
                    <td className="py-2.5 pl-4 pr-2 font-medium text-on-surface">
                      {language === 'or' && p.nameOr ? p.nameOr : p.nameEn}
                    </td>
                    <td className="py-2.5 px-2 text-on-surface-variant">
                      {resolveProductCategoryText(p.category, language)}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-primary tabular-nums">
                      {formatInr(p.price)}
                    </td>
                    <td className="py-2.5 px-2 tabular-nums text-on-surface">{p.stockQuantity ?? 0}</td>
                    <td className="py-2.5 pl-2 pr-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          p.status === 'published'
                            ? 'bg-primary-container text-on-primary-container border border-primary/30'
                            : 'bg-surface-container-low text-on-surface-variant border border-outline-variant'
                        }`}
                      >
                        {p.status === 'published' ? t('adms_pub_published') : t('adms_pub_draft')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION F — SHG ORDER SUMMARIES (NON-PII, SHG-SCOPED) */}
      <section
        data-adms-sec-orders
        className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
      >
        <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
          <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('adms_sec_orders')}</span>
          </h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {shg.orders.length} {t('adm_orders_unit')}
          </span>
        </div>

        {shg.orders.length === 0 ? (
          <p data-adms-orders-empty className="p-6 text-center text-xs text-on-surface-variant">
            {t('adms_orders_empty')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/50 text-[11px] uppercase tracking-wide text-on-surface-variant">
                  <th className="py-2.5 pl-4 pr-2 font-semibold">{t('adms_col_order_id')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('adms_col_order_date')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('adms_col_items')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('adms_col_amount')}</th>
                  <th className="py-2.5 px-2 font-semibold">{t('adma_col_status')}</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">{t('adms_col_settlement')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {shg.orders.map((ord) => (
                  <tr key={ord.orderId} data-adms-order-row={ord.orderId}>
                    <td className="py-2.5 pl-4 pr-2 font-mono font-semibold text-on-surface">
                      {ord.orderId}
                    </td>
                    <td className="py-2.5 px-2 text-on-surface-variant tabular-nums">
                      {ord.orderDate ? formatOrderDate(ord.orderDate, language) : '—'}
                    </td>
                    <td className="py-2.5 px-2 text-on-surface max-w-[190px] truncate">
                      {ord.itemSummary}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-primary tabular-nums">
                      {formatInr(ord.grossAmount)}
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-semibold text-on-surface">
                        {t(`adm_ord_${ord.status}`) || ord.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-on-surface-variant">
                      {ord.paymentStatus === 'paid' ? t('adms_pay_paid') : t('adms_pay_pending')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION G — GENUINE VERIFICATION & ACCOUNT HISTORY */}
      <section
        data-adms-sec-history
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-3 shadow-sm"
      >
        <h2 className="font-headline font-semibold text-lg text-on-surface flex items-center gap-2 pb-2 border-b border-outline-variant">
          <History className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t('adms_sec_history')}</span>
        </h2>

        {allHistory.length === 0 ? (
          <div
            data-adms-history-empty
            className="rounded-xl border border-dashed border-outline bg-surface-container-low p-4 text-xs text-on-surface-variant"
          >
            {t('adms_history_empty')}
          </div>
        ) : (
          <ul className="space-y-2">
            {allHistory.map((evt) => (
              <li
                key={evt.id}
                data-adms-history-item={evt.id}
                className="rounded-xl border border-outline-variant bg-surface-container-low/60 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-bold uppercase text-on-surface-variant">
                      {evt.type}
                    </span>
                    {evt.isDemoData ? (
                      <span className="px-1.5 py-0.5 rounded bg-tertiary-container text-on-tertiary-container text-[9px] font-bold uppercase border border-mustard/60">
                        {t('adm_demo_short')}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-medium text-on-surface pt-0.5">
                    {evt.labelKey ? t(evt.labelKey) : evt.noteText}
                  </p>
                  {evt.reasonText ? (
                    <p className="text-[11px] text-secondary">{evt.reasonText}</p>
                  ) : null}
                </div>
                <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                  {evt.timestamp ? formatOrderDate(evt.timestamp, language) : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
