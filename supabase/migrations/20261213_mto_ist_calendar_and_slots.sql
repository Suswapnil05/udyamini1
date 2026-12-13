-- UDYAMINI – Accurate IST Date, Time & Production Slot Calendar for Made-to-Order Products
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Integrates with shg_production_slots, shg_production_capacity, made_to_order_reservations, festivals, and shg_orders.
-- Server timezone basis: Asia/Kolkata (IST) with UTC timestamptz storage.

BEGIN;

-- =========================================================
-- 1. EXTEND FESTIVALS FOR CONFIGURABLE ODISHA SCHEDULING
-- =========================================================
INSERT INTO public.festivals (
  slug, name_en, name_or, festival_date, year, region_districts,
  prep_window_days, demand_window_days, priority_category_slugs, is_verified,
  notes_en, notes_or
)
VALUES
  (
    'durga-puja',
    'Durga Puja',
    'ଦୁର୍ଗା ପୂଜା',
    '2027-10-08',
    2027,
    ARRAY['Cuttack', 'Khordha', 'Bhubaneswar', 'Puri', 'All Odisha']::text[],
    14,
    10,
    ARRAY['sweets', 'pitha', 'handloom']::text[],
    true,
    'Sharadiya Durga Puja season with heightened advance bookings for festive sweets and pithas.',
    'ଶାରଦୀୟ ଦୁର୍ଗା ପୂଜା — ପିଠା, ମିଠା ଓ ହସ୍ତତନ୍ତର ଅଧିକ ଚାହିଦା।'
  ),
  (
    'diwali',
    'Diwali',
    'ଦୀପାବଳି',
    '2027-10-29',
    2027,
    ARRAY['All Odisha']::text[],
    14,
    7,
    ARRAY['sweets', 'snacks', 'artifacts', 'handicrafts']::text[],
    true,
    'Festival of lights — elevated demand for festive sweets, snacks, and earthen diyas.',
    'ଦୀପାବଳି — ମିଠା, ଜଳଖିଆ ଓ ମାଟି ଦୀପର ବିଶେଷ ଚାହିଦା।'
  ),
  (
    'makar-sankranti',
    'Makar Sankranti',
    'ମକର ସଂକ୍ରାନ୍ତି',
    '2027-01-14',
    2027,
    ARRAY['All Odisha']::text[],
    10,
    5,
    ARRAY['pitha', 'sweets']::text[],
    true,
    'Harvest festival prioritizing Makar Chaula, Arisa Pitha, Manda, and sesame sweets.',
    'ମକର ସଂକ୍ରାନ୍ତି — ମକର ଚାଉଳ, ଆରିସା, ମଣ୍ଡା ଓ ରାଶି ମିଠାର ବିଶେଷ ଚାହିଦା।'
  )
ON CONFLICT (slug, year) DO NOTHING;

-- =========================================================
-- 2. EXTEND SLOTS & ORDERS WITH IST SCHEDULE METADATA
-- =========================================================
ALTER TABLE public.shg_production_slots
  ADD COLUMN IF NOT EXISTS max_orders_per_slot integer NOT NULL DEFAULT 15 CHECK (max_orders_per_slot >= 1),
  ADD COLUMN IF NOT EXISTS min_advance_minutes integer NOT NULL DEFAULT 60 CHECK (min_advance_minutes >= 0);

ALTER TABLE public.shg_orders
  ADD COLUMN IF NOT EXISTS preparation_date date NULL,
  ADD COLUMN IF NOT EXISTS delivery_date date NULL,
  ADD COLUMN IF NOT EXISTS slot_id uuid NULL REFERENCES public.shg_production_slots(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS slot_label text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS slot_start_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS slot_end_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS schedule_timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS reschedule_reason text NOT NULL DEFAULT '';

-- =========================================================
-- 3. SHG WORKING HOURS, CALENDAR EXCEPTIONS & PREP RULES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.shg_working_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday .. 6 = Saturday
  is_open boolean NOT NULL DEFAULT true,
  open_time time NOT NULL DEFAULT '08:00:00',
  close_time time NOT NULL DEFAULT '19:00:00',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_shg_working_hours_window CHECK (close_time > open_time),
  CONSTRAINT uq_shg_working_hours_day UNIQUE (shg_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS public.shg_calendar_exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  exception_date date NOT NULL,
  exception_type text NOT NULL CHECK (exception_type IN ('holiday', 'temporary_closure', 'festival_special')),
  label text NOT NULL DEFAULT '',
  festival_id uuid NULL REFERENCES public.festivals(id) ON DELETE SET NULL,
  special_daily_capacity integer NULL CHECK (special_daily_capacity IS NULL OR special_daily_capacity >= 0),
  min_advance_minutes_override integer NULL CHECK (min_advance_minutes_override IS NULL OR min_advance_minutes_override >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_shg_calendar_exception_date UNIQUE (shg_id, exception_date)
);

CREATE INDEX IF NOT EXISTS idx_shg_cal_exc_lookup
  ON public.shg_calendar_exceptions (shg_id, exception_date);

CREATE TABLE IF NOT EXISTS public.product_preparation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  prep_minutes_base integer NOT NULL DEFAULT 120 CHECK (prep_minutes_base >= 15),
  extra_prep_minutes_per_unit integer NOT NULL DEFAULT 15 CHECK (extra_prep_minutes_per_unit >= 0),
  min_advance_booking_minutes integer NOT NULL DEFAULT 60 CHECK (min_advance_booking_minutes >= 0),
  max_advance_booking_days integer NOT NULL DEFAULT 30 CHECK (max_advance_booking_days BETWEEN 1 AND 180),
  slot_duration_minutes integer NOT NULL DEFAULT 60 CHECK (slot_duration_minutes BETWEEN 30 AND 480),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_prod_prep_rule UNIQUE (product_id, shg_id)
);

-- =========================================================
-- 4. RLS POLICIES FOR CALENDAR TABLES
-- =========================================================
ALTER TABLE public.shg_working_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shg_calendar_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_preparation_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS shg_working_hours_public_read ON public.shg_working_hours;
CREATE POLICY shg_working_hours_public_read ON public.shg_working_hours
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shgs s
      WHERE s.id = shg_working_hours.shg_id
        AND s.verification_status = 'approved'
        AND s.account_status = 'active'
    )
    OR public.owns_shg(shg_id)
    OR public.is_verified_super_admin()
  );

