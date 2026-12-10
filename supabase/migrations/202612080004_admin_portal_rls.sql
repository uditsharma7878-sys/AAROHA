-- ============================================================================
-- AAROH Phase 6 Migration: /admin Governance Tables, Privilege-Escalation
-- Triggers, Append-Only Break-Glass Safeguarding Ledger, and Strict RLS.
--
-- SECURITY INVARIANTS:
-- 1. Every table enables ROW LEVEL SECURITY.
-- 2. Private wellness tables (journals, moods, assessments, AI chats/memory)
--    remain 100% inaccessible to admin and super_admin in Postgres RLS.
-- 3. Non-admins are blocked from all admin governance tables.
-- 4. Standard `admin` cannot grant/revoke `admin`/`super_admin` roles, mutate
--    feature_flags/platform_settings, or invoke break-glass procedures.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Privilege-Escalation Defense Triggers on profiles & user_roles
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Service-role maintenance scripts (auth.uid() IS NULL) may initialize records.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.primary_role_key IS DISTINCT FROM OLD.primary_role_key
     OR NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    IF NOT public.auth_has_permission('admin.users.manage') THEN
      RAISE EXCEPTION 'Forbidden: insufficient permissions to change role or account status';
    END IF;

    IF NEW.id = auth.uid() THEN
      RAISE EXCEPTION 'Forbidden: self-modification of administrative role or status is blocked';
    END IF;

    IF (NEW.primary_role_key IN ('admin', 'super_admin') OR OLD.primary_role_key IN ('admin', 'super_admin'))
       AND NOT public.auth_has_permission('admin.flags.manage') THEN
      RAISE EXCEPTION 'Forbidden: only super_admin may grant or modify administrative roles';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_privilege_escalation ON public.profiles;
CREATE TRIGGER profiles_guard_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_privilege_escalation();

CREATE OR REPLACE FUNCTION public.guard_user_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_user uuid;
  v_role_key text;
  v_role_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF NOT public.auth_has_permission('admin.users.manage') THEN
    RAISE EXCEPTION 'Forbidden: admin.users.manage permission required';
  END IF;

  v_target_user := COALESCE(NEW.user_id, OLD.user_id);
  IF v_target_user = auth.uid() THEN
    RAISE EXCEPTION 'Forbidden: cannot modify your own role assignments';
  END IF;

  v_role_id := COALESCE(NEW.role_id, OLD.role_id);
  SELECT key INTO v_role_key FROM public.roles WHERE id = v_role_id;

  IF v_role_key IN ('admin', 'super_admin')
     AND NOT public.auth_has_permission('admin.flags.manage') THEN
    RAISE EXCEPTION 'Forbidden: only super_admin can assign or revoke privileged admin roles';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS user_roles_guard_escalation ON public.user_roles;
CREATE TRIGGER user_roles_guard_escalation
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_user_role_escalation();

-- ----------------------------------------------------------------------------
-- 2. Internship Applications Queue (Reviewed in /admin, submitted in Phase 7)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  applicant_name text NOT NULL CHECK (char_length(trim(applicant_name)) BETWEEN 2 AND 120),
  institution text NOT NULL CHECK (char_length(trim(institution)) BETWEEN 2 AND 180),
  degree_program text NOT NULL CHECK (char_length(trim(degree_program)) BETWEEN 2 AND 160),
  statement_summary text NOT NULL CHECK (char_length(trim(statement_summary)) BETWEEN 10 AND 1500),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'withdrawn')),
  review_note text NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 800),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER internship_applications_set_updated_at
  BEFORE UPDATE ON public.internship_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.internship_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_applications_select_owner_or_reviewer"
  ON public.internship_applications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_applications_insert_owner"
  ON public.internship_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
  );

CREATE POLICY "internship_applications_update_reviewer"
  ON public.internship_applications FOR UPDATE
  TO authenticated
  USING (public.auth_has_permission('admin.reviews.decide'))
  WITH CHECK (public.auth_has_permission('admin.reviews.decide'));

-- ----------------------------------------------------------------------------
-- 3. Professional Verification Queue (Reviewed in /admin, submitted in Phase 8)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.professional_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  registration_council text NOT NULL CHECK (char_length(trim(registration_council)) BETWEEN 2 AND 160),
  license_reference text NOT NULL CHECK (char_length(trim(license_reference)) BETWEEN 2 AND 120),
  specialization text NOT NULL CHECK (char_length(trim(specialization)) BETWEEN 2 AND 160),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'verified', 'rejected')),
  review_note text NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 800),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER professional_applications_set_updated_at
  BEFORE UPDATE ON public.professional_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.professional_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "professional_applications_select_owner_or_reviewer"
  ON public.professional_applications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "professional_applications_insert_owner"
  ON public.professional_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
  );

