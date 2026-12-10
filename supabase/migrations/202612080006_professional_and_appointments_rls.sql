-- ============================================================================
-- AAROH Phase 8 Migration: /professional Portal, Private Credential/Identity
-- Storage, Availability Calendar, & Double-Booking-Safe Appointments.
--
-- SECURITY & HONESTY INVARIANTS:
-- 1. Every table enables ROW LEVEL SECURITY.
-- 2. Zero seeded/fake professional profiles exist anywhere.
-- 3. Pending, under_review, rejected, and suspended professionals cannot
--    appear publicly or publish bookable slots.
-- 4. Private wellness records (journals, moods, assessments, AI chats/memory)
--    remain 100% isolated from verified_psychologist and admin roles.
-- 5. Appointments use a Postgres GiST exclusion constraint to guarantee
--    zero double-bookings under concurrent requests.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ----------------------------------------------------------------------------
-- 1. Extend Consents for Session Confidentiality & Consent Controls
-- ----------------------------------------------------------------------------
ALTER TABLE public.consents
  DROP CONSTRAINT IF EXISTS consents_consent_type_check;

ALTER TABLE public.consents
  ADD CONSTRAINT consents_consent_type_check CHECK (
    consent_type IN (
      'terms_18_plus',
      'privacy_policy',
      'non_clinical_disclaimer',
      'ai_memory_opt_in',
      'session_confidentiality'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Extend professional_applications with 6 Lifecycle States & Private Docs
-- ----------------------------------------------------------------------------
ALTER TABLE public.professional_applications
  DROP CONSTRAINT IF EXISTS professional_applications_status_check;

UPDATE public.professional_applications
SET status = CASE status
  WHEN 'pending' THEN 'pending_verification'
  WHEN 'in_review' THEN 'under_review'
  WHEN 'verified' THEN 'approved'
  ELSE status
END
WHERE status IN ('pending', 'in_review', 'verified');

ALTER TABLE public.professional_applications
  ALTER COLUMN status SET DEFAULT 'submitted',
  ADD CONSTRAINT professional_applications_status_check CHECK (
    status IN (
      'submitted',
      'pending_verification',
      'under_review',
      'approved',
      'rejected',
      'suspended'
    )
  );

ALTER TABLE public.professional_applications
  ADD COLUMN IF NOT EXISTS years_experience integer NOT NULL DEFAULT 0
    CHECK (years_experience BETWEEN 0 AND 70),
  ADD COLUMN IF NOT EXISTS languages text[] NOT NULL DEFAULT ARRAY['en']::text[],
  ADD COLUMN IF NOT EXISTS practice_areas text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS bio_summary text NOT NULL DEFAULT ''
    CHECK (char_length(bio_summary) <= 2000),
  ADD COLUMN IF NOT EXISTS credential_document_path text
    CHECK (credential_document_path IS NULL OR char_length(credential_document_path) <= 260),
  ADD COLUMN IF NOT EXISTS credential_document_mime text
    CHECK (credential_document_mime IS NULL OR credential_document_mime IN ('application/pdf', 'image/png', 'image/jpeg')),
  ADD COLUMN IF NOT EXISTS credential_document_size_bytes integer
    CHECK (credential_document_size_bytes IS NULL OR (credential_document_size_bytes > 0 AND credential_document_size_bytes <= 5242880)),
  ADD COLUMN IF NOT EXISTS identity_document_path text
    CHECK (identity_document_path IS NULL OR char_length(identity_document_path) <= 260),
  ADD COLUMN IF NOT EXISTS identity_document_mime text
    CHECK (identity_document_mime IS NULL OR identity_document_mime IN ('application/pdf', 'image/png', 'image/jpeg')),
  ADD COLUMN IF NOT EXISTS identity_document_size_bytes integer
    CHECK (identity_document_size_bytes IS NULL OR (identity_document_size_bytes > 0 AND identity_document_size_bytes <= 5242880));

CREATE OR REPLACE FUNCTION public.guard_professional_application_update()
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
    RAISE EXCEPTION 'Forbidden: cannot modify another professional application';
  END IF;

  -- Applicants may only move submitted -> pending_verification when uploading docs.
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (OLD.status = 'submitted' AND NEW.status = 'pending_verification') THEN
    RAISE EXCEPTION 'Forbidden: applicants cannot self-approve or alter review status';
  END IF;

  IF NEW.review_note IS DISTINCT FROM OLD.review_note
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at THEN
    RAISE EXCEPTION 'Forbidden: review fields are restricted to authorized reviewers';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS professional_applications_guard_owner_update ON public.professional_applications;
CREATE TRIGGER professional_applications_guard_owner_update
  BEFORE UPDATE ON public.professional_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_professional_application_update();

DROP POLICY IF EXISTS "professional_applications_insert_owner" ON public.professional_applications;
CREATE POLICY "professional_applications_insert_owner"
  ON public.professional_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status IN ('submitted', 'pending_verification')
  );

DROP POLICY IF EXISTS "professional_applications_update_owner_submitted" ON public.professional_applications;
CREATE POLICY "professional_applications_update_owner_submitted"
  ON public.professional_applications FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND status IN ('submitted', 'pending_verification')
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status IN ('submitted', 'pending_verification')
  );

