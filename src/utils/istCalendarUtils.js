export const IST_TIMEZONE = 'Asia/Kolkata'
const IST_OFFSET_MINUTES = 330 // UTC+05:30 (fixed year-round, no DST)
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000

export const WEEKDAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAY_NAMES_OR = ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି']

export const DEFAULT_WEEKLY_HOURS = [
  { dayOfWeek: 0, isOpen: true, openTime: '08:00', closeTime: '18:00' },
  { dayOfWeek: 1, isOpen: true, openTime: '08:00', closeTime: '19:00' },
  { dayOfWeek: 2, isOpen: true, openTime: '08:00', closeTime: '19:00' },
  { dayOfWeek: 3, isOpen: true, openTime: '08:00', closeTime: '19:00' },
  { dayOfWeek: 4, isOpen: true, openTime: '08:00', closeTime: '19:00' },
  { dayOfWeek: 5, isOpen: true, openTime: '08:00', closeTime: '19:00' },
  { dayOfWeek: 6, isOpen: true, openTime: '08:00', closeTime: '19:00' },
]

export function utcMsToIstParts(utcMs) {
  const safeMs = Number.isFinite(Number(utcMs)) ? Number(utcMs) : Date.now()
  const shifted = new Date(safeMs + IST_OFFSET_MS)
  const year = shifted.getUTCFullYear()
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  const day = String(shifted.getUTCDate()).padStart(2, '0')
  const hour = String(shifted.getUTCHours()).padStart(2, '0')
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0')
  const second = String(shifted.getUTCSeconds()).padStart(2, '0')
  return {
    utcIso: new Date(safeMs).toISOString(),
    utcMs: safeMs,
    dateStr: `${year}-${month}-${day}`,
    yearMonth: `${year}-${month}`,
    time24: `${hour}:${minute}`,
    time24Sec: `${hour}:${minute}:${second}`,
    minutesOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    dayOfWeek: shifted.getUTCDay(),
  }
}

export function getServerAnchoredIstNow(serverUtcIso = null, syncedAtLocalMs = null, currentLocalMs = Date.now()) {
  if (serverUtcIso && syncedAtLocalMs !== null && Number.isFinite(syncedAtLocalMs)) {
    const serverMs = Date.parse(serverUtcIso)
    if (Number.isFinite(serverMs)) {
      const elapsed = Math.max(0, currentLocalMs - syncedAtLocalMs)
      return utcMsToIstParts(serverMs + elapsed)
    }
  }
  return utcMsToIstParts(currentLocalMs)
}

/**
 * Converts an IST wall-clock date (`YYYY-MM-DD`) and 24-hour time (`HH:MM` or `HH:MM:SS`)
 * to an exact UTC ISO 8601 timestamp without ever depending on the client OS timezone.
 */
export function istDateTimeToUtcIso(dateStr, time24Str = '00:00:00') {
  const [y, m, d] = String(dateStr || '').split('-').map(Number)
  const [hh = 0, mm = 0, ss = 0] = String(time24Str || '00:00:00').split(':').map(Number)
  if (!y || !m || !d) return null
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, ss) - IST_OFFSET_MS
  return new Date(utcMs).toISOString()
}

export function addDaysToIstDate(dateStr, deltaDays) {
  const baseIso = istDateTimeToUtcIso(dateStr, '12:00:00')
  if (!baseIso) return dateStr
  const shiftedMs = Date.parse(baseIso) + Number(deltaDays || 0) * 86400000
  return utcMsToIstParts(shiftedMs).dateStr
}

export function getIstDayOfWeek(dateStr) {
  const baseIso = istDateTimeToUtcIso(dateStr, '12:00:00')
  if (!baseIso) return 0
  return utcMsToIstParts(Date.parse(baseIso)).dayOfWeek
}

