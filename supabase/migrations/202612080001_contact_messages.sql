-- ============================================================================
-- AAROH Phase 3 Migration: Public Contact Form Messages with strict RLS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 100),
  email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 5 AND 160),
  topic text NOT NULL CHECK (
    topic IN ('general', 'internship', 'professional', 'privacy', 'feedback')
  ),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 2000),
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'hi', 'mr')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx
  ON public.contact_messages (created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Public visitors and logged-in users can submit a contact message.
CREATE POLICY "contact_messages_insert_public"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new');

-- Only authorized governance/admin staff can read or update triage status.
CREATE POLICY "contact_messages_admin_select"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING (public.auth_has_permission('admin.access'));

CREATE POLICY "contact_messages_admin_update"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING (public.auth_has_permission('admin.access'))
  WITH CHECK (public.auth_has_permission('admin.access'));
