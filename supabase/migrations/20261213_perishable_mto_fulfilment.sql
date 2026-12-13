-- UDYAMINI – Perishable Products Made-to-Order & Nearby SHG Fulfilment System
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Safe, idempotent migration preserving existing products, orders, shgs, addresses, notifications, and RLS.

BEGIN;

-- =========================================================
-- 1. EXTEND PRODUCTS WITH GRANULAR MTO PERISHABLE SETTINGS
-- =========================================================
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS preparation_time_minutes integer NULL,
  ADD COLUMN IF NOT EXISTS additional_prep_minutes_per_unit integer NULL,
  ADD COLUMN IF NOT EXISTS minimum_order_quantity integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS maximum_order_quantity integer NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS quantity_unit text NOT NULL DEFAULT 'pack',
  ADD COLUMN IF NOT EXISTS shelf_life_hours integer NULL,
  ADD COLUMN IF NOT EXISTS minimum_advance_order_minutes integer NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS daily_production_capacity integer NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS supports_delivery boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS supports_pickup boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS order_cutoff_time time NOT NULL DEFAULT '18:00:00',
  ADD COLUMN IF NOT EXISTS special_instructions_hint text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS seasonal_availability text NOT NULL DEFAULT 'year_round';

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS chk_products_mto_bounds;
ALTER TABLE public.products
  ADD CONSTRAINT chk_products_mto_bounds CHECK (
    (preparation_time_minutes IS NULL OR preparation_time_minutes >= 15)
    AND (additional_prep_minutes_per_unit IS NULL OR additional_prep_minutes_per_unit >= 0)
    AND minimum_order_quantity >= 1
    AND maximum_order_quantity >= minimum_order_quantity
    AND (shelf_life_hours IS NULL OR shelf_life_hours >= 1)
    AND minimum_advance_order_minutes >= 0
    AND daily_production_capacity >= 0
  );

-- Synchronize defaults cleanly for existing Made-to-Order & Perishable listings without overwriting existing stock
UPDATE public.products
SET
  preparation_time_minutes = COALESCE(
    preparation_time_minutes,
    GREATEST(60, COALESCE(preparation_time_days, 1) * 180)
  ),
  additional_prep_minutes_per_unit = COALESCE(additional_prep_minutes_per_unit, 15),
  minimum_order_quantity = GREATEST(1, COALESCE(min_order_quantity, minimum_order_quantity, 1)),
  maximum_order_quantity = GREATEST(
    GREATEST(1, COALESCE(min_order_quantity, minimum_order_quantity, 1)),
    COALESCE(maximum_order_quantity, 25)
  ),
  shelf_life_hours = CASE
    WHEN is_perishable = true THEN COALESCE(shelf_life_hours, COALESCE(shelf_life_days, 3) * 24)
    ELSE shelf_life_hours
  END,
  daily_production_capacity = CASE
    WHEN daily_production_capacity <= 0 THEN GREATEST(10, COALESCE(stock_quantity, 20))
    ELSE daily_production_capacity
  END
WHERE fulfillment_type = 'made_to_order' OR is_perishable = true;

-- =========================================================
-- 2. EXTEND AUTHORIZED PUBLIC SHG FULFILMENT SERVICE AREAS
-- =========================================================
ALTER TABLE public.shg_public_locations
  ADD COLUMN IF NOT EXISTS service_pin_codes text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS service_districts text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS service_radius_km numeric(6,2) NOT NULL DEFAULT 30.00,
  ADD COLUMN IF NOT EXISTS supports_delivery boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS supports_pickup boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS base_delivery_fee numeric(8,2) NOT NULL DEFAULT 50.00,
  ADD COLUMN IF NOT EXISTS per_km_fee numeric(8,2) NOT NULL DEFAULT 5.00;

-- =========================================================
-- 3. EXTEND SHG_ORDERS WITH MTO WORKFLOW STATE & TIMESTAMPS
-- =========================================================
ALTER TABLE public.shg_orders
  ADD COLUMN IF NOT EXISTS fulfillment_type text NOT NULL DEFAULT 'in_stock',
  ADD COLUMN IF NOT EXISTS fulfillment_method text NOT NULL DEFAULT 'delivery',
  ADD COLUMN IF NOT EXISTS mto_status text NULL,
  ADD COLUMN IF NOT EXISTS prep_started_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS prep_deadline_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS expected_ready_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS expected_dispatch_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS buyer_instructions text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS rejection_reason text NOT NULL DEFAULT '';

ALTER TABLE public.shg_orders DROP CONSTRAINT IF EXISTS chk_shg_orders_fulfillment_method;
ALTER TABLE public.shg_orders
  ADD CONSTRAINT chk_shg_orders_fulfillment_method CHECK (
    fulfillment_method IN ('delivery', 'pickup')
  );

ALTER TABLE public.shg_orders DROP CONSTRAINT IF EXISTS chk_shg_orders_mto_status;
ALTER TABLE public.shg_orders
  ADD CONSTRAINT chk_shg_orders_mto_status CHECK (
    mto_status IS NULL OR mto_status IN (
      'requested',
      'accepted',
      'preparing',
      'ready_for_pickup',
      'ready_for_dispatch',
      'dispatched',
      'delivered',
      'rejected',
      'cancelled'
    )
  );

CREATE INDEX IF NOT EXISTS idx_shg_orders_mto_queue
  ON public.shg_orders (shg_id, fulfillment_type, mto_status, created_at DESC);

-- =========================================================
-- 4. PRODUCTION SLOTS, CAPACITY, RESERVATIONS & EVENTS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.shg_production_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid NULL REFERENCES public.products(id) ON DELETE CASCADE,
  slot_label text NOT NULL,
  start_time time NOT NULL DEFAULT '08:00:00',
  end_time time NOT NULL DEFAULT '12:00:00',
  cutoff_time time NOT NULL DEFAULT '18:00:00',
  max_capacity integer NOT NULL DEFAULT 25 CHECK (max_capacity >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shg_prod_slots_shg_prod
  ON public.shg_production_slots (shg_id, product_id, is_active);

CREATE TABLE IF NOT EXISTS public.shg_production_capacity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  capacity_date date NOT NULL,
  slot_id uuid NULL REFERENCES public.shg_production_slots(id) ON DELETE SET NULL,
  daily_capacity integer NOT NULL DEFAULT 25 CHECK (daily_capacity >= 0),
  committed_quantity integer NOT NULL DEFAULT 0 CHECK (committed_quantity >= 0),
  reserved_quantity integer NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  is_holiday boolean NOT NULL DEFAULT false,
  festival_note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_shg_prod_cap_date_slot UNIQUE (shg_id, product_id, capacity_date, slot_id),
  CONSTRAINT chk_shg_prod_cap_no_overbook CHECK (committed_quantity + reserved_quantity <= daily_capacity)
);

