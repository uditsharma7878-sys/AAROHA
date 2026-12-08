# Phase 3 Plan: Design System & Public Website

## Scope

Deliver the complete, reusable AAROH design system, typed motion layer (with global user motion toggle and `useDeviceCapability`), all public website pages and sections (`en`/`hi`/`mr`), persistent `"In crisis? Get help now"` bar on every page, `/trust` safety page, `/auth/login` + `/auth/register` (18+ gated), `contact_messages` Supabase migration + Zod/rate-limited `/api/contact`, Lighthouse mobile verification (85+ perf / 95+ a11y), and browser QA across mobile/tablet/desktop.

## Deliverables

1. **`docs/DESIGN-ANALYSIS.md` & `docs/PLAN.md`**: Document motion language (durations, easings, stagger, spring configs, WebGL FPS/memory targets).
2. **Design System (`src/components/ui/`)**: `Button` (with magnetic variant), `Card`, `Input`, `Textarea`, `Label`, `Checkbox`, `FormField`, `Modal`, `DropdownMenu`, `Tabs`, `Alert`, `ToastProvider`/`useToast`, `Table`, `Skeleton`, `EmptyState`, `ErrorState`.
3. **Typed Motion Layer (`src/components/motion/` & `src/lib/motion-prefs.ts`)**: `MotionPreferenceProvider` (global footer toggle + `useReducedMotion` + `useDeviceCapability`), `SmoothScrollProvider`, `Reveal`, `SplitText`, `Parallax`, `PinSection`, `CustomCursor`, `MagneticButton`, `PageTransition`.
4. **Database & API**: `supabase/migrations/202612080001_contact_messages.sql` (RLS enabled) + `POST /api/contact` (Zod + rate limit + honest unconfigured-DB handling).
5. **Public Pages & Auth UI**:
   - Persistent `"In crisis? Get help now"` link on every page (`/` and portals) -> `/crisis`.
   - Public homepage sections: Intro loader, full-screen sliding hero (with pause), navbar + mobile drawer, pinned 3 ecosystems storytelling, features, internship info, honest "psychologists coming soon", resources preview slider, mission & vision, FAQ, contact form, footer (with global motion toggle).
   - Dedicated pages: `/trust` (privacy/safety/trust), `/auth/login`, `/auth/register` (18+ gate + Google & Email/Password UI), `/crisis`, `/legal/privacy`, `/legal/terms`.
6. **QA & Performance**: Vitest, Playwright (reduced-motion & no-WebGL checks), Lighthouse mobile audit against production `next start`, browser screenshots, and branch commit.
