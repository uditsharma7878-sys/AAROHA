# Deployment Guide (`docs/DEPLOYMENT.md`)

AAROH uses a **zero-budget, organization-safe stack** with **Cloudflare Workers (`@opennextjs/cloudflare`)** for web hosting and **Supabase Free (`ap-south-1` Mumbai)** for Postgres, Auth, Storage, and Row Level Security.

---

## 1. Hosting Architecture & Free-Tier Summary

- **Preview Worker (`aaroh-preview`)**: `https://aaroh-preview.aaroh.workers.dev` (`wrangler.jsonc` -> `env.preview`).
- **Production Worker (`aaroh`, deployed only on explicit `"go live"`)**: `https://aaroh.aaroh.workers.dev` (or custom domain).
- **Why Cloudflare Workers instead of Vercel Hobby**: Vercel Hobby prohibits commercial or paid-staff organization use (`\$20/seat/mo` Pro otherwise). Cloudflare Workers Free permits organization-run and commercial apps at `\$0/mo` with unlimited static egress and a 64 MB uncompressed bundle limit; if dynamic Next.js SSR exceeds Cloudflare Free's `10 ms` CPU limit under traffic, upgrading to **Workers Paid (`\$5/mo`)** raises the CPU budget to 30 seconds/request.

---

## 2. Database & Auth Setup (Supabase Project `ccbjgwbdxlwdsmibjnzx`)

1. Link project and push all 8 chronological SQL migrations (`supabase/migrations/*.sql`):
   ```powershell
   npx.cmd supabase link --project-ref ccbjgwbdxlwdsmibjnzx --yes
   npx.cmd supabase db push --remote --yes
   ```
2. Verify live non-sensitive seeds (`roles`, `permissions`, `role_permissions`, `feature_flags`, `wellness_resources`), zero fake user/clinician data, and RLS across all 37 public tables:
   ```powershell
   npm.cmd run verify:rls
   ```
3. Bootstrap the first `super_admin` passwordlessly (after signing up & verifying email, or with `--invite`):
   ```powershell
   npm.cmd run bootstrap:admin -- --email <your-email>
   ```

---

## 3. Environment Variable Names (Set Without Printing Values)

Secrets live only in local `.env.local` (gitignored) and encrypted Cloudflare Worker secrets (`node scripts/sync-cloudflare-secrets.mjs --env preview --app-url https://aaroh-preview.aaroh.workers.dev`):

- **App**: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`
- **Supabase & Admin**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_BOOTSTRAP_EMAIL`
- **AI Companion**: `AI_PROVIDER`, `AI_FAILOVER_PROVIDERS`, `AI_USER_DAILY_QUOTA`, `AI_GLOBAL_DAILY_QUOTA`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `OLLAMA_BASE_URL`
- **Email**: `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`
- **Launch Feature Flags (`false` by default)**: `FEATURE_FLAG_APPOINTMENTS`, `FEATURE_FLAG_MENTORSHIP`, `FEATURE_FLAG_CERTIFICATES`, `FEATURE_FLAG_PAYMENTS`

---

## 4. Google OAuth & Supabase Auth URLs

### Paste into **Google Cloud Console** (`APIs & Services -> Credentials -> OAuth 2.0 Client ID -> Web application`)
- **Authorized JavaScript origins**:
  - `http://localhost:3000`
  - `https://aaroh-preview.aaroh.workers.dev`
  - `https://aaroh.aaroh.workers.dev`
- **Authorized redirect URIs**:
  - `https://ccbjgwbdxlwdsmibjnzx.supabase.co/auth/v1/callback`

### Paste into **Supabase Dashboard** (`Authentication -> Sign In / Providers -> Google` & `URL Configuration`)
- **Google Provider**: Paste Google `Client ID` and `Client Secret` and enable the provider.
- **Site URL** *(production)*: `https://aaroh.aaroh.workers.dev` *(with preview `https://aaroh-preview.aaroh.workers.dev/**` and `http://localhost:3000/**` also allowed in Redirect URLs)*
- **Redirect URLs**:
  - `http://localhost:3000/api/auth/callback`
  - `http://localhost:3000/**`
  - `https://aaroh-preview.aaroh.workers.dev/**`
  - `https://aaroh.aaroh.workers.dev/**`

