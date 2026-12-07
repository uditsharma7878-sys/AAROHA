# AAROH — Phase 1 Technical & Product Blueprint

> **Tagline:** _"Every mind deserves room to grow."_  
> **Stage:** Phase 1 — Discovery, Architecture & Scaffold  
> **Scope:** Zero-budget, India-first mental wellness and psychology platform (18+ at launch, EN/HI/MR).

---

## 1. Requirements Summary

AAROH unifies five distinct role-scoped experiences inside a single Next.js modular monolith backed by Supabase:

1. **Public Website (`/`)**: Calm, editorial, accessible marketing and educational landing experience in English, Hindi, and Marathi, with honest feature status and always-free crisis support visibility.
2. **Wellness Portal (`/app`)**: Personal dashboard, AI companion (with opt-in isolated memory and pre/post crisis safety), mood tracking, private journal, non-diagnostic self-assessments, guided exercises, curated resources, appointments (disabled by flag until verified supply exists), and privacy/memory controls.
3. **Psychology Student & Internship Portal (`/internship`)**: Registration, internship application and review status, learning modules, assignments, quizzes, fictional case simulations (never real user data), mentorship (disabled by flag), moderated community, portfolio, and earned certificates (disabled by flag).
4. **Professional Portal (`/professional`)**: Psychologist onboarding application, credential verification workflow, profile, availability, appointments (disabled by flag), and notifications.
5. **Admin Portal (`/admin`)**: Real-query operational metrics, user/role management, internship & professional application review, content CMS, community moderation, notifications, feature flags, audit logs, and platform settings — with **strict privacy isolation** from user journals, chats, moods, and assessments.

### Non-Negotiable Constraints

- **Budget = \$0**: Free tiers and open-source tools only; all external services behind swappable provider interfaces.
- **18+ Only at Launch**: Under-18 sign-ups are blocked kindly and clearly. The schema preserves `age_group` (`adult_18_plus` active; `teen_future`, `child_future` blocked) for future legal review.
- **Auth at Launch**: Google OAuth + Email/Password with email verification. No SMS OTP (`PhoneOtpProvider` exists only as an unimplemented interface).
- **No Payments at Launch**: Data model + `PaymentProvider` interface only, gated off behind `payments = false`. Crisis resources are always free.
- **Honesty**: Zero fake psychologists, mentors, testimonials, metrics, or certificates. Empty states reflect real database state.

---

## 2. System Architecture

```mermaid
flowchart TB
    User["User Browser (EN / HI / MR)"] --> Edge["Next.js App Router (Modular Monolith)"]
    Edge --> Middleware["Locale & Security Headers Middleware (next-intl + CSP)"]
    Middleware --> Public["Public Site (/)"]
    Middleware --> Portals["Protected Portals (/app, /internship, /professional, /admin)"]

    Portals --> AuthGuard["Server Session + Permission RBAC + 18+ Gate"]
    Portals --> FeatureFlags["Feature Flag Service (DB + Env Defaults)"]
    Portals --> Audit["Sanitized Audit Logger"]

    Edge --> API["Route Handlers & Server Actions (Zod Validated)"]
    API --> AISafety["AI Safety Layer (Pre & Post Filter + Crisis Config)"]
    AISafety --> AIProvider["AIProvider Interface"]
    AIProvider --> Gemini["Gemini Free Tier"]
    AIProvider --> Groq["Groq Free Tier"]
    AIProvider --> OpenRouter["OpenRouter Free Models"]
    AIProvider --> Ollama["Local Ollama (Dev)"]

    API --> Supa["Supabase Platform"]
    Supa --> SupaAuth["Supabase Auth (Email + Google OAuth)"]
    Supa --> Postgres["Postgres + Strict Row Level Security (RLS)"]
    Supa --> Storage["Supabase Private Storage Buckets (Signed URLs)"]

    API --> StubInterfaces["Unimplemented Provider Interfaces (PhoneOtp, Payment)"]
```

