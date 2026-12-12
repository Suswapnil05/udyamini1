-- Migration: Separate Super Admin Portal Identity Mapping, Immutable Audit Logs,
-- Platform CMS/Settings, Customer/Ops Governance RPCs, and Role Protection.

BEGIN;

-- =========================================================
-- 1. ADMIN USERNAME-TO-AUTH IDENTITY MAPPING (SERVER-ONLY)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.admin_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  auth_email text NOT NULL UNIQUE,
  display_name text NOT NULL DEFAULT 'UDYAMINI Super Admin',
  is_active boolean NOT NULL DEFAULT true,
  created_by text NOT NULL DEFAULT 'trusted_provisioning',
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_admin_identities_username_lower
  ON public.admin_identities (lower(username));

ALTER TABLE public.admin_identities ENABLE ROW LEVEL SECURITY;

-- Zero anon or regular user reads; only verified super_admin can view their own mapping metadata.
DROP POLICY IF EXISTS admin_identities_super_admin_select ON public.admin_identities;
CREATE POLICY admin_identities_super_admin_select
ON public.admin_identities
FOR SELECT
TO authenticated
USING (private.is_super_admin() AND user_id = (SELECT auth.uid()));

REVOKE ALL ON public.admin_identities FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.admin_identities FROM authenticated;

-- =========================================================
-- 2. IMMUTABLE ADMIN AUDIT LOGS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_username text NOT NULL DEFAULT '',
  action text NOT NULL,
  target_type text NOT NULL DEFAULT 'system',
  target_id text NOT NULL DEFAULT '',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS ix_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_user_id, created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_audit_logs_super_admin_select ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_super_admin_select
ON public.admin_audit_logs
FOR SELECT
TO authenticated
USING (private.is_super_admin());

REVOKE ALL ON public.admin_audit_logs FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.admin_audit_logs FROM authenticated;

-- =========================================================
-- 3. PROTECT SUPER_ADMIN ROLE FROM FRONTEND SELF-REVOCATION / MUTATION
-- =========================================================
CREATE OR REPLACE FUNCTION private.protect_super_admin_user_roles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_jwt_role text := COALESCE(current_setting('request.jwt.claim.role', true), '');
  v_current_pg_role text := current_user;
BEGIN
  -- Trusted SQL / service_role sessions may provision or revoke super_admin intentionally.
  IF v_current_pg_role IN ('postgres', 'supabase_admin') OR v_jwt_role = 'service_role' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' AND OLD.role = 'super_admin' THEN
    RAISE EXCEPTION 'super_admin role cannot be deleted from client contexts';
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') AND (NEW.role = 'super_admin' OR COALESCE(OLD.role, '') = 'super_admin') THEN
    RAISE EXCEPTION 'super_admin privileges can only be modified by trusted server provisioning';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$fn$;

DROP TRIGGER IF EXISTS trg_protect_super_admin_roles ON public.user_roles;
CREATE TRIGGER trg_protect_super_admin_roles
BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION private.protect_super_admin_user_roles();

