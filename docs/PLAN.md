# Phase 6 Plan: /admin Governance, Operations & Break-Glass Safeguarding

## Scope

Implement the permission-enforced `/admin` governance portal with a passwordless one-time admin bootstrap script, real non-private operational metrics with honest empty states, full modular operations workspaces, immutable sanitized audit logs, and a dual-logged break-glass safeguarding flow.

## Deliverables

1. **One-Time Admin Bootstrap Script (`scripts/bootstrap-admin.mjs`)**:
   - Accepts `--email <admin-email>` (or `ADMIN_BOOTSTRAP_EMAIL`), optional `--role super_admin|admin` (`super_admin` default), and optional `--invite` flag.
   - Zero hardcoded passwords or secrets; uses `SUPABASE_SERVICE_ROLE_KEY` server-side only to locate/verify an existing user in `auth.users` (or trigger an Auth invite link without setting passwords), guarantees an `adult_18_plus` active profile row, assigns the admin role in `public.user_roles`, and records a sanitized `admin.bootstrap.executed` event in `public.audit_logs`.
2. **Database Schema & RLS (`supabase/migrations/202612080004_admin_portal_rls.sql`)**:
   - Add governance tables with RLS enabled everywhere: `internship_applications`, `professional_applications`, `moderation_queue`, `platform_announcements`, `platform_settings`, and append-only `break_glass_events`.
   - Enforce Postgres helper permission checks (`admin.access`, `admin.users.manage`, `admin.reviews.decide`, `admin.cms.manage`, `admin.moderation.manage`, `admin.flags.manage`, `admin.audit.read`, `admin.break_glass.invoke`) and prevent non-`super_admin` escalation on `user_roles`.
   - Preserve 100% owner-only isolation on personal wellness/AI tables (`daily_check_ins`, `mood_entries`, `journal_entries`, `assessment_submissions`, `ai_memory_items`, `ai_chat_sessions`, `ai_chat_messages`, `ai_daily_quotas`).
3. **Server-Side Admin Module (`src/modules/admin/`) & API Routes (`src/app/api/admin/*`)**:
   - Dual-enforced authorization guard rejecting unauthenticated requests (`401`) and non-admin or under-privileged roles (`403`) on every route and page.
   - Explicit privilege-escalation blocks: standard `admin` cannot mutate `admin`/`super_admin` role assignments, toggle `feature_flags`, or invoke `break_glass_events`; users cannot modify their own role assignments.
   - Endpoints for `/api/admin/metrics`, `/api/admin/users`, `/api/admin/reviews`, `/api/admin/cms`, `/api/admin/moderation`, `/api/admin/notifications`, `/api/admin/flags`, `/api/admin/audit`, `/api/admin/settings`, and `/api/admin/break-glass`.
4. **Admin Portal UI (`/admin/*`) & Multilingual Support (`en`, `hi`, `mr`)**:
   - Subtle, functional operational shell (`src/components/admin/admin-shell.tsx`) with zero WebGL/Lenis.
   - Real aggregate metrics only (zero private journal/chat/mood text, honest `0` counts and `EmptyState` cards when empty).
   - Dedicated pages for Metrics Overview, User & Role Management, Review Queue, Content CMS (`wellness_resources`), Moderation Queue, Announcements & Notifications, Feature Flags (`super_admin`), Audit Log Viewer, and Platform Settings + Break-Glass Safeguarding (`super_admin`).
5. **Security, Privilege-Escalation & E2E Testing**:
   - Comprehensive Vitest suite proving non-admins (`guest`, `adult_user`, `internship_applicant`, `psychology_student`, `verified_psychologist`) are blocked (`401`/`403`) from every `/api/admin/*` route and `/admin` page, privilege escalation attempts fail with `403` and sanitized `audit_logs`, bootstrap validation enforces passwordless rules, and RLS invariants hold.
   - Playwright E2E and desktop/tablet/mobile browser inspection.
