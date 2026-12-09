# Legal & Compliance Review Checklist (`docs/LEGAL-TODO.md`)

> [!IMPORTANT]
> This checklist tracks items that **must be reviewed and signed off by qualified Indian legal counsel** before public launch (`"go live"`). Nothing in this repository constitutes legal advice or a compliance certification.

## 1. Digital Personal Data Protection (DPDP) Act, 2023 & Rules (India)

- [ ] Approve final **Privacy Notice** ([PRIVACY.md](PRIVACY.md), `/legal/privacy`) and **Terms of Service** (`/legal/terms`) in English, Hindi, and Marathi.
- [ ] Designate and publish **Data Protection / Grievance Officer** contact details and SLA timelines for correction/erasure requests.
- [ ] Confirm explicit consent wording (`terms_18_plus`, `privacy_policy`, `non_clinical_disclaimer`, `ai_memory_opt_in`, `session_confidentiality`).
- [ ] Review data residency and cross-border transfer compliance for chosen hosting (Vercel/Cloudflare), Supabase region (`ap-south-1` Mumbai), email provider (Resend), and hosted AI free-tier terms.
- [ ] Validate **age-gating** (`18+` at launch) and verifiable parental consent workflows before ever unlocking `teen_future` or `child_future` tiers.

## 2. Mental Healthcare Act, 2017 & Tele-Mental Health / Psychologist Rules

- [ ] Verify non-clinical positioning and disclaimer wording across `/`, `/app`, `/app/companion`, `/app/assessments`, and `/internship` (educational & reflective wellness only; not diagnosis, therapy, or emergency care).
- [x] Confirm **every helpline entry** in `config/crisis-resources.json` and remove `VERIFY_BEFORE_LAUNCH` markers (owner-verified official Indian Govt helplines: Tele-MANAS `14416`/`1-800-891-4416`, ERSS `112`, Women `181`/`1091`/`7827-170-170`, Childline `1098`, Elderline `14567`, Ambulance `102`/`108`, Disaster `1070`, MANAS `1933`, NHA/ABDM `14555`, Central Health `1075`, Railway `139`, Tourist `1363`, MoHFW/POCSO portals).
- [ ] Approve `/professional` verification SOP: required RCI CRR / state council / university degree documents and suspension/revocation procedures before enabling `appointments = true`.
- [ ] Review Telemedicine Practice Guidelines / Tele-MANAS alignment for live video/audio sessions and session confidentiality consent language.

## 3. Student Internship & Certificate Governance

- [ ] Approve student/intern NDA, ethical conduct agreement, and zero-real-user-data policy (fictional case simulations only).
- [ ] Sign off on the exact **non-accreditation disclaimer** on `/verify-certificate/[code]` (`"Educational Completion Record Only ... NOT a clinical license, RCI/statutory accreditation..."`) before enabling the `certificates` feature flag.
- [ ] Define mentor vetting and supervision liability boundaries before enabling the `mentorship` feature flag.

## 4. Break-Glass, Payments & Open-Source Licenses

- [ ] Approve the break-glass emergency safeguarding SOP (`imminent_life_safety`, `legal_court_order`, `regulatory_mandate`), dual-review oversight, and audit log retention period.
- [ ] Complete payment gateway, GST/invoicing, refund policy, and RBI compliance review before ever enabling `payments = true`.
- [ ] Confirm third-party frontend library licenses for commercial/non-commercial deployment (including GSAP standard license terms for `gsap` / `@gsap/react`).