-- Ensure null slot_id uniqueness per day as well
CREATE UNIQUE INDEX IF NOT EXISTS uq_shg_prod_cap_date_default
  ON public.shg_production_capacity (shg_id, product_id, capacity_date)
  WHERE slot_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_shg_prod_cap_lookup
  ON public.shg_production_capacity (product_id, capacity_date, shg_id);

CREATE TABLE IF NOT EXISTS public.made_to_order_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  capacity_date date NOT NULL,
  slot_id uuid NULL REFERENCES public.shg_production_slots(id) ON DELETE SET NULL,
  quantity integer NOT NULL CHECK (quantity >= 1),
  fulfillment_method text NOT NULL DEFAULT 'delivery' CHECK (fulfillment_method IN ('delivery', 'pickup')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'released', 'expired')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  order_id uuid NULL REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mto_res_active
  ON public.made_to_order_reservations (shg_id, product_id, capacity_date, status, expires_at);

CREATE TABLE IF NOT EXISTS public.fulfilment_estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shg_order_id uuid NOT NULL REFERENCES public.shg_orders(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  distance_km numeric(8,2) NULL,
  distance_source text NOT NULL DEFAULT 'pin_service_area',
  prep_minutes integer NOT NULL DEFAULT 120 CHECK (prep_minutes >= 0),
  handling_minutes integer NOT NULL DEFAULT 30 CHECK (handling_minutes >= 0),
  travel_minutes integer NOT NULL DEFAULT 0 CHECK (travel_minutes >= 0),
  total_minutes integer NOT NULL DEFAULT 150 CHECK (total_minutes >= 0),
  delivery_fee numeric(8,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  is_approximate boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fulfilment_est_order
  ON public.fulfilment_estimates (shg_order_id, order_id);

CREATE TABLE IF NOT EXISTS public.order_preparation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_order_id uuid NOT NULL REFERENCES public.shg_orders(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  actor_user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  event_status text NOT NULL,
  note text NOT NULL DEFAULT '',
  expected_ready_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_prep_events_order
  ON public.order_preparation_events (shg_order_id, created_at DESC);

-- =========================================================
-- 5. ROW-LEVEL SECURITY POLICIES
-- =========================================================
ALTER TABLE public.shg_production_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shg_production_capacity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.made_to_order_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fulfilment_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_preparation_events ENABLE ROW LEVEL SECURITY;

-- Production slots: public read active slots for approved active SHGs; SHG owners & admins manage
DROP POLICY IF EXISTS shg_prod_slots_public_read ON public.shg_production_slots;
CREATE POLICY shg_prod_slots_public_read ON public.shg_production_slots
  FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.shgs s
      WHERE s.id = shg_production_slots.shg_id
        AND s.verification_status = 'approved'
        AND s.account_status = 'active'
    )
  );

DROP POLICY IF EXISTS shg_prod_slots_owner_manage ON public.shg_production_slots;
CREATE POLICY shg_prod_slots_owner_manage ON public.shg_production_slots
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

-- Production capacity: SHG owners manage their own capacity; buyers read via matching RPC
DROP POLICY IF EXISTS shg_prod_cap_owner_manage ON public.shg_production_capacity;
CREATE POLICY shg_prod_cap_owner_manage ON public.shg_production_capacity
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

DROP POLICY IF EXISTS shg_prod_cap_public_read ON public.shg_production_capacity;
CREATE POLICY shg_prod_cap_public_read ON public.shg_production_capacity
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shgs s
      WHERE s.id = shg_production_capacity.shg_id
        AND s.verification_status = 'approved'
        AND s.account_status = 'active'
    )
  );

-- Reservations: only the buyer who created it (or SHG/admin) can view/release their own hold
DROP POLICY IF EXISTS mto_res_buyer_policy ON public.made_to_order_reservations;
CREATE POLICY mto_res_buyer_policy ON public.made_to_order_reservations
  FOR ALL
  USING (buyer_user_id = auth.uid() OR public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (buyer_user_id = auth.uid() OR public.is_verified_super_admin());

-- Fulfilment estimates: only the buyer of the order, owning SHG, or Super Admin
DROP POLICY IF EXISTS fulfilment_est_access_policy ON public.fulfilment_estimates;
CREATE POLICY fulfilment_est_access_policy ON public.fulfilment_estimates
  FOR SELECT
  USING (
    public.owns_shg(shg_id)
    OR public.is_verified_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = fulfilment_estimates.order_id AND o.customer_id = auth.uid()
    )
  );

-- Preparation events: readable by order buyer, owning SHG, or Super Admin
DROP POLICY IF EXISTS order_prep_events_read_policy ON public.order_preparation_events;
CREATE POLICY order_prep_events_read_policy ON public.order_preparation_events
  FOR SELECT
  USING (
    public.owns_shg(shg_id)
    OR public.is_verified_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_preparation_events.order_id AND o.customer_id = auth.uid()
    )
  );

