# Privacy & Data Governance (`docs/PRIVACY.md`)

- **18+ Launch Policy**: Only adults (`18+`) may register; `age_group` is retained in `profiles` for future legally reviewed tiers.
- **Consent Tracking**: Explicit records in `public.consents` (`terms_18_plus`, `privacy_policy`, `non_clinical_disclaimer`, `ai_memory_opt_in`).
- **Audit Sanitization**: `src/modules/audit` rejects/redacts sensitive fields (`journal`, `chat`, `message`, `mood`, `assessment`, `token`, `password`, `secret`) before persistence.
- **Legal Review**: See [LEGAL-TODO.md](LEGAL-TODO.md) for DPDP Act 2023 and healthcare-adjacent counsel items.