---

## 3. Route Map

All user-facing routes support `next-intl` locales (`en` default at `/`, `hi` at `/hi/...`, `mr` at `/mr/...`).

| Area         | Route                                                                                                                   | Access / Required Role or Permission                                       | Phase 1 Status                       |
| :----------- | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :----------------------------------- |
| Public       | `/`                                                                                                                     | Public (`guest`+)                                                          | Placeholder homepage live            |
| Public       | `/crisis`                                                                                                               | Public (always accessible, always free)                                    | Planned Phase 2 (config exists)      |
| Public       | `/legal/*` (`privacy`, `terms`)                                                                                         | Public                                                                     | Planned Phase 2 (after legal review) |
| Auth         | `/auth/sign-in`, `/auth/sign-up`, `/auth/callback`                                                                      | `guest` (18+ age gate on sign-up)                                          | Planned Phase 2                      |
| Wellness     | `/app`                                                                                                                  | `adult_user` (`wellness.access`)                                           | Portal stub live                     |
| Wellness     | `/app/companion`                                                                                                        | `adult_user` (`ai.companion.use`)                                          | Planned Phase 3                      |
| Wellness     | `/app/mood`, `/app/journal`                                                                                             | `adult_user` (`mood.write`, `journal.write`)                               | Planned Phase 3                      |
| Wellness     | `/app/assessments`, `/app/exercises`, `/app/resources`                                                                  | `adult_user` (`wellness.access`)                                           | Planned Phase 3                      |
| Wellness     | `/app/appointments`                                                                                                     | Feature flag `appointments` (OFF)                                          | Flag-gated honest notice             |
| Wellness     | `/app/privacy`                                                                                                          | `adult_user` (`privacy.manage`)                                            | Planned Phase 3                      |
| Internship   | `/internship`                                                                                                           | `psychology_student` / `internship_applicant` (`internship.access`)        | Portal stub live                     |
| Internship   | `/internship/apply`, `/internship/modules`, `/internship/simulations`, `/internship/community`, `/internship/portfolio` | Role + permission scoped                                                   | Planned Phase 4                      |
| Internship   | `/internship/mentorship`, `/internship/certificates`                                                                    | Feature flags `mentorship`, `certificates` (OFF)                           | Flag-gated honest notice             |
| Professional | `/professional`                                                                                                         | `verified_psychologist` / applicant (`professional.access`)                | Portal stub live                     |
| Professional | `/professional/apply`, `/professional/availability`, `/professional/appointments`                                       | Role + `appointments` flag                                                 | Planned Phase 5                      |
| Admin        | `/admin`                                                                                                                | `admin` / `super_admin` (`admin.access`)                                   | Portal stub live                     |
| Admin        | `/admin/users`, `/admin/reviews`, `/admin/cms`, `/admin/moderation`, `/admin/flags`, `/admin/audit`, `/admin/settings`  | Granular `admin.*` permissions (no access to user sensitive wellness data) | Planned Phase 5                      |

---

## 4. Roles and Permissions Matrix

Authorization is evaluated **both** in server-side domain logic (`src/modules/rbac`) and in Postgres Row Level Security (`public.auth_has_permission(...)`).

