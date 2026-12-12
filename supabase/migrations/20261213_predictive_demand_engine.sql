-- UDYAMINI – Predictive Demand Engine Schema, RLS Policies & Server-Side Forecast Functions
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Safe, idempotent migration preserving existing products, orders, shgs, and RLS policies.

BEGIN;

-- 1. Configurable Odisha Festival Calendar
CREATE TABLE IF NOT EXISTS public.festivals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name_en text NOT NULL,
  name_or text NOT NULL DEFAULT '',
  festival_date date NOT NULL,
  year integer NOT NULL CHECK (year >= 2024 AND year <= 2100),
  region_districts text[] NOT NULL DEFAULT ARRAY['All Odisha']::text[],
  prep_window_days integer NOT NULL DEFAULT 21 CHECK (prep_window_days >= 1 AND prep_window_days <= 120),
  demand_window_days integer NOT NULL DEFAULT 10 CHECK (demand_window_days >= 1 AND demand_window_days <= 60),
  priority_category_slugs text[] NOT NULL DEFAULT ARRAY[]::text[],
  is_verified boolean NOT NULL DEFAULT false,
  notes_en text NOT NULL DEFAULT '',
  notes_or text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT festivals_slug_year_unique UNIQUE (slug, year)
);

CREATE INDEX IF NOT EXISTS idx_festivals_year_date ON public.festivals (year, festival_date);

-- Seed initial configurable festival records (admins can update dates by year)
INSERT INTO public.festivals (
  slug, name_en, name_or, festival_date, year, region_districts,
  prep_window_days, demand_window_days, priority_category_slugs, is_verified,
  notes_en, notes_or
)
VALUES
  (
    'raja-parba',
    'Raja Parba',
    'ରଜ ପର୍ବ',
    '2027-06-14',
    2027,
    ARRAY['Puri', 'Cuttack', 'Khordha', 'Bhubaneswar', 'Balasore', 'Nayagarh']::text[],
    21,
    10,
    ARRAY['pitha', 'sweets']::text[],
    true,
    'Three-day Odisha agrarian festival prioritizing Arisa, Manda, Enduri, Kakara, Poda Pitha, and Chhena Poda.',
    'ଓଡ଼ିଶାର ପ୍ରସିଦ୍ଧ ରଜ ପର୍ବ — ଆରିସା, ମଣ୍ଡା, ଏଣ୍ଡୁରି, କାକରା, ପୋଡ଼ ପିଠା ଓ ଛେନାପୋଡ଼ର ଅଧିକ ଚାହିଦା।'
  ),
  (
    'rath-yatra',
    'Rath Yatra',
    'ରଥଯାତ୍ରା',
    '2027-07-05',
    2027,
    ARRAY['Puri', 'Khordha', 'Cuttack', 'Bhubaneswar', 'All Odisha']::text[],
    21,
    12,
    ARRAY['sweets', 'snacks', 'pattachitra', 'artifacts', 'handicrafts']::text[],
    true,
    'Puri Rath Yatra season prioritizing Khaja, Rasabali, traditional snacks, Pattachitra art, and cultural souvenirs.',
    'ପୁରୀ ରଥଯାତ୍ରା ସମୟ — ଖଜା, ରସାବଳି, ଜଳଖିଆ, ପଟ୍ଟଚିତ୍ର ଓ ସାଂସ୍କୃତିକ କଳାକୃତିର ଚାହିଦା।'
  ),
  (
    'nuakhai',
    'Nuakhai',
    'ନୂଆଖାଇ',
    '2027-09-05',
    2027,
    ARRAY['Sambalpur', 'Koraput', 'Balasore', 'All Odisha']::text[],
    21,
    10,
    ARRAY['pitha', 'organic', 'handloom']::text[],
    true,
    'Western Odisha harvest festival prioritizing rice-based pithas, heirloom rice, millets, organic staples, and Sambalpuri handloom.',
    'ପଶ୍ଚିମ ଓଡ଼ିଶାର ନୂଆଖାଇ କୃଷି ପର୍ବ — ଚାଉଳ ପିଠା, ଦେଶୀ ଚାଉଳ, ମାଣ୍ଡିଆ ଓ ସମ୍ବଲପୁରୀ ବସ୍ତ୍ର।'
  )
