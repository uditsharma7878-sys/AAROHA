# AAROH — Agent & Engineering Rules (`AGENTS.md`)

**Tagline:** _"Every mind deserves room to grow."_

## 1. Product & Hard Constraints

- **Five Portals, One Modular Monolith**:
  - `/` — Public marketing & information website
  - `/app` — Adult Wellness Portal
  - `/internship` — Psychology Student & Internship Portal
  - `/professional` — Psychologist / Professional Portal
  - `/admin` — Operations & Governance Admin Portal
- **Budget = ZERO**: Use only free tiers and open-source dependencies. Never add a paid dependency. Every external service sits behind a provider interface.
- **Launch = 18+ ONLY**: Block under-18 sign-ups with a clear, kind message. Keep `age_group` in the database schema (`adult_18_plus` active; future teen/child tiers disabled pending legal review).
- **Auth at Launch**: Google Sign-In + Email/Password with email verification. No SMS OTP at launch (keep only an unimplemented `PhoneOtpProvider` interface).
- **Payments at Launch**: Disabled by feature flag (`payments = false`). Keep only data model + `PaymentProvider` interface. Crisis support is always free.

## 2. Fixed Stack

- Next.js (App Router), strict TypeScript, Tailwind CSS, shadcn/ui
- Supabase (Postgres, Auth, Storage, Row Level Security)
- Zod, `next-intl` (`en`, `hi`, `mr`), Vitest, Playwright, GitHub Actions
- Public site animation (Phase 2+): GSAP + ScrollTrigger (license must be verified/documented), Lenis, Motion, Three.js (`react-three-fiber`), Embla Carousel / Swiper. Portals use subtle functional motion only.

## 3. Design & Accessibility Rules

- Inspect `/design-references/` and record analysis in `docs/DESIGN-ANALYSIS.md` before building the Phase 2 public UI.
- Rebuild cleanly in React + Tailwind with tokens; verify template licenses; never copy fake testimonials, fake doctor profiles, or fake metrics.
- Support Devanagari (`hi`, `mr`), WCAG AA contrast, keyboard navigation, screen readers, and `prefers-reduced-motion`.

## 4. AI Safety, Security & Privacy

- Swappable `AIProvider` interface (Gemini free tier, Groq, OpenRouter free models, local Ollama). Keys remain server-side.
- Pre- and post-model crisis safety layer (EN, HI, MR, Hinglish) returning fixed empathetic text + `config/crisis-resources.json` (never invent numbers/orgs).
- Opt-in isolated AI memory, separate from chat history; exclude sensitive clinical-like details by default.
- Server-side permission-based RBAC + Postgres RLS. Admins, students, and interns cannot read user journals, chats, moods, or assessments (exceptional access requires a documented, justified, logged break-glass flow).
- Never commit secrets; scan with `gitleaks` (or equivalent) before every push.

## 5. Honesty & Workflow Rules

- No fake metrics, testimonials, psychologists, mentors, or certificates. Empty states must be real and honest.
- Feature flags: `appointments`, `mentorship`, `certificates`, `payments` stay OFF until real verified supply/completion exists.
- Before each phase, update `docs/PLAN.md`. Keep `README.md` and `docs/*.md` updated.
- After each phase: verify `npm run dev`, lint, typecheck, unit & E2E tests, and browser inspection across mobile/tablet/desktop; report a status table and testing steps.
