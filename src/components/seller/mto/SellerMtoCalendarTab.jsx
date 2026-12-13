import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'
import {
  deleteShgCalendarException,
  fetchSellerCalendarConfig,
  rescheduleMtoSellerOrder,
  saveShgWorkingHours,
  upsertShgCalendarException,
} from '../../../services/mtoCalendarService'
import {
  addDaysToIstDate,
  buildIstMonthCalendarGrid,
  DEFAULT_WEEKLY_HOURS,
  formatMonthTitle,
  shiftYearMonth,
  utcMsToIstParts,
  WEEKDAY_NAMES_EN,
  WEEKDAY_NAMES_OR,
} from '../../../utils/istCalendarUtils'

/**
 * Seller Made-to-Order Calendar, Working Hours, Holidays/Festivals & Rescheduling tab (/seller/mto-orders).
 */
export function SellerMtoCalendarTab({
  shgId,
  orders = [],
  capacitySchedule = [],
  onDataChanged,
  onFeedback,
  onError,
}) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const weekdays = isOr ? WEEKDAY_NAMES_OR : WEEKDAY_NAMES_EN

  const [istNow] = useState(() => utcMsToIstParts(Date.now()))
  const [viewMode, setViewMode] = useState('monthly') // 'daily' | 'weekly' | 'monthly'
  const [yearMonth, setYearMonth] = useState(istNow.yearMonth)
  const [selectedDate, setSelectedDate] = useState(istNow.dateStr)

  const [workingHours, setWorkingHours] = useState(DEFAULT_WEEKLY_HOURS)
  const [exceptions, setExceptions] = useState([])
  const [festivals, setFestivals] = useState([])
  const [schemaReady, setSchemaReady] = useState(true)

  const [excForm, setExcForm] = useState({
    exceptionDate: istNow.dateStr,
    exceptionType: 'holiday',
    label: '',
    specialDailyCapacity: '',
    festivalId: '',
  })

  const [reschedulingOrderId, setReschedulingOrderId] = useState('')
  const [rescheduleForm, setRescheduleForm] = useState({
    newDeliveryDate: istNow.dateStr,
    newSlotLabel: '09:00 AM – 10:00 AM',
    reason: '',
  })

  const loadConfig = useCallback(async () => {
    if (!shgId) return
    const res = await fetchSellerCalendarConfig(shgId)
    setWorkingHours(res.workingHours || DEFAULT_WEEKLY_HOURS)
    setExceptions(res.exceptions || [])
    setFestivals(res.festivals || [])
    setSchemaReady(res.schemaReady !== false)
  }, [shgId])

  useEffect(() => {
    if (!shgId) return undefined
    let active = true
    fetchSellerCalendarConfig(shgId).then((res) => {
      if (!active) return
      setWorkingHours(res.workingHours || DEFAULT_WEEKLY_HOURS)
      setExceptions(res.exceptions || [])
      setFestivals(res.festivals || [])
      setSchemaReady(res.schemaReady !== false)
    })
    return () => {
      active = false
    }
  }, [shgId])

  const ordersByDate = useMemo(() => {
    const map = new Map()
    for (const o of orders) {
      const d =
        o.delivery_date ||
        o.preparation_date ||
        (o.created_at ? utcMsToIstParts(Date.parse(o.created_at)).dateStr : istNow.dateStr)
      if (!map.has(d)) map.set(d, [])
      map.get(d).push(o)
    }
    return map
  }, [orders, istNow.dateStr])

  const excByDate = useMemo(() => new Map(exceptions.map((e) => [e.exception_date, e])), [exceptions])
  const festByDate = useMemo(() => new Map(festivals.map((f) => [f.festival_date, f])), [festivals])
  const capByDate = useMemo(() => {
    const m = new Map()
    for (const c of capacitySchedule) {
      if (!m.has(c.capacity_date)) m.set(c.capacity_date, c)
    }
    return m
  }, [capacitySchedule])

  const monthCells = useMemo(() => buildIstMonthCalendarGrid(yearMonth), [yearMonth])
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToIstDate(istNow.dateStr, i)),
    [istNow.dateStr]
  )

  const handleSaveWorkingHours = async () => {
    onError?.('')
    onFeedback?.('')
    const res = await saveShgWorkingHours(shgId, workingHours)
    if (!res.ok) {
      onError?.(res.error)
      return
    }
    onFeedback?.('Weekly SHG working hours saved (Asia/Kolkata IST).')
    await loadConfig()
  }

  const handleAddException = async (e) => {
    e.preventDefault()
    onError?.('')
    onFeedback?.('')
    const res = await upsertShgCalendarException({ shgId, ...excForm })
    if (!res.ok) {
      onError?.(res.error)
      return
    }
    onFeedback?.(`Saved calendar exception for ${excForm.exceptionDate}.`)
    await loadConfig()
  }

  const handleDeleteException = async (id) => {
    const res = await deleteShgCalendarException(id)
    if (res.ok) {
      await loadConfig()
    }
  }

  const handleConfirmReschedule = async (shgOrderId) => {
    onError?.('')
    onFeedback?.('')
    const res = await rescheduleMtoSellerOrder({
      shgOrderId,
      ...rescheduleForm,
    })
    if (!res.ok) {
      onError?.(res.error)
      return
    }
    setReschedulingOrderId('')
    onFeedback?.(`Order rescheduled to ${rescheduleForm.newDeliveryDate} (IST) & customer notified.`)
    await onDataChanged?.()
  }

  const selectedDayOrders = ordersByDate.get(selectedDate) || []

  return (
    <div className="space-y-6">
      {!schemaReady ? (
        <div className="rounded-xl border border-mustard/60 bg-tertiary-container/45 px-4 py-3 text-xs text-on-tertiary-container">
          Apply SQL migration <code>20261213_mto_ist_calendar_and_slots.sql</code> in Supabase to persist custom working hours and calendar exceptions.
        </div>
      ) : null}

      {/* Schedule Explorer (Daily / Weekly / Monthly IST) */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-semibold text-xl flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-primary" />
              <span>Made-to-Order Production Calendar (Asia/Kolkata IST)</span>
            </h2>
            <p className="text-xs text-on-surface-variant">
              Today (IST): {istNow.dateStr} • Click any date to inspect orders, prep deadlines, or reschedule safely.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {['daily', 'weekly', 'monthly'].map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => setViewMode(vm)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  viewMode === vm
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant bg-surface-container-low text-on-surface'
                }`}
              >
                {vm}
              </button>
            ))}
          </div>
        </div>

        {viewMode === 'monthly' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setYearMonth((ym) => shiftYearMonth(ym, -1))}
                className="p-1.5 rounded-lg border border-outline-variant cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-title font-bold text-base">{formatMonthTitle(yearMonth, language)}</span>
              <button
                type="button"
                onClick={() => setYearMonth((ym) => shiftYearMonth(ym, 1))}
                className="p-1.5 rounded-lg border border-outline-variant cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {weekdays.map((wd) => (
                <div key={wd} className="font-semibold text-on-surface-variant py-1">
                  {wd}
                </div>
              ))}
              {monthCells.map((cell) => {
                if (cell.empty) return <div key={cell.key} className="h-14" />
                const dayOrds = ordersByDate.get(cell.dateStr) || []
                const exc = excByDate.get(cell.dateStr)
                const fest = festByDate.get(cell.dateStr)
                const cap = capByDate.get(cell.dateStr)
                const isSel = cell.dateStr === selectedDate

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`h-14 rounded-xl border p-1 flex flex-col items-center justify-between text-left cursor-pointer ${
                      isSel
                        ? 'border-2 border-primary bg-primary-container/25'
                        : exc?.exception_type === 'holiday' || exc?.exception_type === 'temporary_closure'
                          ? 'border-secondary/40 bg-secondary-container/25'
                          : 'border-outline-variant bg-surface hover:border-primary/60'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[11px]">
                      <span className="font-bold tabular-nums">{cell.dayNum}</span>
                      {fest ? <Sparkles className="w-3 h-3 text-tertiary" /> : null}
                    </div>
                    <div className="w-full flex flex-wrap gap-1 text-[9px] leading-none">
                      {dayOrds.length > 0 ? (
                        <span className="px-1 py-0.5 rounded bg-primary text-on-primary font-semibold">
                          {dayOrds.length} ord
                        </span>
                      ) : null}
                      {cap ? (
                        <span className="text-on-surface-variant tabular-nums">
                          {Math.max(0, cap.daily_capacity - cap.committed_quantity)} left
                        </span>
                      ) : null}
                      {exc && !dayOrds.length ? (
                        <span className="text-secondary truncate">{exc.exception_type}</span>
                      ) : null}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : viewMode === 'weekly' ? (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
            {weekDates.map((d) => {
              const dayOrds = ordersByDate.get(d) || []
              const exc = excByDate.get(d)
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer ${
                    selectedDate === d ? 'border-2 border-primary bg-primary-container/20' : 'border-outline-variant'
                  }`}
                >
                  <p className="text-xs font-bold tabular-nums">{d}</p>
                  <p className="text-[11px] text-primary font-semibold">{dayOrds.length} MTO order(s)</p>
                  {exc ? <p className="text-[10px] text-secondary">{exc.label || exc.exception_type}</p> : null}
                </button>
              )
            })}
          </div>
        ) : null}

        {/* Selected Date Agenda & Authorized Rescheduling */}
        <div className="pt-3 border-t border-outline-variant space-y-2.5">
          <h3 className="font-title font-semibold text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            <span>Schedule for {selectedDate} (IST) — {selectedDayOrders.length} Order(s)</span>
          </h3>

          {selectedDayOrders.length === 0 ? (
            <p className="text-xs text-on-surface-variant">No Made-to-Order orders scheduled on {selectedDate}.</p>
          ) : (
            <div className="space-y-2">
              {selectedDayOrders.map((ord) => {
                const isDelayed =
                  ord.prep_deadline_at &&
                  Date.parse(ord.prep_deadline_at) < istNow.utcMs &&
                  ['requested', 'accepted', 'preparing'].includes(ord.mto_status || 'requested')
                const canReschedule = ['requested', 'accepted', 'preparing'].includes(ord.mto_status || 'requested')

                return (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-outline-variant bg-surface-container-low p-3 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className="font-bold text-primary tabular-nums">#{ord.shg_order_number}</span>{' '}
                        <span className="font-semibold">
                          • {ord.order_items?.[0]?.quantity || 1} × {ord.order_items?.[0]?.product_name_en || 'Item'}
                        </span>
                        <p className="text-on-surface-variant">
                          Slot: {ord.slot_label || 'Default Batch'} ({ord.schedule_timezone || 'Asia/Kolkata'}) • Method: {ord.fulfillment_method || 'delivery'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isDelayed ? (
                          <span className="inline-flex items-center gap-1 text-error font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" /> Delayed
                          </span>
                        ) : null}
                        {canReschedule ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReschedulingOrderId(ord.id)
                              setRescheduleForm({
                                newDeliveryDate: ord.delivery_date || selectedDate,
                                newSlotLabel: ord.slot_label || '09:00 AM – 10:00 AM',
                                reason: '',
                              })
                            }}
                            className="px-2.5 py-1 rounded-lg border border-primary text-primary font-semibold cursor-pointer"
                          >
                            Reschedule & Notify Buyer
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {reschedulingOrderId === ord.id ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
                        <input
                          type="date"
                          value={rescheduleForm.newDeliveryDate}
                          onChange={(e) => setRescheduleForm({ ...rescheduleForm, newDeliveryDate: e.target.value })}
                          className="h-8 px-2 rounded border border-outline-variant bg-surface text-xs"
                        />
                        <input
                          type="text"
                          value={rescheduleForm.newSlotLabel}
                          onChange={(e) => setRescheduleForm({ ...rescheduleForm, newSlotLabel: e.target.value })}
                          placeholder="Slot e.g. 11:00 AM – 12:00 PM"
                          className="h-8 px-2 rounded border border-outline-variant bg-surface text-xs"
                        />
                        <input
                          type="text"
                          value={rescheduleForm.reason}
                          onChange={(e) => setRescheduleForm({ ...rescheduleForm, reason: e.target.value })}
                          placeholder="Reason for buyer notification..."
                          className="flex-1 min-w-[160px] h-8 px-2 rounded border border-outline-variant bg-surface text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmReschedule(ord.id)}
                          className="px-3 py-1 rounded bg-primary text-on-primary font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setReschedulingOrderId('')}
                          className="px-2 py-1 rounded border border-outline-variant cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* SHG Weekly Working Hours */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-title font-semibold text-base">Weekly Kitchen Working Hours (IST)</h3>
          <button
            type="button"
            onClick={handleSaveWorkingHours}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Working Hours</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {workingHours.map((day) => (
            <div key={day.dayOfWeek} className="rounded-xl border border-outline-variant p-3 space-y-2">
              <label className="flex items-center justify-between font-semibold cursor-pointer">
                <span>{WEEKDAY_NAMES_EN[day.dayOfWeek]}</span>
                <input
                  type="checkbox"
                  checked={day.isOpen}
                  onChange={(e) =>
                    setWorkingHours((prev) =>
                      prev.map((row) =>
                        row.dayOfWeek === day.dayOfWeek ? { ...row, isOpen: e.target.checked } : row
                      )
                    )
                  }
                  className="accent-primary"
                />
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  disabled={!day.isOpen}
                  value={day.openTime}
                  onChange={(e) =>
                    setWorkingHours((prev) =>
                      prev.map((row) =>
                        row.dayOfWeek === day.dayOfWeek ? { ...row, openTime: e.target.value } : row
                      )
                    )
                  }
                  className="flex-1 h-8 px-2 rounded border border-outline-variant bg-surface-container-low disabled:opacity-50"
                />
                <span>–</span>
                <input
                  type="time"
                  disabled={!day.isOpen}
                  value={day.closeTime}
                  onChange={(e) =>
                    setWorkingHours((prev) =>
                      prev.map((row) =>
                        row.dayOfWeek === day.dayOfWeek ? { ...row, closeTime: e.target.value } : row
                      )
                    )
                  }
                  className="flex-1 h-8 px-2 rounded border border-outline-variant bg-surface-container-low disabled:opacity-50"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Holidays, Closures & Festival Overrides */}
      <form
        onSubmit={handleAddException}
        className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4"
      >
        <h3 className="font-title font-semibold text-base flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>Holidays, Temporary Closures & Festival Capacity Overrides</span>
        </h3>

        {festivals.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {festivals.slice(0, 6).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  setExcForm({
                    exceptionDate: f.festival_date,
                    exceptionType: 'festival_special',
                    label: `${f.name_en} Special`,
                    specialDailyCapacity: '40',
                    festivalId: f.id,
                  })
                }
                className="px-2.5 py-1 rounded-full border border-mustard/60 bg-tertiary-container/40 text-[11px] font-medium cursor-pointer"
              >
                + {f.name_en} ({f.festival_date})
              </button>
            ))}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <input
            type="date"
            value={excForm.exceptionDate}
            onChange={(e) => setExcForm({ ...excForm, exceptionDate: e.target.value })}
            required
            className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low"
          />
          <select
            value={excForm.exceptionType}
            onChange={(e) => setExcForm({ ...excForm, exceptionType: e.target.value })}
            className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low"
          >
            <option value="holiday">Holiday (Closed)</option>
            <option value="temporary_closure">Temporary Closure</option>
            <option value="festival_special">Festival Special Capacity</option>
          </select>
          <input
            type="text"
            value={excForm.label}
            onChange={(e) => setExcForm({ ...excForm, label: e.target.value })}
            placeholder="Reason / Festival Name"
            className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low"
          />
          <input
            type="number"
            min="0"
            value={excForm.specialDailyCapacity}
            onChange={(e) => setExcForm({ ...excForm, specialDailyCapacity: e.target.value })}
            placeholder="Special capacity (optional)"
            className="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-low"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-primary text-on-primary font-semibold cursor-pointer"
          >
            Save Calendar Rule
          </button>
        </div>

        {exceptions.length > 0 ? (
          <div className="space-y-1.5 pt-2">
            {exceptions.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low text-xs"
              >
                <span>
                  <strong className="tabular-nums">{ex.exception_date}</strong> • {ex.exception_type}{' '}
                  {ex.label ? `(${ex.label})` : ''}{' '}
                  {ex.special_daily_capacity !== null ? `• Cap: ${ex.special_daily_capacity}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteException(ex.id)}
                  className="text-error p-1 hover:bg-secondary-container rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </form>
    </div>
  )
}
