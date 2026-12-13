-- UDYAMINI – Fix Live Location Based Nearby SHG Search & 4-Tier Smart Matching
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Safe, additive migration pinning search_path = '' and never inserting fake coordinates.

BEGIN;

-- =========================================================
-- 1. DISTRICT ALIAS NORMALIZER (CITY <-> DISTRICT)
-- =========================================================
CREATE OR REPLACE FUNCTION public.normalize_odisha_district(p_val text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE pg_catalog.lower(pg_catalog.btrim(COALESCE(p_val, '')))
    WHEN 'bhubaneswar' THEN 'khordha'
    WHEN 'bbsr' THEN 'khordha'
    WHEN 'khurda' THEN 'khordha'
    WHEN 'berhampur' THEN 'ganjam'
    WHEN 'brahmapur' THEN 'ganjam'
    WHEN 'rourkela' THEN 'sundargarh'
    WHEN 'baripada' THEN 'mayurbhanj'
    WHEN 'phulbani' THEN 'kandhamal'
    WHEN 'balangir' THEN 'bolangir'
    ELSE pg_catalog.lower(pg_catalog.btrim(COALESCE(p_val, '')))
  END;
$$;

-- =========================================================
-- 2. SECURE 4-TIER NEARBY SHG MATCHING ENGINE (PINNED search_path = '')
-- =========================================================
DROP FUNCTION IF EXISTS public.find_matching_shgs_for_mto(uuid, text, integer, date, text, text, text, numeric, numeric);

CREATE OR REPLACE FUNCTION public.find_matching_shgs_for_mto(
  p_product_id uuid DEFAULT NULL,
  p_product_slug text DEFAULT NULL,
  p_quantity integer DEFAULT 1,
  p_capacity_date date DEFAULT CURRENT_DATE,
  p_fulfillment_method text DEFAULT 'delivery',
  p_pin_code text DEFAULT '',
  p_district text DEFAULT '',
  p_buyer_lat numeric DEFAULT NULL,
  p_buyer_lng numeric DEFAULT NULL,
  p_preferred_radius_km numeric DEFAULT 10.0,
  p_extended_radius_km numeric DEFAULT 25.0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_target_slug text;
  v_req_qty integer := GREATEST(1, COALESCE(p_quantity, 1));
  v_method text := CASE WHEN p_fulfillment_method = 'pickup' THEN 'pickup' ELSE 'delivery' END;
  v_pin text := pg_catalog.btrim(COALESCE(p_pin_code, ''));
  v_dist_norm text := public.normalize_odisha_district(p_district);
  v_pref_km numeric := GREATEST(1.0, COALESCE(p_preferred_radius_km, 10.0));
  v_ext_km numeric := GREATEST(v_pref_km, COALESCE(p_extended_radius_km, 25.0));
  v_has_buyer_coords boolean := (
    p_buyer_lat IS NOT NULL
    AND p_buyer_lng IS NOT NULL
    AND p_buyer_lat BETWEEN -90 AND 90
    AND p_buyer_lng BETWEEN -180 AND 180
  );
  v_tier1 jsonb := '[]'::jsonb;
  v_tier2 jsonb := '[]'::jsonb;
  v_tier3 jsonb := '[]'::jsonb;
  v_tier4 jsonb := '[]'::jsonb;
  v_selected jsonb := '[]'::jsonb;
  v_reasons jsonb := '[]'::jsonb;
  v_tier_used text := 'none';
  v_total_rows integer := 0;
  v_cnt_unapproved_shg integer := 0;
  v_cnt_inactive_sf integer := 0;
  v_cnt_capacity_fail integer := 0;
  v_cnt_holiday integer := 0;
  v_cnt_method_fail integer := 0;
  v_cnt_missing_coords integer := 0;
  v_cnt_outside_area integer := 0;
  rec record;
  v_dist_km numeric;
  v_dist_source text;
  v_avail_cap integer;
  v_prep_mins integer;
  v_handling_mins integer := 20;
  v_travel_mins integer;
  v_total_mins integer;
  v_deliv_fee numeric;
  v_supports_deliv boolean;
  v_supports_pickup boolean;
  v_coords_consented boolean;
  v_earliest_slot text;
  v_area_pin_dist_match boolean;
  v_item_tier text;
  v_item_json jsonb;
BEGIN
  IF p_buyer_lat IS NOT NULL AND (p_buyer_lat < -90 OR p_buyer_lat > 90) THEN
    RAISE EXCEPTION 'Invalid latitude range: %', p_buyer_lat;
  END IF;
  IF p_buyer_lng IS NOT NULL AND (p_buyer_lng < -180 OR p_buyer_lng > 180) THEN
    RAISE EXCEPTION 'Invalid longitude range: %', p_buyer_lng;
  END IF;

  IF p_product_slug IS NOT NULL AND pg_catalog.btrim(p_product_slug) <> '' THEN
    v_target_slug := pg_catalog.btrim(p_product_slug);
  ELSIF p_product_id IS NOT NULL THEN
    SELECT p.slug INTO v_target_slug FROM public.products p WHERE p.id = p_product_id LIMIT 1;
  END IF;

  IF v_target_slug IS NULL THEN
    RETURN jsonb_build_object(
      'matches', '[]'::jsonb,
      'match_tier_used', 'none',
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
      s.verification_status,
      s.account_status,
      sf.id AS storefront_id,
      sf.visibility_status AS sf_visibility_status,
      COALESCE(NULLIF(sf.display_name_en, ''), s.name_en) AS shg_name_en,
      COALESCE(NULLIF(sf.display_name_or, ''), s.name_or) AS shg_name_or,
      s.district AS shg_district,
      s.pin_code AS shg_pin_code,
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
      COALESCE(loc.service_radius_km, 25.0) AS service_radius_km,
      COALESCE(loc.supports_delivery, true) AS loc_supports_delivery,
      COALESCE(loc.supports_pickup, true) AS loc_supports_pickup,
      COALESCE(loc.base_delivery_fee, 50.0) AS base_delivery_fee,
      COALESCE(loc.per_km_fee, 5.0) AS per_km_fee,
      cap.daily_capacity AS cap_daily,
      cap.committed_quantity AS cap_committed,
      COALESCE(cap.is_holiday, false) AS is_holiday
    FROM public.products p
    JOIN public.shgs s ON s.id = p.shg_id
    LEFT JOIN public.storefronts sf ON sf.shg_id = s.id
    LEFT JOIN public.shg_public_locations loc ON loc.shg_id = s.id
    LEFT JOIN public.shg_production_capacity cap
      ON cap.shg_id = s.id
      AND cap.product_id = p.id
      AND cap.capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
      AND cap.slot_id IS NULL
    WHERE (p.id = p_product_id OR p.slug = v_target_slug)
      AND p.is_published = true
      AND p.moderation_status = 'approved'
  LOOP
    v_total_rows := v_total_rows + 1;

    -- Gate 1: SHG Approval & Active Status
    IF rec.verification_status <> 'approved' OR rec.account_status <> 'active' THEN
      v_cnt_unapproved_shg := v_cnt_unapproved_shg + 1;
      CONTINUE;
    END IF;

    -- Gate 2: Active Storefront & Not Hidden
    IF rec.storefront_id IS NULL OR rec.sf_visibility_status <> 'active' OR COALESCE(rec.visibility_mode, 'district_only') = 'hidden' THEN
      v_cnt_inactive_sf := v_cnt_inactive_sf + 1;
      CONTINUE;
    END IF;

    -- Gate 3: Quantity Bounds & Holiday Closure
    IF v_req_qty < COALESCE(rec.minimum_order_quantity, 1) OR v_req_qty > COALESCE(rec.maximum_order_quantity, 100) THEN
      v_cnt_capacity_fail := v_cnt_capacity_fail + 1;
      CONTINUE;
    END IF;

    IF rec.is_holiday THEN
      v_cnt_holiday := v_cnt_holiday + 1;
      CONTINUE;
    END IF;

    -- Gate 4: Available Production Capacity
    v_avail_cap := GREATEST(
      0,
      COALESCE(rec.cap_daily, rec.product_daily_capacity, 25)
      - COALESCE(rec.cap_committed, 0)
      - COALESCE((
          SELECT pg_catalog.sum(r.quantity)
          FROM public.made_to_order_reservations r
          WHERE r.shg_id = rec.shg_id
            AND r.product_id = rec.product_id
            AND r.capacity_date = COALESCE(p_capacity_date, CURRENT_DATE)
            AND r.status = 'active'
            AND r.expires_at > pg_catalog.now()
        ), 0)
    );

    IF v_avail_cap < v_req_qty THEN
      v_cnt_capacity_fail := v_cnt_capacity_fail + 1;
      CONTINUE;
    END IF;

    -- Gate 5: Fulfilment Method Support
    v_supports_deliv := COALESCE(rec.prod_supports_delivery, true) AND COALESCE(rec.loc_supports_delivery, true);
    v_supports_pickup := COALESCE(rec.prod_supports_pickup, true) AND COALESCE(rec.loc_supports_pickup, true);
    IF (v_method = 'delivery' AND NOT v_supports_deliv) OR (v_method = 'pickup' AND NOT v_supports_pickup) THEN
      v_cnt_method_fail := v_cnt_method_fail + 1;
      CONTINUE;
    END IF;

    -- Gate 6: Authorized Public Coordinates & Validated Haversine (Never Private Addresses!)
    v_coords_consented := COALESCE(rec.public_location_consented, false)
      AND rec.visibility_mode = 'public_business_location'
      AND rec.loc_lat IS NOT NULL
      AND rec.loc_lng IS NOT NULL
      AND rec.loc_lat BETWEEN -90 AND 90
      AND rec.loc_lng BETWEEN -180 AND 180;

    IF NOT v_coords_consented THEN
      v_cnt_missing_coords := v_cnt_missing_coords + 1;
    END IF;

    v_dist_km := NULL;
    v_dist_source := 'missing_public_coords';

    IF v_coords_consented AND v_has_buyer_coords THEN
      v_dist_km := pg_catalog.round((
        6371.0 * 2.0 * pg_catalog.asin(
          LEAST(1.0, pg_catalog.sqrt(
            pg_catalog.power(pg_catalog.sin(pg_catalog.radians((rec.loc_lat::double precision - p_buyer_lat::double precision) / 2.0)), 2)
            + pg_catalog.cos(pg_catalog.radians(p_buyer_lat::double precision))
            * pg_catalog.cos(pg_catalog.radians(rec.loc_lat::double precision))
            * pg_catalog.power(pg_catalog.sin(pg_catalog.radians((rec.loc_lng::double precision - p_buyer_lng::double precision) / 2.0)), 2)
          ))
        )
      )::numeric, 1);
      v_dist_source := 'haversine_public_coords';
    END IF;

    v_area_pin_dist_match := (
      (v_pin <> '' AND (
        v_pin = ANY(rec.service_pin_codes)
        OR pg_catalog.left(v_pin, 3) = pg_catalog.left(COALESCE(rec.shg_pin_code, ''), 3)
      ))
      OR (v_dist_norm <> '' AND (
        public.normalize_odisha_district(rec.shg_district) = v_dist_norm
        OR EXISTS (
          SELECT 1 FROM pg_catalog.unnest(rec.service_districts) sd
          WHERE public.normalize_odisha_district(sd) = v_dist_norm
        )
      ))
    );

    -- Determine Smart Matching Tier
    v_item_tier := NULL;
    IF v_dist_km IS NOT NULL AND v_dist_km <= v_pref_km THEN
      v_item_tier := 'preferred_radius';
    ELSIF v_dist_km IS NOT NULL AND v_dist_km <= GREATEST(v_ext_km, rec.service_radius_km) THEN
      v_item_tier := 'extended_radius';
    ELSIF v_area_pin_dist_match THEN
      v_item_tier := 'service_area_pin_district';
      v_dist_source := 'district_pin_match';
    ELSIF v_dist_km IS NOT NULL AND v_dist_km > GREATEST(v_ext_km, rec.service_radius_km) THEN
      v_cnt_outside_area := v_cnt_outside_area + 1;
      IF v_supports_pickup THEN
        v_item_tier := 'pickup_or_regional_fallback';
      END IF;
    ELSIF NOT v_coords_consented AND (v_supports_pickup OR v_supports_deliv) THEN
      v_item_tier := 'pickup_or_regional_fallback';
    ELSE
      v_cnt_outside_area := v_cnt_outside_area + 1;
    END IF;

    IF v_item_tier IS NULL THEN
      CONTINUE;
    END IF;

    v_prep_mins := COALESCE(rec.preparation_time_minutes, 120)
      + GREATEST(0, v_req_qty - 1) * COALESCE(rec.additional_prep_minutes_per_unit, 15);

    IF v_method = 'pickup' THEN
      v_travel_mins := 0;
      v_deliv_fee := 0;
    ELSIF v_dist_km IS NOT NULL THEN
      v_travel_mins := GREATEST(20, pg_catalog.round(v_dist_km * 3.0)::integer);
      v_deliv_fee := pg_catalog.round(rec.base_delivery_fee + (v_dist_km * rec.per_km_fee), 0);
    ELSE
      v_travel_mins := NULL;
      v_deliv_fee := rec.base_delivery_fee;
    END IF;

    v_total_mins := v_prep_mins + v_handling_mins + COALESCE(v_travel_mins, 0);

    SELECT sp.slot_label INTO v_earliest_slot
    FROM public.shg_production_slots sp
    WHERE sp.shg_id = rec.shg_id
      AND (sp.product_id = rec.product_id OR sp.product_id IS NULL)
      AND sp.is_active = true
    ORDER BY sp.start_time ASC
    LIMIT 1;

    v_item_json := jsonb_build_object(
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
      'has_public_coords', v_coords_consented,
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
      'match_tier', v_item_tier,
      'delivery_fee', v_deliv_fee,
      'total_estimated_price', pg_catalog.round((rec.price * v_req_qty) + v_deliv_fee, 0),
      'earliest_slot', COALESCE(v_earliest_slot, 'Morning Fresh Batch (09:00 AM - 01:00 PM)'),
      'supports_delivery', v_supports_deliv,
      'supports_pickup', v_supports_pickup,
      'rating', CASE WHEN COALESCE(rec.review_count, 0) > 0 THEN rec.rating ELSE NULL END,
      'review_count', COALESCE(rec.review_count, 0),
      'is_approximate_estimate', true
    );

    IF v_item_tier = 'preferred_radius' THEN
      v_tier1 := v_tier1 || v_item_json;
    ELSIF v_item_tier = 'extended_radius' THEN
      v_tier2 := v_tier2 || v_item_json;
    ELSIF v_item_tier = 'service_area_pin_district' THEN
      v_tier3 := v_tier3 || v_item_json;
    ELSE
      v_tier4 := v_tier4 || v_item_json;
    END IF;
  END LOOP;

  -- Tier Selection Priority: Tier 1 -> Tier 2 -> Tier 3 -> Tier 4 (sorted ascending by distance_km)
  IF pg_catalog.jsonb_array_length(v_tier1) > 0 THEN
    v_selected := v_tier1;
    v_tier_used := 'preferred_radius';
  ELSIF pg_catalog.jsonb_array_length(v_tier2) > 0 THEN
    v_selected := v_tier2;
    v_tier_used := 'extended_radius';
  ELSIF pg_catalog.jsonb_array_length(v_tier3) > 0 THEN
    v_selected := v_tier3;
    v_tier_used := 'service_area_pin_district';
  ELSIF pg_catalog.jsonb_array_length(v_tier4) > 0 THEN
    v_selected := v_tier4;
    v_tier_used := 'pickup_or_regional_fallback';
  END IF;

  IF pg_catalog.jsonb_array_length(v_selected) > 0 THEN
    SELECT COALESCE(pg_catalog.jsonb_agg(elem ORDER BY (elem->>'distance_km')::numeric ASC NULLS LAST, (elem->>'total_minutes')::integer ASC), '[]'::jsonb)
    INTO v_selected
    FROM pg_catalog.jsonb_array_elements(v_selected) AS elem;
  ELSE
    IF v_total_rows = 0 OR v_cnt_unapproved_shg > 0 OR v_cnt_inactive_sf > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('product_or_seller_unavailable');
    END IF;
    IF v_cnt_capacity_fail > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('quantity_exceeds_capacity');
    END IF;
    IF v_cnt_holiday > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('no_available_slot');
    END IF;
    IF v_cnt_method_fail > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('fulfilment_method_unavailable');
    END IF;
    IF v_cnt_outside_area > 0 THEN
      v_reasons := v_reasons || jsonb_build_array('delivery_area_not_supported');
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'matches', v_selected,
    'match_tier_used', v_tier_used,
    'candidate_count', v_total_rows,
    'filter_diagnostics', jsonb_build_object(
      'total_candidates', v_total_rows,
      'unapproved_or_inactive_shg', v_cnt_unapproved_shg,
      'inactive_storefront', v_cnt_inactive_sf,
      'capacity_insufficient', v_cnt_capacity_fail,
      'holiday_closed', v_cnt_holiday,
      'method_unsupported', v_cnt_method_fail,
      'missing_public_coords', v_cnt_missing_coords,
      'outside_service_radius', v_cnt_outside_area
    ),
    'reasons', v_reasons
  );
END;
$$;

REVOKE ALL ON FUNCTION public.find_matching_shgs_for_mto(uuid, text, integer, date, text, text, text, numeric, numeric, numeric, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_matching_shgs_for_mto(uuid, text, integer, date, text, text, text, numeric, numeric, numeric, numeric) TO anon, authenticated;

-- =========================================================
-- 3. ADMIN SHG PUBLIC LOCATION REGISTRATION & MONITORING AUDIT
-- =========================================================
CREATE OR REPLACE FUNCTION public.admin_register_shg_public_location(
  p_shg_id uuid,
  p_district text,
  p_block text DEFAULT '',
  p_locality text DEFAULT '',
  p_pin_code text DEFAULT '',
  p_public_business_address text DEFAULT '',
  p_public_pickup_point text DEFAULT '',
  p_latitude numeric DEFAULT NULL,
  p_longitude numeric DEFAULT NULL,
  p_service_pin_codes text[] DEFAULT ARRAY[]::text[],
  p_service_radius_km numeric DEFAULT 25.0,
  p_supports_delivery boolean DEFAULT true,
  p_supports_pickup boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Super Admin authorization required';
  END IF;

  IF p_latitude IS NULL OR p_longitude IS NULL OR p_latitude < -90 OR p_latitude > 90 OR p_longitude < -180 OR p_longitude > 180 THEN
    RAISE EXCEPTION 'Valid latitude (-90..90) and longitude (-180..180) are required';
  END IF;

  INSERT INTO public.shg_public_locations (
    shg_id, district, block, village_locality, pin_code,
    public_business_address, public_pickup_point,
    latitude, longitude, visibility_mode, public_location_consented,
    verified_by_admin, service_pin_codes, service_districts,
    service_radius_km, supports_delivery, supports_pickup, updated_at
  ) VALUES (
    p_shg_id,
    COALESCE(NULLIF(pg_catalog.btrim(p_district), ''), 'Odisha'),
    pg_catalog.btrim(COALESCE(p_block, '')),
    pg_catalog.btrim(COALESCE(p_locality, '')),
    pg_catalog.btrim(COALESCE(p_pin_code, '')),
    pg_catalog.btrim(COALESCE(p_public_business_address, '')),
    pg_catalog.btrim(COALESCE(p_public_pickup_point, '')),
    p_latitude,
    p_longitude,
    'public_business_location',
    true,
    true,
    COALESCE(p_service_pin_codes, ARRAY[]::text[]),
    ARRAY[COALESCE(NULLIF(pg_catalog.btrim(p_district), ''), 'Odisha')]::text[],
    GREATEST(1.0, COALESCE(p_service_radius_km, 25.0)),
    COALESCE(p_supports_delivery, true),
    COALESCE(p_supports_pickup, true),
    pg_catalog.now()
  )
  ON CONFLICT (shg_id) DO UPDATE SET
    district = EXCLUDED.district,
    block = EXCLUDED.block,
    village_locality = EXCLUDED.village_locality,
    pin_code = EXCLUDED.pin_code,
    public_business_address = EXCLUDED.public_business_address,
    public_pickup_point = EXCLUDED.public_pickup_point,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    visibility_mode = 'public_business_location',
    public_location_consented = true,
    verified_by_admin = true,
    service_pin_codes = EXCLUDED.service_pin_codes,
    service_districts = EXCLUDED.service_districts,
    service_radius_km = EXCLUDED.service_radius_km,
    supports_delivery = EXCLUDED.supports_delivery,
    supports_pickup = EXCLUDED.supports_pickup,
    updated_at = pg_catalog.now();

  RETURN jsonb_build_object('ok', true, 'shg_id', p_shg_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_register_shg_public_location(uuid, text, text, text, text, text, text, numeric, numeric, text[], numeric, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_register_shg_public_location(uuid, text, text, text, text, text, text, numeric, numeric, text[], numeric, boolean, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_admin_mto_monitoring()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_summary jsonb;
  v_orders jsonb;
  v_capacity jsonb;
  v_missing_locations jsonb;
BEGIN
  IF NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Super Admin authorization required';
  END IF;

  SELECT jsonb_build_object(
    'mto_products_count', (SELECT pg_catalog.count(*) FROM public.products WHERE fulfillment_type = 'made_to_order' AND is_published = true),
    'participating_shgs', (SELECT pg_catalog.count(DISTINCT shg_id) FROM public.products WHERE fulfillment_type = 'made_to_order' AND is_published = true),
    'active_mto_orders', (SELECT pg_catalog.count(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND COALESCE(mto_status, 'requested') NOT IN ('delivered','rejected','cancelled')),
    'delayed_orders', (SELECT pg_catalog.count(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND COALESCE(mto_status, 'requested') IN ('requested','accepted','preparing') AND prep_deadline_at < pg_catalog.now()),
    'cancelled_or_rejected', (SELECT pg_catalog.count(*) FROM public.shg_orders WHERE fulfillment_type = 'made_to_order' AND mto_status IN ('rejected','cancelled')),
    'shgs_missing_public_coords', (
      SELECT pg_catalog.count(*)
      FROM public.shgs s
      LEFT JOIN public.shg_public_locations loc ON loc.shg_id = s.id
      WHERE s.verification_status = 'approved'
        AND s.account_status = 'active'
        AND (loc.shg_id IS NULL OR loc.public_location_consented = false OR loc.latitude IS NULL OR loc.longitude IS NULL)
    )
  ) INTO v_summary;

  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.row_to_json(t)), '[]'::jsonb)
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
      (so.prep_deadline_at IS NOT NULL AND so.prep_deadline_at < pg_catalog.now() AND COALESCE(so.mto_status,'requested') IN ('requested','accepted','preparing')) AS is_delayed,
      so.created_at
    FROM public.shg_orders so
    JOIN public.shgs s ON s.id = so.shg_id
    WHERE so.fulfillment_type = 'made_to_order'
    ORDER BY so.created_at DESC
    LIMIT 100
  ) t;

  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.row_to_json(c)), '[]'::jsonb)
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

  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.row_to_json(ml)), '[]'::jsonb)
  INTO v_missing_locations
  FROM (
    SELECT
      s.id AS shg_id,
      s.name_en AS shg_name,
      s.district,
      s.block,
      COALESCE(loc.visibility_mode, 'missing') AS visibility_mode,
      COALESCE(loc.public_location_consented, false) AS public_location_consented,
      loc.latitude,
      loc.longitude
    FROM public.shgs s
    LEFT JOIN public.shg_public_locations loc ON loc.shg_id = s.id
    WHERE s.verification_status = 'approved'
      AND s.account_status = 'active'
      AND (loc.shg_id IS NULL OR loc.public_location_consented = false OR loc.latitude IS NULL OR loc.longitude IS NULL)
    ORDER BY s.name_en ASC
    LIMIT 100
  ) ml;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'orders', v_orders,
    'capacity', v_capacity,
    'missing_locations', v_missing_locations
  );
END;
$$;

COMMIT;