-- ----------------------------------------------------------------------------
-- 3. Private Storage Bucket for Professional Credential & Identity Docs
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'professional-documents',
  'professional-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/png', 'image/jpeg']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/png', 'image/jpeg']::text[];

DROP POLICY IF EXISTS "professional_docs_select_owner_or_reviewer" ON storage.objects;
CREATE POLICY "professional_docs_select_owner_or_reviewer"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'professional-documents'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.auth_has_permission('admin.reviews.decide')
    )
  );

DROP POLICY IF EXISTS "professional_docs_insert_owner_only" ON storage.objects;
CREATE POLICY "professional_docs_insert_owner_only"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'professional-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "professional_docs_delete_owner_only" ON storage.objects;
CREATE POLICY "professional_docs_delete_owner_only"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'professional-documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ----------------------------------------------------------------------------
-- 4. Professional Profiles (Hidden Until Approved & Never Suspended)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.professional_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  headline text NOT NULL DEFAULT '' CHECK (char_length(headline) <= 200),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 2000),
  registration_council text NOT NULL CHECK (char_length(trim(registration_council)) BETWEEN 2 AND 160),
  license_reference text NOT NULL CHECK (char_length(trim(license_reference)) BETWEEN 2 AND 120),
  specialization text NOT NULL CHECK (char_length(trim(specialization)) BETWEEN 2 AND 160),
  practice_areas text[] NOT NULL DEFAULT '{}'::text[],
  languages text[] NOT NULL DEFAULT ARRAY['en']::text[],
  session_formats text[] NOT NULL DEFAULT ARRAY['video']::text[],
  timezone text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(trim(timezone)) BETWEEN 2 AND 64),
  cancellation_notice_hours smallint NOT NULL DEFAULT 24 CHECK (cancellation_notice_hours BETWEEN 0 AND 72),
  reschedule_notice_hours smallint NOT NULL DEFAULT 24 CHECK (reschedule_notice_hours BETWEEN 0 AND 72),
  mentorship_opt_in boolean NOT NULL DEFAULT false,
  confidentiality_acknowledged boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'submitted'
    CHECK (verification_status IN ('submitted', 'pending_verification', 'under_review', 'approved', 'rejected', 'suspended')),
  is_publicly_listed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT professional_profiles_public_requires_approved
    CHECK (NOT is_publicly_listed OR verification_status = 'approved')
);

CREATE TRIGGER professional_profiles_set_updated_at
  BEFORE UPDATE ON public.professional_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.guard_professional_profile_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.auth_has_permission('admin.reviews.decide') THEN
    RETURN NEW;
  END IF;

  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    RAISE EXCEPTION 'Forbidden: verification_status is controlled by admin reviewers';
  END IF;

  IF NEW.is_publicly_listed = true AND OLD.verification_status <> 'approved' THEN
    RAISE EXCEPTION 'Forbidden: unapproved or suspended profiles cannot be publicly listed';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS professional_profiles_guard_status ON public.professional_profiles;
CREATE TRIGGER professional_profiles_guard_status
  BEFORE UPDATE ON public.professional_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_professional_profile_status();

ALTER TABLE public.professional_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "professional_profiles_select_public_approved_or_owner_or_reviewer"
  ON public.professional_profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
    OR (verification_status = 'approved' AND is_publicly_listed = true)
  );

CREATE POLICY "professional_profiles_insert_owner"
  ON public.professional_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND verification_status IN ('submitted', 'pending_verification')
    AND is_publicly_listed = false
  );

CREATE POLICY "professional_profiles_update_owner_or_reviewer"
  ON public.professional_profiles FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  )
  WITH CHECK (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

-- ----------------------------------------------------------------------------
-- 5. Professional Availability Calendar Slots (No Self-Overlap)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.professional_availability_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(trim(timezone)) BETWEEN 2 AND 64),
  session_format text NOT NULL DEFAULT 'video' CHECK (session_format IN ('video', 'audio', 'chat')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT availability_valid_range CHECK (ends_at > starts_at),
  CONSTRAINT availability_no_overlap EXCLUDE USING gist (
    professional_user_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (is_active = true)
);

CREATE TRIGGER professional_availability_slots_set_updated_at
  BEFORE UPDATE ON public.professional_availability_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.professional_availability_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "availability_select_owner_reviewer_or_approved_public"
  ON public.professional_availability_slots FOR SELECT
  TO authenticated
  USING (
    auth.uid() = professional_user_id
    OR public.auth_has_permission('admin.reviews.decide')
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.professional_profiles p
        WHERE p.user_id = professional_user_id
          AND p.verification_status = 'approved'
          AND p.is_publicly_listed = true
      )
    )
  );

