-- UDYAMINI: Instant Studio AI, Smart Printable Label Generator & AI Store Locator
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Safe, idempotent migration preserving all existing tables, data, buckets, and RLS policies.

BEGIN;

-- =========================================================
-- MODULE 1: INSTANT STUDIO AI
-- =========================================================
CREATE TABLE IF NOT EXISTS public.instant_studio_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT 'Untitled Studio Project',
  operation_type text NOT NULL DEFAULT 'image_enhancement' CHECK (
    operation_type IN (
      'background_removal',
      'studio_photography',
      'image_enhancement',
      'catalog_resize',
      'description_generation'
    )
  ),
  style_preset text NOT NULL DEFAULT 'white_studio',
  original_image_path text NOT NULL DEFAULT '',
  approval_status text NOT NULL DEFAULT 'draft' CHECK (
    approval_status IN ('draft', 'approved', 'rejected')
  ),
  generated_copy_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_studio_projects_shg
  ON public.instant_studio_projects (shg_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.instant_studio_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.instant_studio_projects(id) ON DELETE CASCADE,
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  asset_role text NOT NULL DEFAULT 'generated' CHECK (
    asset_role IN ('original', 'generated', 'catalog_square', 'catalog_portrait', 'catalog_banner')
  ),
  storage_bucket text NOT NULL DEFAULT 'product-images',
  storage_path text NOT NULL,
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  mime_type text NOT NULL DEFAULT 'image/png',
  is_approved boolean NOT NULL DEFAULT false,
  is_ai_generated boolean NOT NULL DEFAULT false,
  provider_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_studio_assets_project
  ON public.instant_studio_assets (project_id, shg_id);

-- =========================================================
-- MODULE 2: SMART PRINTABLE LABEL GENERATOR
-- =========================================================
CREATE TABLE IF NOT EXISTS public.product_label_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_or text NOT NULL DEFAULT '',
  category_group text NOT NULL DEFAULT 'general',
  default_width_mm numeric(6,2) NOT NULL DEFAULT 80.00 CHECK (default_width_mm > 10),
  default_height_mm numeric(6,2) NOT NULL DEFAULT 50.00 CHECK (default_height_mm > 10),
  applicable_fields text[] NOT NULL DEFAULT ARRAY[]::text[],
  is_food_template boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.product_label_templates (
  slug, name_en, name_or, category_group, default_width_mm, default_height_mm,
  applicable_fields, is_food_template
)
VALUES
  (
    'traditional-food',
    'Traditional Food Packaging',
    'ପାରମ୍ପରିକ ଖାଦ୍ୟ ପ୍ୟାକେଜିଂ',
    'food',
    90, 60,
    ARRAY['net_quantity','mrp','mfg_date','best_before_date','batch_number','ingredients','allergens','nutrition','storage','packer_details','support_contact'],
    true
  ),
  (
    'pickle-condiment',
    'Pickle & Condiment Label',
    'ଆଚାର ଓ କସୁନ୍ଦି ଲେବଲ୍',
    'pickles',
    95, 65,
    ARRAY['net_quantity','mrp','mfg_date','best_before_date','expiry_date','batch_number','ingredients','allergens','nutrition','storage','packer_details','support_contact'],
    true
  ),
  (
    'pitha-sweets',
    'Pitha & Sweets Label',
    'ପିଠା ଓ ମିଠା ଲେବଲ୍',
    'pitha',
    85, 55,
    ARRAY['net_quantity','mrp','mfg_date','best_before_date','expiry_date','batch_number','ingredients','allergens','nutrition','storage','packer_details','support_contact'],
    true
  ),
  (
    'badi-papad',
    'Badi & Papad Label',
    'ବଡ଼ି ଓ ପାମ୍ପଡ଼ ଲେବଲ୍',
    'badi',
    85, 55,
    ARRAY['net_quantity','mrp','mfg_date','best_before_date','batch_number','ingredients','allergens','nutrition','storage','packer_details','support_contact'],
    true
  ),
  (
    'handicraft-tag',
    'Handicraft Product Tag',
    'ହସ୍ତଶିଳ୍ପ ଟ୍ୟାଗ୍',
    'handicrafts',
    75, 45,
    ARRAY['net_quantity','mrp','batch_number','storage','packer_details','support_contact'],
    false
  ),
  (
    'pattachitra-tag',
    'Pattachitra Artwork Tag',
    'ପଟ୍ଟଚିତ୍ର କଳା ଟ୍ୟାଗ୍',
    'pattachitra',
    80, 50,
    ARRAY['net_quantity','mrp','batch_number','storage','packer_details','support_contact'],
    false
  ),
  (
    'general-product',
    'General Product Label',
    'ସାଧାରଣ ସାମଗ୍ରୀ ଲେବଲ୍',
    'general',
    80, 50,
    ARRAY['net_quantity','mrp','mfg_date','batch_number','storage','packer_details','support_contact'],
    false
  )
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.product_nutrition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  serving_size text NOT NULL DEFAULT '100 g',
  energy_kcal numeric(8,2) CHECK (energy_kcal IS NULL OR energy_kcal >= 0),
  protein_g numeric(8,2) CHECK (protein_g IS NULL OR protein_g >= 0),
  carbohydrates_g numeric(8,2) CHECK (carbohydrates_g IS NULL OR carbohydrates_g >= 0),
  total_sugars_g numeric(8,2) CHECK (total_sugars_g IS NULL OR total_sugars_g >= 0),
  added_sugars_g numeric(8,2) CHECK (added_sugars_g IS NULL OR added_sugars_g >= 0),
  total_fat_g numeric(8,2) CHECK (total_fat_g IS NULL OR total_fat_g >= 0),
  saturated_fat_g numeric(8,2) CHECK (saturated_fat_g IS NULL OR saturated_fat_g >= 0),
  trans_fat_g numeric(8,2) CHECK (trans_fat_g IS NULL OR trans_fat_g >= 0),
  sodium_mg numeric(8,2) CHECK (sodium_mg IS NULL OR sodium_mg >= 0),
  data_source text NOT NULL DEFAULT 'seller_verified' CHECK (
    data_source IN ('seller_verified', 'lab_tested', 'recipe_estimate')
  ),
  is_seller_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_nutrition_shg ON public.product_nutrition (shg_id, product_id);

CREATE TABLE IF NOT EXISTS public.product_labels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL REFERENCES public.shgs(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  template_slug text NOT NULL REFERENCES public.product_label_templates(slug),
  size_preset text NOT NULL DEFAULT 'medium' CHECK (size_preset IN ('small', 'medium', 'large', 'custom')),
  width_mm numeric(6,2) NOT NULL DEFAULT 80.00 CHECK (width_mm > 10 AND width_mm <= 300),
  height_mm numeric(6,2) NOT NULL DEFAULT 50.00 CHECK (height_mm > 10 AND height_mm <= 300),
  product_name_en text NOT NULL,
  product_name_or text NOT NULL DEFAULT '',
  shg_name text NOT NULL,
  net_quantity text NOT NULL DEFAULT '',
  mrp numeric(10,2) CHECK (mrp IS NULL OR mrp >= 0),
  mfg_date date,
  best_before_date date,
  expiry_date date,
  batch_number text NOT NULL DEFAULT '',
  ingredients text NOT NULL DEFAULT '',
  allergen_declarations text NOT NULL DEFAULT '',
  storage_instructions text NOT NULL DEFAULT '',
  packer_details text NOT NULL DEFAULT '',
  support_contact text NOT NULL DEFAULT '',
  qr_url text NOT NULL DEFAULT '',
  nutrition_id uuid REFERENCES public.product_nutrition(id) ON DELETE SET NULL,
  fssai_declaration_verified boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_labels_shg ON public.product_labels (shg_id, created_at DESC);

-- =========================================================
-- MODULE 3: AI STORE LOCATOR (SHG PUBLIC LOCATIONS)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.shg_public_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id uuid NOT NULL UNIQUE REFERENCES public.shgs(id) ON DELETE CASCADE,
  district text NOT NULL,
  block text NOT NULL DEFAULT '',
  village_locality text NOT NULL DEFAULT '',
  pin_code text NOT NULL DEFAULT '',
  public_business_address text NOT NULL DEFAULT '',
  public_pickup_point text NOT NULL DEFAULT '',
  latitude numeric(9,6) CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude numeric(9,6) CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  visibility_mode text NOT NULL DEFAULT 'district_only' CHECK (
    visibility_mode IN ('district_only', 'public_business_location', 'hidden')
  ),
  public_location_consented boolean NOT NULL DEFAULT false,
  opening_hours text NOT NULL DEFAULT '',
  verified_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shg_public_locations_district
  ON public.shg_public_locations (district, pin_code, visibility_mode);

-- =========================================================
-- ROW-LEVEL SECURITY POLICIES
-- =========================================================
ALTER TABLE public.instant_studio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instant_studio_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_label_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_nutrition ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shg_public_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS studio_projects_shg_policy ON public.instant_studio_projects;
CREATE POLICY studio_projects_shg_policy ON public.instant_studio_projects
  FOR ALL USING (public.owns_shg(shg_id)) WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS studio_assets_shg_policy ON public.instant_studio_assets;
CREATE POLICY studio_assets_shg_policy ON public.instant_studio_assets
  FOR ALL USING (public.owns_shg(shg_id)) WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS label_templates_read_policy ON public.product_label_templates;
CREATE POLICY label_templates_read_policy ON public.product_label_templates
  FOR SELECT USING (true);

DROP POLICY IF EXISTS product_nutrition_shg_policy ON public.product_nutrition;
CREATE POLICY product_nutrition_shg_policy ON public.product_nutrition
  FOR ALL USING (public.owns_shg(shg_id)) WITH CHECK (public.owns_shg(shg_id));

DROP POLICY IF EXISTS product_labels_shg_policy ON public.product_labels;
CREATE POLICY product_labels_shg_policy ON public.product_labels
  FOR ALL USING (public.owns_shg(shg_id)) WITH CHECK (public.owns_shg(shg_id));

-- Public Storefront Locations:
-- Sellers manage their own SHG location; public/customers only see approved active SHGs not marked 'hidden'
DROP POLICY IF EXISTS shg_public_locations_owner_policy ON public.shg_public_locations;
CREATE POLICY shg_public_locations_owner_policy ON public.shg_public_locations
  FOR ALL
  USING (public.owns_shg(shg_id) OR public.is_verified_super_admin())
  WITH CHECK (public.owns_shg(shg_id) OR public.is_verified_super_admin());

DROP POLICY IF EXISTS shg_public_locations_public_read_policy ON public.shg_public_locations;
CREATE POLICY shg_public_locations_public_read_policy ON public.shg_public_locations
  FOR SELECT
  USING (
    visibility_mode <> 'hidden'
    AND EXISTS (
      SELECT 1 FROM public.shgs s
      WHERE s.id = shg_public_locations.shg_id
        AND s.verification_status = 'approved'
        AND s.account_status = 'active'
    )
  );

-- Privacy-enforcing public directory RPC: strips precise address & coords unless explicitly consented
CREATE OR REPLACE FUNCTION public.get_public_shg_store_directory()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  FROM (
    SELECT
      s.id AS shg_id,
      s.name_en,
      s.name_or,
      s.district,
      COALESCE(loc.block, s.block) AS block,
      COALESCE(loc.village_locality, s.village_town) AS locality,
      CASE
        WHEN loc.public_location_consented = true AND loc.visibility_mode = 'public_business_location'
        THEN COALESCE(NULLIF(loc.pin_code, ''), s.pin_code)
        ELSE left(COALESCE(NULLIF(loc.pin_code, ''), s.pin_code), 6)
      END AS pin_code,
      CASE
        WHEN loc.public_location_consented = true AND loc.visibility_mode = 'public_business_location'
        THEN loc.public_business_address
        ELSE ''
      END AS public_business_address,
      CASE
        WHEN loc.public_location_consented = true AND loc.visibility_mode = 'public_business_location'
        THEN loc.public_pickup_point
        ELSE ''
      END AS public_pickup_point,
      CASE
        WHEN loc.public_location_consented = true AND loc.visibility_mode = 'public_business_location'
        THEN loc.latitude
        ELSE NULL
      END AS latitude,
      CASE
        WHEN loc.public_location_consented = true AND loc.visibility_mode = 'public_business_location'
        THEN loc.longitude
        ELSE NULL
      END AS longitude,
      COALESCE(loc.visibility_mode, 'district_only') AS visibility_mode,
      COALESCE(loc.public_location_consented, false) AS public_location_consented,
      CASE WHEN loc.verified_by_admin = true THEN loc.opening_hours ELSE '' END AS opening_hours,
      COALESCE(loc.verified_by_admin, false) AS location_verified,
      sf.slug AS storefront_slug,
      COALESCE(NULLIF(sf.display_name_en, ''), s.name_en) AS storefront_name_en,
      COALESCE(NULLIF(sf.display_name_or, ''), s.name_or) AS storefront_name_or,
      COALESCE(NULLIF(sf.description_en, ''), s.description_en) AS description_en,
      COALESCE(NULLIF(sf.description_or, ''), s.description_or) AS description_or,
      COALESCE(NULLIF(sf.logo_path, ''), s.profile_image_path) AS image_path,
      s.verification_status
    FROM public.shgs s
    LEFT JOIN public.storefronts sf ON sf.shg_id = s.id AND sf.visibility_status = 'active'
    LEFT JOIN public.shg_public_locations loc ON loc.shg_id = s.id
    WHERE s.verification_status = 'approved'
      AND s.account_status = 'active'
      AND COALESCE(loc.visibility_mode, 'district_only') <> 'hidden'
    ORDER BY s.name_en ASC
  ) t;
$$;

COMMIT;
