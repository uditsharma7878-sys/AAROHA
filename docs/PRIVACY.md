# Privacy & Data Governance (`docs/PRIVACY.md`)

- **18+ Launch Policy**: Only adults (`18+`) may register; `age_group` is retained in `profiles` for future legally reviewed tiers.
- **Consent Tracking**: Explicit records in `public.consents` (`terms_18_plus`, `privacy_policy`, `non_clinical_disclaimer`, `ai_memory_opt_in`, `session_confidentiality`).
- **Session Isolation (Phase 8)**: Verified psychologists only view appointment booking metadata and explicit session consent status—never private `/app` journals, mood entries, self-checks, or AI chats.
- **Audit Sanitization**: `src/modules/audit` rejects/redacts sensitive fields (`journal`, `chat`, `message`, `mood`, `assessment`, `token`, `password`, `secret`) before persistence.
- **Legal Review**: See [LEGAL-TODO.md](LEGAL-TODO.md) for DPDP Act 2023 and healthcare-adjacent counsel items.
