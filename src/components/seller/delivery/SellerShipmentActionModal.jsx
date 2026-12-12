import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, PackageCheck, Truck, X } from 'lucide-react'
import { SHIPMENT_STATUS } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  getShipmentStatusMeta,
  validateDispatchForm,
  validateFailureForm,
} from '../../../utils/sellerDeliveryHelpers'

function getTodayDateString() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function ActionModalInner({ order, targetStatus, onClose, onConfirm }) {
  const { t } = useLanguage()
  const isDispatch = targetStatus === SHIPMENT_STATUS.DISPATCHED
  const isInTransit = targetStatus === SHIPMENT_STATUS.IN_TRANSIT
  const isFailed = targetStatus === SHIPMENT_STATUS.DELIVERY_FAILED
  const isReturned = targetStatus === SHIPMENT_STATUS.RETURNED_TO_SELLER
  const isDelivered = targetStatus === SHIPMENT_STATUS.DELIVERED

  const [courierName, setCourierName] = useState(order?.shipping?.courierName || '')
  const [trackingNumber, setTrackingNumber] = useState(order?.shipping?.trackingNumber || '')
  const [dispatchDate, setDispatchDate] = useState(
    order?.shipping?.dispatchDate || getTodayDateString()
  )
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    order?.shipping?.estimatedDelivery || ''
  )
  const [failureReason, setFailureReason] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})

  const statusLabel = getShipmentStatusMeta(targetStatus, t).label

  const handleSubmit = (e) => {
    e.preventDefault()

    if (isDispatch) {
      const valErrors = validateDispatchForm({
        courierName,
        trackingNumber,
        dispatchDate,
        expectedDeliveryDate,
      })
      if (Object.keys(valErrors).length > 0) {
        setErrors(valErrors)
        return
      }
      onConfirm({
        nextStatus: targetStatus,
        details: {
          courierName: courierName.trim(),
          trackingNumber: trackingNumber.trim(),
          dispatchDate,
          expectedDeliveryDate: expectedDeliveryDate.trim(),
        },
        note: note.trim() || `${t('sd_hist_dispatched_via')} ${courierName.trim()}`,
      })
      return
    }

    if (isInTransit) {
      const trimmedTracking = trackingNumber.trim()
      if (trimmedTracking && !/^[A-Za-z0-9-_]{4,40}$/.test(trimmedTracking)) {
        setErrors({ trackingNumber: 'val_sd_tracking_format' })
        return
      }
      if (expectedDeliveryDate && order?.shipping?.dispatchDate && expectedDeliveryDate < order.shipping.dispatchDate) {
        setErrors({ expectedDeliveryDate: 'val_sd_eta_before_dispatch' })
        return
      }
      onConfirm({
        nextStatus: targetStatus,
        details: {
          trackingNumber: trimmedTracking || undefined,
          expectedDeliveryDate: expectedDeliveryDate.trim() || undefined,
        },
        note: note.trim() || t('sd_hist_in_transit'),
      })
      return
    }

    if (isFailed) {
      const valErrors = validateFailureForm({ failureReason })
      if (Object.keys(valErrors).length > 0) {
        setErrors(valErrors)
        return
      }
      onConfirm({
        nextStatus: targetStatus,
        details: { failureReason: failureReason.trim() },
        note: failureReason.trim(),
      })
      return
    }

    onConfirm({
      nextStatus: targetStatus,
      details: isReturned ? { returnReason: note.trim() } : {},
      note:
        note.trim() ||
        (targetStatus === SHIPMENT_STATUS.READY_TO_PACK
          ? t('sd_hist_ready_to_pack')
          : targetStatus === SHIPMENT_STATUS.PACKED
            ? t('sd_hist_packed')
            : targetStatus === SHIPMENT_STATUS.DELIVERED
              ? t('sd_hist_delivered')
              : t('sd_hist_returned')),
    })
  }

  const modalTitle = isDispatch
    ? t('sd_modal_dispatch_title')
    : isFailed
      ? t('sd_modal_fail_title')
      : isReturned
        ? t('sd_modal_return_title')
        : isDelivered
          ? t('sd_modal_deliver_title')
          : `${t('sd_modal_confirm_prefix')} ${statusLabel}`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-action-modal-title"
      data-sd-action-modal={targetStatus}
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-md"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-surface border border-outline-variant rounded-2xl max-w-lg w-full p-gutter-lg space-y-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                isFailed || isReturned
                  ? 'bg-secondary-container text-error'
                  : isDelivered
                    ? 'bg-primary-container text-primary'
                    : 'bg-surface-container text-primary'
              }`}
            >
              {isFailed || isReturned ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : isDelivered ? (
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              ) : isDispatch || isInTransit ? (
                <Truck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <PackageCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="sd-action-modal-title" className="font-headline font-bold text-xl text-on-surface">
                {modalTitle}
              </h2>
              <p className="text-xs font-label text-primary tabular-nums">#{order.orderId}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('sd_modal_close')}
            className="w-8 h-8 rounded-lg hover:bg-surface-container inline-flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Context notice */}
        <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 flex items-start gap-2 text-xs text-on-surface-variant leading-relaxed">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {isDispatch
              ? t('sd_modal_dispatch_hint')
              : isDelivered
                ? t('sd_modal_deliver_hint')
                : isFailed
                  ? t('sd_modal_fail_hint')
                  : isReturned
                    ? t('sd_modal_return_hint')
                    : t('sd_modal_general_hint')}
          </span>
        </div>

        {/* Dispatch Fields */}
        {isDispatch ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="sd-courier-input" className="block text-xs font-semibold text-on-surface">
                {t('sd_field_courier')} *
              </label>
              <input
                id="sd-courier-input"
                type="text"
                value={courierName}
                onChange={(e) => {
                  setCourierName(e.target.value)
                  setErrors((prev) => ({ ...prev, courierName: '' }))
                }}
                placeholder={t('sd_field_courier_ph')}
                data-sd-courier-input
                className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
              {errors.courierName ? (
                <p data-sd-err="courierName" className="text-xs text-error font-medium">
                  {t(errors.courierName)}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="sd-tracking-input" className="block text-xs font-semibold text-on-surface">
                  {t('sd_field_tracking')}
                </label>
                <input
                  id="sd-tracking-input"
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => {
                    setTrackingNumber(e.target.value)
                    setErrors((prev) => ({ ...prev, trackingNumber: '' }))
                  }}
                  placeholder={t('sd_field_tracking_ph')}
                  data-sd-tracking-input
                  className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                {errors.trackingNumber ? (
                  <p data-sd-err="trackingNumber" className="text-xs text-error font-medium">
                    {t(errors.trackingNumber)}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <label htmlFor="sd-dispatch-date" className="block text-xs font-semibold text-on-surface">
                  {t('sd_field_dispatch_date')} *
                </label>
                <input
                  id="sd-dispatch-date"
                  type="date"
                  value={dispatchDate}
                  onChange={(e) => {
                    setDispatchDate(e.target.value)
                    setErrors((prev) => ({ ...prev, dispatchDate: '' }))
                  }}
                  data-sd-dispatch-date-input
                  className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
                />
                {errors.dispatchDate ? (
                  <p data-sd-err="dispatchDate" className="text-xs text-error font-medium">
                    {t(errors.dispatchDate)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="sd-eta-input" className="block text-xs font-semibold text-on-surface">
                {t('sd_field_eta')}
              </label>
              <input
                id="sd-eta-input"
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => {
                  setExpectedDeliveryDate(e.target.value)
                  setErrors((prev) => ({ ...prev, expectedDeliveryDate: '' }))
                }}
                data-sd-eta-input
                className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
              {errors.expectedDeliveryDate ? (
                <p data-sd-err="expectedDeliveryDate" className="text-xs text-error font-medium">
                  {t(errors.expectedDeliveryDate)}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Optional tracking update when transitioning to In Transit */}
        {isInTransit ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="sd-transit-tracking" className="block text-xs font-semibold text-on-surface">
                {t('sd_field_tracking')}
              </label>
              <input
                id="sd-transit-tracking"
                type="text"
                value={trackingNumber}
                onChange={(e) => {
                  setTrackingNumber(e.target.value)
                  setErrors((prev) => ({ ...prev, trackingNumber: '' }))
                }}
                placeholder={t('sd_field_tracking_ph')}
                data-sd-tracking-input
                className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
              {errors.trackingNumber ? (
                <p className="text-xs text-error font-medium">{t(errors.trackingNumber)}</p>
              ) : null}
            </div>
            <div className="space-y-1">
              <label htmlFor="sd-transit-eta" className="block text-xs font-semibold text-on-surface">
                {t('sd_field_eta')}
              </label>
              <input
                id="sd-transit-eta"
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => {
                  setExpectedDeliveryDate(e.target.value)
                  setErrors((prev) => ({ ...prev, expectedDeliveryDate: '' }))
                }}
                data-sd-eta-input
                className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
              />
              {errors.expectedDeliveryDate ? (
                <p className="text-xs text-error font-medium">{t(errors.expectedDeliveryDate)}</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Failure Reason Field */}
        {isFailed ? (
          <div className="space-y-1">
            <label htmlFor="sd-failure-reason" className="block text-xs font-semibold text-on-surface">
              {t('sd_failure_reason_label')} *
            </label>
            <textarea
              id="sd-failure-reason"
              rows={3}
              value={failureReason}
              onChange={(e) => {
                setFailureReason(e.target.value)
                setErrors((prev) => ({ ...prev, failureReason: '' }))
              }}
              placeholder={t('sd_failure_reason_ph')}
              data-sd-failure-reason-input
              className="w-full px-3 py-2 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
            {errors.failureReason ? (
              <p data-sd-err="failureReason" className="text-xs text-error font-medium">
                {t(errors.failureReason)}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Optional Note (except on failure where failureReason is primary) */}
        {!isFailed ? (
          <div className="space-y-1">
            <label htmlFor="sd-note-input" className="block text-xs font-semibold text-on-surface">
              {t('sd_field_note')}
            </label>
            <input
              id="sd-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('sd_field_note_ph')}
              data-sd-note-input
              className="w-full min-h-[40px] px-3 rounded-lg border border-outline bg-surface text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            data-sd-modal-cancel
            className="min-h-[40px] px-4 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            {t('sd_modal_cancel')}
          </button>
          <button
            type="submit"
            data-sd-modal-confirm
            className={`min-h-[40px] px-5 rounded-lg text-sm font-semibold cursor-pointer ${
              isFailed || isReturned
                ? 'bg-error text-on-error hover:opacity-90'
                : 'bg-primary text-on-primary hover:opacity-90'
            }`}
          >
            {t('sd_modal_confirm')}
          </button>
        </div>
      </form>
    </div>
  )
}

/**
 * Confirmation & input dialog for packing, manual courier dispatch, in-transit updates,
 * delivery confirmation, failure recording, and returns.
 */
export function SellerShipmentActionModal({ order, targetStatus, onClose, onConfirm }) {
  if (!order || !targetStatus) return null
  return (
    <ActionModalInner
      key={`${order.orderId}-${targetStatus}`}
      order={order}
      targetStatus={targetStatus}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}
