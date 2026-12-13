import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  buildHourlySlotsFromWorkingHours,
  buildIstMonthCalendarGrid,
  DEFAULT_WEEKLY_HOURS,
  evaluateCalendarMonthDays,
  evaluateDateSlots,
  getServerAnchoredIstNow,
  utcMsToIstParts,
} from '../utils/istCalendarUtils'
import { dispatchMtoEmailNotification } from './mtoFulfilmentService'

let cachedServerIst = { serverUtcIso: null, syncedAtMs: null }

export async function fetchServerIstNow() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('get_ist_server_now')
      if (!error && data?.server_utc_iso) {
        cachedServerIst = { serverUtcIso: data.server_utc_iso, syncedAtMs: Date.now() }
        return {
          ...getServerAnchoredIstNow(cachedServerIst.serverUtcIso, cachedServerIst.syncedAtMs),
          source: 'server_ist_rpc',
        }
      }
    } catch {
      // Fall back to UTC+05:30 anchor if RPC is not deployed yet
    }
  }
  if (cachedServerIst.serverUtcIso) {
    return {
      ...getServerAnchoredIstNow(cachedServerIst.serverUtcIso, cachedServerIst.syncedAtMs),
      source: 'server_ist_cached',
    }
  }
  return { ...utcMsToIstParts(Date.now()), source: 'utc_ist_offset' }
}

function isMissingTableOrRpc(error) {
  const msg = String(error?.message || '').toLowerCase()
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST202' ||
    error?.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the function') ||
    msg.includes('schema cache')
  )
}

export async function fetchBuyerCalendarAvailability({
  shgId,
  productId,
  quantity = 1,
  yearMonth,
  productMeta = {},
}) {
  const istNow = await fetchServerIstNow()
  const safeYm = yearMonth || istNow.yearMonth
  const monthStart = `${safeYm}-01`

  if (isSupabaseConfigured && supabase && shgId && productId) {
    try {
      const { data, error } = await supabase.rpc('get_mto_shg_calendar_availability', {
        p_shg_id: shgId,
        p_product_id: productId,
        p_quantity: Math.max(1, Number(quantity) || 1),
        p_month_start: monthStart,
      })
      if (!error && data?.ok && Array.isArray(data.days)) {
        const dayMap = new Map(data.days.map((d) => [d.date, d]))
        const cells = buildIstMonthCalendarGrid(safeYm).map((cell) => {
          if (cell.empty) return cell
          const d = dayMap.get(cell.dateStr)
          if (!d) return { ...cell, status: 'outside_window', selectable: false }
          return {
            ...cell,
            status: d.status,
            selectable: Boolean(d.selectable),
            dailyCapacity: Number(d.daily_capacity) || 0,
            remainingCapacity: Number(d.remaining_capacity) || 0,
            isToday: Boolean(d.is_today),
            holidayLabel: d.holiday_label || '',
            festivalNameEn: d.festival_name_en || '',
            festivalNameOr: d.festival_name_or || '',
            openTime: String(d.open_time || '08:00').slice(0, 5),
            closeTime: String(d.close_time || '19:00').slice(0, 5),
          }
        })
        return {
          ok: true,
          source: 'supabase_rpc',
          istNow,
          minAdvanceMinutes: Number(data.min_advance_minutes) || 60,
          maxAdvanceDays: Number(data.max_advance_days) || 30,
          cells,
        }
      }
    } catch {
      // Fall through cleanly
    }

    // Direct table fallback preserving working hours, holidays, capacity & festivals
    const [whRes, excRes, capRes, festRes] = await Promise.all([
      supabase.from('shg_working_hours').select('*').eq('shg_id', shgId),
      supabase
        .from('shg_calendar_exceptions')
        .select('*')
        .eq('shg_id', shgId)
        .gte('exception_date', monthStart),
      supabase
        .from('shg_production_capacity')
        .select('*')
        .eq('shg_id', shgId)
        .eq('product_id', productId)
        .gte('capacity_date', monthStart)
        .is('slot_id', null),
      supabase.from('festivals').select('*').eq('is_verified', true),
    ])

    const workingHoursByDow = {}
    if (!whRes.error && Array.isArray(whRes.data)) {
      for (const r of whRes.data) {
        workingHoursByDow[r.day_of_week] = {
          isOpen: r.is_open !== false,
          openTime: String(r.open_time || '08:00').slice(0, 5),
          closeTime: String(r.close_time || '19:00').slice(0, 5),
        }
      }
    }

    const exceptionsByDate = {}
    if (!excRes.error && Array.isArray(excRes.data)) {
      for (const e of excRes.data) {
        exceptionsByDate[e.exception_date] = e
      }
    }

    const capacityByDate = {}
    if (!capRes.error && Array.isArray(capRes.data)) {
      for (const c of capRes.data) {
        capacityByDate[c.capacity_date] = c
      }
    }

    const festivalsByDate = {}
    if (!festRes.error && Array.isArray(festRes.data)) {
      for (const f of festRes.data) {
        festivalsByDate[f.festival_date] = f
      }
    }

    const cells = evaluateCalendarMonthDays({
      yearMonth: safeYm,
      istNowParts: istNow,
      quantity,
      dailyDefaultCapacity: Number(productMeta.dailyProductionCapacity ?? productMeta.stock ?? 25),
      minAdvanceMinutes: Number(productMeta.minimumAdvanceOrderMinutes ?? 60),
      maxAdvanceDays: 30,
      workingHoursByDow,
      exceptionsByDate,
      capacityByDate,
      festivalsByDate,
    })

    return {
      ok: true,
      source: 'supabase_fallback',
      istNow,
      minAdvanceMinutes: Number(productMeta.minimumAdvanceOrderMinutes ?? 60),
      maxAdvanceDays: 30,
      cells,
    }
  }

  return {
    ok: true,
    source: 'local_evaluator',
    istNow,
    minAdvanceMinutes: Number(productMeta.minimumAdvanceOrderMinutes ?? 60),
    maxAdvanceDays: 30,
    cells: evaluateCalendarMonthDays({
      yearMonth: safeYm,
      istNowParts: istNow,
      quantity,
      dailyDefaultCapacity: Number(productMeta.dailyProductionCapacity ?? 25),
    }),
  }
}

