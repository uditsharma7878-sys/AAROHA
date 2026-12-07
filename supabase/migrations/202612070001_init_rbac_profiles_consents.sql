-- ============================================================================
-- AAROH Phase 1 Initial Migration: RBAC, Profiles (18+ gate), Consents, Flags,
-- and Sanitized Audit Logs with Row Level Security (RLS) enabled everywhere.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Utility trigger for updated_at timestamps
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Roles & Permissions (Permission-based RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------------
-- 3. Profiles (18+ Launch Policy enforced + age_group retained for future)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 100),
  preferred_locale text NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'hi', 'mr')),
  age_group text NOT NULL DEFAULT 'adult_18_plus'
    CHECK (age_group IN ('adult_18_plus', 'teen_future', 'child_future')),
  is_18_plus_verified boolean NOT NULL DEFAULT false,
  primary_role_key text NOT NULL DEFAULT 'adult_user' REFERENCES public.roles(key),
  account_status text NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'deleted')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  -- Launch constraint: only verified 18+ adult profiles are permitted.
  CONSTRAINT profiles_launch_18_plus_only
    CHECK (age_group = 'adult_18_plus' AND is_18_plus_verified = true)
);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. User Role Assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, role_id)
);

-- ----------------------------------------------------------------------------
-- 5. Consents (DPDP-aligned explicit consent tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (
    consent_type IN (
      'terms_18_plus',
      'privacy_policy',
      'non_clinical_disclaimer',
      'ai_memory_opt_in'
    )
  ),
  consent_version text NOT NULL CHECK (char_length(trim(consent_version)) BETWEEN 1 AND 32),
  granted boolean NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  revoked_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS consents_user_type_idx
  ON public.consents (user_id, consent_type, granted_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Feature Flags (Server-controlled honest availability)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  description text NOT NULL,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER feature_flags_set_updated_at
  BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Audit Logs (Append-only, sanitized operational audit trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 120),
  resource_type text NOT NULL CHECK (char_length(trim(resource_type)) BETWEEN 2 AND 80),
  resource_id text,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
  ON public.audit_logs (created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Helper Authorization Function for RLS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_has_permission(p_permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role_id = ur.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = auth.uid()
      AND p.key = p_permission
  );
$$;

REVOKE ALL ON FUNCTION public.auth_has_permission(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_has_permission(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. Enable Row Level Security on ALL Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Roles, Permissions, Role-Permissions: read-only metadata for authenticated users
CREATE POLICY "roles_read_authenticated"
  ON public.roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "permissions_read_authenticated"
  ON public.permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "role_permissions_read_authenticated"
  ON public.role_permissions FOR SELECT
  TO authenticated
  USING (true);

-- Profiles: owners read/create/update their own profile; admins manage operational status
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.auth_has_permission('admin.users.manage')
  );

CREATE POLICY "profiles_insert_own_adult"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND age_group = 'adult_18_plus'
    AND is_18_plus_verified = true
    AND primary_role_key = 'adult_user'
  );

CREATE POLICY "profiles_update_own_safe_fields"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND age_group = 'adult_18_plus'
    AND is_18_plus_verified = true
  );

CREATE POLICY "profiles_admin_manage"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.auth_has_permission('admin.users.manage'))
  WITH CHECK (public.auth_has_permission('admin.users.manage'));

-- User Roles: users can read own roles; only admins with permission can assign/revoke
CREATE POLICY "user_roles_select_own_or_admin"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.users.manage')
  );

CREATE POLICY "user_roles_manage_admin"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.auth_has_permission('admin.users.manage'))
  WITH CHECK (public.auth_has_permission('admin.users.manage'));

-- Consents: strictly user-owned (privacy-preserving; no admin read policy)
CREATE POLICY "consents_select_own"
  ON public.consents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "consents_insert_own"
  ON public.consents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Feature Flags: public/authenticated read; only super_admin permission mutates
CREATE POLICY "feature_flags_read_all"
  ON public.feature_flags FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "feature_flags_manage_super_admin"
  ON public.feature_flags FOR ALL
  TO authenticated
  USING (public.auth_has_permission('admin.flags.manage'))
  WITH CHECK (public.auth_has_permission('admin.flags.manage'));

-- Audit Logs: authorized admins can read; inserts via authenticated actor or service role; no update/delete
CREATE POLICY "audit_logs_select_authorized"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.auth_has_permission('admin.audit.read'));

