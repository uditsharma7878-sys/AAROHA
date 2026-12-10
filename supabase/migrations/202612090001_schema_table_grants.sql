-- ============================================================================
-- Migration: 202612090001_schema_table_grants
-- Purpose: Ensure least-privilege Postgres GRANT privileges on all public schema
--          tables, sequences, and functions for service_role, authenticated,
--          and anon alongside existing RLS policies on every table.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 1. Service role (server-side trusted scripts, webhooks, break-glass, admin client)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 2. Authenticated role (all rows remain strictly bounded by Postgres RLS & triggers)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Read-only RBAC metadata
GRANT SELECT ON public.roles, public.permissions, public.role_permissions TO authenticated;

-- Append-only governance ledgers (no UPDATE/DELETE privileges at SQL level)
GRANT SELECT, INSERT ON public.audit_logs, public.break_glass_events TO authenticated;

-- User, wellness, AI companion, internship, professional, and governance tables
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.user_roles,
  public.consents,
  public.feature_flags,
  public.contact_messages,
  public.daily_check_ins,
  public.mood_entries,
  public.journal_entries,
  public.wellness_resources,
  public.assessment_submissions,
  public.ai_chat_sessions,
  public.ai_chat_messages,
  public.ai_memory_items,
  public.ai_daily_quotas,
  public.moderation_queue,
  public.platform_announcements,
  public.platform_settings,
  public.internship_applications,
  public.internship_module_progress,
  public.internship_assignment_submissions,
  public.internship_simulation_attempts,
  public.internship_community_posts,
  public.internship_community_comments,
  public.internship_community_reactions,
  public.internship_certificates,
  public.internship_notifications,
  public.professional_applications,
  public.professional_profiles,
  public.professional_availability_slots,
  public.professional_notifications,
  public.appointments,
  public.appointment_notifications
TO authenticated;

-- 3. Anon role (strictly public read-only references + contact submission; zero PII tables)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON
  public.feature_flags,
  public.wellness_resources,
  public.professional_profiles,
  public.professional_availability_slots
TO anon;
GRANT INSERT ON public.contact_messages TO anon;