export async function fetchBuyerDateSlots({
  shgId,
  productId,
  quantity = 1,
  targetDate,
  fulfillmentMethod = 'delivery',
  distanceKm = null,
  productMeta = {},
  dayInfo = null,
}) {
  const istNow = await fetchServerIstNow()
  const safeDate = targetDate || istNow.dateStr

  if (isSupabaseConfigured && supabase && shgId && productId) {
    try {
      const { data, error } = await supabase.rpc('get_mto_date_slots', {
        p_shg_id: shgId,
        p_product_id: productId,
        p_quantity: Math.max(1, Number(quantity) || 1),
        p_target_date: safeDate,
        p_fulfillment_method: fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery',
        p_distance_km: distanceKm !== null && distanceKm !== undefined ? Number(distanceKm) : null,
      })

      if (!error && data?.ok && Array.isArray(data.slots)) {
        const rawSlots = data.slots
        if (rawSlots.length > 0) {
          return {
            ok: true,
            source: 'supabase_rpc',
            istNow,
            slots: rawSlots.map((s) => ({
              slotId: s.slot_id,
              slotLabel: s.slot_label,
              startTime24: s.start_time_24,
              endTime24: s.end_time_24,
              slotStartAt: s.slot_start_at,
              slotEndAt: s.slot_end_at,
              remainingCapacity: Number(s.remaining_capacity ?? 0),
              available: Boolean(s.available),
              reason: s.reason || '',
              prepStartAt: s.prep_start_at,
              prepCompleteAt: s.prep_complete_at,
              estimatedDispatchAt: s.estimated_dispatch_at,
              estimatedArrivalAt: s.estimated_arrival_at,
              prepMinutes: Number(s.prep_minutes) || 120,
              handlingMinutes: Number(s.handling_minutes) || 20,
              travelMinutes: Number(s.travel_minutes) || 0,
              totalDurationMinutes: Number(s.total_duration_minutes) || 140,
            })),
          }
        }
      }
    } catch {
      // Fall through cleanly
    }

    const { data: dbSlots } = await supabase
      .from('shg_production_slots')
      .select('*')
      .eq('shg_id', shgId)
      .eq('is_active', true)
      .order('start_time', { ascending: true })

    const rawSlots =
      Array.isArray(dbSlots) && dbSlots.length > 0
        ? dbSlots.filter((s) => !s.product_id || s.product_id === productId).map((s) => ({
            id: s.id,
            slotLabel: s.slot_label,
            startTime24: String(s.start_time || '09:00').slice(0, 5),
            endTime24: String(s.end_time || '10:00').slice(0, 5),
            maxCapacity: Number(s.max_capacity ?? 25),
            maxOrdersPerSlot: Number(s.max_orders_per_slot ?? 15),
            minAdvanceMinutes: Number(s.min_advance_minutes ?? 60),
          }))
        : buildHourlySlotsFromWorkingHours(
            dayInfo?.openTime || '09:00',
            dayInfo?.closeTime || '18:00',
            dayInfo?.remainingCapacity ?? Number(productMeta.dailyProductionCapacity ?? 25)
          )

    return {
      ok: true,
      source: 'supabase_fallback',
      istNow,
      slots: evaluateDateSlots({
        targetDate: safeDate,
        istNowParts: istNow,
        slots: rawSlots,
        quantity,
        dayRemainingCapacity: dayInfo?.remainingCapacity ?? Number(productMeta.dailyProductionCapacity ?? 25),
        prepMinutesBase: Number(productMeta.prepMinutes ?? productMeta.preparationTimeMinutes ?? 120),
        extraPrepPerUnit: Number(productMeta.additionalPrepMinutesPerUnit ?? 15),
        minAdvanceMinutes: Number(productMeta.minimumAdvanceOrderMinutes ?? 60),
        fulfillmentMethod,
        distanceKm,
      }),
    }
  }

  const baseSlots = buildHourlySlotsFromWorkingHours('09:00', '18:00', 25)
  return {
    ok: true,
    source: 'local_evaluator',
    istNow,
    slots: evaluateDateSlots({
      targetDate: safeDate,
      istNowParts: istNow,
      slots: baseSlots,
      quantity,
      fulfillmentMethod,
      distanceKm,
    }),
  }
}

