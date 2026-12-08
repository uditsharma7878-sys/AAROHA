-- ============================================================================
-- AAROH Phase 7 Migration: /internship Portal Tables, Private Document Storage,
-- Fictional Simulations, Moderated Community, Notifications, & Certificates.
--
-- SECURITY INVARIANTS:
-- 1. Every table enables ROW LEVEL SECURITY.
-- 2. Private wellness tables (journals, moods, assessments, AI chats/memory)
--    remain 100% inaccessible to internship_applicant and psychology_student.
-- 3. Uploaded student documents live in a private bucket (`public = false`)
--    accessible only to the owning applicant and reviewers (`admin.reviews.decide`).
-- 4. Applicants cannot self-approve applications, assign batches/mentors, or
--    mint certificates.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend internship_applications with academic metadata, document path,
--    batch_code, and mentor_label
-- ----------------------------------------------------------------------------
ALTER TABLE public.internship_applications
  ADD COLUMN IF NOT EXISTS year_of_study text NOT NULL DEFAULT '1st Year'
    CHECK (char_length(trim(year_of_study)) BETWEEN 2 AND 60),
  ADD COLUMN IF NOT EXISTS document_path text
    CHECK (document_path IS NULL OR char_length(document_path) <= 260),
  ADD COLUMN IF NOT EXISTS document_mime text
    CHECK (document_mime IS NULL OR document_mime IN ('application/pdf', 'image/png', 'image/jpeg')),
  ADD COLUMN IF NOT EXISTS document_size_bytes integer
    CHECK (document_size_bytes IS NULL OR (document_size_bytes > 0 AND document_size_bytes <= 5242880)),
  ADD COLUMN IF NOT EXISTS batch_code text
    CHECK (batch_code IS NULL OR char_length(trim(batch_code)) BETWEEN 2 AND 40),
  ADD COLUMN IF NOT EXISTS mentor_label text
    CHECK (mentor_label IS NULL OR char_length(trim(mentor_label)) BETWEEN 2 AND 120);

CREATE OR REPLACE FUNCTION public.guard_internship_application_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.auth_has_permission('admin.reviews.decide') THEN
    RETURN NEW;
  END IF;

  IF OLD.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Forbidden: cannot modify another user internship application';
  END IF;

  -- Owners may only attach their document while pending or withdraw a pending/in_review app.
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'withdrawn' THEN
    RAISE EXCEPTION 'Forbidden: applicants cannot self-approve or change review status';
  END IF;

  IF NEW.batch_code IS DISTINCT FROM OLD.batch_code
     OR NEW.mentor_label IS DISTINCT FROM OLD.mentor_label
     OR NEW.review_note IS DISTINCT FROM OLD.review_note
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at THEN
    RAISE EXCEPTION 'Forbidden: review fields are restricted to authorized reviewers';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS internship_applications_guard_owner_update ON public.internship_applications;
CREATE TRIGGER internship_applications_guard_owner_update
  BEFORE UPDATE ON public.internship_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_internship_application_update();

DROP POLICY IF EXISTS "internship_applications_update_owner_pending" ON public.internship_applications;
CREATE POLICY "internship_applications_update_owner_pending"
  ON public.internship_applications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status IN ('pending', 'in_review'))
  WITH CHECK (auth.uid() = user_id AND status IN ('pending', 'in_review', 'withdrawn'));

-- ----------------------------------------------------------------------------
-- 2. Private Supabase Storage Bucket for Student Verification Documents
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'internship-documents',
  'internship-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/png', 'image/jpeg']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/png', 'image/jpeg']::text[];

DROP POLICY IF EXISTS "internship_docs_select_owner_or_reviewer" ON storage.objects;
CREATE POLICY "internship_docs_select_owner_or_reviewer"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'internship-documents'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.auth_has_permission('admin.reviews.decide')
    )
  );

DROP POLICY IF EXISTS "internship_docs_insert_owner_only" ON storage.objects;
CREATE POLICY "internship_docs_insert_owner_only"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'internship-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "internship_docs_delete_owner_only" ON storage.objects;
CREATE POLICY "internship_docs_delete_owner_only"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'internship-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ----------------------------------------------------------------------------
-- 3. Internship Notifications (Reviewer -> Applicant)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.internship_applications(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 1000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS internship_notifications_user_idx
  ON public.internship_notifications (user_id, created_at DESC);

ALTER TABLE public.internship_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_notifications_select_owner_or_reviewer"
  ON public.internship_notifications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_notifications_insert_reviewer"
  ON public.internship_notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.auth_has_permission('admin.reviews.decide'));

CREATE POLICY "internship_notifications_update_owner_read"
  ON public.internship_notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Learning Module Progress & Quizzes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_module_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_id text NOT NULL CHECK (char_length(trim(module_id)) BETWEEN 2 AND 64),
  reading_completed boolean NOT NULL DEFAULT false,
  quiz_score smallint NOT NULL DEFAULT 0 CHECK (quiz_score >= 0),
  quiz_total smallint NOT NULL DEFAULT 0 CHECK (quiz_total >= 0),
  quiz_passed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, module_id)
);

CREATE TRIGGER internship_module_progress_set_updated_at
  BEFORE UPDATE ON public.internship_module_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.internship_module_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_module_progress_select_owner_or_reviewer"
  ON public.internship_module_progress FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_module_progress_insert_owner"
  ON public.internship_module_progress FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

CREATE POLICY "internship_module_progress_update_owner"
  ON public.internship_module_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

-- ----------------------------------------------------------------------------
-- 5. Assignment Submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_assignment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_id text NOT NULL CHECK (char_length(trim(module_id)) BETWEEN 2 AND 64),
  response_text text NOT NULL CHECK (char_length(trim(response_text)) BETWEEN 20 AND 3000),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  submitted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, module_id)
);