ON CONFLICT (slug, year) DO NOTHING;

-- 2. Configurable Festival-to-Product / Category Priority Links
CREATE TABLE IF NOT EXISTS public.festival_product_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  festival_id uuid NOT NULL REFERENCES public.festivals(id) ON DELETE CASCADE,
  shg_id uuid REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  relevance_score numeric(5,2) NOT NULL DEFAULT 1.00 CHECK (relevance_score >= 0 AND relevance_score <= 5),
  seasonal_multiplier numeric(6,2) NOT NULL DEFAULT 1.25 CHECK (seasonal_multiplier >= 0.50 AND seasonal_multiplier <= 5.00),
  is_priority boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT festival_product_links_unique UNIQUE (festival_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_festival_product_links_shg ON public.festival_product_links (shg_id, festival_id);

-- 3. Product Recipes (BOM Header)
CREATE TABLE IF NOT EXISTS public.product_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  yield_units numeric(10,2) NOT NULL DEFAULT 1.00 CHECK (yield_units > 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_recipes_shg_product_unique UNIQUE (shg_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_product_recipes_shg ON public.product_recipes (shg_id);

-- 4. Recipe Ingredients (BOM Lines)
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.product_recipes(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  ingredient_name text NOT NULL,
  ingredient_name_or text NOT NULL DEFAULT '',
  quantity_per_unit numeric(12,4) NOT NULL CHECK (quantity_per_unit > 0),
  unit text NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs', 'pack')),
  wastage_percent numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (wastage_percent >= 0 AND wastage_percent <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON public.recipe_ingredients (recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_shg ON public.recipe_ingredients (shg_id);

-- 5. SHG Raw Material Inventory
CREATE TABLE IF NOT EXISTS public.raw_material_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  ingredient_name text NOT NULL,
  ingredient_name_or text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs', 'pack')),
  current_stock numeric(12,4) NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
  min_stock_level numeric(12,4) NOT NULL DEFAULT 0 CHECK (min_stock_level >= 0),
  last_restocked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_raw_material_inventory_unique
  ON public.raw_material_inventory (shg_id, lower(ingredient_name), unit);

-- 6. Raw Material Price History (SHG Quotations & Verified Observations)
CREATE TABLE IF NOT EXISTS public.raw_material_price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid REFERENCES public.shgs(id) ON DELETE CASCADE,
  ingredient_name text NOT NULL,
  supplier_name text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs', 'pack')),
  previous_price numeric(12,2) CHECK (previous_price IS NULL OR previous_price >= 0),
  current_price numeric(12,2) NOT NULL CHECK (current_price > 0),
  price_change_pct numeric(7,2) GENERATED ALWAYS AS (
    CASE
      WHEN previous_price IS NOT NULL AND previous_price > 0
      THEN round(((current_price - previous_price) / previous_price) * 100.0, 2)
      ELSE NULL
    END
  ) STORED,
  observed_date date NOT NULL DEFAULT CURRENT_DATE,
  price_source text NOT NULL DEFAULT 'seller_quotation' CHECK (
    price_source IN ('seller_quotation', 'observed_market', 'actual_purchase')
  ),
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_raw_price_history_shg_date
  ON public.raw_material_price_history (shg_id, lower(ingredient_name), observed_date DESC);

-- 7. Demand Forecasts
CREATE TABLE IF NOT EXISTS public.demand_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  forecast_run_id uuid NOT NULL DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  festival_id uuid NOT NULL REFERENCES public.festivals(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  forecast_window_start date NOT NULL,
  forecast_window_end date NOT NULL,
  historical_units numeric(12,2) NOT NULL DEFAULT 0 CHECK (historical_units >= 0),
  recent_30d_units numeric(12,2) NOT NULL DEFAULT 0 CHECK (recent_30d_units >= 0),
  pipeline_units numeric(12,2) NOT NULL DEFAULT 0 CHECK (pipeline_units >= 0),
  expected_demand_units numeric(12,2) NOT NULL DEFAULT 0 CHECK (expected_demand_units >= 0),
  expected_units_to_produce numeric(12,2) NOT NULL DEFAULT 0 CHECK (expected_units_to_produce >= 0),
  expected_sales_volume numeric(12,2) NOT NULL DEFAULT 0 CHECK (expected_sales_volume >= 0),
  peak_demand_start date NOT NULL,
  peak_demand_end date NOT NULL,
  confidence_level text NOT NULL DEFAULT 'scenario_estimate' CHECK (
    confidence_level IN ('high', 'medium', 'low', 'scenario_estimate')
  ),
  data_availability text NOT NULL DEFAULT 'insufficient_history' CHECK (
    data_availability IN ('sufficient_history', 'partial_history', 'insufficient_history')
  ),
  assumptions_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  limitations text NOT NULL DEFAULT '',
  generated_at timestamptz NOT NULL DEFAULT now(),
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT demand_forecasts_shg_festival_product_unique UNIQUE (shg_id, festival_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_demand_forecasts_shg_festival
  ON public.demand_forecasts (shg_id, festival_id);

-- 8. Procurement Recommendations
CREATE TABLE IF NOT EXISTS public.procurement_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  forecast_run_id uuid NOT NULL,
  festival_id uuid NOT NULL REFERENCES public.festivals(id) ON DELETE CASCADE,
  ingredient_name text NOT NULL,
  unit text NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs', 'pack')),
  required_quantity numeric(12,4) NOT NULL DEFAULT 0 CHECK (required_quantity >= 0),
  available_quantity numeric(12,4) NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
  recommended_purchase_qty numeric(12,4) NOT NULL DEFAULT 0 CHECK (recommended_purchase_qty >= 0),
  edited_purchase_qty numeric(12,4) CHECK (edited_purchase_qty IS NULL OR edited_purchase_qty >= 0),
  estimated_unit_price numeric(12,2) CHECK (estimated_unit_price IS NULL OR estimated_unit_price >= 0),
  estimated_budget numeric(12,2) CHECK (estimated_budget IS NULL OR estimated_budget >= 0),
  suggested_procurement_date date NOT NULL,
  demand_period_label text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'recommended' CHECK (
    status IN ('recommended', 'accepted', 'purchased', 'dismissed')
  ),
  actual_purchase_price numeric(12,2) CHECK (actual_purchase_price IS NULL OR actual_purchase_price >= 0),
  purchased_at timestamptz,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_procurement_recs_shg_festival
  ON public.procurement_recommendations (shg_id, festival_id, status);

-- 9. Procurement Purchase Records
CREATE TABLE IF NOT EXISTS public.procurement_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  recommendation_id uuid REFERENCES public.procurement_recommendations(id) ON DELETE SET NULL,
  festival_id uuid REFERENCES public.festivals(id) ON DELETE SET NULL,
  ingredient_name text NOT NULL,
  unit text NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs', 'pack')),
  quantity_purchased numeric(12,4) NOT NULL CHECK (quantity_purchased > 0),
  actual_unit_price numeric(12,2) NOT NULL CHECK (actual_unit_price >= 0),
  total_spent numeric(12,2) NOT NULL CHECK (total_spent >= 0),
  supplier_name text NOT NULL DEFAULT '',
  purchased_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text NOT NULL DEFAULT '',
  logged_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_procurement_records_shg ON public.procurement_records (shg_id, purchased_date DESC);

-- 10. Demand & Procurement Audit Log
CREATE TABLE IF NOT EXISTS public.demand_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid REFERENCES public.shgs(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  entity_table text NOT NULL,
  entity_id uuid,
  details_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_demand_audit_shg ON public.demand_audit_logs (shg_id, created_at DESC);

-- Helper: verified SHG owner or Super Admin check
CREATE OR REPLACE FUNCTION public.is_verified_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'super_admin'
      AND ur.revoked_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.owns_shg(p_shg_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.shgs s
    WHERE s.id = p_shg_id
      AND s.owner_user_id = auth.uid()
  );
$$;

-- Enable Row-Level Security on ALL Predictive Demand Engine tables
ALTER TABLE public.festivals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.festival_product_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raw_material_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raw_material_price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demand_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demand_audit_logs ENABLE ROW LEVEL SECURITY;

-- Festivals policies (public read for verified festivals; Super Admin full control)
DROP POLICY IF EXISTS festivals_read_policy ON public.festivals;
CREATE POLICY festivals_read_policy ON public.festivals
  FOR SELECT USING (is_verified = true OR public.is_verified_super_admin());

DROP POLICY IF EXISTS festivals_admin_write_policy ON public.festivals;
CREATE POLICY festivals_admin_write_policy ON public.festivals
  FOR ALL USING (public.is_verified_super_admin())
  WITH CHECK (public.is_verified_super_admin());

-- Festival product links (SHG-scoped or Super Admin)
DROP POLICY IF EXISTS festival_product_links_policy ON public.festival_product_links;
CREATE POLICY festival_product_links_policy ON public.festival_product_links
  FOR ALL
  USING (
    public.is_verified_super_admin()
    OR (shg_id IS NOT NULL AND public.owns_shg(shg_id))
  )
  WITH CHECK (
    public.is_verified_super_admin()
    OR (shg_id IS NOT NULL AND public.owns_shg(shg_id))
  );

-- Recipes, Ingredients, Inventory, Forecasts, Recommendations, Records (strict SHG ownership)
DROP POLICY IF EXISTS product_recipes_shg_policy ON public.product_recipes;
CREATE POLICY product_recipes_shg_policy ON public.product_recipes
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS recipe_ingredients_shg_policy ON public.recipe_ingredients;
CREATE POLICY recipe_ingredients_shg_policy ON public.recipe_ingredients
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS raw_material_inventory_shg_policy ON public.raw_material_inventory;
CREATE POLICY raw_material_inventory_shg_policy ON public.raw_material_inventory
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS raw_material_price_history_shg_policy ON public.raw_material_price_history;
CREATE POLICY raw_material_price_history_shg_policy ON public.raw_material_price_history
  FOR ALL
  USING (
    (shg_id IS NOT NULL AND public.owns_shg(shg_id))
    OR (shg_id IS NULL AND price_source = 'observed_market')
  )
  WITH CHECK (
    (shg_id IS NOT NULL AND public.owns_shg(shg_id))
    OR public.is_verified_super_admin()
  );

DROP POLICY IF EXISTS demand_forecasts_shg_policy ON public.demand_forecasts;
CREATE POLICY demand_forecasts_shg_policy ON public.demand_forecasts
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS procurement_recommendations_shg_policy ON public.procurement_recommendations;
CREATE POLICY procurement_recommendations_shg_policy ON public.procurement_recommendations
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS procurement_records_shg_policy ON public.procurement_records;
CREATE POLICY procurement_records_shg_policy ON public.procurement_records
  FOR ALL
  USING (public.owns_shg(shg_id))
  WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS demand_audit_logs_policy ON public.demand_audit_logs;
CREATE POLICY demand_audit_logs_policy ON public.demand_audit_logs
  FOR SELECT
  USING (
    public.is_verified_super_admin()
    OR (shg_id IS NOT NULL AND public.owns_shg(shg_id))
  );

DROP POLICY IF EXISTS demand_audit_logs_insert_policy ON public.demand_audit_logs;
CREATE POLICY demand_audit_logs_insert_policy ON public.demand_audit_logs
  FOR INSERT
  WITH CHECK (
    public.is_verified_super_admin()
    OR (shg_id IS NOT NULL AND public.owns_shg(shg_id))
  );

-- 11. Server-side Deterministic Festival Demand Forecast & BOM Rollup RPC
-- Never trusts frontend-supplied shg_id: resolves caller SHG strictly from auth.uid().
CREATE OR REPLACE FUNCTION public.generate_shg_festival_forecast(p_festival_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_shg record;
  v_fest record;
  v_run_id uuid := gen_random_uuid();
  v_window_start date;
  v_window_end date;
  v_peak_start date;
  v_peak_end date;
  v_suggested_proc_date date;
  v_prod record;
  v_hist_units numeric(12,2);
  v_recent_30_units numeric(12,2);
  v_pipeline_units numeric(12,2);
  v_prior_fest_units numeric(12,2);
  v_cat_match boolean;
  v_multiplier numeric(6,2);
  v_expected_demand numeric(12,2);
  v_units_to_produce numeric(12,2);
  v_expected_sales numeric(12,2);
  v_confidence text;
  v_data_avail text;
  v_assumptions jsonb;
  v_limitations text;
  v_forecast_count integer := 0;
  v_rec_count integer := 0;
  v_bom record;
  v_avail_stock numeric(12,4);
  v_latest_price numeric(12,2);
  v_to_buy numeric(12,4);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, name_en, district, verification_status, account_status
  INTO v_shg
  FROM public.shgs
  WHERE owner_user_id = v_user_id
    AND verification_status = 'approved'
    AND account_status = 'active'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_shg.id IS NULL THEN
    RAISE EXCEPTION 'Verified active SHG ownership required';
  END IF;

  SELECT * INTO v_fest FROM public.festivals WHERE id = p_festival_id;
  IF v_fest.id IS NULL THEN
    RAISE EXCEPTION 'Festival not found';
  END IF;

  v_window_start := v_fest.festival_date - (v_fest.prep_window_days || ' days')::interval;
  v_window_end := v_fest.festival_date + (v_fest.demand_window_days || ' days')::interval;
  v_peak_start := v_fest.festival_date - interval '5 days';
  v_peak_end := v_fest.festival_date + interval '2 days';
  v_suggested_proc_date := GREATEST(CURRENT_DATE, (v_fest.festival_date - interval '14 days')::date);

  FOR v_prod IN
    SELECT p.id, p.name_en, p.price, p.stock_quantity, p.availability,
           COALESCE(p.fulfillment_type, CASE WHEN p.availability = 'mto' THEN 'made_to_order' ELSE 'in_stock' END) AS fulfillment_type,
           c.slug AS category_slug,
           fpl.seasonal_multiplier AS custom_multiplier,
           fpl.is_priority AS custom_priority
    FROM public.products p
    LEFT JOIN public.categories c ON c.id = p.category_id
    LEFT JOIN public.festival_product_links fpl
      ON fpl.product_id = p.id AND fpl.festival_id = v_fest.id
    WHERE p.shg_id = v_shg.id
  LOOP
    -- Distinct order_items only; exclude cancelled, failed, returned, refunded orders
    SELECT
      COALESCE(SUM(oi.quantity), 0),
      COALESCE(SUM(CASE WHEN COALESCE(o.placed_at, so.created_at) >= now() - interval '30 days' THEN oi.quantity ELSE 0 END), 0),
      COALESCE(SUM(CASE WHEN so.status IN ('new', 'processing', 'packed') THEN oi.quantity ELSE 0 END), 0),
      COALESCE(SUM(CASE
        WHEN COALESCE(o.placed_at, so.created_at)::date BETWEEN (v_fest.festival_date - interval '1 year' - interval '14 days')::date
                                                            AND (v_fest.festival_date - interval '1 year' + interval '7 days')::date
        THEN oi.quantity ELSE 0 END), 0)
    INTO v_hist_units, v_recent_30_units, v_pipeline_units, v_prior_fest_units
    FROM public.order_items oi
    JOIN public.shg_orders so ON so.id = oi.shg_order_id
    LEFT JOIN public.orders o ON o.id = so.order_id
    WHERE so.shg_id = v_shg.id
      AND oi.product_id = v_prod.id
      AND COALESCE(so.status, '') NOT IN ('cancelled', 'failed', 'returned', 'refunded')
      AND COALESCE(o.status, '') NOT IN ('cancelled', 'failed', 'returned', 'refunded');

    v_cat_match := COALESCE(v_prod.custom_priority, v_prod.category_slug = ANY(v_fest.priority_category_slugs));
    v_multiplier := COALESCE(v_prod.custom_multiplier, CASE WHEN v_cat_match THEN 1.50 ELSE 1.00 END);

    IF v_prior_fest_units > 0 AND v_hist_units >= 15 THEN
      v_data_avail := 'sufficient_history';
      v_confidence := 'high';
      v_expected_demand := round((v_prior_fest_units * 0.60 + v_recent_30_units * 0.40) * CASE WHEN v_cat_match THEN 1.15 ELSE 1.00 END, 0);
      v_limitations := 'Based on verified prior festival orders and recent 30-day sales excluding cancelled/returned orders.';
    ELSIF v_hist_units > 0 THEN
      v_data_avail := 'partial_history';
      v_confidence := CASE WHEN v_hist_units >= 5 THEN 'medium' ELSE 'low' END;
      v_expected_demand := round(GREATEST(v_recent_30_units, v_hist_units * 0.35) * v_multiplier + v_pipeline_units, 0);
      v_limitations := 'Partial order history available; prior-year festival window orders are limited.';
    ELSE
      v_data_avail := 'insufficient_history';
      v_confidence := 'scenario_estimate';
      v_expected_demand := CASE WHEN v_cat_match THEN 12 ELSE 4 END;
      v_limitations := 'No completed historical orders yet. Displayed value is a baseline planning scenario (not a verified historical prediction).';
    END IF;

    v_expected_demand := GREATEST(v_expected_demand, v_pipeline_units);

    IF v_prod.fulfillment_type = 'made_to_order' THEN
      v_units_to_produce := v_expected_demand;
    ELSE
      v_units_to_produce := GREATEST(0, v_expected_demand - COALESCE(v_prod.stock_quantity, 0));
    END IF;

    v_expected_sales := round(v_expected_demand * COALESCE(v_prod.price, 0), 2);

    v_assumptions := jsonb_build_object(
      'festival_priority_match', v_cat_match,
      'seasonal_multiplier', v_multiplier,
      'excluded_order_statuses', ARRAY['cancelled', 'failed', 'returned', 'refunded'],
      'finished_stock_deducted', CASE WHEN v_prod.fulfillment_type = 'in_stock' THEN COALESCE(v_prod.stock_quantity, 0) ELSE 0 END,
      'scenario_baseline_used', (v_hist_units = 0)
    );

    INSERT INTO public.demand_forecasts (
      forecast_run_id, shg_id, festival_id, product_id,
      forecast_window_start, forecast_window_end,
      historical_units, recent_30d_units, pipeline_units,
      expected_demand_units, expected_units_to_produce, expected_sales_volume,
      peak_demand_start, peak_demand_end,
      confidence_level, data_availability, assumptions_json, limitations,
      generated_at, generated_by
    )
    VALUES (
      v_run_id, v_shg.id, v_fest.id, v_prod.id,
      v_window_start, v_window_end,
      v_hist_units, v_recent_30_units, v_pipeline_units,
      v_expected_demand, v_units_to_produce, v_expected_sales,
      v_peak_start, v_peak_end,
      v_confidence, v_data_avail, v_assumptions, v_limitations,
      now(), v_user_id
    )
    ON CONFLICT (shg_id, festival_id, product_id) DO UPDATE SET
      forecast_run_id = EXCLUDED.forecast_run_id,
      forecast_window_start = EXCLUDED.forecast_window_start,
      forecast_window_end = EXCLUDED.forecast_window_end,
      historical_units = EXCLUDED.historical_units,
      recent_30d_units = EXCLUDED.recent_30d_units,
      pipeline_units = EXCLUDED.pipeline_units,
      expected_demand_units = EXCLUDED.expected_demand_units,
      expected_units_to_produce = EXCLUDED.expected_units_to_produce,
      expected_sales_volume = EXCLUDED.expected_sales_volume,
      peak_demand_start = EXCLUDED.peak_demand_start,
      peak_demand_end = EXCLUDED.peak_demand_end,
      confidence_level = EXCLUDED.confidence_level,
      data_availability = EXCLUDED.data_availability,
      assumptions_json = EXCLUDED.assumptions_json,
      limitations = EXCLUDED.limitations,
      generated_at = now(),
      generated_by = v_user_id;

    v_forecast_count := v_forecast_count + 1;
  END LOOP;

  -- Rebuild unpurchased recommendations for this SHG + festival from BOM
  DELETE FROM public.procurement_recommendations
  WHERE shg_id = v_shg.id
    AND festival_id = v_fest.id
    AND status IN ('recommended', 'dismissed');

  FOR v_bom IN
    SELECT
      ri.ingredient_name,
      ri.unit,
      SUM(df.expected_units_to_produce * ri.quantity_per_unit * (1 + (ri.wastage_percent / 100.0))) AS total_required
    FROM public.demand_forecasts df
    JOIN public.product_recipes pr ON pr.product_id = df.product_id AND pr.shg_id = df.shg_id
    JOIN public.recipe_ingredients ri ON ri.recipe_id = pr.id AND ri.shg_id = df.shg_id
    WHERE df.shg_id = v_shg.id
      AND df.festival_id = v_fest.id
      AND df.expected_units_to_produce > 0
    GROUP BY ri.ingredient_name, ri.unit
  LOOP
    SELECT COALESCE(rmi.current_stock, 0)
    INTO v_avail_stock
    FROM public.raw_material_inventory rmi
    WHERE rmi.shg_id = v_shg.id
      AND lower(rmi.ingredient_name) = lower(v_bom.ingredient_name)
      AND rmi.unit = v_bom.unit
    LIMIT 1;
    v_avail_stock := COALESCE(v_avail_stock, 0);

    SELECT ph.current_price
    INTO v_latest_price
    FROM public.raw_material_price_history ph
    WHERE ph.shg_id = v_shg.id
      AND lower(ph.ingredient_name) = lower(v_bom.ingredient_name)
      AND ph.unit = v_bom.unit
    ORDER BY ph.observed_date DESC, ph.created_at DESC
    LIMIT 1;

    v_to_buy := GREATEST(0, round(v_bom.total_required - v_avail_stock, 3));

    INSERT INTO public.procurement_recommendations (
      shg_id, forecast_run_id, festival_id, ingredient_name, unit,
      required_quantity, available_quantity, recommended_purchase_qty,
      estimated_unit_price, estimated_budget,
      suggested_procurement_date, demand_period_label, status
    )
    VALUES (
      v_shg.id, v_run_id, v_fest.id, v_bom.ingredient_name, v_bom.unit,
      round(v_bom.total_required, 3), v_avail_stock, v_to_buy,
      v_latest_price,
      CASE WHEN v_latest_price IS NOT NULL THEN round(v_to_buy * v_latest_price, 2) ELSE NULL END,
      v_suggested_proc_date,
      to_char(v_window_start, 'DD Mon') || ' – ' || to_char(v_window_end, 'DD Mon YYYY'),
      'recommended'
    );

    v_rec_count := v_rec_count + 1;
  END LOOP;

  INSERT INTO public.demand_audit_logs (shg_id, actor_user_id, event_type, entity_table, entity_id, details_json)
  VALUES (
    v_shg.id,
    v_user_id,
    'forecast_generated',
    'demand_forecasts',
    v_run_id,
    jsonb_build_object(
      'festival_id', v_fest.id,
      'festival_name', v_fest.name_en,
      'products_forecasted', v_forecast_count,
      'procurement_items', v_rec_count
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'run_id', v_run_id,
    'shg_id', v_shg.id,
    'products_forecasted', v_forecast_count,
    'procurement_items', v_rec_count
  );
END;
$$;

-- 12. Super Admin SHG-Wide Demand Aggregation RPC (Aggregates only; never exposes private recipes/suppliers)
CREATE OR REPLACE FUNCTION public.get_admin_aggregated_festival_demand(p_festival_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_totals jsonb;
  v_by_product jsonb;
  v_by_district jsonb;
  v_materials jsonb;
  v_price_obs jsonb;
BEGIN
  IF NOT public.is_verified_super_admin() THEN
    RAISE EXCEPTION 'Super Admin authorization required';
  END IF;

  SELECT jsonb_build_object(
    'participating_shgs', COUNT(DISTINCT df.shg_id),
    'total_demand_units', COALESCE(SUM(df.expected_demand_units), 0),
    'total_units_to_produce', COALESCE(SUM(df.expected_units_to_produce), 0),
    'total_expected_sales', COALESCE(SUM(df.expected_sales_volume), 0)
  )
  INTO v_totals
  FROM public.demand_forecasts df
  WHERE df.festival_id = p_festival_id;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_by_product
  FROM (
    SELECT
      c.name_en AS category_name,
      p.name_en AS product_name,
      COUNT(DISTINCT df.shg_id) AS shg_count,
      SUM(df.expected_demand_units) AS total_demand_units,
      SUM(df.expected_units_to_produce) AS total_units_to_produce,
      SUM(df.expected_sales_volume) AS total_expected_sales
    FROM public.demand_forecasts df
    JOIN public.products p ON p.id = df.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id
    WHERE df.festival_id = p_festival_id
    GROUP BY c.name_en, p.name_en
    ORDER BY SUM(df.expected_demand_units) DESC
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(d)), '[]'::jsonb)
  INTO v_by_district
  FROM (
    SELECT
      s.district,
      COUNT(DISTINCT df.shg_id) AS shg_count,
      SUM(df.expected_demand_units) AS total_demand_units,
      SUM(df.expected_sales_volume) AS total_expected_sales
    FROM public.demand_forecasts df
    JOIN public.shgs s ON s.id = df.shg_id
    WHERE df.festival_id = p_festival_id
    GROUP BY s.district
    ORDER BY SUM(df.expected_demand_units) DESC
  ) d;

  SELECT COALESCE(jsonb_agg(row_to_json(m)), '[]'::jsonb)
  INTO v_materials
  FROM (
    SELECT
      pr.ingredient_name,
      pr.unit,
      COUNT(DISTINCT pr.shg_id) AS shg_count,
      SUM(pr.required_quantity) AS total_required_qty,
      SUM(pr.available_quantity) AS total_available_qty,
      SUM(COALESCE(pr.edited_purchase_qty, pr.recommended_purchase_qty)) AS total_to_procure_qty
    FROM public.procurement_recommendations pr
    WHERE pr.festival_id = p_festival_id
    GROUP BY pr.ingredient_name, pr.unit
    ORDER BY SUM(COALESCE(pr.edited_purchase_qty, pr.recommended_purchase_qty)) DESC
  ) m;

  SELECT COALESCE(jsonb_agg(row_to_json(po)), '[]'::jsonb)
  INTO v_price_obs
  FROM (
    SELECT
      initcap(lower(ph.ingredient_name)) AS ingredient_name,
      ph.unit,
      COUNT(*) AS observation_count,
      round(MIN(ph.current_price), 2) AS min_price,
      round(AVG(ph.current_price), 2) AS avg_price,
      round(MAX(ph.current_price), 2) AS max_price
    FROM public.raw_material_price_history ph
    GROUP BY lower(ph.ingredient_name), ph.unit
    ORDER BY COUNT(*) DESC
  ) po;

  RETURN jsonb_build_object(
    'totals', v_totals,
    'by_product', v_by_product,
    'by_district', v_by_district,
    'combined_materials', v_materials,
    'price_observations', v_price_obs
  );
END;
$$;

COMMIT;
