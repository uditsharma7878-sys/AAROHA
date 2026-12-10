# Costs, Free-Tier Capacity & Paid Triggers (`docs/COSTS.md`)

> [!WARNING]
> Vendor free-tier limits change over time. Confirm current limits on official vendor pricing pages before production launch.

## 1. Current Cost Summary

- **Phase 1–10 Build, Preview & Production Cost**: **\$0 / month** using zero-budget open-source tools and vendor free tiers (`aaroh` Worker bundle `10915.38 KiB` / `1981.71 KiB` gzip, `37 ms` startup; Groq `openai/gpt-oss-20b` free inference; Supabase Free `ap-south-1`), with hard runtime quotas and paid-risk features (`payments = false`, SMS OTP unimplemented) disabled.

## 2. Realistic Free-Tier Capacity & Quotas

| Layer | Primary Stack | Realistic Free-Tier Capacity | Built-In AAROH Guardrails | When It Turns Paid (Trigger) |
| --- | --- | --- | --- | --- |
| **Web Hosting (Chosen)** | Cloudflare Workers Free (`@opennextjs/cloudflare`) | **Explicitly permits commercial/organization use at \$0/mo.** Unlimited static bandwidth/egress; **100,000 Worker SSR/API req/day**, **10 ms CPU/invocation**, 64 MB uncompressed bundle, 500 Pages/CI builds/mo. | Static prerendering (`159` static pages), `routePreloadingBehavior: "none"`, no R2 billing dependency, lazy-loaded WebGL (`dpr [1, 1.5]`), static JSON bundling (no `fs` reads). | SSR middleware/heavy requests breaching **10 ms** Free CPU limit (`Error 1102`) or >100k req/day -> **Cloudflare Workers Paid (\$5/mo base**, 30s default / 5m max CPU). *(Alternative: Vercel Hobby \$0 is non-commercial/volunteer-only; paid staff/payments require Vercel Pro **\$20/mo/seat**).* |
| **Database & Auth** | Supabase Free (`ap-south-1` Mumbai) | **500 MB** Postgres DB, **50,000 MAU**, 2 active projects, **5 GB** egress/mo. **Auto-pauses after 7 days of inactivity.** | Minimal schemas, no media blobs in Postgres, sanitized compact audit metadata, `btree_gist` indexes only where needed. | DB > 500 MB, egress > 5 GB/mo, automated daily backups/PITR needed, or no auto-pause SLA -> Supabase Pro (**\$25/mo**). |
| **File Storage** | Supabase Storage Free | **1 GB** storage, **5 GB** egress/mo (shared project egress). | Uploads restricted to `<= 5 MB` PDF/PNG/JPEG, private buckets (`internship-documents`, `professional-documents`), short-lived signed URLs. | >1 GB verification documents or >5 GB/mo downloads -> Supabase Pro (**\$25/mo**) or Cloudflare R2 (10 GB free). |
| **Transactional Email** | Resend Free (or Brevo Free) | **Resend**: ~100 emails/day, 3,000/month, 1 custom domain. *(Supabase built-in SMTP is ~2–4 emails/hr, dev-only).* | Email verification, password reset, and deletion notices only (no marketing blasts); rate limits on `/api/auth/register` & `/api/auth/reset-password`. | >100 emails/day or >3,000/month -> Resend Pro (**\$20/mo**). |
| **AI Companion** | Groq Free (`openai/gpt-oss-20b`) / Gemini / OpenRouter / Ollama | **Ollama**: \$0 unlimited (local). **Groq Free (`openai/gpt-oss-20b`)**: verified `200 OK` (~100 ms inference), subject to free-tier RPM/TPD limits. | `AI_USER_DAILY_QUOTA=25`, `AI_GLOBAL_DAILY_QUOTA=500`, 30 req/min burst rate limit, crisis pre-filter short-circuits without LLM call, graceful outage fallback. | Higher daily active volume or guaranteed zero-data-retention / non-training enterprise SLA -> Paid Groq / Gemini / OpenRouter API usage. |
| **CI/CD & Domain** | GitHub Actions (public repo) + Custom Domain | 2,000 free private CI minutes/mo (unlimited on public repos). | Fast targeted unit + Playwright smoke specs. | Custom `.in` / `.org` domain registration (**~₹800–₹1,200/year**). |