DROP POLICY IF EXISTS shg_working_hours_owner_manage ON public.shg_working_hours;
CREATE POLICY shg_working_hours_owner_manage ON public.shg_working_hours
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

DROP POLICY IF EXISTS shg_cal_exc_public_read ON public.shg_calendar_exceptions;
CREATE POLICY shg_cal_exc_public_read ON public.shg_calendar_exceptions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shgs s
      WHERE s.id = shg_calendar_exceptions.shg_id
        AND s.verification_status = 'approved'
        AND s.account_status = 'active'
    )
    OR public.owns_shg(shg_id)
    OR public.is_verified_super_admin()
  );

DROP POLICY IF EXISTS shg_cal_exc_owner_manage ON public.shg_calendar_exceptions;
CREATE POLICY shg_cal_exc_owner_manage ON public.shg_calendar_exceptions
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

DROP POLICY IF EXISTS prod_prep_rules_public_read ON public.product_preparation_rules;
CREATE POLICY prod_prep_rules_public_read ON public.product_preparation_rules
  FOR SELECT USING (true);

DROP POLICY IF EXISTS prod_prep_rules_owner_manage ON public.product_preparation_rules;
CREATE POLICY prod_prep_rules_owner_manage ON public.product_preparation_rules
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

-- =========================================================
-- 5. SERVER-AUTHORITATIVE IST CLOCK & CALENDAR RPCS
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_ist_server_now()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'server_utc_iso', pg_catalog.to_char(pg_catalog.now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'ist_date', pg_catalog.to_char(pg_catalog.now() AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD'),
    'ist_time_24', pg_catalog.to_char(pg_catalog.now() AT TIME ZONE 'Asia/Kolkata', 'HH24:MI:SS'),
    'timezone', 'Asia/Kolkata'
  );
$$;

REVOKE ALL ON FUNCTION public.get_ist_server_now() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ist_server_now() TO anon, authenticated;

-- Dynamic Monthly Calendar Availability for an SHG + Product + Requested Quantity
CREATE OR REPLACE FUNCTION public.get_mto_shg_calendar_availability(
  p_shg_id uuid,
  p_product_id uuid,
  p_quantity integer DEFAULT 1,
  p_month_start date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := pg_catalog.now();
  v_ist_today date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;
  v_month_begin date := pg_catalog.date_trunc('month', COALESCE(p_month_start, v_ist_today))::date;
  v_month_end date := (pg_catalog.date_trunc('month', COALESCE(p_month_start, v_ist_today)) + interval '1 month - 1 day')::date;
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_prod record;
  v_rule record;
  v_default_cap integer := 25;
  v_min_adv_mins integer := 60;
  v_max_adv_days integer := 30;
  v_days jsonb := '[]'::jsonb;
  v_day date;
  v_dow integer;
  v_wh_open boolean;
  v_exc record;
  v_fest record;
  v_cap record;
  v_eff_cap integer;
  v_used integer;
  v_remaining integer;
  v_status text;
  v_earliest_feasible timestamptz;
  v_day_close_ts timestamptz;
  v_open_time time;
  v_close_time time;
BEGIN
  SELECT * INTO v_prod FROM public.products
  WHERE id = p_product_id AND shg_id = p_shg_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Product listing not found');
  END IF;

  SELECT * INTO v_rule FROM public.product_preparation_rules
  WHERE product_id = p_product_id AND shg_id = p_shg_id;

  v_default_cap := GREATEST(0, COALESCE(v_prod.daily_production_capacity, v_prod.stock_quantity, 25));
  v_min_adv_mins := COALESCE(v_rule.min_advance_booking_minutes, v_prod.minimum_advance_order_minutes, 60);
  v_max_adv_days := COALESCE(v_rule.max_advance_booking_days, 30);
  v_earliest_feasible := v_now + pg_catalog.make_interval(mins => v_min_adv_mins);

  v_day := v_month_begin;
  WHILE v_day <= v_month_end LOOP
    v_dow := EXTRACT(DOW FROM v_day)::integer;

    SELECT is_open, open_time, close_time
    INTO v_wh_open, v_open_time, v_close_time
    FROM public.shg_working_hours
    WHERE shg_id = p_shg_id AND day_of_week = v_dow;

    IF NOT FOUND THEN
      v_wh_open := true;
      v_open_time := '08:00:00'::time;
      v_close_time := '19:00:00'::time;
    END IF;

    SELECT * INTO v_exc FROM public.shg_calendar_exceptions
    WHERE shg_id = p_shg_id AND exception_date = v_day;

    SELECT f.* INTO v_fest FROM public.festivals f
    WHERE f.festival_date = v_day AND f.is_verified = true
    LIMIT 1;

    SELECT * INTO v_cap FROM public.shg_production_capacity
    WHERE shg_id = p_shg_id AND product_id = p_product_id AND capacity_date = v_day AND slot_id IS NULL;

    v_eff_cap := COALESCE(v_cap.daily_capacity, v_exc.special_daily_capacity, v_default_cap);
    v_used := COALESCE(v_cap.committed_quantity, 0) + COALESCE((
      SELECT pg_catalog.sum(r.quantity)
      FROM public.made_to_order_reservations r
      WHERE r.shg_id = p_shg_id
        AND r.product_id = p_product_id
        AND r.capacity_date = v_day
        AND r.status = 'active'
        AND r.expires_at > v_now
    ), 0);
    v_remaining := GREATEST(0, v_eff_cap - v_used);

    v_day_close_ts := ((v_day::text || ' ' || v_close_time::text)::timestamp AT TIME ZONE 'Asia/Kolkata');

    IF v_day < v_ist_today THEN
      v_status := 'past';
    ELSIF v_day > (v_ist_today + v_max_adv_days) THEN
      v_status := 'outside_window';
    ELSIF COALESCE(v_cap.is_holiday, false) OR (v_exc.id IS NOT NULL AND v_exc.exception_type IN ('holiday', 'temporary_closure')) THEN
      v_status := 'holiday';
    ELSIF NOT v_wh_open THEN
      v_status := 'closed';
    ELSIF v_day_close_ts < v_earliest_feasible THEN
      v_status := 'advance_cutoff_passed';
    ELSIF v_remaining <= 0 THEN
      v_status := 'fully_booked';
    ELSIF v_remaining < v_qty THEN
      v_status := 'insufficient_capacity';
    ELSE
      v_status := 'available';
    END IF;

    v_days := v_days || jsonb_build_object(
      'date', v_day::text,
      'day_of_week', v_dow,
      'status', v_status,
      'selectable', (v_status = 'available'),
      'daily_capacity', v_eff_cap,
      'remaining_capacity', v_remaining,
      'is_today', (v_day = v_ist_today),
      'holiday_label', COALESCE(NULLIF(v_exc.label, ''), NULLIF(v_cap.festival_note, ''), ''),
      'festival_name_en', COALESCE(v_fest.name_en, ''),
      'festival_name_or', COALESCE(v_fest.name_or, ''),
      'open_time', v_open_time::text,
      'close_time', v_close_time::text
    );

    v_day := v_day + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'timezone', 'Asia/Kolkata',
    'ist_today', v_ist_today::text,
    'min_advance_minutes', v_min_adv_mins,
    'max_advance_days', v_max_adv_days,
    'days', v_days
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_mto_shg_calendar_availability(uuid, uuid, integer, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_mto_shg_calendar_availability(uuid, uuid, integer, date) TO anon, authenticated;

-- Dynamic Time Slots for Selected Date + Quantity + Delivery/Pickup Method
CREATE OR REPLACE FUNCTION public.get_mto_date_slots(
  p_shg_id uuid,
  p_product_id uuid,
  p_quantity integer DEFAULT 1,
  p_target_date date DEFAULT CURRENT_DATE,
  p_fulfillment_method text DEFAULT 'delivery',
  p_distance_km numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := pg_catalog.now();
  v_ist_today date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_method text := CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END;
  v_prod record;
  v_rule record;
  v_exc record;
  v_cap_day record;
  v_dow integer := EXTRACT(DOW FROM p_target_date)::integer;
  v_wh record;
  v_day_remaining integer;
  v_prep_mins integer;
  v_handling_mins integer := 20;
  v_travel_mins integer := 0;
  v_min_adv_mins integer;
  v_slots jsonb := '[]'::jsonb;
  srec record;
  v_slot_used integer;
  v_slot_orders integer;
  v_slot_rem integer;
  v_slot_start_ts timestamptz;
  v_slot_end_ts timestamptz;
  v_prep_start_ts timestamptz;
  v_prep_done_ts timestamptz;
  v_dispatch_ts timestamptz;
  v_arrival_ts timestamptz;
  v_feasible boolean;
  v_reason text;
BEGIN
  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id AND shg_id = p_shg_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'slots', '[]'::jsonb, 'error', 'Product not found');
  END IF;

  SELECT * INTO v_rule FROM public.product_preparation_rules
  WHERE product_id = p_product_id AND shg_id = p_shg_id;

  SELECT * INTO v_exc FROM public.shg_calendar_exceptions
  WHERE shg_id = p_shg_id AND exception_date = p_target_date;

  SELECT * INTO v_wh FROM public.shg_working_hours
  WHERE shg_id = p_shg_id AND day_of_week = v_dow;

  SELECT * INTO v_cap_day FROM public.shg_production_capacity
  WHERE shg_id = p_shg_id AND product_id = p_product_id AND capacity_date = p_target_date AND slot_id IS NULL;

  IF p_target_date < v_ist_today THEN
    RETURN jsonb_build_object('ok', true, 'slots', '[]'::jsonb, 'day_unavailable_reason', 'past_date');
  END IF;

  IF COALESCE(v_cap_day.is_holiday, false) OR (v_exc.id IS NOT NULL AND v_exc.exception_type IN ('holiday', 'temporary_closure')) THEN
    RETURN jsonb_build_object('ok', true, 'slots', '[]'::jsonb, 'day_unavailable_reason', 'holiday_or_closed');
  END IF;

  IF v_wh.id IS NOT NULL AND NOT v_wh.is_open THEN
    RETURN jsonb_build_object('ok', true, 'slots', '[]'::jsonb, 'day_unavailable_reason', 'non_working_day');
  END IF;

  v_day_remaining := GREATEST(
    0,
    COALESCE(v_cap_day.daily_capacity, v_exc.special_daily_capacity, v_prod.daily_production_capacity, 25)
    - COALESCE(v_cap_day.committed_quantity, 0)
    - COALESCE((
        SELECT pg_catalog.sum(r.quantity)
        FROM public.made_to_order_reservations r
        WHERE r.shg_id = p_shg_id AND r.product_id = p_product_id
          AND r.capacity_date = p_target_date AND r.status = 'active' AND r.expires_at > v_now
      ), 0)
  );

  v_prep_mins := COALESCE(v_rule.prep_minutes_base, v_prod.preparation_time_minutes, 120)
    + GREATEST(0, v_qty - 1) * COALESCE(v_rule.extra_prep_minutes_per_unit, v_prod.additional_prep_minutes_per_unit, 15);
  v_min_adv_mins := COALESCE(v_exc.min_advance_minutes_override, v_rule.min_advance_booking_minutes, v_prod.minimum_advance_order_minutes, 60);

  IF v_method = 'delivery' THEN
    v_travel_mins := CASE WHEN p_distance_km IS NOT NULL THEN GREATEST(20, pg_catalog.round(p_distance_km * 3.0)::integer) ELSE 35 END;
  ELSE
    v_travel_mins := 0;
  END IF;

  FOR srec IN
    SELECT * FROM public.shg_production_slots sp
    WHERE sp.shg_id = p_shg_id
      AND (sp.product_id = p_product_id OR sp.product_id IS NULL)
      AND sp.is_active = true
    ORDER BY sp.start_time ASC
  LOOP
    v_slot_start_ts := ((p_target_date::text || ' ' || srec.start_time::text)::timestamp AT TIME ZONE 'Asia/Kolkata');
    v_slot_end_ts := ((p_target_date::text || ' ' || srec.end_time::text)::timestamp AT TIME ZONE 'Asia/Kolkata');

    SELECT COALESCE(pg_catalog.sum(r.quantity), 0), pg_catalog.count(*)
    INTO v_slot_used, v_slot_orders
    FROM public.made_to_order_reservations r
    WHERE r.shg_id = p_shg_id
      AND r.product_id = p_product_id
      AND r.capacity_date = p_target_date
      AND r.slot_id = srec.id
      AND ((r.status = 'converted') OR (r.status = 'active' AND r.expires_at > v_now));

    v_slot_rem := LEAST(v_day_remaining, GREATEST(0, srec.max_capacity - v_slot_used));

    v_prep_start_ts := GREATEST(v_now, v_slot_end_ts - pg_catalog.make_interval(mins => v_prep_mins + v_handling_mins));
    v_prep_done_ts := v_prep_start_ts + pg_catalog.make_interval(mins => v_prep_mins);
    v_dispatch_ts := v_prep_done_ts + pg_catalog.make_interval(mins => v_handling_mins);
    v_arrival_ts := v_dispatch_ts + pg_catalog.make_interval(mins => v_travel_mins);

    v_feasible := true;
    v_reason := '';

    IF v_slot_end_ts <= v_now THEN
      v_feasible := false;
      v_reason := 'slot_expired';
    ELSIF v_slot_end_ts < (v_now + pg_catalog.make_interval(mins => GREATEST(v_min_adv_mins, srec.min_advance_minutes))) THEN
      v_feasible := false;
      v_reason := 'advance_notice_not_met';
    ELSIF v_slot_orders >= srec.max_orders_per_slot THEN
      v_feasible := false;
      v_reason := 'max_orders_reached';
    ELSIF v_slot_rem < v_qty THEN
      v_feasible := false;
      v_reason := 'insufficient_slot_capacity';
    END IF;

    v_slots := v_slots || jsonb_build_object(
      'slot_id', srec.id,
      'slot_label', srec.slot_label,
      'start_time_24', pg_catalog.to_char(srec.start_time, 'HH24:MI'),
      'end_time_24', pg_catalog.to_char(srec.end_time, 'HH24:MI'),
      'slot_start_at', v_slot_start_ts,
      'slot_end_at', v_slot_end_ts,
      'remaining_capacity', v_slot_rem,
      'available', v_feasible,
      'reason', v_reason,
      'prep_start_at', v_prep_start_ts,
      'prep_complete_at', v_prep_done_ts,
      'estimated_dispatch_at', v_dispatch_ts,
      'estimated_arrival_at', v_arrival_ts,
      'prep_minutes', v_prep_mins,
      'handling_minutes', v_handling_mins,
      'travel_minutes', v_travel_mins,
      'total_duration_minutes', v_prep_mins + v_handling_mins + v_travel_mins
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'timezone', 'Asia/Kolkata',
    'target_date', p_target_date::text,
    'day_remaining_capacity', v_day_remaining,
    'slots', v_slots
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_mto_date_slots(uuid, uuid, integer, date, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_mto_date_slots(uuid, uuid, integer, date, text, numeric) TO anon, authenticated;

-- =========================================================
-- 6. AUTHORIZED ORDER RESCHEDULING WORKFLOW
-- =========================================================
CREATE OR REPLACE FUNCTION public.reschedule_mto_shg_order(
  p_shg_order_id uuid,
  p_new_delivery_date date,
  p_new_slot_id uuid DEFAULT NULL,
  p_new_slot_label text DEFAULT '',
  p_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ist_today date := (pg_catalog.now() AT TIME ZONE 'Asia/Kolkata')::date;
  v_ord record;
  v_parent record;
  v_shg record;
  v_slot record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ord FROM public.shg_orders WHERE id = p_shg_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHG order not found';
  END IF;

  IF NOT public.owns_shg(v_ord.shg_id) AND NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_new_delivery_date < v_ist_today THEN
    RAISE EXCEPTION 'Cannot reschedule to a past IST date';
  END IF;

  IF p_new_slot_id IS NOT NULL THEN
    SELECT * INTO v_slot FROM public.shg_production_slots WHERE id = p_new_slot_id AND shg_id = v_ord.shg_id;
  END IF;

  SELECT * INTO v_parent FROM public.orders WHERE id = v_ord.order_id;
  SELECT * INTO v_shg FROM public.shgs WHERE id = v_ord.shg_id;

  UPDATE public.shg_orders
  SET
    preparation_date = p_new_delivery_date,
    delivery_date = p_new_delivery_date,
    slot_id = COALESCE(p_new_slot_id, slot_id),
    slot_label = COALESCE(NULLIF(p_new_slot_label, ''), v_slot.slot_label, slot_label),
    reschedule_reason = pg_catalog.btrim(COALESCE(p_reason, '')),
    updated_at = pg_catalog.now()
  WHERE id = v_ord.id;

  INSERT INTO public.order_preparation_events (
    shg_order_id, order_id, shg_id, actor_user_id, event_status, note
  ) VALUES (
    v_ord.id, v_ord.order_id, v_ord.shg_id, v_uid, 'rescheduled',
    pg_catalog.format('Rescheduled to %s (%s IST). %s', p_new_delivery_date, COALESCE(NULLIF(p_new_slot_label, ''), v_slot.slot_label, ''), COALESCE(p_reason, ''))
  );

  IF v_parent.customer_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      recipient_user_id, shg_id, category, event_key, title_en, title_or, body_en, body_or, action_url
    ) VALUES (
      v_parent.customer_id, NULL, 'orders', 'mto_rescheduled',
      'Order Schedule Updated #' || v_parent.order_number,
      'ଅର୍ଡର ସମୟ ପରିବର୍ତ୍ତନ #' || v_parent.order_number,
      pg_catalog.format('%s rescheduled preparation/delivery to %s (%s IST). Reason: %s',
        v_shg.name_en, p_new_delivery_date, COALESCE(NULLIF(p_new_slot_label, ''), v_slot.slot_label, 'Standard slot'), COALESCE(NULLIF(p_reason, ''), 'SHG capacity adjustment')),
      pg_catalog.format('%s ଦ୍ୱାରା ନୂଆ ତାରିଖ: %s (%s IST)', v_shg.name_en, p_new_delivery_date, COALESCE(NULLIF(p_new_slot_label, ''), v_slot.slot_label, 'Standard slot')),
      '/account?tab=orders'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'shgOrderId', v_ord.id,
    'deliveryDate', p_new_delivery_date,
    'slotLabel', COALESCE(NULLIF(p_new_slot_label, ''), v_slot.slot_label, v_ord.slot_label),
    'customerEmail', COALESCE(v_parent.customer_email, ''),
    'customerName', COALESCE(v_parent.customer_name, ''),
    'orderNumber', COALESCE(v_parent.order_number, v_ord.shg_order_number),
    'shgName', v_shg.name_en
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reschedule_mto_shg_order(uuid, date, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reschedule_mto_shg_order(uuid, date, uuid, text, text) TO authenticated;

-- =========================================================
-- 7. UPGRADE ATOMIC RESERVATION & CHECKOUT WITH IST SLOTS
-- =========================================================
DROP FUNCTION IF EXISTS public.reserve_mto_capacity_and_place_order(uuid, uuid, integer, date, text, jsonb, jsonb, text, text, numeric, numeric);

CREATE OR REPLACE FUNCTION public.reserve_mto_capacity_and_place_order(
  p_shg_id uuid,
  p_product_id uuid,
  p_quantity integer,
  p_capacity_date date DEFAULT CURRENT_DATE,
  p_fulfillment_method text DEFAULT 'delivery',
  p_customer jsonb DEFAULT '{}'::jsonb,
  p_shipping_address jsonb DEFAULT '{}'::jsonb,
  p_payment_method text DEFAULT 'upi',
  p_buyer_instructions text DEFAULT '',
  p_buyer_lat numeric DEFAULT NULL,
  p_buyer_lng numeric DEFAULT NULL,
  p_slot_id uuid DEFAULT NULL,
  p_slot_label text DEFAULT '',
  p_delivery_date date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_ist_today date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;
  v_target_date date := COALESCE(p_delivery_date, p_capacity_date, v_ist_today);
  v_dow integer := EXTRACT(DOW FROM v_target_date)::integer;
  v_shg record;
  v_prod record;
  v_loc record;
  v_cap record;
  v_wh record;
  v_exc record;
  v_slot record;
  v_slot_used integer := 0;
  v_slot_orders integer := 0;
  v_slot_start_ts timestamptz := NULL;
  v_slot_end_ts timestamptz := NULL;
  v_resolved_slot_label text := pg_catalog.btrim(COALESCE(p_slot_label, ''));
  v_method text := CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END;
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_pin text := pg_catalog.btrim(COALESCE(p_shipping_address->>'pinCode', ''));
  v_dist_norm text := public.normalize_odisha_district(COALESCE(p_shipping_address->>'district', ''));
  v_dist_km numeric := NULL;
  v_dist_source text := 'pin_service_area';
  v_area_ok boolean := false;
  v_prep_mins integer;
  v_handling_mins integer := 20;
  v_travel_mins integer := 0;
  v_total_mins integer;
  v_deliv_fee numeric := 0;
  v_subtotal numeric;
  v_total numeric;
  v_order_id uuid;
  v_order_num text;
  v_shg_order_id uuid;
  v_shg_order_num text;
  v_res_id uuid;
  v_prep_deadline timestamptz;
  v_expected_ready timestamptz;
  v_expected_dispatch timestamptz;
  v_expired_qty integer := 0;
  v_coords_consented boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place a Made-to-Order request';
  END IF;

  IF v_target_date < v_ist_today THEN
    RAISE EXCEPTION 'Selected date % has already passed in Asia/Kolkata (IST)', v_target_date;
  END IF;

  SELECT * INTO v_shg FROM public.shgs
  WHERE id = p_shg_id AND verification_status = 'approved' AND account_status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected SHG is not approved or active';
  END IF;

  SELECT * INTO v_prod FROM public.products
  WHERE id = p_product_id AND shg_id = p_shg_id AND is_published = true AND moderation_status = 'approved';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected product listing is unavailable';
  END IF;

  IF v_qty < COALESCE(v_prod.minimum_order_quantity, 1) OR v_qty > COALESCE(v_prod.maximum_order_quantity, 100) THEN
    RAISE EXCEPTION 'Quantity must be between % and %', COALESCE(v_prod.minimum_order_quantity, 1), COALESCE(v_prod.maximum_order_quantity, 100);
  END IF;

  -- Check working hours & holiday exceptions
  SELECT * INTO v_wh FROM public.shg_working_hours WHERE shg_id = p_shg_id AND day_of_week = v_dow;
  IF FOUND AND NOT v_wh.is_open THEN
    RAISE EXCEPTION 'SHG kitchen is closed on this day of the week';
  END IF;

  SELECT * INTO v_exc FROM public.shg_calendar_exceptions WHERE shg_id = p_shg_id AND exception_date = v_target_date;
  IF FOUND AND v_exc.exception_type IN ('holiday', 'temporary_closure') THEN
    RAISE EXCEPTION 'SHG marked % unavailable (%)', v_target_date, COALESCE(NULLIF(v_exc.label, ''), 'holiday');
  END IF;

  -- Check & lock slot if provided
  IF p_slot_id IS NOT NULL THEN
    SELECT * INTO v_slot FROM public.shg_production_slots
    WHERE id = p_slot_id AND shg_id = p_shg_id AND is_active = true
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected production slot is no longer active';
    END IF;
    v_resolved_slot_label := v_slot.slot_label;
    v_slot_start_ts := ((v_target_date::text || ' ' || v_slot.start_time::text)::timestamp AT TIME ZONE 'Asia/Kolkata');
    v_slot_end_ts := ((v_target_date::text || ' ' || v_slot.end_time::text)::timestamp AT TIME ZONE 'Asia/Kolkata');

    IF v_slot_end_ts <= v_now THEN
      RAISE EXCEPTION 'Selected production slot has already ended in IST';
    END IF;
    IF v_slot_end_ts < (v_now + pg_catalog.make_interval(mins => GREATEST(COALESCE(v_prod.minimum_advance_order_minutes, 60), v_slot.min_advance_minutes))) THEN
      RAISE EXCEPTION 'Minimum advance booking window for this slot has passed';
    END IF;

    SELECT COALESCE(pg_catalog.sum(r.quantity), 0), pg_catalog.count(*)
    INTO v_slot_used, v_slot_orders
    FROM public.made_to_order_reservations r
    WHERE r.shg_id = p_shg_id AND r.product_id = p_product_id AND r.capacity_date = v_target_date
      AND r.slot_id = p_slot_id AND ((r.status = 'converted') OR (r.status = 'active' AND r.expires_at > v_now));

    IF (v_slot_used + v_qty) > v_slot.max_capacity OR v_slot_orders >= v_slot.max_orders_per_slot THEN
      RAISE EXCEPTION 'Selected production slot (%) no longer has sufficient capacity. Please select another slot.', v_slot.slot_label;
    END IF;
  END IF;

  SELECT * INTO v_loc FROM public.shg_public_locations WHERE shg_id = p_shg_id;
  v_coords_consented := COALESCE(v_loc.public_location_consented, false)
    AND v_loc.visibility_mode = 'public_business_location'
    AND v_loc.latitude IS NOT NULL AND v_loc.longitude IS NOT NULL;

  IF v_coords_consented AND p_buyer_lat IS NOT NULL AND p_buyer_lng IS NOT NULL THEN
    v_dist_km := pg_catalog.round((
      6371.0 * 2.0 * pg_catalog.asin(
        LEAST(1.0, pg_catalog.sqrt(
          pg_catalog.power(pg_catalog.sin(pg_catalog.radians((v_loc.latitude::double precision - p_buyer_lat::double precision) / 2.0)), 2)
          + pg_catalog.cos(pg_catalog.radians(p_buyer_lat::double precision))
          * pg_catalog.cos(pg_catalog.radians(v_loc.latitude::double precision))
          * pg_catalog.power(pg_catalog.sin(pg_catalog.radians((v_loc.longitude::double precision - p_buyer_lng::double precision) / 2.0)), 2)
        ))
      )
    )::numeric, 1);
    v_dist_source := 'haversine_public_coords';
  END IF;

  IF v_method = 'delivery' AND (NOT COALESCE(v_prod.supports_delivery, true) OR NOT COALESCE(v_loc.supports_delivery, true)) THEN
    RAISE EXCEPTION 'Delivery is not supported for this SHG product';
  END IF;
  IF v_method = 'pickup' AND (NOT COALESCE(v_prod.supports_pickup, true) OR NOT COALESCE(v_loc.supports_pickup, true)) THEN
    RAISE EXCEPTION 'Pickup is not supported for this SHG product';
  END IF;

  IF v_method = 'pickup' AND COALESCE(v_prod.supports_pickup, true) AND COALESCE(v_loc.supports_pickup, true) THEN
    v_area_ok := true;
  ELSIF v_dist_km IS NOT NULL AND v_dist_km <= GREATEST(25.0, COALESCE(v_loc.service_radius_km, 25.0)) THEN
    v_area_ok := true;
  ELSIF v_pin <> '' AND (
    v_pin = ANY(COALESCE(v_loc.service_pin_codes, ARRAY[]::text[]))
    OR pg_catalog.left(v_pin, 3) = pg_catalog.left(COALESCE(v_shg.pin_code, ''), 3)
  ) THEN
    v_area_ok := true;
  ELSIF v_dist_norm <> '' AND (
    public.normalize_odisha_district(v_shg.district) = v_dist_norm
    OR EXISTS (
      SELECT 1 FROM pg_catalog.unnest(COALESCE(v_loc.service_districts, ARRAY[]::text[])) sd
      WHERE public.normalize_odisha_district(sd) = v_dist_norm
    )
  ) THEN
    v_area_ok := true;
  ELSIF NOT v_coords_consented AND COALESCE(v_prod.supports_delivery, true) THEN
    v_area_ok := true;
  END IF;

  IF NOT v_area_ok THEN
    RAISE EXCEPTION 'Selected delivery address/area is outside this SHG service radius';
  END IF;

  -- Lock daily capacity row
  INSERT INTO public.shg_production_capacity (shg_id, product_id, capacity_date, slot_id, daily_capacity)
  VALUES (p_shg_id, p_product_id, v_target_date, NULL, GREATEST(1, COALESCE(v_exc.special_daily_capacity, v_prod.daily_production_capacity, 25)))
  ON CONFLICT DO NOTHING;

  SELECT * INTO v_cap FROM public.shg_production_capacity
  WHERE shg_id = p_shg_id AND product_id = p_product_id AND capacity_date = v_target_date AND slot_id IS NULL
  FOR UPDATE;

  IF v_cap.is_holiday THEN
    RAISE EXCEPTION 'Selected date is marked as a holiday';
  END IF;

  WITH expired AS (
    UPDATE public.made_to_order_reservations
    SET status = 'expired'
    WHERE shg_id = p_shg_id AND product_id = p_product_id AND capacity_date = v_target_date
      AND status = 'active' AND expires_at < v_now
    RETURNING quantity
  )
  SELECT COALESCE(pg_catalog.sum(quantity), 0) INTO v_expired_qty FROM expired;

  IF v_expired_qty > 0 THEN
    UPDATE public.shg_production_capacity
    SET reserved_quantity = GREATEST(0, reserved_quantity - v_expired_qty)
    WHERE id = v_cap.id;
    v_cap.reserved_quantity := GREATEST(0, v_cap.reserved_quantity - v_expired_qty);
  END IF;

  IF (v_cap.committed_quantity + v_cap.reserved_quantity + v_qty) > v_cap.daily_capacity THEN
    RAISE EXCEPTION 'Daily production capacity exhausted on % (% remaining)', v_target_date, GREATEST(0, v_cap.daily_capacity - v_cap.committed_quantity - v_cap.reserved_quantity);
  END IF;

  v_prep_mins := COALESCE(v_prod.preparation_time_minutes, 120)
    + GREATEST(0, v_qty - 1) * COALESCE(v_prod.additional_prep_minutes_per_unit, 15);

  IF v_method = 'pickup' THEN
    v_travel_mins := 0;
    v_deliv_fee := 0;
  ELSE
    IF v_dist_km IS NOT NULL THEN
      v_travel_mins := GREATEST(20, pg_catalog.round(v_dist_km * 3.0)::integer);
      v_deliv_fee := pg_catalog.round(COALESCE(v_loc.base_delivery_fee, 50) + (v_dist_km * COALESCE(v_loc.per_km_fee, 5)), 0);
    ELSE
      v_travel_mins := 35;
      v_deliv_fee := COALESCE(v_loc.base_delivery_fee, 50);
    END IF;
  END IF;

  v_total_mins := v_prep_mins + v_handling_mins + v_travel_mins;
  v_subtotal := pg_catalog.round(v_prod.price * v_qty, 2);
  v_total := v_subtotal + v_deliv_fee;

  v_expected_ready := COALESCE(v_slot_end_ts, v_now + pg_catalog.make_interval(mins => v_prep_mins));
  v_prep_deadline := v_expected_ready - pg_catalog.make_interval(mins => v_handling_mins);
  v_expected_dispatch := v_expected_ready;

  v_order_num := 'UDY-MTO-' || pg_catalog.to_char(v_now AT TIME ZONE 'Asia/Kolkata', 'YYMMDD') || '-' || pg_catalog.lpad(pg_catalog.floor(pg_catalog.random() * 10000)::text, 4, '0');
  v_shg_order_num := v_order_num || '-S1';

  INSERT INTO public.orders (
    customer_id, order_number, customer_name, customer_mobile, customer_email,
    shipping_address, shipping_district, shipping_pin_code,
    payment_method, items_subtotal, delivery_charge, bundle_discount, coupon_discount,
    total_payable, overall_status, placed_at
  ) VALUES (
    v_uid, v_order_num,
    COALESCE(NULLIF(p_customer->>'fullName', ''), 'UDYAMINI Customer'),
    COALESCE(NULLIF(p_customer->>'mobile', ''), '9000000000'),
    COALESCE(p_customer->>'email', ''),
    p_shipping_address,
    COALESCE(NULLIF(p_shipping_address->>'district', ''), v_shg.district),
    v_pin,
    COALESCE(NULLIF(p_payment_method, ''), 'upi'),
    v_subtotal, v_deliv_fee, 0, 0, v_total, 'placed', v_now
  ) RETURNING id INTO v_order_id;

  INSERT INTO public.shg_orders (
    order_id, shg_id, shg_order_number,
    customer_name, customer_mobile, shipping_address, shipping_district, shipping_pin_code,
    payment_method, items_subtotal, status, shipment_status,
    fulfillment_type, fulfillment_method, mto_status,
    preparation_date, delivery_date, slot_id, slot_label, slot_start_at, slot_end_at, schedule_timezone,
    prep_deadline_at, expected_ready_at, expected_dispatch_at,
    buyer_instructions, status_history
  ) VALUES (
    v_order_id, p_shg_id, v_shg_order_num,
    COALESCE(NULLIF(p_customer->>'fullName', ''), 'UDYAMINI Customer'),
    COALESCE(NULLIF(p_customer->>'mobile', ''), '9000000000'),
    p_shipping_address,
    COALESCE(NULLIF(p_shipping_address->>'district', ''), v_shg.district),
    v_pin,
    COALESCE(NULLIF(p_payment_method, ''), 'upi'),
    v_subtotal, 'new', 'new_order',
    'made_to_order', v_method, 'requested',
    v_target_date, v_target_date, p_slot_id, v_resolved_slot_label, v_slot_start_ts, v_slot_end_ts, 'Asia/Kolkata',
    v_prep_deadline, v_expected_ready, v_expected_dispatch,
    COALESCE(p_buyer_instructions, ''),
    jsonb_build_array(jsonb_build_object('status', 'requested', 'updatedAt', v_now, 'note', pg_catalog.format('Scheduled %s %s IST', v_target_date, v_resolved_slot_label)))
  ) RETURNING id INTO v_shg_order_id;

  INSERT INTO public.order_items (
    order_id, shg_order_id, product_id, shg_id,
    product_name_en, product_name_or, unit_price, quantity, line_subtotal, image_path
  ) VALUES (
    v_order_id, v_shg_order_id, v_prod.id, p_shg_id,
    v_prod.name_en, v_prod.name_or, v_prod.price, v_qty, v_subtotal,
    COALESCE(v_prod.primary_image_path, '/images/traditional-pitha-platter.jpg')
  );

  INSERT INTO public.payments (
    order_id, method, amount, status, is_simulated, gateway_reference
  ) VALUES (
    v_order_id, COALESCE(NULLIF(p_payment_method, ''), 'upi'), v_total,
    CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'paid' END,
    true, 'MTO-SIM-' || substring(v_order_id::text, 1, 8)
  );

  UPDATE public.shg_production_capacity
  SET committed_quantity = committed_quantity + v_qty, updated_at = v_now
  WHERE id = v_cap.id;

  INSERT INTO public.made_to_order_reservations (
    buyer_user_id, shg_id, product_id, capacity_date, slot_id, quantity, fulfillment_method, status, order_id
  ) VALUES (
    v_uid, p_shg_id, v_prod.id, v_target_date, p_slot_id, v_qty, v_method, 'converted', v_order_id
  ) RETURNING id INTO v_res_id;

  INSERT INTO public.fulfilment_estimates (
    order_id, shg_order_id, shg_id, distance_km, distance_source,
    prep_minutes, handling_minutes, travel_minutes, total_minutes, delivery_fee, is_approximate
  ) VALUES (
    v_order_id, v_shg_order_id, p_shg_id, v_dist_km, v_dist_source,
    v_prep_mins, v_handling_mins, v_travel_mins, v_total_mins, v_deliv_fee, true
  );

  INSERT INTO public.order_preparation_events (
    shg_order_id, order_id, shg_id, actor_user_id, event_status, note, expected_ready_at
  ) VALUES (
    v_shg_order_id, v_order_id, p_shg_id, v_uid, 'requested',
    pg_catalog.format('Scheduled for %s (%s IST)', v_target_date, COALESCE(NULLIF(v_resolved_slot_label, ''), 'Next open batch')), v_expected_ready
  );

  INSERT INTO public.notifications (
    recipient_user_id, shg_id, category, event_key, title_en, title_or, body_en, body_or, action_url
  ) VALUES
  (
    v_uid, NULL, 'orders', 'mto_order_placed',
    'Made-to-Order Scheduled #' || v_order_num,
    'ତାଜା ଅର୍ଡର ସମୟ ନିର୍ଦ୍ଧାରିତ #' || v_order_num,
    pg_catalog.format('%s × %s scheduled with %s on %s (%s IST).', v_qty, v_prod.name_en, v_shg.name_en, v_target_date, COALESCE(NULLIF(v_resolved_slot_label, ''), 'Standard Batch')),
    pg_catalog.format('%s × %s (%s • %s IST) %s ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ହେବ।', v_qty, COALESCE(v_prod.name_or, v_prod.name_en), v_target_date, COALESCE(NULLIF(v_resolved_slot_label, ''), 'Standard Batch'), COALESCE(v_shg.name_or, v_shg.name_en)),
    '/account?tab=orders'
  ),
  (
    v_shg.owner_user_id, v_shg.id, 'orders', 'mto_new_request',
    'New Scheduled MTO Request #' || v_shg_order_num,
    'ନୂଆ ତାଜା ଅର୍ଡର #' || v_shg_order_num,
    pg_catalog.format('%s × %s for %s (%s IST • %s).', v_qty, v_prod.name_en, v_target_date, COALESCE(NULLIF(v_resolved_slot_label, ''), 'Standard Batch'), v_method),
    pg_catalog.format('%s × %s (%s • %s IST)।', v_qty, COALESCE(v_prod.name_or, v_prod.name_en), v_target_date, COALESCE(NULLIF(v_resolved_slot_label, ''), 'Standard Batch')),
    '/seller/mto-orders'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'orderId', v_order_id,
    'orderNumber', v_order_num,
    'shgOrderId', v_shg_order_id,
    'shgOrderNumber', v_shg_order_num,
    'reservationId', v_res_id,
    'placedAt', v_now,
    'deliveryDate', v_target_date,
    'slotId', p_slot_id,
    'slotLabel', v_resolved_slot_label,
    'slotStartAt', v_slot_start_ts,
    'slotEndAt', v_slot_end_ts,
    'timezone', 'Asia/Kolkata',
    'isSimulatedPayment', true,
    'paymentMethod', COALESCE(NULLIF(p_payment_method, ''), 'upi'),
    'subtotal', v_subtotal,
    'deliveryCharge', v_deliv_fee,
    'bundleDiscount', 0,
    'couponDiscount', 0,
    'totalPayable', v_total,
    'prepMinutes', v_prep_mins,
    'handlingMinutes', v_handling_mins,
    'travelMinutes', v_travel_mins,
    'totalMinutes', v_total_mins,
    'distanceKm', v_dist_km,
    'expectedReadyAt', v_expected_ready,
    'expectedDispatchAt', v_expected_dispatch
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_mto_capacity_and_place_order(uuid, uuid, integer, date, text, jsonb, jsonb, text, text, numeric, numeric, uuid, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_mto_capacity_and_place_order(uuid, uuid, integer, date, text, jsonb, jsonb, text, text, numeric, numeric, uuid, text, date) TO authenticated;

COMMIT;