export function shiftYearMonth(yearMonth, deltaMonths) {
  const [y, m] = String(yearMonth || '').split('-').map(Number)
  if (!y || !m) return utcMsToIstParts(Date.now()).yearMonth
  const d = new Date(Date.UTC(y, m - 1 + deltaMonths, 15))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function formatMonthTitle(yearMonth, language = 'en') {
  const [y, m] = String(yearMonth || '').split('-').map(Number)
  if (!y || !m) return yearMonth
  const utcMs = Date.UTC(y, m - 1, 15)
  return new Intl.DateTimeFormat(language === 'or' ? 'or-IN' : 'en-IN', {
    timeZone: IST_TIMEZONE,
    month: 'long',
    year: 'numeric',
  }).format(new Date(utcMs))
}

export function formatIstTime12(time24) {
  const [hh = 0, mm = 0] = String(time24 || '00:00').split(':').map(Number)
  const suffix = hh >= 12 ? 'PM' : 'AM'
  const h12 = hh % 12 === 0 ? 12 : hh % 12
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${suffix}`
}

export function formatIstTimeRange(start24, end24) {
  return `${formatIstTime12(start24)} – ${formatIstTime12(end24)}`
}

export function formatIstDateTime(isoStr, language = 'en') {
  if (!isoStr) return '—'
  const ms = Date.parse(isoStr)
  if (!Number.isFinite(ms)) return '—'
  return (
    new Intl.DateTimeFormat(language === 'or' ? 'or-IN' : 'en-IN', {
      timeZone: IST_TIMEZONE,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(ms)) + ' IST'
  )
}

export function buildIstMonthCalendarGrid(yearMonth) {
  const [y, m] = String(yearMonth || '').split('-').map(Number)
  if (!y || !m) return []
  const firstDateStr = `${y}-${String(m).padStart(2, '0')}-01`
  const firstDow = getIstDayOfWeek(firstDateStr)
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()

  const cells = []
  for (let i = 0; i < firstDow; i += 1) {
    cells.push({ empty: true, key: `pad-start-${i}` })
  }
  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
    cells.push({
      empty: false,
      key: dateStr,
      dayNum,
      dateStr,
      dayOfWeek: getIstDayOfWeek(dateStr),
    })
  }
  return cells
}

/**
 * Generates standard hourly batch slots inside the SHG's configured open/close hours
 * when no explicit `shg_production_slots` rows exist in the DB yet.
 */
export function buildHourlySlotsFromWorkingHours(openTime24 = '08:00', closeTime24 = '18:00', defaultCapacity = 25) {
  const [openH] = String(openTime24).split(':').map(Number)
  const [closeH] = String(closeTime24).split(':').map(Number)
  const startHour = Math.max(6, Math.min(20, Number.isFinite(openH) ? openH : 9))
  const endHour = Math.max(startHour + 1, Math.min(22, Number.isFinite(closeH) ? closeH : 18))

  const slots = []
  for (let h = startHour; h < endHour; h += 1) {
    const start24 = `${String(h).padStart(2, '0')}:00`
    const end24 = `${String(h + 1).padStart(2, '0')}:00`
    slots.push({
      id: null,
      slotLabel: formatIstTimeRange(start24, end24),
      startTime24: start24,
      endTime24: end24,
      maxCapacity: defaultCapacity,
      maxOrdersPerSlot: 15,
      minAdvanceMinutes: 60,
    })
  }
  return slots
}

/**
 * Pure IST evaluation for every day in a month using real SHG working hours, holidays/exceptions,
 * daily capacity overrides, active bookings, festivals, and advance booking bounds.
 */
export function evaluateCalendarMonthDays({
  yearMonth,
  istNowParts,
  quantity = 1,
  dailyDefaultCapacity = 25,
  minAdvanceMinutes = 60,
  maxAdvanceDays = 30,
  workingHoursByDow = {},
  exceptionsByDate = {},
  capacityByDate = {},
  festivalsByDate = {},
}) {
  const gridCells = buildIstMonthCalendarGrid(yearMonth)
  const maxAllowedDate = addDaysToIstDate(istNowParts.dateStr, maxAdvanceDays)
  const earliestFeasibleMs = istNowParts.utcMs + Math.max(0, Number(minAdvanceMinutes) || 0) * 60000

  return gridCells.map((cell) => {
    if (cell.empty) return cell
    const wh = workingHoursByDow[cell.dayOfWeek] || {
      isOpen: true,
      openTime: '08:00',
      closeTime: '19:00',
    }
    const exc = exceptionsByDate[cell.dateStr] || null
    const capRow = capacityByDate[cell.dateStr] || null
    const fest = festivalsByDate[cell.dateStr] || null

    const effCap =
      capRow?.daily_capacity ?? exc?.special_daily_capacity ?? dailyDefaultCapacity
    const used = (Number(capRow?.committed_quantity) || 0) + (Number(capRow?.reserved_quantity) || 0)
    const remainingCapacity = Math.max(0, Number(effCap) - used)

    const closeIso = istDateTimeToUtcIso(cell.dateStr, wh.closeTime || '19:00')
    const closeMs = closeIso ? Date.parse(closeIso) : 0

    let status = 'available'
    if (cell.dateStr < istNowParts.dateStr) {
      status = 'past'
    } else if (cell.dateStr > maxAllowedDate) {
      status = 'outside_window'
    } else if (
      capRow?.is_holiday ||
      exc?.exception_type === 'holiday' ||
      exc?.exception_type === 'temporary_closure'
    ) {
      status = 'holiday'
    } else if (wh.isOpen === false) {
      status = 'closed'
    } else if (closeMs < earliestFeasibleMs) {
      status = 'advance_cutoff_passed'
    } else if (remainingCapacity <= 0) {
      status = 'fully_booked'
    } else if (remainingCapacity < quantity) {
      status = 'insufficient_capacity'
    }

    return {
      ...cell,
      status,
      selectable: status === 'available',
      dailyCapacity: Number(effCap),
      remainingCapacity,
      isToday: cell.dateStr === istNowParts.dateStr,
      holidayLabel: exc?.label || capRow?.festival_note || '',
      festivalNameEn: fest?.name_en || '',
      festivalNameOr: fest?.name_or || '',
      openTime: wh.openTime || '08:00',
      closeTime: wh.closeTime || '19:00',
    }
  })
}

/**
 * Pure IST evaluation for dynamic time slots on a specific date.
 * Rejects past/expired slots, advance-notice violations, and slots lacking requested quantity capacity.
 * Strictly adds 0 travel minutes for pickup orders.
 */
export function evaluateDateSlots({
  targetDate,
  istNowParts,
  slots = [],
  quantity = 1,
  dayRemainingCapacity = 25,
  prepMinutesBase = 120,
  extraPrepPerUnit = 15,
  minAdvanceMinutes = 60,
  fulfillmentMethod = 'delivery',
  distanceKm = null,
}) {
  const safeQty = Math.max(1, Number(quantity) || 1)
  const prepMinutes =
    Math.max(15, Number(prepMinutesBase) || 120) +
    Math.max(0, safeQty - 1) * Math.max(0, Number(extraPrepPerUnit) || 0)
  const handlingMinutes = 20
  const travelMinutes =
    fulfillmentMethod === 'pickup'
      ? 0
      : distanceKm !== null && distanceKm !== undefined
        ? Math.max(20, Math.round(Number(distanceKm) * 3))
        : 35

  return (Array.isArray(slots) ? slots : []).map((slot) => {
    const start24 = String(slot.startTime24 || slot.start_time || '09:00').slice(0, 5)
    const end24 = String(slot.endTime24 || slot.end_time || '10:00').slice(0, 5)
    const slotStartIso = istDateTimeToUtcIso(targetDate, start24)
    const slotEndIso = istDateTimeToUtcIso(targetDate, end24)
    const slotEndMs = slotEndIso ? Date.parse(slotEndIso) : 0

    const reqAdv = Math.max(Number(minAdvanceMinutes) || 0, Number(slot.minAdvanceMinutes) || 0)
    const earliestSlotEndAllowed = istNowParts.utcMs + reqAdv * 60000

    const usedInSlot = Number(slot.usedQuantity) || 0
    const ordersInSlot = Number(slot.ordersCount) || 0
    const slotMaxCap = Number(slot.maxCapacity ?? dayRemainingCapacity)
    const remainingCapacity = Math.min(dayRemainingCapacity, Math.max(0, slotMaxCap - usedInSlot))

    let available = true
    let reason = ''

    if (targetDate < istNowParts.dateStr || slotEndMs <= istNowParts.utcMs) {
      available = false
      reason = 'slot_expired'
    } else if (slotEndMs < earliestSlotEndAllowed) {
      available = false
      reason = 'advance_notice_not_met'
    } else if (ordersInSlot >= (Number(slot.maxOrdersPerSlot) || 15)) {
      available = false
      reason = 'max_orders_reached'
    } else if (remainingCapacity < safeQty) {
      available = false
      reason = 'insufficient_slot_capacity'
    }

    const prepStartMs = Math.max(
      istNowParts.utcMs,
      slotEndMs - (prepMinutes + handlingMinutes) * 60000
    )
    const prepCompleteMs = prepStartMs + prepMinutes * 60000
    const dispatchMs = prepCompleteMs + handlingMinutes * 60000
    const arrivalMs = dispatchMs + travelMinutes * 60000

    return {
      slotId: slot.id || slot.slotId || null,
      slotLabel: slot.slotLabel || formatIstTimeRange(start24, end24),
      startTime24: start24,
      endTime24: end24,
      slotStartAt: slotStartIso,
      slotEndAt: slotEndIso,
      remainingCapacity,
      available,
      reason,
      prepStartAt: new Date(prepStartMs).toISOString(),
      prepCompleteAt: new Date(prepCompleteMs).toISOString(),
      estimatedDispatchAt: new Date(dispatchMs).toISOString(),
      estimatedArrivalAt: new Date(arrivalMs).toISOString(),
      prepMinutes,
      handlingMinutes,
      travelMinutes,
      totalDurationMinutes: prepMinutes + handlingMinutes + travelMinutes,
    }
  })
}
