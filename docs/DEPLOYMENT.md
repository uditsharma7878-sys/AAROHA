# Deployment Guide (`docs/DEPLOYMENT.md`)

- **Branching**: `main` (production, only on explicit owner approval), `dev` (integration), `feature/*` (PRs with passing CI + secret scan).
- **Pre-Push Checklist**:
  1. `npm run lint`
  2. `npm run typecheck`
  3. `npm test`
  4. `npm run build`
  5. `gitleaks` secret scan (zero findings)
- **Preview First**: Deploy preview build, verify with headless/browser agent at mobile/tablet/desktop widths, check zero console errors, then request `"go live"` from owner for production.