export async function fetchSellerCalendarConfig(shgId) {
  const istNow = await fetchServerIstNow()
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { istNow, workingHours: DEFAULT_WEEKLY_HOURS, exceptions: [], festivals: [], schemaReady: false }
  }

  const [whRes, excRes, festRes] = await Promise.all([
    supabase.from('shg_working_hours').select('*').eq('shg_id', shgId).order('day_of_week'),
    supabase
      .from('shg_calendar_exceptions')
      .select('*')
      .eq('shg_id', shgId)
      .gte('exception_date', istNow.dateStr)
      .order('exception_date'),
    supabase
      .from('festivals')
      .select('id, slug, name_en, name_or, festival_date, year, prep_window_days, is_verified')
      .gte('festival_date', istNow.dateStr)
      .order('festival_date'),
  ])

  const whMap = new Map((Array.isArray(whRes.data) ? whRes.data : []).map((r) => [r.day_of_week, r]))
  const workingHours = DEFAULT_WEEKLY_HOURS.map((def) => {
    const row = whMap.get(def.dayOfWeek)
    return row
      ? {
          dayOfWeek: row.day_of_week,
          isOpen: Boolean(row.is_open),
          openTime: String(row.open_time || '08:00').slice(0, 5),
          closeTime: String(row.close_time || '19:00').slice(0, 5),
        }
      : def
  })

  return {
    istNow,
    schemaReady: !isMissingTableOrRpc(whRes.error),
    workingHours,
    exceptions: Array.isArray(excRes.data) ? excRes.data : [],
    festivals: Array.isArray(festRes.data) ? festRes.data : [],
  }
}

