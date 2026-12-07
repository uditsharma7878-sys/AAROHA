# Phase 2 Plan: Design Analysis & Public Website (`/`)

## Scope

Build the award-grade, calm, accessible, multilingual (`en`, `hi`, `mr`) public website for AAROH using the inspected references in `design-references/` (`skiper17.json`, `skiper30.json`, `skiper39.json`) and the inspected ChatGPT/Dribbble mockup (`https://chatgpt.com/s/i_6b1707859e5081918d1617fd9a7e76a2`), while adhering strictly to AAROH's honesty, 18+, zero-budget, and `prefers-reduced-motion` rules.

## Deliverables

1. **`docs/DESIGN-ANALYSIS.md`**: Complete inspection of all 4 design references, license audit (Skiper UI, GSAP/Webflow, Dribbble reference), conflict resolutions, WCAG AA palette, and Devanagari-ready typography pairing.
2. **Frontend Stack Additions**: `gsap`, `@gsap/react`, `lenis`, `motion`, `three`, `@types/three`, `@react-three/fiber`, `embla-carousel-react`.
3. **Public Motion & WebGL Infrastructure**:
   - Skippable session-once intro loader (`< 1.8s`, skipped under `prefers-reduced-motion`).
   - Lenis smooth scroll synced with GSAP ScrollTrigger (public site only; disabled under reduced motion).
   - Desktop fine-pointer custom cursor + magnetic CTAs + scroll progress indicator.
   - Smooth route transition wrapper with focus restoration & reduced-motion fallback.
   - Lazy-loaded `react-three-fiber` calm WebGL hero shader/particle backdrop with low-power/slow-network/WebGL/reduced-motion CSS fallback, DPR cap, off-screen/hidden-tab pause, and resource disposal.
4. **Rebuilt Design-Reference Sections**:
   - **Editorial Hero + Slide Deck**: Slate-teal-to-cream misty hero inspired by the Vellura layout (no fake `1M+` metrics or fake booking CTAs) with accessible slide switching.
   - **Pinned Storytelling Stack (`StickyStoryStack`, inspired by `skiper17`)**: GSAP ScrollTrigger pinned card stack for AAROH's core wellness & learning pillars.
   - **Multi-Column Parallax Sanctuary (`ParallaxSanctuary`, inspired by `skiper30`)**: Motion scroll-linked vertical parallax gallery with calm editorial visuals.
   - **Community Horizon Canvas (`CommunityWalkCanvas`, inspired by `skiper39`)**: GSAP + Canvas walking figures scene celebrating shared human resilience, with procedural sprite atlas, DPR cap, visibility pause, and reduced-motion static fallback.
   - **Ecosystem Slider (`EcosystemCarousel`)**: Embla Carousel for the 5 portals & multilingual resources with drag, keyboard arrows, and pause/play.
5. **Public Safety & Legal Pages**: `/crisis` (backed by `config/crisis-resources.json` with `VERIFY_BEFORE_LAUNCH` notices), `/legal/privacy`, and `/legal/terms` placeholders pending counsel review.
6. **Verification**: Lint, format check, strict TypeScript, Vitest, Playwright (including reduced-motion & locale checks), production build, and Antigravity browser verification at mobile/tablet/desktop widths.
