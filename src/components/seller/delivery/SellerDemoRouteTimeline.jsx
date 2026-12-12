import { CheckCircle2, CircleDot, Clock, FastForward, MapPin } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import { formatOrderDate } from '../../../utils/sellerOrderHelpers'

/**
 * Displays simulated route checkpoints below the Shipment Details map for DEMO orders,
 * plus the manual demo-only checkpoint advancement button.
 */
export function SellerDemoRouteTimeline({ order, snapshot, onAdvanceCheckpoint }) {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  if (!snapshot?.isSimulatedDemo || !Array.isArray(snapshot.checkpoints) || snapshot.checkpoints.length === 0) {
    return null
  }

  return (
    <div
      data-sd-demo-route-timeline
      className="pt-4 border-t border-outline-variant space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-title font-semibold text-sm text-on-surface">
            {t('sd_demo_checkpoints_title')}
          </h3>
          <span className="px-2 py-0.5 rounded bg-tertiary-container border border-mustard text-[10px] font-bold uppercase tracking-wide text-on-tertiary-container">
            {t('sd_sim_badge')}
          </span>
        </div>

        {snapshot.canAdvanceCheckpoint ? (
          <button
            type="button"
            onClick={() => onAdvanceCheckpoint(order.orderId)}
            data-sd-advance-checkpoint={order.orderId}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-secondary text-on-secondary hover:opacity-90 text-xs font-semibold cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('sd_advance_checkpoint_btn')}</span>
          </button>
        ) : null}
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {snapshot.checkpoints.map((cp, idx) => {
          const isCompleted = idx < snapshot.currentCheckpointIndex
          const isCurrent = idx === snapshot.currentCheckpointIndex
          const label = isOr && cp.labelOr ? cp.labelOr : cp.label

          return (
            <li
              key={`${cp.label}-${idx}`}
              data-sd-checkpoint-item={idx}
              data-sd-checkpoint-state={isCurrent ? 'current' : isCompleted ? 'reached' : 'upcoming'}
              className={`rounded-xl border p-3 flex flex-col justify-between gap-1.5 text-xs ${
                isCurrent
                  ? 'bg-secondary-container/45 border-secondary'
                  : isCompleted
                    ? 'bg-primary-container/40 border-primary/30'
                    : 'bg-surface-container-low border-outline-variant opacity-70'
              }`}
            >
              <div className="flex items-start gap-2">
                {isCurrent ? (
                  <CircleDot className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <MapPin className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="font-medium text-on-surface leading-snug">{label}</span>
              </div>

              <div className="text-[11px] text-on-surface-variant tabular-nums flex items-center gap-1 pl-6">
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>
                  {cp.timestamp
                    ? formatOrderDate(cp.timestamp, language, true)
                    : t('sd_checkpoint_pending')}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
