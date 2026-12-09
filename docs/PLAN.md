# Phase 10 Plan: Cloud Deployment, Supabase Linking, Preview QA & Operations

## Scope

Link the production Supabase project (`ccbjgwbdxlwdsmibjnzx`), apply and verify all database migrations (`202612070001` through `202612090001`), confirm zero fake data and live Postgres RLS across all 37 tables, configure `@opennextjs/cloudflare` + Wrangler (`aaroh-preview` preview environment first; production `aaroh` held until explicit `"go live"`), configure free error tracking + uptime monitoring, verify the live preview URL in headless Chromium, and push safely to the private GitHub repository.

## Deliverables

1. **Supabase Schema, Least-Privilege Grants & Live RLS Verification**:
   - Link `ccbjgwbdxlwdsmibjnzx`, push all 8 migrations including `202612090001_schema_table_grants.sql`.
   - Verify non-sensitive seeds (`roles`, `permissions`, `role_permissions`, `feature_flags`, `wellness_resources`), all feature flags `false`, zero fake users/clinicians, and `anon` RLS rejection via `scripts/verify-remote-rls.mjs`.
2. **Cloudflare Workers + `@opennextjs/cloudflare` Adapter**:
   - `open-next.config.ts`, `wrangler.jsonc` (`env.preview` -> `aaroh-preview`), static JSON bundling in `crisis/page.tsx` and `safety.ts`, dynamic origin auth callbacks (`src/lib/request-origin.ts`), `token_hash` + PKCE `/api/auth/callback` support.
   - Secure secret sync (`scripts/sync-cloudflare-secrets.mjs`) without printing secret values.
3. **Free Error Tracking & Uptime Monitoring**:
   - Privacy-scrubbed structured error logging (`src/lib/error-tracking.ts`), `/api/error-report`, calm `src/app/global-error.tsx`, `/api/health?deep=1`, Cloudflare Workers Observability enabled, and `.github/workflows/uptime.yml`.
4. **Preview Verification & Launch Documentation**:
   - Live browser & Playwright verification against `https://aaroh-preview.aaroh.workers.dev`.
   - Updated `docs/DEPLOYMENT.md`, `docs/COSTS.md`, `docs/BACKUP-AND-RECOVERY.md`, and owner-only Launch Checklist.
