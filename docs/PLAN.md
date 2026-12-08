# Phase 8 Plan: /professional Portal & Double-Booking-Safe Appointments

## Scope

Implement the `/professional` psychologist verification and practice portal, admin credential lifecycle (`submitted`, `pending_verification`, `under_review`, `approved`, `rejected`, `suspended`), and flag-gated appointments (`/app/appointments`) backed by Postgres exclusion constraints, configurable cancellation/reschedule policies, session confidentiality controls, and strict zero-fake-supply honesty.

## Deliverables

1. **Database Migration, Private Storage & Exclusion Constraints (`supabase/migrations/202612080006_professional_and_appointments_rls.sql`)**:
   - Extend `professional_applications` with the 6-state lifecycle (`submitted`, `pending_verification`, `under_review`, `approved`, `rejected`, `suspended`), practice metadata, and private credential + identity document columns.
   - Create private storage bucket `professional-documents` (`public = false`, 5 MB max, PDF/PNG/JPEG) with owner + reviewer `storage.objects` policies.
   - Create `professional_profiles`, `professional_availability_slots`, `appointments`, `professional_notifications`, and `appointment_notifications` with RLS enabled everywhere.
   - Enable `btree_gist` and enforce `EXCLUDE USING gist` on `appointments` (`professional_user_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&`) for active bookings (`booked`, `confirmed`) to guarantee DB-level double-booking prevention.
   - Extend `consents` with `'session_confidentiality'` and keep private `/app` journals, moods, assessments, and AI chats 100% isolated from professionals.
2. **Backend Modules (`src/modules/professional/`) & Auth Helper (`src/lib/supabase/professional-auth.ts`)**:
   - Document validator (PDF/PNG/JPEG magic bytes, <= 5 MB, traversal-safe `<userId>/` paths) supporting separate credential and identity uploads.
   - Availability, policy engine (configurable cancellation/reschedule notice hours), booking concurrency reservation lock + Postgres `23P01` exclusion error handling, and honest `"professional services are not available yet"` supply check.
   - Zero fake or seeded professional profiles anywhere in production or preview stores.
3. **API Routes (`/api/professional/*`, `/api/appointments/*`, `/api/admin/reviews`, `/api/admin/flags`)**:
   - `/api/professional/application`, `/api/professional/documents`, `/api/professional/profile`, `/api/professional/availability`, `/api/professional/appointments`, `/api/professional/notifications`.
   - `/api/appointments` (browse approved public profiles + slots, book with explicit confidentiality consent, reschedule, cancel with policy checks, status transitions, notifications).
   - Extend `/api/admin/reviews` & `/admin/reviews` for `pending_verification`, `under_review`, `approved`, `rejected`, `suspended` with mandatory reason and audit logging; guard `/api/admin/flags` so `appointments` cannot be turned ON when zero approved professionals exist.
4. **UI Routes (`/professional/*`, `/app/appointments`) & Translations (`en`, `hi`, `mr`)**:
   - Subtle, functional `/professional` shell covering Application & Status, Profile & Practice Areas, Availability Calendar, Appointments, Notifications & Mentorship (flag-gated), and Settings.
   - `/app/appointments` inside the Wellness Portal with honest `"Professional services are not available yet"` empty/flag-off state, confidentiality consent controls, booking, rescheduling, and cancellation.
5. **Testing (Fixtures Strictly Inside `tests/`)**:
   - Security, RBAC, isolation, lifecycle state, policy, and simultaneous concurrency (`Promise.all`) double-booking tests (`tests/unit/phase8-professional-appointments.test.ts`).
   - End-to-end Playwright suite (`tests/e2e/phase8.spec.ts`) using test-only fixtures.
