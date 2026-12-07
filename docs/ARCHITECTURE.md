# Architecture (`docs/ARCHITECTURE.md`)

See [BLUEPRINT.md](BLUEPRINT.md) for the full Phase 1 system architecture, route map, and API structure.

## Modular Monolith Layout

- `src/app/[locale]/` — Locale-aware Next.js App Router pages (`/`, `/app`, `/internship`, `/professional`, `/admin`).
- `src/modules/rbac/` — Permission-based RBAC matrix and enforcement helpers.
- `src/modules/feature-flags/` — Runtime feature flag registry (`appointments`, `mentorship`, `certificates`, `payments` default `false`).
- `src/modules/audit/` — Sanitized audit-logging utility (strips sensitive wellness payloads).
- `src/modules/auth/` — Auth provider interfaces, 18+ age gate, and unimplemented `PhoneOtpProvider`.
- `src/modules/ai/` — `AIProvider` interface + crisis resource config pointer (adapters implemented in Phase 3).
- `src/modules/payments/` — `PaymentProvider` interface only (disabled by `payments` flag).
- `src/modules/wellness/`, `src/modules/internship/`, `src/modules/professional/`, `src/modules/admin/` — Feature domain boundaries.
- `src/lib/env.ts` — Zod environment validation.
