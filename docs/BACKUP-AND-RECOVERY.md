# Backup & Recovery Guide (`docs/BACKUP-AND-RECOVERY.md`)

## 1. Schema & Infrastructure Recovery (Git-Backed)

All database tables, triggers, storage buckets, RLS policies, and seed roles/flags live deterministically in `supabase/migrations/`:

1. `202612070001_init_rbac_profiles_consents.sql`
2. `202612080001_contact_messages.sql`
3. `202612080002_wellness_portal_rls.sql`
4. `202612080003_ai_companion_rls.sql`
5. `202612080004_admin_portal_rls.sql`
6. `202612080005_internship_portal_rls.sql`
7. `202612080006_professional_and_appointments_rls.sql`

To recreate a clean environment from scratch:
- Provision a new Supabase project (`ap-south-1` recommended).
- Apply all migrations in chronological order (`supabase db push` or SQL Editor).
- Run `npm run bootstrap:admin -- --email <founder-email>` to assign the initial `super_admin` passwordlessly.

## 2. Logical Database Backups (Supabase Free Tier)

> [!IMPORTANT]
> Supabase Free does **not** include automated daily backups or Point-in-Time Recovery (PITR). Schedule regular encrypted logical exports until upgrading to Supabase Pro.

- **Export Database Schema + Data** (via `pg_dump` using your Postgres connection string from Supabase Settings -> Database):
  ```bash
  pg_dump --dbname="$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --file="aaroh-$(date +%F).dump"
  ```
- **Encrypt Backup Offline** before archiving (e.g., `gpg --symmetric --cipher-algo AES256 aaroh-YYYY-MM-DD.dump`). Never commit `.dump` files to Git.
- **Storage Buckets (`internship-documents`, `professional-documents`)**: Periodically mirror private bucket objects using the Supabase Storage API or `rclone`/admin script into encrypted offline storage.
- **Test Restoration Quarterly**: Restore a dump into a staging/local Postgres instance (`pg_restore`) and run `tests/unit/rls-policies.test.ts` + smoke checks to confirm integrity.

## 3. Incident Response & Secret Rotation

1. **Suspected Secret Leak**: Immediately rotate `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, and `RESEND_API_KEY` in vendor dashboards and deployment env vars (`Vercel` / `Supabase`).
2. **Compromised Admin or Professional Account**:
   - Suspend the account immediately in `/admin/users` (or SQL `UPDATE public.profiles SET account_status = 'suspended' WHERE id = ...`).
   - For professionals, also set status to `suspended` in `/admin/reviews` (which immediately sets `is_publicly_listed = false` and revokes booking access).
   - Review `audit_logs` and `break_glass_events` in `/admin/audit`.
3. **Database Auto-Pause Recovery (Supabase Free)**: If a staging/dev Supabase Free project pauses after 7 days of inactivity, restore it from the Supabase Dashboard ("Restore project") — takes ~1–2 minutes; no schema/data is lost.
