# Database & Schema (`docs/DATABASE.md`)

Phase 1 migration: [202612070001_init_rbac_profiles_consents.sql](../supabase/migrations/202612070001_init_rbac_profiles_consents.sql)

## Phase 1 Tables (RLS Enabled on All Tables)

- `public.roles` — Fixed platform role definitions (`guest`, `adult_user`, `internship_applicant`, `psychology_student`, `verified_psychologist`, `admin`, `super_admin`).
- `public.permissions` — Granular permission keys.
- `public.role_permissions` — Role-to-permission join table.
- `public.profiles` — User profile keyed to `auth.users(id)`, including `preferred_locale`, `age_group` (constrained to `adult_18_plus` at launch), and `is_18_plus_verified`.
- `public.user_roles` — Assigned roles per user.
- `public.consents` — Explicit timestamped consent records.
- `public.feature_flags` — Server-controlled feature flags (`appointments`, `mentorship`, `certificates`, `payments` initialized to `false`).
- `public.audit_logs` — Append-only sanitized operational audit trail.

## Subsequent Phase Migrations

- [202612080001_contact_messages.sql](../supabase/migrations/202612080001_contact_messages.sql) — Public contact form submissions (`contact_messages`).
- [202612080002_wellness_portal_rls.sql](../supabase/migrations/202612080002_wellness_portal_rls.sql) — Owner-only private wellness tables (`daily_check_ins`, `mood_entries`, `journal_entries`, `assessment_submissions`, `ai_memory_items`) and public/CMS-managed `wellness_resources`.
- [202612080003_ai_companion_rls.sql](../supabase/migrations/202612080003_ai_companion_rls.sql) — Owner-only isolated AI companion tables (`ai_chat_sessions`, `ai_chat_messages`, `ai_daily_quotas`).
- [202612080004_admin_portal_rls.sql](../supabase/migrations/202612080004_admin_portal_rls.sql) — Admin governance tables (`internship_applications`, `professional_applications`, `moderation_queue`, `platform_announcements`, `platform_settings`, and append-only `break_glass_events`), privilege-escalation triggers on `user_roles`, and strict permission-scoped RLS.
- [202612080005_internship_portal_rls.sql](../supabase/migrations/202612080005_internship_portal_rls.sql) — Private `internship-documents` bucket, student learning progress/assignments/fictional simulation attempts, moderated community tables, `internship_notifications`, and public-verifiable `internship_certificates` with RLS enabled everywhere.
- [202612080006_professional_and_appointments_rls.sql](../supabase/migrations/202612080006_professional_and_appointments_rls.sql) — Private `professional-documents` bucket, 6-state `professional_applications`, `professional_profiles`, `professional_availability_slots`, `appointments` with `btree_gist` `EXCLUDE USING gist` double-booking constraint, and notification tables with RLS enabled everywhere.

## Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ USER_ROLES : "has"
    ROLES ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "mapped"
    PROFILES ||--o{ CONSENTS : "records"
    PROFILES ||--o{ AUDIT_LOGS : "acts_in"

    PROFILES {
        uuid id PK
        text display_name
        text preferred_locale
        text age_group
        boolean is_18_plus_verified
        text primary_role_key
        text account_status
        timestamptz created_at
        timestamptz updated_at
    }
    ROLES {
        uuid id PK
        text key UK
        text name
        text description
    }
    PERMISSIONS {
        uuid id PK
        text key UK
        text description
    }
    CONSENTS {
        uuid id PK
        uuid user_id FK
        text consent_type
        text consent_version
        boolean granted
        timestamptz granted_at
        timestamptz revoked_at
    }
    FEATURE_FLAGS {
        text key PK
        boolean enabled
        text description
        uuid updated_by FK
        timestamptz updated_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        text action
        text resource_type
        text resource_id
        text reason
        jsonb metadata
        timestamptz created_at
    }
```