| Permission Key             | `guest` | `adult_user` | `internship_applicant` | `psychology_student` | `verified_psychologist` |          `admin`          |       `super_admin`       |
| :------------------------- | :-----: | :----------: | :--------------------: | :------------------: | :---------------------: | :-----------------------: | :-----------------------: |
| `public.read`              |   Yes   |     Yes      |          Yes           |         Yes          |           Yes           |            Yes            |            Yes            |
| `wellness.access`          |    -    |     Yes      |          Yes           |         Yes          |           Yes           |             -             |             -             |
| `journal.own.rw`           |    -    |     Yes      |          Yes           |         Yes          |           Yes           | **No** (break-glass only) | **No** (break-glass only) |
| `mood.own.rw`              |    -    |     Yes      |          Yes           |         Yes          |           Yes           |          **No**           |          **No**           |
| `assessment.own.rw`        |    -    |     Yes      |          Yes           |         Yes          |           Yes           |          **No**           |          **No**           |
| `ai.companion.use`         |    -    |     Yes      |          Yes           |         Yes          |           Yes           |             -             |             -             |
| `ai.memory.own.rw`         |    -    |     Yes      |          Yes           |         Yes          |           Yes           |          **No**           |          **No**           |
| `internship.apply`         |    -    |     Yes      |          Yes           |         Yes          |            -            |             -             |             -             |
| `internship.access`        |    -    |      -       |          Yes           |         Yes          |            -            |             -             |             -             |
| `internship.learn`         |    -    |      -       |           -            |         Yes          |            -            |             -             |             -             |
| `professional.apply`       |    -    |     Yes      |           -            |          -           |           Yes           |             -             |             -             |
| `professional.access`      |    -    |      -       |           -            |          -           |           Yes           |             -             |             -             |
| `admin.access`             |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.users.manage`       |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.reviews.decide`     |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.cms.manage`         |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.moderation.manage`  |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.flags.manage`       |    -    |      -       |           -            |          -           |            -            |             -             |            Yes            |
| `admin.audit.read`         |    -    |      -       |           -            |          -           |            -            |            Yes            |            Yes            |
| `admin.break_glass.invoke` |    -    |      -       |           -            |          -           |            -            |             -             | Yes (logged & justified)  |

> **Critical Privacy Rule:** Even `admin` and `super_admin` have **no default RLS policy** allowing `SELECT` on `journals`, `mood_entries`, `ai_messages`, `ai_memories`, or `assessment_responses`. Exceptional safety/legal access requires a separate logged, justified break-glass procedure.

---

## 5. Age Policy (18+ at Launch)

- **Launch Rule**: Only adults (`18+`) may register or use authenticated portals.
- **Enforcement**:
  1. Sign-up UI asks for birth year / age confirmation with Zod validation. Anyone indicating under 18 receives a kind, supportive block message explaining AAROH is currently for adults 18+ while linking always-free crisis support resources.
  2. Server action / auth hook validates `age_group === "adult_18_plus"` and `is_18_plus_verified === true`.
  3. Database schema includes `age_group` enum/check (`adult_18_plus`, `teen_future`, `child_future`), with a database `CHECK` constraint (and RLS insert check) restricting active accounts at launch to `adult_18_plus`.
- **Future Extensibility**: Adding teen or child tiers later requires legal review (DPDP verifiable parental consent), dedicated safety guardrails, and a deliberate migration relaxing the launch constraint.

---

## 6. Entity-Relationship Diagram (Core + Planned Modules)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ USER_ROLES : "has"
    ROLES ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "mapped"
    PROFILES ||--o{ CONSENTS : "records"
    PROFILES ||--o{ AUDIT_LOGS : "acts_in"
    PROFILES ||--o{ MOOD_ENTRIES : "logs_private"
    PROFILES ||--o{ JOURNAL_ENTRIES : "writes_private"
    PROFILES ||--o{ AI_SESSIONS : "starts_private"
    AI_SESSIONS ||--o{ AI_MESSAGES : "contains_private"
    PROFILES ||--o{ AI_MEMORIES : "opts_in_private"
    PROFILES ||--o{ ASSESSMENT_RESPONSES : "submits_private"
    PROFILES ||--o{ INTERNSHIP_APPLICATIONS : "applies"
    PROFILES ||--o{ PROFESSIONAL_APPLICATIONS : "applies"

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
    ROLE_PERMISSIONS {
        uuid role_id FK
        uuid permission_id FK
    }
    USER_ROLES {
        uuid user_id FK
        uuid role_id FK
        uuid assigned_by FK
        timestamptz assigned_at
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

> Note: Phase 1 creates `roles`, `permissions`, `role_permissions`, `profiles`, `user_roles`, `consents`, `feature_flags`, and `audit_logs`. Private wellness tables (`mood_entries`, `journal_entries`, `ai_sessions`, `ai_messages`, `ai_memories`, `assessment_responses`) and portal workflow tables are added in Phases 3–5.

---

## 7. API Structure

- **Pattern**: Next.js Server Actions for form mutations + Route Handlers (`/api/...`) for JSON endpoints, webhooks/auth callbacks, and streaming AI companion responses.
- **API Namespaces**:
  - `/api/health` — Public liveness/flag readiness (no secrets, no DB PII).
  - `/api/auth/callback` — Supabase OAuth / email verification callback + 18+ / profile bootstrap.
  - `/api/ai/chat` — Rate-limited, Zod-validated AI companion endpoint running pre/post safety filters.
  - `/api/ai/memory` — Opt-in memory view & delete endpoints.
  - `/api/wellness/*` — Mood, journal, assessment, exercise endpoints (Phase 3).
  - `/api/internship/*` — Application, module progress, simulation endpoints (Phase 4).
  - `/api/professional/*` — Application, credential upload signed-URL issuance (Phase 5).
  - `/api/admin/*` — Permission-guarded operational endpoints (Phase 5).
- **Cross-Cutting Controls**: Zod schema parsing on all inputs, CSRF origin verification on mutating routes, per-user & IP rate limits, structured error envelopes without stack/PII leakage.

---

## 8. AI Integration & Safety Architecture

- **Provider Interface (`src/modules/ai`)**: Unified `AIProvider` contract supporting:
  1. `gemini` (Google AI Studio Gemini free tier)
  2. `groq` (Groq free tier)
  3. `openrouter` (OpenRouter `:free` models)
  4. `ollama` (Local Ollama for zero-cost offline development)
- **Provider Data-Training Awareness**:
  - Free-tier hosted APIs may log or use prompts for product improvement depending on provider/region/tier terms (for example, Google AI Studio free tier vs paid tier, or specific OpenRouter free endpoints). Therefore, **Phase 3 will document each provider's current training/retention policy in `docs/AI-SAFETY-POLICY.md`**, recommend Ollama or non-training tiers for sensitive testing, and warn users clearly before opting into AI chat.
- **Safety Pipeline (Pre-Model & Post-Model)**:
  1. **Input Guard**: Detect crisis intent (suicidal ideation, self-harm, abuse, immediate danger, severe distress) across **English, Hindi, Marathi, and Hinglish**, plus prompt-injection stripping.
  2. **Deterministic Crisis Override**: On trigger, bypass or override the LLM with a fixed, compassionate, human-written response + `config/crisis-resources.json` (`VERIFY_BEFORE_LAUNCH` placeholders until verified). Never imply AAROH contacted emergency services.
  3. **System Prompt Guardrails**: Always identifies as an AI; never diagnoses, prescribes, claims licensure, or encourages emotional dependency.
  4. **Output Guard**: Scans model output for unsafe medical/diagnostic claims or missed crisis signals; replaces with safe fallback if triggered.
  5. **Quotas**: Per-user and global daily caps; graceful _"The companion is resting, please try again later"_ state when exhausted.
  6. **Memory**: Strictly opt-in (`ai_memory_opt_in` consent), stored separately from chat history, user-viewable and user-deletable, excluding clinical/crisis/self-harm details by default.

---

## 9. Privacy & Security Plan

- **Defense in Depth**: Next.js server-side `assertPermission()` checks **plus** Supabase Postgres RLS policies on every table.
- **Sensitive Data Isolation**: Journals, moods, AI chats, AI memories, and assessment responses are readable/writable **only** by `auth.uid() = user_id`. Admins, students, and interns are blocked by RLS.
- **Break-Glass Access**: Documented in `docs/SECURITY.md`; requires `super_admin`, explicit written justification, audit log entry, and manual DB/service-role execution only under legally reviewed conditions.
- **Security Headers & Input Safety**: Strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, Zod validation, sanitized audit logs (forbidding raw journal/chat/PII fields).
- **Uploads**: Private Supabase Storage buckets only, MIME/extension + file size checks, short-lived signed URLs.
- **Secret Hygiene**: `.env.local` ignored by git, `.env.example` placeholders only, `gitleaks` (or pattern scanner) gate before every remote push.

---

## 10. Deployment Architecture

- **Primary Web Hosting**: Vercel Hobby (or Cloudflare Pages/Workers adapter if needed) running Next.js App Router with preview deployments per PR.
- **Database, Auth & Storage**: Supabase Free project (`ap-south-1` Mumbai recommended for India latency and DPDP proximity).
- **CI/CD**: GitHub Actions running `lint`, `typecheck`, `vitest`, `playwright` smoke tests, and `gitleaks` secret scanning on PRs targeting `dev` and `main`.
- **Branch Strategy**: `main` (production, deployed only on explicit owner command `"go live"`), `dev` (integration/preview), `feature/phase-*` PR branches.

---

## 11. Free-Tier Infrastructure Comparison & Paid-Risk Flags

> [!WARNING]
> Free-tier quotas change over time. Verify exact current vendor limits on official pricing pages before public launch. Items below reflect conservative planning assumptions and paid-risk triggers.

| Layer                    | Candidate A (Selected / Primary)                            | Candidate B (Alternative)                | Realistic Free Limits & Paid-Risk Flags                                                                                                                                                                                                                                                                |
| :----------------------- | :---------------------------------------------------------- | :--------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hosting**              | Vercel Hobby                                                | Cloudflare Pages / Workers (OpenNext)    | **Vercel Hobby**: Free for personal/non-commercial use; **Paid-Risk**: Commercial/team usage requires Pro (\$20/mo/seat), 100 GB bandwidth / serverless execution limits. **Cloudflare**: Generous bandwidth; Next.js App Router/Node compatibility requires `@opennextjs/cloudflare` adapter testing. |
| **Database & Auth**      | Supabase Free                                               | Neon Free + Auth.js                      | **Supabase Free**: 500 MB DB, 50k MAU, 2 active projects, **pauses after 7 days of inactivity** (paid risk: Pro \$25/mo if exceeding 500 MB, 5 GB egress, or needing no-pause SLA).                                                                                                                    |
| **Email (Verification)** | Supabase Built-in Auth SMTP (dev) -> Resend / Brevo Free    | Gmail / SMTP Relay (dev only)            | **Supabase built-in SMTP**: Severely rate-limited (~2–4 emails/hr, not for production). **Resend Free**: ~100/day, 3,000/month, 1 domain. **Brevo Free**: ~300/day. **Paid-Risk**: Custom domain verification & spikes past daily cap.                                                                 |
| **AI Inference**         | Gemini Free Tier + Groq + OpenRouter `:free` + Local Ollama | Hugging Face Inference / Local self-host | **Free tiers**: Tight RPM/RPD caps and potential prompt logging/training depending on vendor free-tier terms. **Paid-Risk**: Exceeding RPM/RPD degrades to graceful "resting" state unless upgraded; zero-retention privacy often requires paid tiers.                                                 |
| **Storage**              | Supabase Storage Free                                       | Cloudflare R2 Free (10 GB)               | **Supabase Storage**: 1 GB storage, 5 GB egress on free tier. **Paid-Risk**: PDF/certificate uploads or uncompressed media can hit 1 GB fast; enforce strict size caps.                                                                                                                                |
| **Monitoring**           | Built-in logs + Sentry Developer Free + UptimeRobot Free    | Better Stack Free / PostHog Free         | **Sentry Free**: Limited error events/month (e.g., ~5k errors); **Paid-Risk**: High traffic or noisy client errors burn monthly quota quickly—sample aggressively and scrub PII.                                                                                                                       |

---

## 12. Estimated Costs

- **Launch & MVP (Phase 1–5)**: **\$0 / month** across hosting, database, auth, storage, CI, and AI free tiers (enforced via hard rate limits, quotas, and disabled paid features).
- **First Likely Paid Upgrades (Post-Launch Growth)**:
  1. Custom domain registration (~₹800–₹1,200/yr if not already owned).
  2. Supabase Pro (\$25/mo) if DB > 500 MB, storage > 1 GB, egress > 5 GB, or auto-pause avoidance is required.
  3. Hosting upgrade (Vercel Pro \$20/mo if commercial entity/team seats apply, or migration to Cloudflare).
  4. Zero-data-retention AI API tier once clinical/sensitive volume justifies guaranteed non-training SLAs.

---

## 13. Phased Roadmap

1. **Phase 1 (Current)**: Discovery, architecture (`docs/BLUEPRINT.md`), modular Next.js + `next-intl` + Tailwind + shadcn/ui + Vitest + Playwright scaffold, RBAC/flags/audit/env modules, initial Supabase migration with RLS, placeholder homepage.
2. **Phase 2**: Design reference analysis (`docs/DESIGN-ANALYSIS.md`), public website `/` with Lenis + GSAP + Motion + Three.js WebGL hero + sliders + full EN/HI/MR translations + Auth (Google + Email verification + 18+ gate).
3. **Phase 3**: Wellness Portal (`/app`) — AI companion (provider adapters + EN/HI/MR/Hinglish safety pipeline + opt-in memory), mood tracking, private journals, non-diagnostic assessments, guided exercises, resources.
4. **Phase 4**: Student & Internship Portal (`/internship`) — applications, learning modules, quizzes, fictional case simulations, moderated community, portfolio.
5. **Phase 5**: Professional Portal (`/professional`) + Admin Portal (`/admin`) — verification workflows, real metrics, CMS, moderation, feature flags, audit viewer, break-glass documentation.
6. **Phase 6**: Full QA, security & accessibility audit, Lighthouse verification, preview deployment verification, legal sign-off (`docs/LEGAL-TODO.md`), production go-live.

---

## 14. Testing Strategy

- **Unit & Domain Integration (`Vitest`)**: RBAC permission resolution, feature flag defaults, Zod env/input validation, audit log PII sanitization, AI safety pre/post crisis classifiers (Phase 3).
- **Database & RLS Verification**: SQL constraint tests and Supabase RLS checks ensuring cross-user isolation and admin exclusion from sensitive tables.
- **End-to-End & Accessibility (`Playwright`)**: Route rendering across `en`/`hi`/`mr`, keyboard navigation, `prefers-reduced-motion` behavior, age-gate under-18 block, auth & portal access control.
- **Visual & Responsive QA**: Antigravity browser inspection across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`) with zero console errors.
- **Performance & Security Gates**: Lighthouse mobile Performance >= 85 and Accessibility >= 95 on `/`; `gitleaks` secret scan before every push.

---

## 15. Critical Assumptions & External Dependencies

### Critical Assumptions

- Launching as a non-clinical wellness, educational, and informational platform until verified professionals and legal counsel approve `appointments` and clinical workflows.
- English (`en`), Hindi (`hi`), and Marathi (`mr`) copy will require native-speaker / psychology review before production launch.
- `/design-references/` will be supplied by the owner prior to Phase 2 UI implementation.

### External Dependencies

- **Owner-Provided / Missing CLIs**: `gh`, `supabase`, `gitleaks`, and hosting CLI (`vercel` / etc.) are not yet installed/configured on `PATH`; required before remote repo creation, remote migrations, and preview deployment.
- **External Accounts**: GitHub account, Supabase project, Google OAuth credentials, and free-tier AI API keys (Gemini/Groq/OpenRouter) or local Ollama.
- **Verification Dependencies**: Legal counsel review (`docs/LEGAL-TODO.md`), verified crisis helpline entries (`config/crisis-resources.json`), and GSAP commercial license confirmation.
