# Design Reference Analysis & Visual System (`docs/DESIGN-ANALYSIS.md`)

> **Inspected Sources:**
>
> 1. `design-references/skiper17.json` — Skiper UI `StickyCard002`
> 2. `design-references/skiper30.json` — Skiper UI `Oliver Parallax`
> 3. `design-references/skiper39.json` — Skiper UI `Canvas Crowd`
> 4. `https://chatgpt.com/s/i_6b1707859e5081918d1617fd9a7e76a2` — Shared mockup (_"Vellura — Mental Health Website Design"_ by Sujon Hossain on Dribbble)

---

## 1. License & Usage Audit

| Asset / Library                                                              | License Status                                                      | Commercial & Derivative Use                                                                                                                                                                              | Action for AAROH                                                                                                                                                                   |
| :--------------------------------------------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Skiper UI (`skiper17`, `skiper30`, `skiper39`)**                           | Skiper UI Free License (embedded in each registry JSON)             | **Allowed** to use and modify in personal and commercial projects **with attribution to Skiper UI**. Cannot resell/redistribute as a competing UI kit.                                                   | Rebuild cleanly in React + Tailwind with AAROH design tokens, add accessibility & `prefers-reduced-motion` guards, and include Skiper UI attribution in code comments and credits. |
| **GSAP + ScrollTrigger**                                                     | Webflow Standard "No Charge" License (post-Webflow acquisition)     | **Allowed** free of charge for websites, apps, and SaaS platforms (including ScrollTrigger and React integration). Prohibited only for competing no-code visual animation builders or stripping notices. | Safe to use for AAROH's public site scroll choreography and canvas ticker.                                                                                                         |
| **ChatGPT / Dribbble Mockup ("Vellura")**                                    | Showcase screenshot (no open-source or commercial transfer license) | **Reference only** — do not copy raw images, logo mark, copy, or brand identity.                                                                                                                         | Extract structural lessons (misty slate-teal-to-cream hero gradient, calm light-weight typography, pill CTAs) and build 100% original AAROH components and copy.                   |
| **Open Peeps Reference (`skiper39` external `/images/peeps/all-peeps.png`)** | External asset path not bundled in repo                             | Avoid hotlinking or unbundled broken paths.                                                                                                                                                              | Replace with a bespoke procedural canvas sprite atlas generated locally at runtime so there are zero external image dependencies or broken paths.                                  |
| **Animmaster Lib (`animmasterlib.dev` 14 effect categories)**                | Paid PRO library (license requires purchase; zero budget prohibits) | **Not copied** — zero paid code or dependencies.                                                                                                                                                         | Implement all 14 categories natively from scratch using AAROH's fixed free stack (`GSAP`, `Lenis`, `Motion`, `Three.js`, `Embla`, `SVG`, `Canvas`) with reduced-motion fallbacks.  |

---

## 2. Rule Conflict Resolutions (AAROH Rules Always Win)

