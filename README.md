# AAROH

_"Every mind deserves room to grow."_

AAROH is a free, India-first mental wellness and psychology platform built as a Next.js App Router modular monolith backed by Supabase.

## Key Principles

- **Zero Budget**: Free tiers and open-source tools only, wrapped in swappable provider interfaces.
- **18+ at Launch**: Under-18 registrations are kindly blocked; `age_group` is modeled for future legal review.
- **Multilingual**: English (`en`), Hindi (`hi`), and Marathi (`mr`) via `next-intl`.
- **Privacy First**: Permission-based RBAC + Postgres RLS; sensitive wellness records are isolated even from admins.
- **Honest Status**: Appointments, mentorship, certificates, and payments are disabled behind feature flags until verified supply/completion exists.

## Getting Started (Phase 1)

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Quality Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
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
- [Legal Review Checklist](docs/LEGAL-TODO.md)
