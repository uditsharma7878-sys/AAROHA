# AAROH

_"Every mind deserves room to grow."_

AAROH is a free, India-first mental wellness and psychology platform built as a Next.js App Router modular monolith backed by Supabase.

## Key Principles

- **Zero Budget**: Free tiers and open-source tools only, wrapped in swappable provider interfaces.
- **18+ at Launch**: Under-18 registrations are kindly blocked; `age_group` is modeled for future legal review.
- **Multilingual**: English (`en`), Hindi (`hi`), and Marathi (`mr`) via `next-intl`.
- **Privacy First**: Permission-based RBAC + Postgres RLS; sensitive wellness records are isolated even from admins.
- **Honest Status**: Appointments, mentorship, certificates, and payments are disabled behind feature flags until verified supply/completion exists.

## Getting Started

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Implemented Areas

- `/` — Multilingual public website (`en`, `hi`, `mr`), crisis resources (`/crisis` from `config/crisis-resources.json`), trust/privacy (`/trust`), FAQ, contact, and 18+ auth/onboarding.
- `/app` — Wellness Portal: check-in, mood history & trends, private journal, non-diagnostic self-reflection assessments, guided breathing, CMS resources, and privacy/data settings (`/app/settings`).
- `/app/companion` — Safety-gated AI Companion with Gemini, Groq, OpenRouter, and Ollama provider adapters, pre/post safety filters (`en`, `hi`, `mr`, Hinglish), isolated opt-in memory, and per-user/global quotas.
- `/app/appointments` — Flag-gated psychologist directory and double-booking-protected appointment booking, rescheduling, cancellation policy checks, and session confidentiality consent (shows honest unavailable state until approved professionals exist).
- `/internship` — Psychology student & internship portal: application tracking, private verification document uploads (`internship-documents` bucket), 4 structured learning modules with quizzes & assignments, 100% fictional ethical case simulations, moderated peer community, honest learning portfolio, and flag-gated non-clinical completion certificates (`/verify-certificate/[code]`).
- `/professional` — Psychologist verification and practice portal: 6-state credential & identity review (`submitted`, `pending_verification`, `under_review`, `approved`, `rejected`, `suspended`), private `professional-documents` uploads, practice areas, availability calendar, appointments, notifications, mentorship opt-in, and policy settings.
- `/admin` — Permission-enforced governance & operations portal (real operational metrics, user/role management, review queues, multilingual CMS, moderation, announcements, super-admin feature flags, sanitized audit logs, logged safeguarding break-glass flow, plus passwordless `npm run bootstrap:admin`).

## Quality Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

## Documentation

- [Blueprint](docs/BLUEPRINT.md)
- [Plan](docs/PLAN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database & ER Diagram](docs/DATABASE.md)
- [Security](docs/SECURITY.md)
- [Privacy](docs/PRIVACY.md)
- [AI Safety Policy](docs/AI-SAFETY-POLICY.md)
- [Costs & Free-Tier Limits](docs/COSTS.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Backup & Recovery Guide](docs/BACKUP-AND-RECOVERY.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Legal Review Checklist](docs/LEGAL-TODO.md)