export async function saveShgWorkingHours(shgId, weeklyHours) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return { ok: false, error: 'Supabase & active SHG required.' }
  }
  const rows = (Array.isArray(weeklyHours) ? weeklyHours : DEFAULT_WEEKLY_HOURS).map((d) => ({
    shg_id: shgId,
    day_of_week: Number(d.dayOfWeek),
    is_open: Boolean(d.isOpen),
    open_time: `${String(d.openTime || '08:00').slice(0, 5)}:00`,
    close_time: `${String(d.closeTime || '19:00').slice(0, 5)}:00`,
    updated_at: new Date().toISOString(),
  }))
  const { error } = await supabase
    .from('shg_working_hours')
    .upsert(rows, { onConflict: 'shg_id,day_of_week' })
  return error ? { ok: false, error: error.message } : { ok: true }
}

export async function upsertShgCalendarException({
  shgId,
  exceptionDate,
  exceptionType = 'holiday',
  label = '',
  specialDailyCapacity = null,
  festivalId = null,
}) {
  if (!isSupabaseConfigured || !supabase || !shgId || !exceptionDate) {
    return { ok: false, error: 'Date and active SHG are required.' }
  }
  const { data, error } = await supabase
    .from('shg_calendar_exceptions')
    .upsert(
      {
        shg_id: shgId,
        exception_date: exceptionDate,
        exception_type: exceptionType,
        label: String(label || '').trim(),
        festival_id: festivalId || null,
        special_daily_capacity:
          specialDailyCapacity !== null && specialDailyCapacity !== ''
            ? Math.max(0, Number(specialDailyCapacity) || 0)
            : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'shg_id,exception_date' }
    )
    .select('*')
    .single()
  return error ? { ok: false, error: error.message } : { ok: true, row: data }
}

export async function deleteShgCalendarException(exceptionId) {
  if (!isSupabaseConfigured || !supabase || !exceptionId) return { ok: false }
  const { error } = await supabase.from('shg_calendar_exceptions').delete().eq('id', exceptionId)
  return { ok: !error, error: error?.message }
}

export async function rescheduleMtoSellerOrder({
  shgOrderId,
  newDeliveryDate,
  newSlotId = null,
  newSlotLabel = '',
  reason = '',
}) {
  if (!isSupabaseConfigured || !supabase || !shgOrderId || !newDeliveryDate) {
    return { ok: false, error: 'Order ID and new date are required.' }
  }
  const { data, error } = await supabase.rpc('reschedule_mto_shg_order', {
    p_shg_order_id: shgOrderId,
    p_new_delivery_date: newDeliveryDate,
    p_new_slot_id: newSlotId || null,
    p_new_slot_label: newSlotLabel || '',
    p_reason: String(reason || '').trim(),
  })

  if (error || !data?.ok) {
    return { ok: false, error: error?.message || 'Unable to reschedule order.' }
  }

  if (data.customerEmail) {
    dispatchMtoEmailNotification({
      toEmail: data.customerEmail,
      subject: `UDYAMINI Order #${data.orderNumber} Rescheduled (${newDeliveryDate} IST)`,
      htmlBody: `<p>Namaskar ${data.customerName || ''},</p><p><strong>${data.shgName}</strong> updated your Made-to-Order preparation/delivery schedule to <strong>${newDeliveryDate}</strong> (${data.slotLabel || 'Standard slot'} IST).</p>${
        reason ? `<p>Reason: ${reason}</p>` : ''
      }`,
    })
  }
  return { ok: true, data }
}
