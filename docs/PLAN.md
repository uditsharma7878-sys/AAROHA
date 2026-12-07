# Phase 1 Plan: Discovery, Architecture & Scaffold

## Scope

- **Project Root**: `C:\Users\udit8\.gemini\antigravity\scratch\aaroh`
- **Design References**: Deferred — `/design-references/` does not exist yet in the newly created workspace. A placeholder folder (`design-references/`) will be created so templates/screenshots can be added and analyzed in `docs/DESIGN-ANALYSIS.md` before building the Phase 2 public UI.
- **Deliverables**:
  1. `AGENTS.md` capturing binding engineering, security, honesty, zero-budget, and workflow rules.
  2. `docs/BLUEPRINT.md` with requirements, Mermaid architecture & ER diagrams, route map, RBAC matrix, 18+ age policy, API & AI safety design, privacy/security plan, deployment & free-tier infrastructure comparison, estimated costs, roadmap, testing strategy, assumptions, and dependencies.
  3. Baseline docs (`README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/PRIVACY.md`, `docs/COSTS.md`, `docs/DEPLOYMENT.md`, `docs/AI-SAFETY-POLICY.md`, `docs/LEGAL-TODO.md`) and `config/crisis-resources.json` (`VERIFY_BEFORE_LAUNCH` placeholders).
  4. Next.js (App Router) + strict TypeScript + Tailwind CSS + shadcn/ui primitives + ESLint/Prettier + Vitest + Playwright + `next-intl` (`en`, `hi`, `mr`).
  5. Modular monolith skeleton (`src/modules/*`): `auth`, `rbac`, `feature-flags`, `audit`, `ai`, `payments`, `wellness`, `internship`, `professional`, `admin`, plus Zod env validation (`src/lib/env.ts`), `.env.example`, and `.gitignore`.
  6. Initial Supabase migration (`supabase/migrations/202612070001_init_rbac_profiles_consents.sql`) for roles, permissions, role_permissions, profiles (with `age_group`), user_roles, consents, feature_flags, and audit_logs with strict RLS enabled.
  7. Placeholder localized homepage and portal stubs verified via lint, typecheck, Vitest, Playwright, and browser inspection across mobile/tablet/desktop widths, then committed locally.