CREATE POLICY "professional_applications_update_reviewer"
  ON public.professional_applications FOR UPDATE
  TO authenticated
  USING (public.auth_has_permission('admin.reviews.decide'))
  WITH CHECK (public.auth_has_permission('admin.reviews.decide'));

-- ----------------------------------------------------------------------------
-- 4. Community & Safety Moderation Queue
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.moderation_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type text NOT NULL
    CHECK (target_type IN ('community_post', 'comment', 'resource_feedback', 'safety_report')),
  target_id text NOT NULL CHECK (char_length(trim(target_id)) BETWEEN 1 AND 120),
  reason_category text NOT NULL
    CHECK (reason_category IN ('harassment', 'misinformation', 'self_harm_signal', 'spam', 'other')),
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 4 AND 500),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'under_review', 'resolved', 'dismissed')),
  resolution_note text NOT NULL DEFAULT '' CHECK (char_length(resolution_note) <= 800),
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER moderation_queue_set_updated_at
  BEFORE UPDATE ON public.moderation_queue
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.moderation_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "moderation_queue_insert_authenticated_reporter"
  ON public.moderation_queue FOR INSERT
  TO authenticated
  WITH CHECK (reporter_user_id = auth.uid() AND status = 'open');

CREATE POLICY "moderation_queue_select_admin"
  ON public.moderation_queue FOR SELECT
  TO authenticated
  USING (public.auth_has_permission('admin.moderation.manage'));

CREATE POLICY "moderation_queue_update_admin"
  ON public.moderation_queue FOR UPDATE
  TO authenticated
  USING (public.auth_has_permission('admin.moderation.manage'))
  WITH CHECK (public.auth_has_permission('admin.moderation.manage'));

-- ----------------------------------------------------------------------------
-- 5. Platform Announcements & Notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 4 AND 1200),
  severity text NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'advisory', 'maintenance')),
  target_area text NOT NULL DEFAULT 'all'
    CHECK (target_area IN ('all', 'public', 'app', 'internship', 'professional')),
  active boolean NOT NULL DEFAULT true,
  published_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER platform_announcements_set_updated_at
  BEFORE UPDATE ON public.platform_announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_announcements_read_active_or_cms"
  ON public.platform_announcements FOR SELECT
  TO anon, authenticated
  USING (active = true OR public.auth_has_permission('admin.cms.manage'));

CREATE POLICY "platform_announcements_manage_cms"
  ON public.platform_announcements FOR ALL
  TO authenticated
  USING (public.auth_has_permission('admin.cms.manage'))
  WITH CHECK (public.auth_has_permission('admin.cms.manage'));

-- ----------------------------------------------------------------------------
-- 6. Platform Operational Settings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY CHECK (char_length(trim(key)) BETWEEN 2 AND 80),
  value_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER platform_settings_set_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_settings_read_admin"
  ON public.platform_settings FOR SELECT
  TO authenticated
  USING (public.auth_has_permission('admin.access'));

CREATE POLICY "platform_settings_manage_super_admin"
  ON public.platform_settings FOR ALL
  TO authenticated
  USING (public.auth_has_permission('admin.flags.manage'))
  WITH CHECK (public.auth_has_permission('admin.flags.manage'));

INSERT INTO public.platform_settings (key, value_json, description) VALUES
  ('crisis_banner_enforced', '{"enabled": true}'::jsonb, 'Always keep persistent crisis support accessible across all portals'),
  ('registrations_open_18_plus', '{"enabled": true}'::jsonb, 'Allow verified 18+ account registration while blocking minors'),
  ('ai_user_daily_quota', '{"value": 25}'::jsonb, 'Maximum AI companion requests per verified adult per UTC day'),
  ('ai_global_daily_quota', '{"value": 500}'::jsonb, 'Maximum platform-wide free AI companion requests per UTC day')
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. Break-Glass Safeguarding Ledger (Append-Only, super_admin Exclusive)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.break_glass_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoked_by_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  scope text NOT NULL CHECK (
    scope IN ('imminent_life_safety', 'legal_court_order', 'regulatory_mandate')
  ),
  reference_ticket text NOT NULL CHECK (char_length(trim(reference_ticket)) BETWEEN 4 AND 120),
  justification text NOT NULL CHECK (char_length(trim(justification)) BETWEEN 20 AND 1500),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS break_glass_events_created_idx
  ON public.break_glass_events (created_at DESC);

ALTER TABLE public.break_glass_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "break_glass_events_select_audit_or_super_admin"
  ON public.break_glass_events FOR SELECT
  TO authenticated
  USING (
    public.auth_has_permission('admin.break_glass.invoke')
    OR public.auth_has_permission('admin.audit.read')
  );

CREATE POLICY "break_glass_events_insert_super_admin_only"
  ON public.break_glass_events FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_has_permission('admin.break_glass.invoke')
    AND invoked_by_user_id = auth.uid()
  );
