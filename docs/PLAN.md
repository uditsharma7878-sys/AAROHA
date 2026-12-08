# Phase 4 Plan: Authentication, Onboarding & `/app` Adult Wellness Portal

## Scope

Deliver complete 18+ authentication, DPDP-aligned onboarding, swappable free-tier email delivery (`EmailProvider`), strict user-isolated Row Level Security (`supabase/migrations/202612080002_wellness_portal_rls.sql`), and the uncluttered `/app` Adult Wellness Portal with subtle functional motion only (no WebGL, no smooth-scroll hijacking).

## Deliverables

1. **Auth & Security (`src/modules/auth/`, `src/modules/email/`, `/api/auth/*`, `/auth/*`)**:
   - Google OAuth callback (`/api/auth/callback`) with safe open-redirect checks and active-status verification.
   - Email/Password sign-up (verification notice), sign-in, password reset request + reset completion page (`/auth/reset-password`), account status check (`active` vs `suspended`/`deleted`), logout & logout everywhere (`scope: "global"`), and account deletion workflow (`POST /api/auth/delete-account`).
   - Sliding-window rate limiting + progressive brute-force lockout protection (`src/modules/auth/rate-limit.ts`).
   - Configurable free-tier `EmailProvider` interface (`ConsoleEmailProvider`, `ResendFreeEmailProvider`, `SupabaseBuiltInEmailProvider`), leaving `PhoneOtpProvider` unimplemented (`enabled = false`).
2. **18+ Onboarding (`/[locale]/onboarding` & `POST /api/onboarding`)**:
   - Strict 18+ age verification blocking under-18 users kindly with immediate `/crisis` link.
   - Explicit consent toggles (`terms_18_plus`, `privacy_policy`, `non_clinical_disclaimer`, separate opt-in `ai_memory_opt_in`) and `en`/`hi`/`mr` language selection.
3. **`/app` Adult Wellness Portal (`src/app/[locale]/app/...`)**:
   - Distinct calm, uncluttered sanctuary layout (subtle functional CSS/Motion transitions only; zero WebGL or Lenis scroll hijacking).
   - **Dashboard (`/app`)**: Daily check-in, personalized recommendations derived from real user mood/stress/assessment data, mood trend preview, quick breathing shortcut, honest `appointments = false` notice.
   - **Mood Tracker (`/app/mood`)**: Score `1–5`, emotion tags, notes, Weekly (7d) & Monthly (30d) SVG trend charts, and full history.
   - **Private Journal (`/app/journal`)**: Create, edit, search, delete entries with optional link to a mood log.
   - **Self-Assessments (`/app/assessments`)**: Non-diagnostic original stress, low mood, and burnout check-ins with clear disclaimers, band reflection, and `/crisis` referral guidance.
   - **Guided Breathing & Exercises (`/app/exercises`)**: Interactive SVG breathing & grounding guides (`4-7-8`, `Box`, `5-4-3-2-1`) with `prefers-reduced-motion` numeric fallback.
   - **Resources Library (`/app/resources`)**: CMS-backed (`wellness_resources` table), categorized, localized across `en`/`hi`/`mr`.
   - **Privacy & Data Controls (`/app/settings`)**: Opt-in AI memory management + wipe, global logout everywhere, JSON data export (`/api/app/export`), and double-confirmed account deletion.
4. **Row Level Security & Verification**:
   - Postgres RLS enabled on all wellness tables (`auth.uid() = user_id` ONLY—zero read policies for admins, super_admins, students, or interns).
   - Automated unit tests proving rate limits, recommendation derivation, and static/schema RLS isolation guarantees, plus Playwright E2E coverage across `/auth/*`, `/onboarding`, and `/app/*`.
