# Legal & Compliance Review Checklist (`LEGAL-TODO`)

> [!IMPORTANT]
> This checklist tracks items that **must be reviewed and approved by qualified legal counsel** before public launch. Nothing in this repository constitutes legal advice or a claim of regulatory compliance.

## 1. Digital Personal Data Protection (DPDP) Act, 2023 & Rules (India)

- [ ] Draft and verify the **Privacy Notice** and **Consent Management** flow in English, Hindi, and Marathi.
- [ ] Confirm retention limits, data erasure ("right to correction and erasure"), and grievance officer contact details.
- [ ] Review whether mood logs, journals, AI chats, and self-assessments require heightened consent/safeguards under DPDP rules.
- [ ] Confirm cross-border data transfer rules for chosen free-tier hosting, database, and AI inference providers (including zero-training / data residency terms).
- [ ] Review **age-gating** implementation (`18+` at launch) and verifiable parental consent requirements before ever enabling `teen_future` or `child_future` tiers.

## 2. Mental Healthcare Act, 2017 & Telemedicine / Psychologist Practice Rules

- [ ] Confirm clear non-clinical positioning and disclaimer wording for the AI companion, self-assessments, and guided exercises (not a medical device, not diagnosis, not therapy).
- [ ] Define credential verification standards for `/professional` onboarding (RCI registration / state licensing / degree verification as applicable).
- [ ] Review Telemedicine Practice Guidelines / tele-mental-health rules before enabling the `appointments` feature flag.
- [ ] Confirm mandatory crisis-escalation wording and verify every entry in `config/crisis-resources.json` (`VERIFY_BEFORE_LAUNCH`).

## 3. Psychology Student & Internship Program

- [ ] Review internship agreement, confidentiality/NDA obligations, and supervision boundaries (simulations only use fictionalized cases — never real user data).
- [ ] Review wording of any future `/internship` certificates (when `certificates` flag is enabled) so they accurately state scope (educational/training completion, not clinical licensure).

## 4. Terms of Service, AI Disclaimers & Break-Glass Policy

- [ ] Draft Terms of Service (18+ eligibility, acceptable use, limitation of liability, intellectual property).
- [ ] Validate the documented **break-glass access policy** (legal basis, dual-approval or emergency threshold, user notification rules, retention of audit logs).
- [ ] Verify third-party library & template licenses (including GSAP standard "no-charge" license terms vs commercial/SaaS scenarios, and `/design-references/` licenses before Phase 2).
