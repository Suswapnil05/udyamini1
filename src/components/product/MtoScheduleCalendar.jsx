import { useCallback, useEffect, useState } from 'react'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchBuyerCalendarAvailability,
  fetchBuyerDateSlots,
} from '../../services/mtoCalendarService'
import {
  formatIstDateTime,
  formatMonthTitle,
  shiftYearMonth,
  utcMsToIstParts,
  WEEKDAY_NAMES_EN,
  WEEKDAY_NAMES_OR,
} from '../../utils/istCalendarUtils'

const SLOT_UNAVAIL_REASONS = {
  slot_expired: 'Ended (IST)',
  advance_notice_not_met: 'Min advance notice not met',
  max_orders_reached: 'Slot full',
  insufficient_slot_capacity: 'Capacity below qty',
}

/**
 * Dynamic IST (Asia/Kolkata) Monthly Date & Time Slot Picker bound to live SHG working hours,
 * holidays, festivals, daily production capacity, and remaining slot capacity.
 */
export function MtoScheduleCalendar({
  shg,
  product,
  quantity,
  fulfillmentMethod,
  selectedDate,
  selectedSlot,
  onSelectSchedule,
}) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const weekdays = isOr ? WEEKDAY_NAMES_OR : WEEKDAY_NAMES_EN

  const [yearMonth, setYearMonth] = useState(() => utcMsToIstParts(Date.now()).yearMonth)
  const [calState, setCalState] = useState({
    loading: true,
    cells: [],
    istNow: null,
    minAdvanceMinutes: 60,
    maxAdvanceDays: 30,
  })
  const [slotsState, setSlotsState] = useState({ loading: false, slots: [] })

  const productId = shg?.productId || product?.dbId || product?.id
  const shgId = shg?.shgId

  const loadMonth = useCallback(
    async (ym) => {
      if (!shgId || !productId) return
      const res = await fetchBuyerCalendarAvailability({
        shgId,
        productId,
        quantity,
        yearMonth: ym,
        productMeta: product,
      })
      setCalState({
        loading: false,
        cells: res.cells || [],
        istNow: res.istNow || null,
        minAdvanceMinutes: res.minAdvanceMinutes || 60,
        maxAdvanceDays: res.maxAdvanceDays || 30,
      })

      const firstAvail = (res.cells || []).find((c) => !c.empty && c.selectable)
      if (firstAvail && (!selectedDate || !(res.cells || []).some((c) => c.dateStr === selectedDate && c.selectable))) {
        onSelectSchedule?.({ date: firstAvail.dateStr, dayInfo: firstAvail, slot: null })
      }
    },
    [shgId, productId, quantity, product, selectedDate, onSelectSchedule]
  )

  useEffect(() => {
    if (!shgId || !productId) return undefined
    let active = true
    fetchBuyerCalendarAvailability({
      shgId,
      productId,
      quantity,
      yearMonth,
      productMeta: product,
    }).then((res) => {
      if (!active) return
      setCalState({
        loading: false,
        cells: res.cells || [],
        istNow: res.istNow || null,
        minAdvanceMinutes: res.minAdvanceMinutes || 60,
        maxAdvanceDays: res.maxAdvanceDays || 30,
      })
      const currentValid = (res.cells || []).find(
        (c) => !c.empty && c.dateStr === selectedDate && c.selectable
      )
      const fallbackCell = (res.cells || []).find((c) => !c.empty && c.selectable)
      if (!currentValid && fallbackCell) {
        onSelectSchedule?.({ date: fallbackCell.dateStr, dayInfo: fallbackCell, slot: null })
      }
    })
    return () => {
      active = false
    }
  }, [shgId, productId, quantity, yearMonth, product, selectedDate, onSelectSchedule])

  useEffect(() => {
    if (!shgId || !productId || !selectedDate) return undefined
    let active = true
    const dayInfo = calState.cells.find((c) => !c.empty && c.dateStr === selectedDate) || null
    fetchBuyerDateSlots({
      shgId,
      productId,
      quantity,
      targetDate: selectedDate,
      fulfillmentMethod,
      distanceKm: shg?.distanceKm ?? null,
      productMeta: { ...product, prepMinutes: shg?.prepMinutes },
      dayInfo,
    }).then((res) => {
      if (!active) return
      const slots = res.slots || []
      setSlotsState({ loading: false, slots })
      const stillValid = slots.find(
        (s) => s.available && (selectedSlot?.slotId ? s.slotId === selectedSlot.slotId : s.slotLabel === selectedSlot?.slotLabel)
      )
      if (!stillValid) {
        const firstOpen = slots.find((s) => s.available) || null
        if (firstOpen || selectedSlot) {
          onSelectSchedule?.({ date: selectedDate, dayInfo, slot: firstOpen })
        }
      }
    })
    return () => {
      active = false
    }
  }, [
    shgId,
    productId,
    selectedDate,
    quantity,
    fulfillmentMethod,
    shg?.distanceKm,
    shg?.prepMinutes,
    product,
    calState.cells,
    selectedSlot,
    onSelectSchedule,
  ])

  const selectedDayInfo = calState.cells.find((c) => !c.empty && c.dateStr === selectedDate) || null

  return (
    <div className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-4">
      {/* Header & Authoritative IST Clock */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
        <div>
          <h3 className="font-title font-semibold text-sm text-on-surface flex items-center gap-1.5">
            <CalendarIcon className="w-4 h-4 text-primary" />
            <span>
              {isOr
                ? 'ତାଜା ପ୍ରସ୍ତୁତି ଓ ଡେଲିଭରି/ପିକଅପ୍ କ୍ୟାଲେଣ୍ଡର୍'
                : 'Select Preparation & Delivery / Pickup Schedule'}
            </span>
          </h3>
          <p className="text-[11px] text-on-surface-variant">
            Timezone: <strong>Asia/Kolkata (IST)</strong>{' '}
            {calState.istNow ? `• Server Now: ${calState.istNow.dateStr} ${calState.istNow.time24} IST` : ''}{' '}
            • Min advance: {calState.minAdvanceMinutes} mins
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadMonth(yearMonth)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant text-[11px] font-semibold hover:bg-surface-container-low cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${calState.loading || slotsState.loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Slots</span>
        </button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setYearMonth((ym) => shiftYearMonth(ym, -1))}
          aria-label="Previous month"
          className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-headline font-bold text-base text-on-surface">
          {formatMonthTitle(yearMonth, language)}
        </span>
        <button
          type="button"
          onClick={() => setYearMonth((ym) => shiftYearMonth(ym, 1))}
          aria-label="Next month"
          className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Calendar Month Grid */}
      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
        {weekdays.map((wd) => (
          <div key={wd} className="font-semibold text-on-surface-variant py-1">
            {wd}
          </div>
        ))}

        {calState.cells.map((cell) => {
          if (cell.empty) {
            return <div key={cell.key} className="h-12" />
          }
          const isSelected = cell.dateStr === selectedDate
          const hasFestival = Boolean(cell.festivalNameEn)
          let cellCls = 'border-outline-variant/60 bg-surface-container-low/50 text-on-surface-variant/45 cursor-not-allowed'
          if (isSelected) {
            cellCls = 'border-2 border-primary bg-primary text-on-primary font-bold shadow-xs cursor-pointer'
          } else if (cell.selectable) {
            cellCls = 'border-primary/40 bg-primary-container/20 text-on-surface hover:border-primary cursor-pointer font-medium'
          } else if (cell.status === 'fully_booked' || cell.status === 'insufficient_capacity') {
            cellCls = 'border-secondary/40 bg-secondary-container/30 text-secondary cursor-not-allowed'
          } else if (cell.status === 'holiday' || cell.status === 'closed') {
            cellCls = 'border-outline-variant bg-surface-container text-on-surface-variant/65 cursor-not-allowed'
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={!cell.selectable}
              title={
                cell.festivalNameEn ||
                cell.holidayLabel ||
                (cell.selectable ? `${cell.remainingCapacity} remaining` : cell.status)
              }
              onClick={() => onSelectSchedule?.({ date: cell.dateStr, dayInfo: cell, slot: null })}
              className={`h-12 rounded-xl border flex flex-col items-center justify-center p-0.5 transition-colors ${cellCls} ${
                cell.isToday && !isSelected ? 'ring-2 ring-tertiary' : ''
              }`}
            >
              <span className="tabular-nums text-xs leading-none">{cell.dayNum}</span>
              {hasFestival ? (
                <Sparkles className="w-2.5 h-2.5 text-tertiary mt-0.5" aria-hidden="true" />
              ) : cell.selectable ? (
                <span className="text-[9px] opacity-80 tabular-nums leading-none mt-0.5">
                  {cell.remainingCapacity} left
                </span>
              ) : cell.status === 'holiday' || cell.status === 'closed' ? (
                <span className="text-[8px] leading-none mt-0.5">Closed</span>
              ) : null}
            </button>
          )
        })}
      </div>

      {/* Legend + Selected Festival / Holiday Context */}
      <div className="flex flex-wrap items-center gap-3 text-[10px] text-on-surface-variant">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded bg-primary-container border border-primary/50" /> Available
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded ring-2 ring-tertiary" /> Today (IST)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded bg-secondary-container border border-secondary/40" /> Full / Low Cap
        </span>
        <span className="inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-tertiary" /> Odisha Festival
        </span>
      </div>

      {selectedDayInfo?.festivalNameEn ? (
        <div className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-3 py-2 text-xs text-on-tertiary-container">
          Festival Date: <strong>{isOr && selectedDayInfo.festivalNameOr ? selectedDayInfo.festivalNameOr : selectedDayInfo.festivalNameEn}</strong> — advance festive production schedule active.
        </div>
      ) : null}

      {/* Dynamic Time Slots for Selected Date */}
      {selectedDate ? (
        <div className="space-y-2.5 pt-2 border-t border-outline-variant">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-on-surface flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>
                {fulfillmentMethod === 'pickup'
                  ? `Pickup Time Slots on ${selectedDate} (IST)`
                  : `Delivery Production Slots on ${selectedDate} (IST)`}
              </span>
            </span>
            {selectedDayInfo ? (
              <span className="text-on-surface-variant tabular-nums">
                Day remaining: {selectedDayInfo.remainingCapacity}
              </span>
            ) : null}
          </div>

          {slotsState.slots.length === 0 ? (
            <p className="text-xs text-secondary">
              No active production slots remaining on {selectedDate}. Please select another date.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {slotsState.slots.map((slot) => {
                const isChosen =
                  selectedSlot &&
                  (selectedSlot.slotId
                    ? selectedSlot.slotId === slot.slotId
                    : selectedSlot.slotLabel === slot.slotLabel)

                return (
                  <button
                    key={slot.slotId || slot.slotLabel}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => onSelectSchedule?.({ date: selectedDate, dayInfo: selectedDayInfo, slot })}
                    className={`p-3 rounded-xl border text-left text-xs transition-colors space-y-1 ${
                      isChosen
                        ? 'border-2 border-primary bg-primary-container/25'
                        : slot.available
                          ? 'border-outline-variant bg-surface hover:border-primary cursor-pointer'
                          : 'border-outline-variant/60 bg-surface-container-low opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-on-surface tabular-nums">{slot.slotLabel}</span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          slot.available
                            ? 'bg-primary-container text-on-primary-container'
                            : 'bg-secondary-container text-secondary'
                        }`}
                      >
                        {slot.available
                          ? `${slot.remainingCapacity} left`
                          : SLOT_UNAVAIL_REASONS[slot.reason] || 'Unavailable'}
                      </span>
                    </div>
                    {slot.available ? (
                      <p className="text-[10px] text-on-surface-variant">
                        Ready: ~{formatIstDateTime(slot.prepCompleteAt, language)} •{' '}
                        {fulfillmentMethod === 'pickup'
                          ? 'Pickup (0 travel)'
                          : `Est. Arrival: ~${formatIstDateTime(slot.estimatedArrivalAt, language)}`}
                      </p>
                    ) : null}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