-- =========================================================
-- 6. NEARBY SHG MATCHING ENGINE RPC (HAVERSINE + PIN/DISTRICT)
-- =========================================================
CREATE OR REPLACE FUNCTION public.find_matching_shgs_for_mto(
  p_product_id uuid DEFAULT NULL,
  p_product_slug text DEFAULT NULL,
  p_quantity integer DEFAULT 1,
  p_capacity_date date DEFAULT CURRENT_DATE,
  p_fulfillment_method text DEFAULT 'delivery',
  p_pin_code text DEFAULT '',
  p_district text DEFAULT '',
  p_buyer_lat numeric DEFAULT NULL,
  p_buyer_lng numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_slug text;
  v_req_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_method text := CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END;
  v_pin text := trim(COALESCE(p_pin_code, ''));
  v_dist text := lower(trim(COALESCE(p_district, '')));
  v_matches jsonb := '[]'::jsonb;
  v_reasons jsonb := '[]'::jsonb;
  v_total_candidates integer := 0;
  v_cnt_capacity_fail integer := 0;
  v_cnt_area_fail integer := 0;
  v_cnt_method_fail integer := 0;
  v_cnt_holiday integer := 0;
  rec record;
  v_dist_km numeric;
  v_dist_source text;
  v_avail_cap integer;
  v_prep_mins integer;
  v_handling_mins integer;
  v_travel_mins integer;
  v_total_mins integer;
  v_deliv_fee numeric;
  v_supports_deliv boolean;
  v_supports_pickup boolean;
  v_area_ok boolean;
  v_method_ok boolean;
  v_coords_consented boolean;
  v_earliest_slot text;
BEGIN
  IF p_product_slug IS NOT NULL AND trim(p_product_slug) <> '' THEN
    v_target_slug := trim(p_product_slug);
  ELSIF p_product_id IS NOT NULL THEN
    SELECT slug INTO v_target_slug FROM public.products WHERE id = p_product_id LIMIT 1;
  END IF;

  IF v_target_slug IS NULL THEN
    RETURN jsonb_build_object(
      'matches', '[]'::jsonb,
      'disqualification_summary', jsonb_build_object('product_unavailable', true),
      'reasons', jsonb_build_array('product_unavailable')
    );
  END IF;

  FOR rec IN
    SELECT
      p.id AS product_id,
      p.slug,
      p.name_en,
      p.name_or,
      p.price,
      p.quantity_unit,
      p.minimum_order_quantity,
      p.maximum_order_quantity,
      p.preparation_time_minutes,
      p.additional_prep_minutes_per_unit,
      p.daily_production_capacity AS product_daily_capacity,
      p.supports_delivery AS prod_supports_delivery,
      p.supports_pickup AS prod_supports_pickup,
      p.primary_image_path,
      p.rating,
      p.review_count,
      s.id AS shg_id,
      COALESCE(NULLIF(sf.display_name_en, ''), s.name_en) AS shg_name_en,
      COALESCE(NULLIF(sf.display_name_or, ''), s.name_or) AS shg_name_or,
      s.district AS shg_district,
      s.pin_code AS shg_pin_code,
      s.verification_status,
      loc.public_location_consented,
      loc.visibility_mode,
      loc.latitude AS loc_lat,
      loc.longitude AS loc_lng,
      loc.public_business_address,
      loc.public_pickup_point,
      COALESCE(NULLIF(loc.block, ''), s.block) AS public_block,
      COALESCE(NULLIF(loc.village_locality, ''), s.village_town) AS public_locality,
      COALESCE(loc.service_pin_codes, ARRAY[]::text[]) AS service_pin_codes,
      COALESCE(loc.service_districts, ARRAY[]::text[]) AS service_districts,
      COALESCE(loc.service_radius_km, 35.0) AS service_radius_km,
      COALESCE(loc.supports_delivery, true) AS loc_supports_delivery,
      COALESCE(loc.supports_pickup, true) AS loc_supports_pickup,
      COALESCE(loc.base_delivery_fee, 50.0) AS base_delivery_fee,
      COALESCE(loc.per_km_fee, 5.0) AS per_km_fee,
      cap.daily_capacity AS cap_daily,
      cap.committed_quantity AS cap_committed,
      cap.reserved_quantity AS cap_reserved,
      COALESCE(cap.is_holiday, false) AS is_holiday
    FROM public.products p
    JOIN public.shgs s ON s.id = p.shg_id
    LEFT JOIN public.storefronts sf ON sf.shg_id = s.id AND sf.visibility_status = 'active'
    LEFT JOIN public.shg_public_locations loc ON loc.shg_id = s.id
    LEFT JOIN public.shg_production_capacity cap
      ON cap.shg_id = s.id
      AND cap.product_id = p.id
      AND cap.capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
      AND cap.slot_id IS NULL
    WHERE (p.id = p_product_id OR p.slug = v_target_slug)
      AND p.is_published = true
      AND p.moderation_status = 'approved'
      AND s.verification_status = 'approved'
      AND s.account_status = 'active'
      AND COALESCE(loc.visibility_mode, 'district_only') <> 'hidden'
  LOOP
    v_total_candidates := v_total_candidates + 1;

    -- Quantity bounds check
    IF v_req_qty < COALESCE(rec.minimum_order_quantity, 1) OR v_req_qty > COALESCE(rec.maximum_order_quantity, 100) THEN
      v_cnt_capacity_fail := v_cnt_capacity_fail + 1;
      CONTINUE;
    END IF;

    -- Holiday / unavailable date check
    IF rec.is_holiday THEN
      v_cnt_holiday := v_cnt_holiday + 1;
      CONTINUE;
    END IF;

    -- Available production capacity (subtracting committed + active non-expired holds)
    v_avail_cap := GREATEST(
      0,
      COALESCE(rec.cap_daily, rec.product_daily_capacity, 25)
      - COALESCE(rec.cap_committed, 0)
      - COALESCE((
          SELECT SUM(r.quantity)
          FROM public.made_to_order_reservations r
          WHERE r.shg_id = rec.shg_id
            AND r.product_id = rec.product_id
            AND r.capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
            AND r.status = 'active'
            AND r.expires_at > now()
        ), 0)
    );

    IF v_avail_cap < v_req_qty THEN
      v_cnt_capacity_fail := v_cnt_capacity_fail + 1;
      CONTINUE;
    END IF;

    -- Delivery / Pickup method support
    v_supports_deliv := COALESCE(rec.prod_supports_delivery, true) AND COALESCE(rec.loc_supports_delivery, true);
    v_supports_pickup := COALESCE(rec.prod_supports_pickup, true) AND COALESCE(rec.loc_supports_pickup, true);
    v_method_ok := (v_method = 'delivery' AND v_supports_deliv) OR (v_method = 'pickup' AND v_supports_pickup);
    IF NOT v_method_ok THEN
      v_cnt_method_fail := v_cnt_method_fail + 1;
      CONTINUE;
    END IF;

    -- Distance calculation ONLY on explicitly consented public SHG coordinates
    v_coords_consented := COALESCE(rec.public_location_consented, false)
      AND rec.visibility_mode = 'public_business_location'
      AND rec.loc_lat IS NOT NULL
      AND rec.loc_lng IS NOT NULL;

    v_dist_km := NULL;
    v_dist_source := 'district_pin_match';

    IF v_coords_consented AND p_buyer_lat IS NOT NULL AND p_buyer_lng IS NOT NULL THEN
      v_dist_km := round((
        6371.0 * 2.0 * asin(
          LEAST(1.0, sqrt(
            power(sin(radians((rec.loc_lat::double precision - p_buyer_lat::double precision) / 2.0)), 2)
            + cos(radians(p_buyer_lat::double precision))
            * cos(radians(rec.loc_lat::double precision))
            * power(sin(radians((rec.loc_lng::double precision - p_buyer_lng::double precision) / 2.0)), 2)
          ))
        )
      )::numeric, 1);
      v_dist_source := 'haversine_public_coords';
    END IF;

    -- Service area eligibility check (distance radius OR PIN prefix OR District match)
    v_area_ok := false;
    IF v_dist_km IS NOT NULL AND v_dist_km <= rec.service_radius_km THEN
      v_area_ok := true;
    ELSIF v_pin <> '' AND (
      v_pin = ANY(rec.service_pin_codes)
      OR left(v_pin, 3) = left(COALESCE(rec.shg_pin_code, ''), 3)
    ) THEN
      v_area_ok := true;
    ELSIF v_dist <> '' AND (
      lower(COALESCE(rec.shg_district, '')) = v_dist
      OR EXISTS (SELECT 1 FROM unnest(rec.service_districts) sd WHERE lower(sd) = v_dist)
    ) THEN
      v_area_ok := true;
    ELSIF v_pin = '' AND v_dist = '' AND p_buyer_lat IS NULL THEN
      v_area_ok := true;
    END IF;

    IF NOT v_area_ok THEN
      v_cnt_area_fail := v_cnt_area_fail + 1;
      CONTINUE;
    END IF;

    -- Transparent preparation + handling + travel time estimation
    v_prep_mins := COALESCE(rec.preparation_time_minutes, 120)
      + GREATEST(0, v_req_qty - 1) * COALESCE(rec.additional_prep_minutes_per_unit, 15);
    v_handling_mins := 20;

    IF v_method = 'pickup' THEN
      v_travel_mins := 0;
      v_deliv_fee := 0;
    ELSE
      IF v_dist_km IS NOT NULL THEN
        v_travel_mins := GREATEST(20, ROUND(v_dist_km * 3.0)::integer);
        v_deliv_fee := round(rec.base_delivery_fee + (v_dist_km * rec.per_km_fee), 0);
      ELSE
        v_travel_mins := 45;
        v_deliv_fee := rec.base_delivery_fee;
      END IF;
    END IF;

    v_total_mins := v_prep_mins + v_handling_mins + v_travel_mins;

    SELECT slot_label INTO v_earliest_slot
    FROM public.shg_production_slots sp
    WHERE sp.shg_id = rec.shg_id
      AND (sp.product_id = rec.product_id OR sp.product_id IS NULL)
      AND sp.is_active = true
    ORDER BY sp.start_time ASC
    LIMIT 1;

    v_matches := v_matches || jsonb_build_object(
      'shg_id', rec.shg_id,
      'product_id', rec.product_id,
      'product_slug', rec.slug,
      'shg_name_en', rec.shg_name_en,
      'shg_name_or', COALESCE(rec.shg_name_or, rec.shg_name_en),
      'verified', true,
      'district', rec.shg_district,
      'public_locality', COALESCE(rec.public_locality, rec.public_block, rec.shg_district),
      'public_business_address', CASE WHEN v_coords_consented THEN rec.public_business_address ELSE '' END,
      'public_pickup_point', CASE WHEN v_coords_consented THEN rec.public_pickup_point ELSE '' END,
      'latitude', CASE WHEN v_coords_consented THEN rec.loc_lat ELSE NULL END,
      'longitude', CASE WHEN v_coords_consented THEN rec.loc_lng ELSE NULL END,
      'image_path', COALESCE(rec.primary_image_path, '/images/traditional-pitha-platter.jpg'),
      'unit_price', rec.price,
      'quantity', v_req_qty,
      'quantity_unit', rec.quantity_unit,
      'available_capacity', v_avail_cap,
      'prep_minutes', v_prep_mins,
      'handling_minutes', v_handling_mins,
      'travel_minutes', v_travel_mins,
      'total_minutes', v_total_mins,
      'distance_km', v_dist_km,
      'distance_source', v_dist_source,
      'delivery_fee', v_deliv_fee,
      'total_estimated_price', round((rec.price * v_req_qty) + v_deliv_fee, 0),
      'earliest_slot', COALESCE(v_earliest_slot, 'Morning Fresh Batch (09:00 AM - 01:00 PM)'),
      'supports_delivery', v_supports_deliv,
      'supports_pickup', v_supports_pickup,
      'rating', CASE WHEN COALESCE(rec.review_count, 0) > 0 THEN rec.rating ELSE NULL END,
      'review_count', COALESCE(rec.review_count, 0),
      'is_approximate_estimate', true
    );
  END LOOP;

  IF jsonb_array_length(v_matches) = 0 THEN
    IF v_total_candidates = 0 THEN
      v_reasons := v_reasons || jsonb_build_array('product_or_seller_unavailable');
    END IF;
    IF v_cnt_capacity_fail > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('quantity_exceeds_capacity');
    END IF;
    IF v_cnt_holiday > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('no_available_slot');
    END IF;
    IF v_cnt_area_fail > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('delivery_area_not_supported');
    END IF;
    IF v_cnt_method_fail > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('fulfilment_method_unavailable');
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'matches', v_matches,
    'candidate_count', v_total_candidates,
    'reasons', v_reasons
  );
