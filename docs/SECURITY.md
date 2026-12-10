# Security Architecture & Phase 9 Audit (`docs/SECURITY.md`)

## 1. Defense-in-Depth Controls

- **Dual Enforcement (Server RBAC + Postgres RLS)**: Every API route handler validates permissions server-side (`src/modules/rbac`, `src/lib/supabase/admin-auth.ts`, `internship-auth.ts`, `professional-auth.ts`, `route-auth.ts`) **and** delegates persistence to Supabase Postgres with Row Level Security (`ENABLE ROW LEVEL SECURITY`) enabled on **every** public table across all 7 migrations (`202612070001` through `202612080006`).
- **Sensitive Record Isolation**: `daily_check_ins`, `mood_entries`, `journal_entries`, `assessment_submissions`, `ai_memory_items`, `ai_chat_sessions`, `ai_chat_messages`, and `ai_daily_quotas` permit access **only** when `auth.uid() = user_id`. Administrators (`admin`, `super_admin`), students (`internship_applicant`, `psychology_student`), and clinicians (`verified_psychologist`) have zero read access.
- **Privilege-Escalation Defenses**:
  - Postgres `BEFORE UPDATE` / `BEFORE INSERT OR UPDATE OR DELETE` triggers (`guard_profile_privilege_escalation`, `guard_user_role_escalation`) block self-role modification and restrict `admin`/`super_admin` assignment strictly to `super_admin` (`admin.flags.manage`).
  - `guard_internship_application_update` and `guard_professional_application_update` block applicants from self-approving, mutating review notes, or changing reviewer-owned columns.
  - `guard_professional_profile_status` + `professional_profiles_public_requires_approved` ensure pending, under-review, rejected, and suspended accounts can never appear publicly or accept bookings.
- **Double-Booking Prevention**: `appointments` enforces `btree_gist` exclusion constraint `appointments_no_double_booking` (`EXCLUDE USING gist (professional_user_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (status IN ('booked', 'confirmed'))`) paired with atomic slot reservation.
- **Private Document Uploads**: Academic (`internship-documents`) and clinician credential/identity (`professional-documents`) buckets are private (`public = false`), enforce `<= 5 MB`, allow only PDF/PNG/JPEG verified via **magic-byte headers** (`%PDF-`, PNG, JPEG), sanitize storage paths under `<userId>/`, and serve access strictly via short-lived signed URLs (120s) to the owner or `admin.reviews.decide`.
- **Break-Glass Safeguarding**: Append-only `break_glass_events` ledger restricted to `super_admin` (`admin.break_glass.invoke`), requiring a reference ticket, written justification (>= 20 chars), expiry window, and immutable `audit_logs` record.
- **Secret Hygiene**: Secrets live strictly in `.env.local` or host/Supabase secret managers; `.env.example` holds placeholders only. Automated pattern scanning runs in CI (`gitleaks`) and in `tests/unit/phase9-hardening.test.ts`.

---

## 2. Phase 9 Security Review Findings & Fixes

| Area Reviewed | Finding | Fix Applied | Verification |
| --- | --- | --- | --- |
| **HTTP Security Headers** | `next.config.ts` set `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`, but lacked `Content-Security-Policy` (CSP). | Added `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, scoped Supabase `connect-src`) in `next.config.ts`. | Verified in `tests/unit/phase9-hardening.test.ts` and `tests/e2e/phase9-hardening.spec.ts`. |
| **Rate Limiting (Public & AI Endpoints)** | `/api/certificates/[code]` lacked IP rate limiting (allowing code enumeration); `/api/contact` used a bespoke map without `Retry-After`; `/api/app/companion` relied only on daily quotas without burst limiting. | Applied `checkRateLimit` with `429` + `Retry-After` on `/api/certificates/[code]` (30 req / 15m), `/api/contact` (5 req / 15m), and `/api/app/companion` (30 req / 1m burst). | Verified 429 + `Retry-After` responses in `tests/unit/phase9-hardening.test.ts`. |
| **Account Erasure Completeness** | `/api/auth/delete-account` deleted journals, moods, check-ins, assessments, AI memory, and consents, but left `ai_chat_sessions` / `ai_daily_quotas` rows behind until auth user cleanup. | Added explicit user-scoped deletion of `ai_chat_sessions` (cascading `ai_chat_messages`) and `ai_daily_quotas` in `/api/auth/delete-account`. | Verified in `src/app/api/auth/delete-account/route.ts`. |
| **Injection & XSS** | Audited `src/` for `dangerouslySetInnerHTML`, `eval(`, `innerHTML`, and unvalidated JSON handlers. | Zero raw HTML sinks found; all API inputs validated via Zod schemas and rendered via React escaping. | Verified via repo scan and unit tests. |
| **Session & Account Status** | Checked login, logout, callback, and SSR layout guards. | Suspended/deleted accounts are rejected on login and redirected in portal layouts; `logout` supports global session revocation (`scope: "global"`). | Verified in `phase4`, `phase6`, and `phase8` security suites. |
| **RLS Coverage** | Audited all 7 SQL migrations (`202612070001`–`202612080006`). | Confirmed 100% of created `public.*` tables enable RLS and define explicit policies; `storage.objects` policies scope private buckets. | Enforced automatically by `tests/unit/rls-policies.test.ts` & `phase9-hardening.test.ts`. |