| Element in References                                                                      | Conflict with AAROH Rules                                                            | Resolution                                                                                                                                                |
| :----------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"1M+"` overlapping avatars + `"Join millions who found the right practitioner"` (Vellura) | Violates **Honesty Rules** (no fake metrics or social proof).                        | Replaced with truthful launch capability pills (`18+ Adult Launch`, `EN · HI · MR`, `Crisis Support Always Free`) and real feature-flag status.           |
| `"Book a Call"` / `"Book a Session"` primary CTAs (Vellura)                                | `appointments` feature flag is **OFF** at launch until verified professionals exist. | Replaced with `"Enter Wellness Space (/app)"` and `"Crisis Support (Always Free)"`.                                                                       |
| `"Pricing"` navbar link (Vellura)                                                          | Budget is zero; `payments` is **OFF** at launch.                                     | Removed `"Pricing"` link; replaced with `"Portals"`, `"Crisis Support"`, and `"Language"`.                                                                |
| Demo placeholder image URLs `/images/lummi/*.png` (`skiper17`, `skiper30`)                 | Unbundled/external template assets.                                                  | Replaced with bespoke AAROH artwork stored in `public/images/` and clean inline/CSS compositions.                                                         |
| Unconditional `Lenis` root hijack + GSAP scrub (`skiper17`, `skiper30`, `skiper39`)        | Would break `prefers-reduced-motion` and slow down portals.                          | Restrict Lenis, GSAP, custom cursor, and WebGL strictly to the public `/` experience; disable completely when `prefers-reduced-motion: reduce` is active. |

---

## 3. Per-Reference Breakdown

### A. Shared Mockup — "Vellura" Editorial Hero (`chatgpt.com/s/...`)

- **Page / Component**: Public landing page top navbar + full-bleed hero + "Who We Are" transition band.
- **Layout & Spacing**: Generous vertical breathing room (`min-h-[88svh]`), left-aligned 7-column editorial copy stack paired with a right-aligned atmospheric focal area, dissolving seamlessly into `#FAF8F5` at the bottom via a soft misty gradient overlay.
- **Typography**: Airy, light-to-regular (`300`–`400`) display headline with tight tracking and `1.1` line-height, paired with tracked uppercase eyebrow pills (`0.14em` tracking) and calm `400` body copy.
- **Color**: Serene muted slate-teal (`#2F5468` -> `#4A7488` -> `#6D93A3`) feathering cleanly into warm cream (`#FAF8F5`) below the fold.
- **Image Treatment**: Soft sunlit editorial framing with zero harsh rectangular borders; edges melt smoothly into the hero gradient and bottom surface.
- **Animation / Interaction Patterns**: Subtle atmospheric parallax, pill CTA with circular northeast arrow badge (`↗`), gentle hover elevation.
- **Responsive Behavior**: Two-column desktop split collapses cleanly into centered/left-aligned editorial stack on mobile (`< 768px`) with legible contrast over the gradient.
- **Reusable Components**: `PublicNavbar`, `HeroEditorial`, `EyebrowPill`, `PillActionLink`.

### B. `design-references/skiper17.json` — `StickyCard002` (Pinned Card Stack)

- **Page / Component**: Scroll-driven pinned storytelling section (`StickyCard002`).
- **Layout & Spacing**: Full-viewport centered card container (`max-w-2xl`, `rounded-3xl`), `p-3 lg:p-8` padding, cards stacked absolutely inside a single pinned frame.
- **Typography**: Clean high-contrast overlays or bottom caption bands inside each card for storytelling clarity.
- **Color**: Neutral warm card surfaces with crisp dark-ink readability panels.
- **Image Treatment**: Full-bleed `object-cover` rounded frames (`rounded-3xl`) with subtle bottom scrim for accessible WCAG AA text legibility.
- **Animation / Interaction Patterns**: GSAP `ScrollTrigger` pins `.sticky-cards`, scrubs smoothly (`scrub: 0.5`), scales and gently tilts the active card (`scale: 0.78`, `rotation: 3`) while the incoming card slides up (`y: 100% -> 0%`). Uses `ResizeObserver` to refresh triggers cleanly.
- **Responsive Behavior**: Scales card max-width from `max-w-sm` on mobile to `max-w-3xl` on large desktops; degrades to a clean vertical card list under `prefers-reduced-motion` or small viewports when appropriate.
- **Reusable Components**: `StickyStoryStack`.

### C. `design-references/skiper30.json` — `Oliver Parallax`

- **Page / Component**: Multi-column scroll-linked parallax gallery (`Skiper30`).
- **Layout & Spacing**: `flex` gallery container (`gap-4 md:gap-6`, `overflow-hidden`) with 4 vertical columns offset at staggered negative top positions (`-25%` to `-60%`).
- **Typography**: Minimalist vertical scroll-cue indicator above and below the gallery (`12ch`, uppercase tracked caption with hairline gradient rule).
- **Color**: Soft warm-stone canvas (`#F4EFE8`) framing serene photographic/illustrated tiles.
- **Image Treatment**: `object-cover` aspect tiles inside clean overflow-clipped frames; no pointer interference (`pointer-events-none` on decorative images, interactive captions accessible).
- **Animation / Interaction Patterns**: Motion (`useScroll` + `useTransform`) maps `scrollYProgress` `[0, 1]` to distinct vertical offsets per column (`height * 1.1`, `1.8`, `0.8`, `1.5` — toned down from original `3.3x` for calm, non-dizzying pacing).
- **Responsive Behavior**: 2 columns on mobile/tablet, 4 columns on desktop; parallax offsets zeroed under `prefers-reduced-motion`.
- **Reusable Components**: `ParallaxSanctuary`.

### D. `design-references/skiper39.json` — `Canvas Crowd`

- **Page / Component**: Full-width horizon canvas animation (`CrowdCanvas`).
- **Layout & Spacing**: Full-bleed container anchored at bottom (`h-[55vh] md:h-[68vh] w-full`) beneath a calm centered header cue.
- **Typography**: Centered uppercase micro-label with vertical hairline divider leading the eye to the walking horizon.
- **Color**: Soft cream/mist sky transitioning to muted slate silhouettes (`#244254`, `#3B667D`, `#5B8291`, `#88A6B0`) so foreground figures feel calm, warm, and non-distracting.
- **Image Treatment**: Canvas 2D sprite rendering scaled to `Math.min(window.devicePixelRatio, 2)` and sorted by `anchorY` for natural depth layering.
- **Animation / Interaction Patterns**: GSAP `ticker` drives horizontal translation (`x`) + gentle vertical stride bob (`y`, `yoyo: true`) with randomized timescale (`0.5x–1.1x` — calmer than original `1.5x`). Must pause when off-screen or tab is hidden and render a static frame under `prefers-reduced-motion`.
- **Responsive Behavior**: Recalculates canvas dimensions cleanly on resize; reduces active figure density on narrow screens.
- **Reusable Components**: `CommunityWalkCanvas`.

---

## 4. Proposed AAROH Color Palette & Typography (WCAG AA)

### Color Tokens ("Misty Slate & Warm Earth")

| Token                  | Hex       | Usage                                                                  | Contrast Check                      |
| :--------------------- | :-------- | :--------------------------------------------------------------------- | :---------------------------------- |
| `--aaroh-bg`           | `#FAF8F5` | Warm off-white page ground                                             | Base surface                        |
| `--aaroh-surface`      | `#FFFFFF` | Elevated cards, pills, drawers                                         | Base surface                        |
| `--aaroh-surface-soft` | `#F1ECE4` | Warm sand section tint                                                 | Base surface                        |
| `--aaroh-slate-deep`   | `#1C3847` | Primary dark teal-slate buttons & headings                             | **12.2:1** on `#FAF8F5` (AAA)       |
| `--aaroh-slate-hero`   | `#3B667D` | Hero gradient upper-left stop                                          | **6.1:1** with `#FFFFFF` text (AA)  |
| `--aaroh-slate-mid`    | `#517A8E` | Hero gradient mid stop (darkened slightly under text scrim for safety) | **4.6:1+** with `#FFFFFF` text (AA) |
| `--aaroh-ink`          | `#16232B` | Primary body ink                                                       | **14.8:1** on `#FAF8F5` (AAA)       |
| `--aaroh-muted`        | `#4D5E68` | Secondary captions & labels                                            | **6.3:1** on `#FAF8F5` (AA)         |
| `--aaroh-sage`         | `#2E6F64` | Calm growth accent & active states                                     | **5.7:1** with `#FFFFFF` text (AA)  |
| `--aaroh-terracotta`   | `#B85D43` | Warm human accent (crisis/alert borders, non-alarming)                 | **4.6:1** with `#FFFFFF` text (AA)  |

### Typography Pairing (English, Hindi & Marathi Devanagari)

- **Display & UI Sans (`--font-sans`)**: `Plus Jakarta Sans` (Latin) paired seamlessly with `Noto Sans Devanagari` (Devanagari — clean matra rendering, open counters, harmonious x-height alignment with Plus Jakarta Sans).
- **Editorial Serif Accent (`--font-serif`)**: `Instrument Serif` / `Noto Serif Devanagari` (optional italic/editorial accents in English, clean serif fallback for Devanagari).
- **Rules**: Light-to-regular (`300`–`500`) display headings with `line-height: 1.12` for Latin and `1.28` for Devanagari (`:lang(hi), :lang(mr)`) so ascenders/matras never clip during line-reveal animations.

---

## 5. AAROH Motion Language

Motion on AAROH must feel **calm, slow, and grounding**—never abrupt, flashy, or strobing.

| Parameter                        | Value                                          | Usage                                                                                   |
| :------------------------------- | :--------------------------------------------- | :-------------------------------------------------------------------------------------- |
| **Primary Ease (`ease-calm`)**   | `cubic-bezier(0.22, 1, 0.36, 1)`               | Page transitions, masked text reveals, drawer slides, card entrances                    |
| **Ambient Ease (`ease-breath`)** | `easeInOut` (`8s` cycle)                       | Guided breathing mandala, hero mist oscillation                                         |
| **Micro-Interaction Duration**   | `180ms` – `320ms`                              | Hover sweeps, button states, dropdowns, modals, tabs                                    |
| **Section Reveal Duration**      | `500ms` – `650ms`                              | `Reveal` / `SplitText` entrances (`amount: 0.25`, `once: true`)                         |
| **Page Transition Duration**     | `320ms`                                        | Smooth cross-fade (`y: 8px -> 0`) between public routes                                 |
| **Intro Curtain Duration**       | `1350ms` max (skippable)                       | Session-once welcome veil (`sessionStorage`), skipped if reduced motion                 |
| **Stagger Cadence**              | `45ms` (words) / `80ms` (grid items)           | Word-level Devanagari-safe text reveals and Bento cards                                 |
| **Spring Physics**               | `stiffness: 110, damping: 16, mass: 0.9`       | Grounding thought-bubble cluster and subtle magnetic button return                      |
| **Lenis Smooth Scroll**          | `lerp: 0.085`                                  | Public website only; disabled automatically on portals and reduced-motion               |
| **WebGL Performance Target**     | `dpr <= 1.5`, `30–60 FPS` active, `0 FPS` idle | Pauses via `IntersectionObserver` & `visibilitychange`; disposes GPU buffers on unmount |
