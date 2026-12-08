# Phase 9 Plan: Security, Accessibility, Performance & Operational Hardening

## Scope

Harden AAROH across security headers, rate limiting, account erasure completeness, WebGL fault tolerance, accessibility (skip links, focus rings, landmarks, contrast, reduced motion), full-journey automated tests (unit, concurrency, integration, Playwright E2E), and production-ready governance documentation (`SECURITY.md`, `PRIVACY.md`, `COSTS.md`, `LEGAL-TODO.md`, backup/recovery, troubleshooting).

## Deliverables

1. **Security Hardening Fixes**:
   - Add `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) to `next.config.ts`.
   - Enforce `checkRateLimit` with `Retry-After` headers on `/api/certificates/[code]`, `/api/contact`, and burst-protection on `/api/app/companion`.
   - Ensure `/api/auth/delete-account` also deletes `ai_chat_sessions` (cascading messages) and `ai_daily_quotas`.
2. **Accessibility & Performance Hardening**:
   - Unified `Skip to main content` link in `src/app/[locale]/layout.tsx` and `id="main-content"` across all portal layouts (`/`, `/app`, `/internship`, `/professional`, `/admin`).
   - Baseline `:focus-visible` indicator in `src/app/globals.css`.
   - React `ErrorBoundary` around `LazyWebGLCanvas` in `src/components/public/hero-webgl.tsx` for graceful CSS fallback if WebGL context fails.
   - Automated Playwright accessibility + performance/WebGL fallback audit (`tests/e2e/phase9-hardening.spec.ts`).
3. **Full-Journey E2E & Integration Coverage**:
   - Expand E2E verification across registration, onboarding, dashboard check-in, AI chat, memory settings, journal CRUD (create, edit, delete), student application & selection, learning module completion (reading + quiz + assignment), fictional case simulation, professional verification, appointment booking (test-only fixtures), and admin management (CMS, moderation, flags, audit logs, break-glass).
4. **Hardening & Operations Documentation**:
   - Update `docs/SECURITY.md`, `docs/PRIVACY.md`, `docs/COSTS.md`, `docs/LEGAL-TODO.md`, `docs/BACKUP-AND-RECOVERY.md`, `docs/TROUBLESHOOTING.md`, and `README.md`.
