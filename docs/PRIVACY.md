# Privacy & Data Governance (`docs/PRIVACY.md`)

> [!NOTE]
> This document describes AAROH's technical privacy controls aligned with India's Digital Personal Data Protection (DPDP) Act, 2023. Final legal notices and compliance sign-off remain tracked in [LEGAL-TODO.md](LEGAL-TODO.md).

## 1. Core Privacy Principles

- **18+ Launch Policy**: Only verified adults (`age_group = 'adult_18_plus'`, `is_18_plus_verified = true`) may register and enter portals. Under-18 attempts are blocked kindly with a non-retention message (`teen_future` and `child_future` remain disabled pending legal review).
- **Data Minimization**: Registration collects only display name, email, preferred locale, and birth-year eligibility check. No Aadhaar, PAN, phone number, or GPS location is collected at launch.
- **Explicit Consent Ledger (`public.consents`)**: Timestamped, versioned consent records are tracked for:
  - `terms_18_plus`
  - `privacy_policy`
  - `non_clinical_disclaimer`
  - `ai_memory_opt_in` (off by default, revocable anytime)
  - `session_confidentiality` (required before booking any appointment)

## 2. Sensitive Record Isolation

| Data Category | Tables | Who Can Access |
| --- | --- | --- |
| **Personal Wellness & Journals** | `daily_check_ins`, `mood_entries`, `journal_entries`, `assessment_submissions` | **Owner only** (`auth.uid() = user_id`). Blocked for admins, students, interns, and psychologists. |
| **AI Companion Chats & Memory** | `ai_chat_sessions`, `ai_chat_messages`, `ai_memory_items` | **Owner only** (`auth.uid() = user_id`). Opt-in memory is isolated from chat logs and excludes clinical/crisis details automatically. |
| **Student Verification Docs** | `internship-documents` bucket | **Owning applicant** and **authorized reviewers** (`admin.reviews.decide`) via 120s signed URLs. |
| **Professional Credential & ID Docs** | `professional-documents` bucket | **Owning applicant** and **authorized reviewers** (`admin.reviews.decide`) via 120s signed URLs. |
| **Appointments** | `appointments` | **Client & booked professional only**. Professionals see booking metadata and consent status—never `/app` journals, moods, or AI chats. |
| **Audit Logs** | `audit_logs` | Sanitized by `src/modules/audit` (`sanitizeAuditMetadata` redacts `journal`, `chat`, `message`, `prompt`, `mood`, `assessment`, `memory`, `password`, `token`, `secret`). |

## 3. Data Principal Rights (Export, Correction, Erasure)

- **Access & Portability**: `/app/settings` and `GET /api/app/export` export a structured JSON snapshot (`aaroh-wellness-export.json`) of the user's check-ins, moods, journals, assessments, AI memory, and consents.
- **Selective AI Memory Control**: Users can toggle `ai_memory_opt_in` off, remove individual memory items, or erase all AI memory items and AI chat history independently in `/app/companion` and `/app/settings`.
- **Full Erasure & Session Revocation**: `POST /api/auth/delete-account` (requiring explicit `"DELETE"` confirmation) erases personal wellness records, AI chats/memory/quotas, and consents, marks the profile `deleted`, and revokes all active sessions (`signOut({ scope: "global" })`).

## 4. AI Provider Privacy Considerations

- **Local Ollama (`AI_PROVIDER=ollama`)**: Zero external data transmission; ideal for local development and privacy-sensitive testing.
- **Hosted Free Tiers (`gemini`, `groq`, `openrouter`)**: Always review each vendor's current free-tier data logging/training terms in [AI-SAFETY-POLICY.md](AI-SAFETY-POLICY.md) before enabling in production, and surface clear AI boundaries to users.
