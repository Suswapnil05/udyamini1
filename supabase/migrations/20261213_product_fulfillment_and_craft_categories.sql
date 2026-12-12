-- UDYAMINI: Product Classification (Made-to-Order vs In-Stock, Perishable vs Non-Perishable)
-- and Odisha Craft Categories (Artifacts, Pattachitra, Handicrafts, Handloom & Textiles)
-- Target Supabase project: tufsaxdpfsphixyoqwbs
-- Safe, idempotent migration: preserves all existing products, stock, prices, SHGs, and RLS policies.

BEGIN;

-- 1. Add fulfilment & perishability columns to public.products (only if missing)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS fulfillment_type text NOT NULL DEFAULT 'in_stock',
  ADD COLUMN IF NOT EXISTS is_perishable boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preparation_time_days integer NULL,
  ADD COLUMN IF NOT EXISTS shelf_life_days integer NULL,
  ADD COLUMN IF NOT EXISTS dispatch_time_days integer NULL,
  ADD COLUMN IF NOT EXISTS min_order_quantity integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS subcategory text NULL;

-- Add/ensure check constraints idempotently
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_fulfillment_type_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_fulfillment_type_check
      CHECK (fulfillment_type IN ('in_stock', 'made_to_order'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_prep_time_nonneg_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_prep_time_nonneg_check
      CHECK (preparation_time_days IS NULL OR preparation_time_days >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_shelf_life_pos_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_shelf_life_pos_check
      CHECK (shelf_life_days IS NULL OR shelf_life_days > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_dispatch_time_nonneg_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_dispatch_time_nonneg_check
      CHECK (dispatch_time_days IS NULL OR dispatch_time_days >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_min_order_qty_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_min_order_qty_check
      CHECK (min_order_quantity >= 1);
  END IF;
END $$;

-- 2. Add missing Odisha craft categories without duplicating existing slugs
INSERT INTO public.categories (
  slug,
  name_en,
  name_or,
  subtitle_en,
  subtitle_or,
  description_en,
  description_or,
  image_path,
  icon_name,
  display_order,
  status
)
VALUES
  (
    'artifacts',
    'Artifacts',
    'ଓଡ଼ିଶା କଳାକୃତି',
    'Brass, Dhokra & Wood Decor',
    'ପିତ୍ତଳ, ଡୋକ୍ରା ଓ କାଠ କଳାକୃତି',
    'Traditional Odisha decorative artifacts, brass pieces, Dhokra-inspired crafts, and handcrafted cultural home decor.',
    'ପାରମ୍ପରିକ ଓଡ଼ିଶା ସାଜସଜ୍ଜା କଳାକୃତି, ପିତ୍ତଳ ଓ ଡୋକ୍ରା ଶିଳ୍ପ ଏବଂ କାଠ ନିର୍ମିତ ଘର ସଜା ସାମଗ୍ରୀ।',
    '/images/pattachitra-art.jpg',
    'Sparkles',
    9,
    'active'
  ),
  (
    'pattachitra',
    'Pattachitra',
    'ପଟ୍ଟଚିତ୍ର କଳା',
    'Scrolls, Palm-Leaf & Wall Art',
    'ପଟ୍ଟଚିତ୍ର, ତାଳପତ୍ର ଓ କାନ୍ଥ ସଜା',
    'Hand-painted Raghurajpur Pattachitra scrolls, palm-leaf Talapatra engravings, bookmarks, and gift artwork.',
    'ରଘୁରାଜପୁରର ହାତ ଅଙ୍କା ପଟ୍ଟଚିତ୍ର, ତାଳପତ୍ର ଖୋଦେଇ, ବୁକମାର୍କ ଏବଂ ପାରମ୍ପରିକ ଉପହାର କଳାକୃତି।',
    '/images/pattachitra-art.jpg',
    'Palette',
    10,
    'active'
  )
ON CONFLICT (slug) DO NOTHING;

-- Update existing handloom category display label to "Handloom & Textiles" while preserving slug & ID
UPDATE public.categories
SET
  name_en = 'Handloom & Textiles',
  name_or = 'ହସ୍ତତନ୍ତ ଓ ବସ୍ତ୍ର',
  subtitle_en = 'Sambalpuri Ikat, Sarees & Stoles',
  subtitle_or = 'ସମ୍ବଲପୁରୀ ଇକତ୍, ଶାଢ଼ୀ ଓ ବସ୍ତ୍ର',
  updated_at = now()
WHERE slug = 'handloom';

-- 3. Backfill fulfilment & perishability attributes on seeded products WITHOUT modifying stock_quantity or price
-- 3a. Fresh Made-to-Order Pithas (Perishable)
UPDATE public.products
SET
  fulfillment_type = 'made_to_order',
  availability = 'mto',
  is_perishable = true,
  preparation_time_days = COALESCE(preparation_time_days, 1),
  dispatch_time_days = COALESCE(dispatch_time_days, 1),
  shelf_life_days = COALESCE(
    shelf_life_days,
    CASE
      WHEN slug = 'arisa-pitha' THEN 15
      WHEN slug = 'manda-pitha' THEN 3
      ELSE 5
    END
  ),
  subcategory = COALESCE(
    subcategory,
    CASE
      WHEN slug = 'arisa-pitha' THEN 'Arisa Pitha'
      WHEN slug = 'manda-pitha' THEN 'Manda Pitha'
      WHEN slug = 'kakara-pitha' THEN 'Kakara Pitha'
      ELSE 'Festive Pitha Platter'
    END
  )
WHERE slug IN ('arisa-pitha', 'manda-pitha', 'festive-odia-pitha-platter', 'kakara-pitha');

-- 3b. Fresh Made-to-Order Traditional Sweets (Perishable)
UPDATE public.products
SET
  fulfillment_type = 'made_to_order',
  availability = 'mto',
  is_perishable = true,
  preparation_time_days = COALESCE(preparation_time_days, 1),
  dispatch_time_days = COALESCE(dispatch_time_days, 1),
  shelf_life_days = COALESCE(
    shelf_life_days,
    CASE
      WHEN slug = 'sal-leaf-chhena-poda' THEN 5
      ELSE 7
    END
  ),
  subcategory = COALESCE(
    subcategory,
    CASE
      WHEN slug = 'sal-leaf-chhena-poda' THEN 'Chhena Poda'
      ELSE 'Khaja & Rasabali'
    END
  )
WHERE slug IN ('sal-leaf-chhena-poda', 'puri-khaja-rasabali-combo');

-- 3c. In-Stock Pickles & Preserves (Shelf-life tracked perishable food, ready for dispatch)
UPDATE public.products
SET
  fulfillment_type = 'in_stock',
  availability = CASE WHEN stock_quantity > 0 THEN 'instock' ELSE 'out_of_stock' END,
  is_perishable = true,
  preparation_time_days = NULL,
  dispatch_time_days = COALESCE(dispatch_time_days, 1),
  shelf_life_days = COALESCE(shelf_life_days, 180),
  subcategory = COALESCE(
    subcategory,
    CASE
      WHEN slug = 'sun-dried-mango-kasundi' THEN 'Mango Pickle & Kasundi'
      ELSE 'Ambula & Bamboo Shoot Pickle'
    END
  )
WHERE slug IN ('sun-dried-mango-kasundi', 'ambula-bamboo-shoot-pickle');

-- 3d. In-Stock Sun-Dried Staples, Packaged Snacks & Dry Organic Harvests (Non-perishable dry goods)
UPDATE public.products
SET
  fulfillment_type = 'in_stock',
  availability = CASE WHEN stock_quantity > 0 THEN 'instock' ELSE 'out_of_stock' END,
  is_perishable = false,
  preparation_time_days = NULL,
  dispatch_time_days = COALESCE(dispatch_time_days, 1),
  shelf_life_days = NULL
WHERE slug IN (
  'odisha-phula-badi',
  'odia-mudki-nimki-kakara-pack',
  'kandhamal-turmeric-wild-honey',
  'koraput-ragi-turmeric-bundle'
);

-- 3e. Finished Crafts, Pattachitra & Handloom (In-Stock, Non-Perishable)
UPDATE public.products
SET
  fulfillment_type = 'in_stock',
  availability = CASE WHEN stock_quantity > 0 THEN 'instock' ELSE 'out_of_stock' END,
  is_perishable = false,
  preparation_time_days = NULL,
  dispatch_time_days = COALESCE(dispatch_time_days, 2),
  shelf_life_days = NULL
WHERE slug IN (
  'pattachitra-clay-vase',
  'pattachitra-palm-leaf-scroll',
  'sambalpuri-ikat-saree',
  'sambalpuri-ikat-runner'
);

-- Assign palm-leaf scroll to dedicated pattachitra category
UPDATE public.products p
SET
  category_id = c.id,
  subcategory = COALESCE(p.subcategory, 'Palm-leaf engravings')
FROM public.categories c
WHERE c.slug = 'pattachitra'
  AND p.slug = 'pattachitra-palm-leaf-scroll';

COMMIT;