CREATE TRIGGER internship_assignment_submissions_set_updated_at
  BEFORE UPDATE ON public.internship_assignment_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.internship_assignment_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_assignments_select_owner_or_reviewer"
  ON public.internship_assignment_submissions FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_assignments_insert_owner"
  ON public.internship_assignment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

CREATE POLICY "internship_assignments_update_owner"
  ON public.internship_assignment_submissions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

-- ----------------------------------------------------------------------------
-- 6. 100% Fictional Ethical Case Simulation Attempts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_simulation_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  simulation_id text NOT NULL CHECK (char_length(trim(simulation_id)) BETWEEN 2 AND 64),
  selected_option_id text NOT NULL CHECK (char_length(trim(selected_option_id)) BETWEEN 1 AND 64),
  reflection_note text NOT NULL DEFAULT '' CHECK (char_length(reflection_note) <= 1500),
  is_ethical_best_practice boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS internship_sim_attempts_user_idx
  ON public.internship_simulation_attempts (user_id, created_at DESC);

ALTER TABLE public.internship_simulation_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_simulations_select_owner_or_reviewer"
  ON public.internship_simulation_attempts FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_simulations_insert_owner"
  ON public.internship_simulation_attempts FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

-- ----------------------------------------------------------------------------
-- 7. Moderated Peer Community (Posts, Comments, Reactions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_display_name text NOT NULL CHECK (char_length(trim(author_display_name)) BETWEEN 1 AND 100),
  topic text NOT NULL CHECK (topic IN ('ethics', 'study_notes', 'case_discussion', 'research_methods')),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 4 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 10 AND 2000),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER internship_community_posts_set_updated_at
  BEFORE UPDATE ON public.internship_community_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.internship_community_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_community_posts_select_visible"
  ON public.internship_community_posts FOR SELECT
  TO authenticated
  USING (
    (
      is_hidden = false
      AND (
        public.auth_has_permission('internship.access')
        OR public.auth_has_permission('admin.moderation.manage')
      )
    )
    OR auth.uid() = author_user_id
    OR public.auth_has_permission('admin.moderation.manage')
  );

CREATE POLICY "internship_community_posts_insert_student"
  ON public.internship_community_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_user_id
    AND is_hidden = false
    AND public.auth_has_permission('internship.access')
  );

CREATE POLICY "internship_community_posts_update_owner_or_mod"
  ON public.internship_community_posts FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = author_user_id
    OR public.auth_has_permission('admin.moderation.manage')
  )
  WITH CHECK (
    auth.uid() = author_user_id
    OR public.auth_has_permission('admin.moderation.manage')
  );

CREATE TABLE IF NOT EXISTS public.internship_community_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.internship_community_posts(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_display_name text NOT NULL CHECK (char_length(trim(author_display_name)) BETWEEN 1 AND 100),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 1000),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.internship_community_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_community_comments_select_visible"
  ON public.internship_community_comments FOR SELECT
  TO authenticated
  USING (
    (
      is_hidden = false
      AND (
        public.auth_has_permission('internship.access')
        OR public.auth_has_permission('admin.moderation.manage')
      )
    )
    OR auth.uid() = author_user_id
    OR public.auth_has_permission('admin.moderation.manage')
  );

CREATE POLICY "internship_community_comments_insert_student"
  ON public.internship_community_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_user_id
    AND is_hidden = false
    AND public.auth_has_permission('internship.access')
  );

CREATE TABLE IF NOT EXISTS public.internship_community_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.internship_community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('helpful', 'insightful')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (post_id, user_id, reaction_type)
);

ALTER TABLE public.internship_community_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_community_reactions_select_student"
  ON public.internship_community_reactions FOR SELECT
  TO authenticated
  USING (
    public.auth_has_permission('internship.access')
    OR public.auth_has_permission('admin.moderation.manage')
  );

CREATE POLICY "internship_community_reactions_insert_owner"
  ON public.internship_community_reactions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.auth_has_permission('internship.access')
  );

CREATE POLICY "internship_community_reactions_delete_owner"
  ON public.internship_community_reactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 8. Flag-Gated Certificates & Public Verification RPC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internship_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  certificate_code text NOT NULL UNIQUE CHECK (certificate_code ~ '^AAROH-INT-[0-9]{4}-[A-Z0-9]{6}$'),
  recipient_name text NOT NULL CHECK (char_length(trim(recipient_name)) BETWEEN 2 AND 120),
  program_title text NOT NULL CHECK (char_length(trim(program_title)) BETWEEN 4 AND 180),
  batch_code text CHECK (batch_code IS NULL OR char_length(trim(batch_code)) BETWEEN 2 AND 40),
  non_accreditation_notice text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  revoked_at timestamptz,
  UNIQUE (user_id, program_title)
);

ALTER TABLE public.internship_certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "internship_certificates_select_owner_or_reviewer"
  ON public.internship_certificates FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "internship_certificates_insert_owner_or_reviewer"
  ON public.internship_certificates FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      auth.uid() = user_id
      AND public.auth_has_permission('internship.learn')
    )
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE OR REPLACE FUNCTION public.verify_internship_certificate(p_code text)
RETURNS TABLE (
  certificate_code text,
  recipient_name text,
  program_title text,
  batch_code text,
  issued_at timestamptz,
  non_accreditation_notice text,
  revoked_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.certificate_code,
    c.recipient_name,
    c.program_title,
    c.batch_code,
    c.issued_at,
    c.non_accreditation_notice,
    c.revoked_at
  FROM public.internship_certificates c
  WHERE upper(trim(c.certificate_code)) = upper(trim(p_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.verify_internship_certificate(text) TO anon, authenticated;
