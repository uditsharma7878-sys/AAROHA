# Security Plan (`docs/SECURITY.md`)

- **Dual Enforcement**: Every sensitive action checks `src/modules/rbac` permissions on the server **and** relies on Postgres Row Level Security (`public.auth_has_permission`).
- **Sensitive Record Isolation**: User journals, mood logs, AI chats, AI memories, and assessment answers (Phase 3) are owner-only (`auth.uid() = user_id`). Admins, students, and interns have zero read access.
- **Internship Document Privacy (Phase 7)**: Uploaded academic verification files live in a private `internship-documents` bucket (`public = false`, <= 5 MB, PDF/PNG/JPEG magic-byte verified), accessible only to the owning applicant and reviewers with `admin.reviews.decide` via short-lived signed URLs.
- **Professional Verification & Double-Booking Guard (Phase 8)**: Credential and identity documents live in a private `professional-documents` bucket (`public = false`, signed URLs only). Pending, rejected, or suspended profiles are hidden via RLS. Appointments enforce explicit `session_confidentiality` consent and a Postgres `btree_gist` `EXCLUDE USING gist` constraint preventing double-bookings.
- **Break-Glass Procedure**: Exceptional access (e.g., legal mandate or imminent safety escalation) requires `super_admin`, documented justification, and immutable `audit_logs` recording.
- **Validation & Headers**: All inputs validated with Zod; security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, CSP) applied via middleware/Next config.
- **Secret Hygiene**: Secrets live only in `.env.local` and host/Supabase secret stores; `.env.example` holds placeholders only.
