-- UDYAMINI: Product Image Mapping Integrity Migration
-- Ensures every product's primary_image_path and product_images stay strictly aligned
-- and removes cross-product fallback_image_path assignments so products never fall back
-- to an unrelated product's photograph.

BEGIN;

-- 1. Clear cross-product fallback_image_path values on all products
UPDATE public.products
SET
  fallback_image_path = '',
  updated_at = now()
WHERE COALESCE(fallback_image_path, '') <> '';

-- 2. Sync primary_image_path from the canonical primary product_images row when missing
UPDATE public.products p
SET
  primary_image_path = pi.storage_path,
  updated_at = now()
FROM (
  SELECT DISTINCT ON (product_id)
    product_id,
    storage_path
  FROM public.product_images
  WHERE COALESCE(storage_path, '') <> ''
  ORDER BY product_id, is_primary DESC, display_order ASC, created_at ASC
) pi
WHERE p.id = pi.product_id
  AND COALESCE(p.primary_image_path, '') = '';

-- 3. Ensure every product with a non-empty primary_image_path has a matching primary row in product_images
UPDATE public.product_images pi
SET is_primary = (pi.storage_path = p.primary_image_path)
FROM public.products p
WHERE pi.product_id = p.id
  AND COALESCE(p.primary_image_path, '') <> ''
  AND EXISTS (
    SELECT 1
    FROM public.product_images pi2
    WHERE pi2.product_id = p.id
      AND pi2.storage_path = p.primary_image_path
  )
  AND pi.is_primary IS DISTINCT FROM (pi.storage_path = p.primary_image_path);

COMMIT;