END;
$$;

-- =========================================================
-- 7. ATOMIC TEMPORARY RESERVATION + RELEASE RPCS
-- =========================================================
CREATE OR REPLACE FUNCTION public.reserve_mto_production_capacity(
  p_shg_id uuid,
  p_product_id uuid,
  p_quantity integer,
  p_capacity_date date DEFAULT CURRENT_DATE,
  p_fulfillment_method text DEFAULT 'delivery',
  p_slot_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prod record;
  v_shg record;
  v_cap record;
  v_expired_qty integer := 0;
  v_res_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to reserve production capacity';
  END IF;

  SELECT * INTO v_shg FROM public.shgs
  WHERE id = p_shg_id AND verification_status = 'approved' AND account_status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected SHG is not approved or active';
  END IF;

  SELECT * INTO v_prod FROM public.products
  WHERE id = p_product_id AND shg_id = p_shg_id AND is_published = true AND moderation_status = 'approved';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected product listing is unavailable for this SHG';
  END IF;

  IF p_quantity < COALESCE(v_prod.minimum_order_quantity, 1) OR p_quantity > COALESCE(v_prod.maximum_order_quantity, 100) THEN
    RAISE EXCEPTION 'Requested quantity is outside allowed MTO limits';
  END IF;

  -- Initialize daily capacity row if absent
  INSERT INTO public.shg_production_capacity (shg_id, product_id, capacity_date, slot_id, daily_capacity)
  VALUES (p_shg_id, p_product_id, COALESCE(p_capacity_date, CURRENT_DATE), p_slot_id, GREATEST(1, COALESCE(v_prod.daily_production_capacity, 25)))
  ON CONFLICT DO NOTHING;

  -- Row-level pessimistic lock prevents concurrent overbooking
  SELECT * INTO v_cap
  FROM public.shg_production_capacity
  WHERE shg_id = p_shg_id
    AND product_id = p_product_id
    AND capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
    AND ((p_slot_id IS NULL AND slot_id IS NULL) OR slot_id = p_slot_id)
  FOR UPDATE;

  IF v_cap.is_holiday THEN
    RAISE EXCEPTION 'SHG is not accepting MTO production on the selected date';
  END IF;

  -- Release expired holds first
  WITH expired AS (
    UPDATE public.made_to_order_reservations
    SET status = 'expired'
    WHERE shg_id = p_shg_id
      AND product_id = p_product_id
      AND capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
      AND status = 'active'
      AND expires_at < now()
    RETURNING quantity
  )
  SELECT COALESCE(SUM(quantity), 0) INTO v_expired_qty FROM expired;

  IF v_expired_qty > 0 THEN
    UPDATE public.shg_production_capacity
    SET reserved_quantity = GREATEST(0, reserved_quantity - v_expired_qty),
        updated_at = now()
    WHERE id = v_cap.id;
    v_cap.reserved_quantity := GREATEST(0, v_cap.reserved_quantity - v_expired_qty);
  END IF;

  IF (v_cap.committed_quantity + v_cap.reserved_quantity + p_quantity) > v_cap.daily_capacity THEN
    RAISE EXCEPTION 'Insufficient production capacity remaining for % (%)', v_prod.name_en, p_capacity_date;
  END IF;

  UPDATE public.shg_production_capacity
  SET reserved_quantity = reserved_quantity + p_quantity,
      updated_at = now()
  WHERE id = v_cap.id;

  INSERT INTO public.made_to_order_reservations (
    buyer_user_id, shg_id, product_id, capacity_date, slot_id, quantity, fulfillment_method, status
  ) VALUES (
    v_uid, p_shg_id, p_product_id, COALESCE(p_capacity_date, CURRENT_DATE), p_slot_id, p_quantity,
    CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END,
    'active'
  )
  RETURNING id INTO v_res_id;

  RETURN jsonb_build_object(
    'ok', true,
    'reservation_id', v_res_id,
    'available_after_hold', v_cap.daily_capacity - (v_cap.committed_quantity + v_cap.reserved_quantity + p_quantity)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.release_mto_capacity_reservation(p_reservation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_res record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_res FROM public.made_to_order_reservations
  WHERE id = p_reservation_id AND (buyer_user_id = v_uid OR public.is_verified_super_admin())
  FOR UPDATE;

  IF NOT FOUND OR v_res.status <> 'active' THEN
    RETURN jsonb_build_object('ok', true, 'already_released', true);
  END IF;

  UPDATE public.made_to_order_reservations SET status = 'released' WHERE id = v_res.id;

  UPDATE public.shg_production_capacity
  SET reserved_quantity = GREATEST(0, reserved_quantity - v_res.quantity),
      updated_at = now()
  WHERE shg_id = v_res.shg_id
    AND product_id = v_res.product_id
    AND capacity_date = v_res.capacity_date
    AND ((v_res.slot_id IS NULL AND slot_id IS NULL) OR slot_id = v_res.slot_id);

  RETURN jsonb_build_object('ok', true, 'released_quantity', v_res.quantity);
END;
$$;

-- =========================================================
-- 8. ATOMIC MTO CHECKOUT & CAPACITY RESERVATION RPC
-- =========================================================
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
  p_buyer_lng numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_shg record;
  v_prod record;
  v_loc record;
  v_cap record;
  v_method text := CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END;
  v_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_pin text := trim(COALESCE(p_shipping_address->>'pinCode', ''));
  v_dist text := lower(trim(COALESCE(p_shipping_address->>'district', '')));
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

  -- Verify SHG is approved and active
  SELECT * INTO v_shg FROM public.shgs
  WHERE id = p_shg_id AND verification_status = 'approved' AND account_status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected SHG is not approved or active';
  END IF;

  -- Verify product listing belongs to this SHG, is published & approved
  SELECT * INTO v_prod FROM public.products
  WHERE id = p_product_id AND shg_id = p_shg_id AND is_published = true AND moderation_status = 'approved';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected product listing is unavailable';
  END IF;

  IF v_prod.fulfillment_type <> 'made_to_order' AND v_prod.availability <> 'mto' THEN
    RAISE EXCEPTION 'Product is not configured for Made-to-Order fulfilment';
  END IF;

  IF v_qty < COALESCE(v_prod.minimum_order_quantity, 1) OR v_qty > COALESCE(v_prod.maximum_order_quantity, 100) THEN
    RAISE EXCEPTION 'Quantity must be between % and %', COALESCE(v_prod.minimum_order_quantity, 1), COALESCE(v_prod.maximum_order_quantity, 100);
  END IF;

  SELECT * INTO v_loc FROM public.shg_public_locations WHERE shg_id = p_shg_id;

  IF v_method = 'delivery' AND (NOT COALESCE(v_prod.supports_delivery, true) OR NOT COALESCE(v_loc.supports_delivery, true)) THEN
    RAISE EXCEPTION 'Delivery is not supported for this SHG product';
  END IF;
  IF v_method = 'pickup' AND (NOT COALESCE(v_prod.supports_pickup, true) OR NOT COALESCE(v_loc.supports_pickup, true)) THEN
    RAISE EXCEPTION 'Pickup is not supported for this SHG product';
  END IF;

  -- Server-side geospatial / service-area validation
  v_coords_consented := COALESCE(v_loc.public_location_consented, false)
    AND v_loc.visibility_mode = 'public_business_location'
    AND v_loc.latitude IS NOT NULL
    AND v_loc.longitude IS NOT NULL;

  IF v_coords_consented AND p_buyer_lat IS NOT NULL AND p_buyer_lng IS NOT NULL THEN
    v_dist_km := round((
      6371.0 * 2.0 * asin(
        LEAST(1.0, sqrt(
          power(sin(radians((v_loc.latitude::double precision - p_buyer_lat::double precision) / 2.0)), 2)
          + cos(radians(p_buyer_lat::double precision))
          * cos(radians(v_loc.latitude::double precision))
          * power(sin(radians((v_loc.longitude::double precision - p_buyer_lng::double precision) / 2.0)), 2)
        ))
      )
    )::numeric, 1);
    v_dist_source := 'haversine_public_coords';
  END IF;

  IF v_dist_km IS NOT NULL AND v_dist_km <= COALESCE(v_loc.service_radius_km, 35.0) THEN
    v_area_ok := true;
  ELSIF v_pin <> '' AND (
    v_pin = ANY(COALESCE(v_loc.service_pin_codes, ARRAY[]::text[]))
    OR left(v_pin, 3) = left(COALESCE(v_shg.pin_code, ''), 3)
  ) THEN
    v_area_ok := true;
  ELSIF v_dist <> '' AND (
    lower(COALESCE(v_shg.district, '')) = v_dist
    OR EXISTS (SELECT 1 FROM unnest(COALESCE(v_loc.service_districts, ARRAY[]::text[])) sd WHERE lower(sd) = v_dist)
  ) THEN
    v_area_ok := true;
  END IF;

  IF NOT v_area_ok THEN
    RAISE EXCEPTION 'Selected delivery address/area is outside this SHG service coverage';
  END IF;

  -- Atomic capacity row initialization and FOR UPDATE lock
  INSERT INTO public.shg_production_capacity (shg_id, product_id, capacity_date, slot_id, daily_capacity)
  VALUES (p_shg_id, p_product_id, COALESCE(p_capacity_date, CURRENT_DATE), NULL, GREATEST(1, COALESCE(v_prod.daily_production_capacity, 25)))
  ON CONFLICT DO NOTHING;

  SELECT * INTO v_cap
  FROM public.shg_production_capacity
  WHERE shg_id = p_shg_id
    AND product_id = p_product_id
    AND capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
    AND slot_id IS NULL
  FOR UPDATE;

  IF v_cap.is_holiday THEN
    RAISE EXCEPTION 'Selected production date is marked unavailable by the SHG';
  END IF;

  -- Clean up expired holds
  WITH expired AS (
    UPDATE public.made_to_order_reservations
    SET status = 'expired'
    WHERE shg_id = p_shg_id
      AND product_id = p_product_id
      AND capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
      AND status = 'active'
      AND expires_at < now()
    RETURNING quantity
  )
  SELECT COALESCE(SUM(quantity), 0) INTO v_expired_qty FROM expired;

  IF v_expired_qty > 0 THEN
    UPDATE public.shg_production_capacity
    SET reserved_quantity = GREATEST(0, reserved_quantity - v_expired_qty)
    WHERE id = v_cap.id;
    v_cap.reserved_quantity := GREATEST(0, v_cap.reserved_quantity - v_expired_qty);
  END IF;

  IF (v_cap.committed_quantity + v_cap.reserved_quantity + v_qty) > v_cap.daily_capacity THEN
    RAISE EXCEPTION 'Production capacity exhausted for this SHG on %', COALESCE(p_capacity_date, CURRENT_DATE);
  END IF;

  -- Server-side pricing and fulfilment time estimates
  v_prep_mins := COALESCE(v_prod.preparation_time_minutes, 120)
    + GREATEST(0, v_qty - 1) * COALESCE(v_prod.additional_prep_minutes_per_unit, 15);

  IF v_method = 'pickup' THEN
    v_travel_mins := 0;
    v_deliv_fee := 0;
  ELSE
    IF v_dist_km IS NOT NULL THEN
      v_travel_mins := GREATEST(20, ROUND(v_dist_km * 3.0)::integer);
      v_deliv_fee := round(COALESCE(v_loc.base_delivery_fee, 50) + (v_dist_km * COALESCE(v_loc.per_km_fee, 5)), 0);
    ELSE
      v_travel_mins := 45;
      v_deliv_fee := COALESCE(v_loc.base_delivery_fee, 50);
    END IF;
  END IF;

  v_total_mins := v_prep_mins + v_handling_mins + v_travel_mins;
  v_subtotal := round(v_prod.price * v_qty, 2);
  v_total := v_subtotal + v_deliv_fee;

  v_prep_deadline := now() + make_interval(mins => v_prep_mins);
  v_expected_ready := v_prep_deadline;
  v_expected_dispatch := v_expected_ready + make_interval(mins => v_handling_mins);

  v_order_num := 'UDY-MTO-' || to_char(now(), 'YYMMDD') || '-' || lpad(floor(random() * 10000)::text, 4, '0');
  v_shg_order_num := v_order_num || '-S1';

  INSERT INTO public.orders (
    customer_id, order_number, customer_name, customer_mobile, customer_email,
    shipping_address, shipping_district, shipping_pin_code,
    payment_method, items_subtotal, delivery_charge, bundle_discount, coupon_discount,
    total_payable, overall_status, placed_at
  ) VALUES (
    v_uid,
    v_order_num,
    COALESCE(NULLIF(p_customer->>'fullName', ''), 'UDYAMINI Customer'),
    COALESCE(NULLIF(p_customer->>'mobile', ''), '9000000000'),
    COALESCE(p_customer->>'email', ''),
    p_shipping_address,
    COALESCE(NULLIF(p_shipping_address->>'district', ''), v_shg.district),
    v_pin,
    COALESCE(NULLIF(p_payment_method, ''), 'upi'),
    v_subtotal,
    v_deliv_fee,
    0,
    0,
    v_total,
    'placed',
    now()
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.shg_orders (
    order_id, shg_id, shg_order_number,
    customer_name, customer_mobile, shipping_address, shipping_district, shipping_pin_code,
    payment_method, items_subtotal, status, shipment_status,
    fulfillment_type, fulfillment_method, mto_status,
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
    v_subtotal,
    'new',
    'new_order',
    'made_to_order',
    v_method,
    'requested',
    v_prep_deadline,
    v_expected_ready,
    v_expected_dispatch,
    COALESCE(p_buyer_instructions, ''),
    jsonb_build_array(jsonb_build_object('status', 'requested', 'updatedAt', now(), 'note', 'Made-to-Order request placed'))
  )
  RETURNING id INTO v_shg_order_id;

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
    true,
    'MTO-SIM-' || substring(v_order_id::text, 1, 8)
  );

  -- Commit capacity atomically
  UPDATE public.shg_production_capacity
  SET committed_quantity = committed_quantity + v_qty,
      updated_at = now()
  WHERE id = v_cap.id;

  INSERT INTO public.made_to_order_reservations (
    buyer_user_id, shg_id, product_id, capacity_date, quantity, fulfillment_method, status, order_id
  ) VALUES (
    v_uid, p_shg_id, v_prod.id, COALESCE(p_capacity_date, CURRENT_DATE), v_qty, v_method, 'converted', v_order_id
  )
  RETURNING id INTO v_res_id;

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
    'Order submitted and production capacity committed', v_expected_ready
  );

  -- In-app notifications for Buyer and SHG owner
  INSERT INTO public.notifications (
    recipient_user_id, shg_id, category, event_key, title_en, title_or, body_en, body_or, action_url
  ) VALUES
  (
    v_uid, NULL, 'orders', 'mto_order_placed',
    'Made-to-Order Request Placed #' || v_order_num,
    'ତାଜା ଅର୍ଡର ପଞ୍ଜୀକୃତ #' || v_order_num,
    format('%s × %s assigned to %s. Fresh preparation begins after SHG confirmation.', v_qty, v_prod.name_en, v_shg.name_en),
    format('%s × %s %s ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ହେବ।', v_qty, COALESCE(v_prod.name_or, v_prod.name_en), COALESCE(v_shg.name_or, v_shg.name_en)),
    '/account?tab=orders'
  ),
  (
    v_shg.owner_user_id, v_shg.id, 'orders', 'mto_new_request',
    'New Made-to-Order Request #' || v_shg_order_num,
    'ନୂଆ ତାଜା ଅର୍ଡର ଅନୁରୋଧ #' || v_shg_order_num,
    format('%s × %s (%s). Please review and accept preparation.', v_qty, v_prod.name_en, v_method),
    format('%s × %s (%s)। ଦୟାକରି ପ୍ରସ୍ତୁତି ଆରମ୍ଭ କରନ୍ତୁ।', v_qty, COALESCE(v_prod.name_or, v_prod.name_en), v_method),
    '/seller/mto-orders'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'orderId', v_order_id,
    'orderNumber', v_order_num,
    'shgOrderId', v_shg_order_id,
    'shgOrderNumber', v_shg_order_num,
    'reservationId', v_res_id,
    'placedAt', now(),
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

-- =========================================================
-- 9. SELLER MTO PREPARATION TRANSITION RPC
-- =========================================================
CREATE OR REPLACE FUNCTION public.transition_mto_shg_order(
  p_shg_order_id uuid,
  p_next_mto_status text,
  p_note text DEFAULT '',
  p_expected_ready_at timestamptz DEFAULT NULL,
  p_rejection_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ord record;
  v_parent record;
  v_shg record;
  v_next_std_status text;
  v_next_ship_status text;
  v_title_en text;
  v_body_en text;
  v_title_or text;
  v_body_or text;
  v_ready_changed boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ord FROM public.shg_orders WHERE id = p_shg_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHG order not found';
  END IF;

  IF NOT public.owns_shg(v_ord.shg_id) AND NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Unauthorized: You cannot manage another SHG order';
  END IF;

  SELECT * INTO v_parent FROM public.orders WHERE id = v_ord.order_id;
  SELECT * INTO v_shg FROM public.shgs WHERE id = v_ord.shg_id;

  IF p_next_mto_status NOT IN (
    'accepted','preparing','ready_for_pickup','ready_for_dispatch','dispatched','delivered','rejected','cancelled'
  ) THEN
    RAISE EXCEPTION 'Unsupported MTO transition status: %', p_next_mto_status;
  END IF;

  v_ready_changed := p_expected_ready_at IS NOT NULL
    AND (v_ord.expected_ready_at IS NULL OR p_expected_ready_at <> v_ord.expected_ready_at);

  v_next_std_status := CASE p_next_mto_status
    WHEN 'accepted' THEN 'processing'
    WHEN 'preparing' THEN 'processing'
    WHEN 'ready_for_pickup' THEN 'processing'
    WHEN 'ready_for_dispatch' THEN 'processing'
    WHEN 'dispatched' THEN 'shipped'
    WHEN 'delivered' THEN 'delivered'
    WHEN 'rejected' THEN 'cancelled'
    WHEN 'cancelled' THEN 'cancelled'
    ELSE v_ord.status
  END;

  v_next_ship_status := CASE p_next_mto_status
    WHEN 'accepted' THEN 'confirmed'
    WHEN 'preparing' THEN 'packing'
    WHEN 'ready_for_pickup' THEN 'ready_to_ship'
    WHEN 'ready_for_dispatch' THEN 'ready_to_ship'
    WHEN 'dispatched' THEN 'dispatched'
    WHEN 'delivered' THEN 'delivered'
    WHEN 'rejected' THEN 'cancelled'
    WHEN 'cancelled' THEN 'cancelled'
    ELSE v_ord.shipment_status
  END;

  UPDATE public.shg_orders
  SET
    mto_status = p_next_mto_status,
    status = v_next_std_status,
    shipment_status = v_next_ship_status,
    prep_started_at = CASE WHEN p_next_mto_status = 'preparing' AND prep_started_at IS NULL THEN now() ELSE prep_started_at END,
    expected_ready_at = COALESCE(p_expected_ready_at, expected_ready_at),
    rejection_reason = CASE WHEN p_next_mto_status IN ('rejected','cancelled') THEN COALESCE(NULLIF(p_rejection_reason, ''), rejection_reason) ELSE rejection_reason END,
    status_history = COALESCE(status_history, '[]'::jsonb) || jsonb_build_object(
      'status', p_next_mto_status,
      'updatedAt', now(),
      'note', COALESCE(NULLIF(p_note, ''), NULLIF(p_rejection_reason, ''), p_next_mto_status)
    ),
    updated_at = now()
  WHERE id = v_ord.id;

  UPDATE public.orders
  SET overall_status = CASE v_next_std_status
    WHEN 'processing' THEN 'processing'
    WHEN 'shipped' THEN 'shipped'
    WHEN 'delivered' THEN 'delivered'
    WHEN 'cancelled' THEN 'cancelled'
    ELSE overall_status
  END
  WHERE id = v_ord.order_id;

  -- Release committed capacity if rejected or cancelled
  IF p_next_mto_status IN ('rejected', 'cancelled') AND COALESCE(v_ord.mto_status, '') NOT IN ('rejected', 'cancelled') THEN
    WITH res_rows AS (
      UPDATE public.made_to_order_reservations
      SET status = 'released'
      WHERE order_id = v_ord.order_id AND shg_id = v_ord.shg_id AND status IN ('converted', 'active')
      RETURNING product_id, capacity_date, quantity
    )
    UPDATE public.shg_production_capacity cap
    SET committed_quantity = GREATEST(0, cap.committed_quantity - r.quantity),
        updated_at = now()
    FROM res_rows r
    WHERE cap.shg_id = v_ord.shg_id
      AND cap.product_id = r.product_id
      AND cap.capacity_date = r.capacity_date
      AND cap.slot_id IS NULL;
  END IF;

  INSERT INTO public.order_preparation_events (
    shg_order_id, order_id, shg_id, actor_user_id, event_status, note, expected_ready_at
  ) VALUES (
    v_ord.id, v_ord.order_id, v_ord.shg_id, v_uid, p_next_mto_status,
    COALESCE(NULLIF(p_note, ''), NULLIF(p_rejection_reason, ''), ''),
    COALESCE(p_expected_ready_at, v_ord.expected_ready_at)
  );

  v_title_en := CASE p_next_mto_status
    WHEN 'accepted' THEN 'Order Accepted by ' || v_shg.name_en
    WHEN 'preparing' THEN 'Fresh Preparation Started'
    WHEN 'ready_for_pickup' THEN 'Order Ready for Pickup'
    WHEN 'ready_for_dispatch' THEN 'Order Ready for Dispatch'
    WHEN 'dispatched' THEN 'Fresh Order Dispatched'
    WHEN 'delivered' THEN 'Order Delivered'
    WHEN 'rejected' THEN 'Order Declined by SHG'
    ELSE 'Order Cancelled'
  END;

  v_body_en := format(
    'Order #%s (%s). %s%s',
    v_ord.shg_order_number,
    replace(p_next_mto_status, '_', ' '),
    CASE WHEN v_ready_changed THEN 'Updated ready estimate: ' || to_char(p_expected_ready_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon HH12:MI AM') || '. ' ELSE '' END,
    COALESCE(NULLIF(p_rejection_reason, ''), NULLIF(p_note, ''), '')
  );

  v_title_or := 'ଅର୍ଡର ସ୍ଥିତି ଅପଡେଟ୍: #' || v_ord.shg_order_number;
  v_body_or := v_body_en;

  IF v_parent.customer_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      recipient_user_id, shg_id, category, event_key, title_en, title_or, body_en, body_or, action_url
    ) VALUES (
      v_parent.customer_id, NULL, 'orders', 'mto_' || p_next_mto_status,
      v_title_en, v_title_or, v_body_en, v_body_or, '/account?tab=orders'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'shgOrderId', v_ord.id,
    'mtoStatus', p_next_mto_status,
    'readyEstimateChanged', v_ready_changed,
    'customerEmail', COALESCE(v_parent.customer_email, ''),
    'customerName', COALESCE(v_parent.customer_name, ''),
    'orderNumber', v_parent.order_number,
    'shgName', v_shg.name_en
  );
END;
$$;

-- =========================================================
-- 10. ADMIN MTO OPERATIONS MONITORING RPC
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_admin_mto_monitoring()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_summary jsonb;
  v_orders jsonb;
  v_capacity jsonb;
BEGIN
  IF NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Super Admin authorization required';
  END IF;

  SELECT jsonb_build_object(
    'mto_products_count', (SELECT COUNT(*) FROM public.products WHERE fulfillment_type = 'made_to_order' AND is_published = true),
    'participating_shgs', (SELECT COUNT(DISTINCT shg_id) FROM public.products WHERE fulfillment_type = 'made_to_order' AND is_published = true),
    'active_mto_orders', (SELECT COUNT(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND COALESCE(mto_status, 'requested') NOT IN ('delivered','rejected','cancelled')),
    'delayed_orders', (SELECT COUNT(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND COALESCE(mto_status, 'requested') IN ('requested','accepted','preparing') AND prep_deadline_at < now()),
    'cancelled_or_rejected', (SELECT COUNT(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND mto_status IN ('rejected','cancelled'))
  ) INTO v_summary;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_orders
  FROM (
    SELECT
      so.id,
      so.shg_order_number,
      so.shg_id,
      s.name_en AS shg_name,
      s.district,
      so.mto_status,
      so.fulfillment_method,
      so.items_subtotal,
      so.prep_deadline_at,
      so.expected_ready_at,
      (so.prep_deadline_at IS NOT NULL AND so.prep_deadline_at < now() AND COALESCE(so.mto_status,'requested') IN ('requested','accepted','preparing')) AS is_delayed,
      so.created_at
    FROM public.shg_orders so
    JOIN public.shgs s ON s.id = so.shg_id
    WHERE so.fulfillment_type = 'made_to_order'
    ORDER BY so.created_at DESC
    LIMIT 100
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(c)), '[]'::jsonb)
  INTO v_capacity
  FROM (
    SELECT
      cap.shg_id,
      s.name_en AS shg_name,
      s.district,
      p.name_en AS product_name,
      p.quantity_unit,
      cap.capacity_date,
      cap.daily_capacity,
      cap.committed_quantity,
      cap.reserved_quantity,
      GREATEST(0, cap.daily_capacity - cap.committed_quantity - cap.reserved_quantity) AS available_capacity,
      cap.is_holiday
    FROM public.shg_production_capacity cap
    JOIN public.shgs s ON s.id = cap.shg_id
    JOIN public.products p ON p.id = cap.product_id
    WHERE cap.capacity_date >= CURRENT_DATE
    ORDER BY cap.capacity_date ASC
    LIMIT 100
  ) c;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'orders', v_orders,
    'capacity', v_capacity
  );
END;
$$;

COMMIT;