---

## 5. Free Error Tracking, Uptime & Backups

- **Error Tracking (`\$0`)**:
  - Cloudflare Workers `observability: { enabled: true }` in `wrangler.jsonc` collects server/Worker logs and uncaught exceptions in Cloudflare Dashboard.
  - Client/boundary errors route through `src/app/global-error.tsx` -> `POST /api/error-report` -> `src/lib/error-tracking.ts`, which redacts emails, JWTs, and query strings before structured JSON logging (`event: "aaroh.error"`).
- **Uptime & Auto-Pause Guard (`\$0`)**:
  - `GET /api/health?deep=1` validates Worker liveness and runs a lightweight `feature_flags` `SELECT` against Supabase (`200 ok` or `503 degraded`).
  - `.github/workflows/uptime.yml` runs every 30 minutes when GitHub repository variable `AAROH_UPTIME_URL` is set (within GitHub's 2,000 free private CI minutes/mo). Optionally add a free **UptimeRobot** HTTP keyword check on `<url>/api/health?deep=1` every 5 minutes.
- **Backups**: See [BACKUP-AND-RECOVERY.md](BACKUP-AND-RECOVERY.md) for encrypted offline `pg_dump` schedules (Supabase Free has no automated daily PITR backups).

---

## 6. Deploying Preview vs Production

- **Preview deploy**:
  ```powershell
  npm.cmd run cf:build
  wrangler.cmd deploy --env preview
  node scripts/sync-cloudflare-secrets.mjs --env preview --app-url https://aaroh-preview.aaroh.workers.dev
  ```
- **Production deploy (deployed at `"go live"`)**:
  1. Update `NEXT_PUBLIC_APP_URL` and `supabase/config.toml` `site_url` to `https://aaroh.aaroh.workers.dev` and push `supabase config push --yes`.
  2. Rebuild & deploy (`npm.cmd run cf:deploy`), sync production secrets (`node scripts/sync-cloudflare-secrets.mjs --app-url https://aaroh.aaroh.workers.dev`), and verify `/api/health?deep=1` + smoke E2E.

---

## 7. Live Production Deployment Record

- **Production URL**: `https://aaroh.aaroh.workers.dev` (Worker `aaroh`, Version ID `093ef2db-5c1b-4bee-83fc-ac4fbfbd24d3`, Startup Time `37 ms`, Upload `10915.38 KiB / gzip 1981.71 KiB`)
- **Preview URL**: `https://aaroh-preview.aaroh.workers.dev` (`env.preview`)
- **Supabase Project**: `ccbjgwbdxlwdsmibjnzx` (`ap-south-1` Mumbai, 8 migrations applied, 37 RLS tables verified, founder `super_admin` bootstrapped passwordlessly)
- **Production Smoke Evidence**:
  - `GET /api/health?deep=1`: `HTTP 200`, `supabaseConfigured: true`, `dbStatus: "ok"`, all 4 flags (`appointments`, `mentorship`, `certificates`, `payments`) `false`.
  - Public routes (`/`, `/hi`, `/mr`, `/crisis`, `/trust`, `/auth/login`, `/legal/privacy`, `/legal/terms`): `HTTP 200`; protected portals (`/app`, `/internship`, `/professional`, `/admin`) redirect `HTTP 307` unauthenticated.
  - `/crisis` renders all 16 verified Indian Government helplines (`14416`, `112`, `181`, `1091`, `7827-170-170`, `1098`, `14567`, etc.) with zero `VERIFY_BEFORE_LAUNCH` markers.
  - Private GitHub repository: `uditsharma7878-sys/AAROHA` (`dev` and `main`).