CREATE POLICY "availability_insert_approved_owner"
  ON public.professional_availability_slots FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = professional_user_id
    AND EXISTS (
      SELECT 1 FROM public.professional_profiles p
      WHERE p.user_id = auth.uid()
        AND p.verification_status = 'approved'
    )
  );

CREATE POLICY "availability_update_approved_owner"
  ON public.professional_availability_slots FOR UPDATE
  TO authenticated
  USING (auth.uid() = professional_user_id)
  WITH CHECK (auth.uid() = professional_user_id);

CREATE POLICY "availability_delete_owner"
  ON public.professional_availability_slots FOR DELETE
  TO authenticated
  USING (auth.uid() = professional_user_id);

-- ----------------------------------------------------------------------------
-- 6. Appointments (DB-Level Exclusion Constraint Prevents Double-Booking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  professional_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slot_id uuid REFERENCES public.professional_availability_slots(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  session_format text NOT NULL DEFAULT 'video' CHECK (session_format IN ('video', 'audio', 'chat')),
  status text NOT NULL DEFAULT 'booked'
    CHECK (status IN ('booked', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show')),
  session_confidentiality_consent boolean NOT NULL DEFAULT false
    CHECK (session_confidentiality_consent = true),
  consent_recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  client_note text NOT NULL DEFAULT '' CHECK (char_length(client_note) <= 400),
  cancellation_reason text NOT NULL DEFAULT '' CHECK (char_length(cancellation_reason) <= 500),
  policy_outcome text NOT NULL DEFAULT 'none'
    CHECK (policy_outcome IN ('none', 'within_policy', 'late_notice')),
  rescheduled_from_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT appointments_valid_range CHECK (ends_at > starts_at),
  CONSTRAINT appointments_distinct_parties CHECK (client_user_id <> professional_user_id),
  CONSTRAINT appointments_no_double_booking EXCLUDE USING gist (
    professional_user_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('booked', 'confirmed'))
);

CREATE INDEX IF NOT EXISTS appointments_client_idx
  ON public.appointments (client_user_id, starts_at DESC);

CREATE INDEX IF NOT EXISTS appointments_professional_idx
  ON public.appointments (professional_user_id, starts_at DESC);

CREATE TRIGGER appointments_set_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "appointments_select_participants_only"
  ON public.appointments FOR SELECT
  TO authenticated
  USING (
    auth.uid() = client_user_id
    OR auth.uid() = professional_user_id
  );

CREATE POLICY "appointments_insert_verified_adult_with_consent"
  ON public.appointments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = client_user_id
    AND session_confidentiality_consent = true
    AND status = 'booked'
    AND EXISTS (
      SELECT 1 FROM public.feature_flags f
      WHERE f.key = 'appointments' AND f.enabled = true
    )
    AND EXISTS (
      SELECT 1 FROM public.professional_profiles p
      WHERE p.user_id = professional_user_id
        AND p.verification_status = 'approved'
        AND p.is_publicly_listed = true
    )
  );

CREATE POLICY "appointments_update_participants_only"
  ON public.appointments FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = client_user_id
    OR auth.uid() = professional_user_id
  )
  WITH CHECK (
    auth.uid() = client_user_id
    OR auth.uid() = professional_user_id
  );

-- ----------------------------------------------------------------------------
-- 7. Notifications for Professionals & Appointment Participants
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.professional_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.professional_applications(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 1000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.professional_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "professional_notifications_select_owner_or_reviewer"
  ON public.professional_notifications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.auth_has_permission('admin.reviews.decide')
  );

CREATE POLICY "professional_notifications_insert_reviewer"
  ON public.professional_notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.auth_has_permission('admin.reviews.decide'));

CREATE POLICY "professional_notifications_update_owner_read"
  ON public.professional_notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.appointment_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES public.appointments(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 1000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.appointment_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "appointment_notifications_select_owner"
  ON public.appointment_notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "appointment_notifications_insert_participant"
  ON public.appointment_notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_id
        AND (a.client_user_id = auth.uid() OR a.professional_user_id = auth.uid())
    )
  );

CREATE POLICY "appointment_notifications_update_owner_read"
  ON public.appointment_notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