CREATE POLICY "audit_logs_insert_authenticated_actor"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (actor_user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 10. Seed Roles, Permissions, Role-Permissions, and Default Feature Flags
-- ----------------------------------------------------------------------------
INSERT INTO public.roles (key, name, description) VALUES
  ('guest', 'Guest', 'Unauthenticated public website visitor'),
  ('adult_user', 'Adult User', 'Verified 18+ wellness portal user'),
  ('internship_applicant', 'Internship Applicant', '18+ applicant in the psychology internship review queue'),
  ('psychology_student', 'Psychology Student', 'Approved psychology student/intern with learning access'),
  ('verified_psychologist', 'Verified Psychologist', 'Credential-verified mental health professional'),
  ('admin', 'Admin', 'Operations admin isolated from private user wellness data'),
  ('super_admin', 'Super Admin', 'Platform governance admin with feature-flag and break-glass authority')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.permissions (key, description) VALUES
  ('public.read', 'Read public pages and crisis resources'),
  ('wellness.access', 'Access the /app wellness portal'),
  ('journal.own.rw', 'Read and write own private journal entries'),
  ('mood.own.rw', 'Read and write own mood entries'),
  ('assessment.own.rw', 'Read and submit own non-diagnostic self-assessments'),
  ('ai.companion.use', 'Use the AI wellness companion'),
  ('ai.memory.own.rw', 'View and delete own opt-in AI memory'),
  ('internship.apply', 'Submit a psychology internship application'),
  ('internship.access', 'Access the /internship portal'),
  ('internship.learn', 'Access modules, quizzes, and fictional case simulations'),
  ('professional.apply', 'Submit a psychologist verification application'),
  ('professional.access', 'Access the /professional portal'),
  ('admin.access', 'Access the /admin portal'),
  ('admin.users.manage', 'Manage user roles and account status'),
  ('admin.reviews.decide', 'Review internship and professional applications'),
  ('admin.cms.manage', 'Manage public and resource CMS content'),
  ('admin.moderation.manage', 'Moderate community posts'),
  ('admin.flags.manage', 'Toggle platform feature flags'),
  ('admin.audit.read', 'View sanitized audit logs'),
  ('admin.break_glass.invoke', 'Invoke logged break-glass procedure')
ON CONFLICT (key) DO NOTHING;

WITH role_perm_map(role_key, perm_key) AS (
  VALUES
    ('guest', 'public.read'),
    ('adult_user', 'public.read'),
    ('adult_user', 'wellness.access'),
    ('adult_user', 'journal.own.rw'),
    ('adult_user', 'mood.own.rw'),
    ('adult_user', 'assessment.own.rw'),
    ('adult_user', 'ai.companion.use'),
    ('adult_user', 'ai.memory.own.rw'),
    ('adult_user', 'internship.apply'),
    ('adult_user', 'professional.apply'),
    ('internship_applicant', 'public.read'),
    ('internship_applicant', 'wellness.access'),
    ('internship_applicant', 'journal.own.rw'),
    ('internship_applicant', 'mood.own.rw'),
    ('internship_applicant', 'assessment.own.rw'),
    ('internship_applicant', 'ai.companion.use'),
    ('internship_applicant', 'ai.memory.own.rw'),
    ('internship_applicant', 'internship.apply'),
    ('internship_applicant', 'internship.access'),
    ('psychology_student', 'public.read'),
    ('psychology_student', 'wellness.access'),
    ('psychology_student', 'journal.own.rw'),
    ('psychology_student', 'mood.own.rw'),
    ('psychology_student', 'assessment.own.rw'),
    ('psychology_student', 'ai.companion.use'),
    ('psychology_student', 'ai.memory.own.rw'),
    ('psychology_student', 'internship.apply'),
    ('psychology_student', 'internship.access'),
    ('psychology_student', 'internship.learn'),
    ('verified_psychologist', 'public.read'),
    ('verified_psychologist', 'wellness.access'),
    ('verified_psychologist', 'journal.own.rw'),
    ('verified_psychologist', 'mood.own.rw'),
    ('verified_psychologist', 'assessment.own.rw'),
    ('verified_psychologist', 'ai.companion.use'),
    ('verified_psychologist', 'ai.memory.own.rw'),
    ('verified_psychologist', 'professional.apply'),
    ('verified_psychologist', 'professional.access'),
    ('admin', 'public.read'),
    ('admin', 'admin.access'),
    ('admin', 'admin.users.manage'),
    ('admin', 'admin.reviews.decide'),
    ('admin', 'admin.cms.manage'),
    ('admin', 'admin.moderation.manage'),
    ('admin', 'admin.audit.read'),
    ('super_admin', 'public.read'),
    ('super_admin', 'admin.access'),
    ('super_admin', 'admin.users.manage'),
    ('super_admin', 'admin.reviews.decide'),
    ('super_admin', 'admin.cms.manage'),
    ('super_admin', 'admin.moderation.manage'),
    ('super_admin', 'admin.flags.manage'),
    ('super_admin', 'admin.audit.read'),
    ('super_admin', 'admin.break_glass.invoke')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM role_perm_map m
JOIN public.roles r ON r.key = m.role_key
JOIN public.permissions p ON p.key = m.perm_key
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.feature_flags (key, enabled, description) VALUES
  ('appointments', false, 'Disabled until verified psychologists and legal review are in place'),
  ('mentorship', false, 'Disabled until verified mentors are onboarded'),
  ('certificates', false, 'Disabled until internship curriculum completion and legal wording review'),
  ('payments', false, 'Disabled at launch; crisis support is always free')
ON CONFLICT (key) DO NOTHING;