-- =========================================================
-- 4. PLATFORM SETTINGS & CMS ITEMS (HOMEPAGE / STORIES / BANNERS)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.platform_settings (
  setting_key text PRIMARY KEY,
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text NOT NULL DEFAULT '',
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_settings_read_policy ON public.platform_settings;
CREATE POLICY platform_settings_read_policy
ON public.platform_settings
FOR SELECT
TO authenticated
USING (is_public = true OR private.is_super_admin());

DROP POLICY IF EXISTS platform_settings_admin_write_policy ON public.platform_settings;
CREATE POLICY platform_settings_admin_write_policy
ON public.platform_settings
FOR ALL
TO authenticated
USING (private.is_super_admin())
WITH CHECK (private.is_super_admin());

INSERT INTO public.platform_settings (setting_key, setting_value, description, is_public)
VALUES
  ('marketplace_commission_pct', '{"default_pct": 8, "handloom_pct": 6}'::jsonb, 'Default platform commission percentages by category.', false),
  ('free_shipping_threshold_inr', '{"amount": 1500, "standard_fee": 80}'::jsonb, 'Customer shipping fee & free delivery threshold in INR.', true),
  ('shg_auto_publish_allowed', '{"enabled": false, "require_super_admin_approval": true}'::jsonb, 'Requires verified admin review before SHGs publish products.', false),
  ('supported_languages', '{"languages": ["en", "or"], "default": "en"}'::jsonb, 'Marketplace UI language configuration.', true)
ON CONFLICT (setting_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.platform_cms_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_type text NOT NULL CHECK (section_type IN ('homepage', 'banner', 'story', 'language')),
  slug text NOT NULL DEFAULT '',
  title_en text NOT NULL,
  title_or text NOT NULL DEFAULT '',
  subtitle_en text NOT NULL DEFAULT '',
  subtitle_or text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  target_url text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_platform_cms_items_section
  ON public.platform_cms_items (section_type, is_active, display_order);

ALTER TABLE public.platform_cms_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_cms_items_public_read ON public.platform_cms_items;
CREATE POLICY platform_cms_items_public_read
ON public.platform_cms_items
FOR SELECT
TO anon, authenticated
USING (is_active = true OR private.is_super_admin());

DROP POLICY IF EXISTS platform_cms_items_admin_all ON public.platform_cms_items;
CREATE POLICY platform_cms_items_admin_all
ON public.platform_cms_items
FOR ALL
TO authenticated
USING (private.is_super_admin())
WITH CHECK (private.is_super_admin());

-- =========================================================
-- 5. SERVER-VERIFIED ADMIN MUTATION & AUDIT LOG RPCs
-- =========================================================
CREATE OR REPLACE FUNCTION public.log_admin_audit_event(
  p_action text,
  p_target_type text DEFAULT 'system',
  p_target_id text DEFAULT '',
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
  v_log_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Super admin authorization required';
  END IF;

  SELECT COALESCE(ai.username, p.email, v_uid::text)
  INTO v_username
  FROM public.profiles p
  LEFT JOIN public.admin_identities ai ON ai.user_id = p.id
  WHERE p.id = v_uid;

  INSERT INTO public.admin_audit_logs (
    actor_user_id,
    actor_username,
    action,
    target_type,
    target_id,
    details
  )
  VALUES (
    v_uid,
    COALESCE(v_username, v_uid::text),
    trim(p_action),
    COALESCE(NULLIF(trim(p_target_type), ''), 'system'),
    COALESCE(p_target_id, ''),
    COALESCE(p_details, '{}'::jsonb)
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$fn$;

REVOKE ALL ON FUNCTION public.log_admin_audit_event(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_audit_event(text, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_publish_announcement(
  p_title_en text,
  p_body_en text,
  p_title_or text DEFAULT '',
  p_body_or text DEFAULT '',
  p_is_active boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.platform_announcements%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Super admin authorization required';
  END IF;

  INSERT INTO public.platform_announcements (
    title_en,
    title_or,
    body_en,
    body_or,
    is_active,
    published_at
  )
  VALUES (
    trim(p_title_en),
    COALESCE(NULLIF(trim(p_title_or), ''), trim(p_title_en)),
    trim(p_body_en),
    COALESCE(NULLIF(trim(p_body_or), ''), trim(p_body_en)),
    COALESCE(p_is_active, true),
    now()
  )
  RETURNING * INTO v_row;

  PERFORM public.log_admin_audit_event(
    'publish_platform_announcement',
    'platform_announcement',
    v_row.id::text,
    jsonb_build_object('title_en', v_row.title_en, 'is_active', v_row.is_active)
  );

  RETURN to_jsonb(v_row);
END;
$fn$;

REVOKE ALL ON FUNCTION public.admin_publish_announcement(text, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_announcement(text, text, text, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_support_ticket_status(
  p_ticket_id uuid,
  p_status text,
  p_admin_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.support_tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Super admin authorization required';
  END IF;

  UPDATE public.support_tickets
  SET
    status = trim(p_status),
    updated_at = now()
  WHERE id = p_ticket_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support ticket not found';
  END IF;

  IF NULLIF(trim(COALESCE(p_admin_note, '')), '') IS NOT NULL THEN
    INSERT INTO public.support_ticket_messages (
      ticket_id,
      sender_user_id,
      sender_role,
      message,
      is_internal_note
    )
    VALUES (
      p_ticket_id,
      v_uid,
      'admin',
      trim(p_admin_note),
      false
    );
  END IF;

  PERFORM public.log_admin_audit_event(
    'update_support_ticket_status',
    'support_ticket',
    p_ticket_id::text,
    jsonb_build_object('status', v_row.status, 'has_reply', NULLIF(trim(COALESCE(p_admin_note, '')), '') IS NOT NULL)
  );

  RETURN to_jsonb(v_row);
END;
$fn$;

REVOKE ALL ON FUNCTION public.admin_update_support_ticket_status(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_support_ticket_status(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_platform_setting(
  p_setting_key text,
  p_setting_value jsonb,
  p_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.platform_settings%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Super admin authorization required';
  END IF;

  INSERT INTO public.platform_settings (
    setting_key,
    setting_value,
    description,
    updated_by,
    updated_at
  )
  VALUES (
    trim(p_setting_key),
    COALESCE(p_setting_value, '{}'::jsonb),
    COALESCE(p_description, ''),
    v_uid,
    now()
  )
  ON CONFLICT (setting_key) DO UPDATE
  SET
    setting_value = EXCLUDED.setting_value,
    description = CASE WHEN NULLIF(EXCLUDED.description, '') IS NOT NULL THEN EXCLUDED.description ELSE public.platform_settings.description END,
    updated_by = v_uid,
    updated_at = now()
  RETURNING * INTO v_row;

  PERFORM public.log_admin_audit_event(
    'upsert_platform_setting',
    'platform_setting',
    v_row.setting_key,
    jsonb_build_object('setting_key', v_row.setting_key)
  );

  RETURN to_jsonb(v_row);
END;
$fn$;

REVOKE ALL ON FUNCTION public.admin_upsert_platform_setting(text, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_platform_setting(text, jsonb, text) TO authenticated;

COMMIT;
