# Phase 7 Plan: /internship Portal (Students, Applications, Fictional Simulations & Certificates)

## Scope

Implement the `/internship` psychology student and internship portal backed by strict permission checks, private document storage, admin review integration (`batch_code`, mentor assignment, progress tracking), structured learning modules and quizzes, 100% fictional ethical case simulations, moderated peer community, honest portfolio, and flag-gated mentorship/certificates with public certificate verification.

## Deliverables

1. **Database Migration & Private Storage (`supabase/migrations/202612080005_internship_portal_rls.sql`)**:
   - Extend `internship_applications` with minimal academic metadata (`year_of_study`, `document_path`, `document_mime`, `document_size_bytes`, `batch_code`, `mentor_label`).
   - Create private Supabase Storage bucket `internship-documents` (`public = false`, 5 MB max, PDF/PNG/JPEG) with owner + reviewer `storage.objects` policies.
   - Create RLS-protected tables: `internship_notifications`, `internship_module_progress`, `internship_assignment_submissions`, `internship_simulation_attempts`, `internship_community_posts`, `internship_community_comments`, `internship_community_reactions`, and `internship_certificates`.
   - Zero access from any student or intern role to real user journals, moods, assessments, or AI chat/memory tables.
2. **Backend Modules (`src/modules/internship/`) & Auth Helper (`src/lib/supabase/internship-auth.ts`)**:
   - Document upload validator (strict MIME allowlist, size limit `<= 5 MB`, safe storage key sanitization, magic-byte signature verification).
   - Structured 4-module curriculum (reading/video links, graded quizzes, assignment prompts) and 3 strictly fictional Indian case simulations with ethical decision trees and educational feedback.
   - Certificate eligibility engine enforcing completion of all modules, quizzes, assignments, and simulations, unique certificate ID generator (`AAROH-INT-YYYY-XXXXXX`), and non-accreditation disclaimer wording.
3. **API Routes (`src/app/api/internship/*`) & Admin Review Integration**:
   - `/api/internship/application` (submit, status tracking, notifications), `/api/internship/documents` (upload + short-lived signed URL retrieval), `/api/internship/learning` (modules, quiz grading, assignments, progress), `/api/internship/simulations` (submit ethical choices + feedback), `/api/internship/community` (topics, posts, comments, reactions, moderation reporting), `/api/internship/portfolio`, `/api/internship/certificates` (gated by `certificates` flag), plus public `/api/certificates/[code]`.
   - Extend `/api/admin/reviews` & `/admin/reviews` for accept/reject decisioning, batch assignment, mentor assignment, notification dispatch, and per-student learning progress tracking.
4. **UI Routes (`/internship/*`, `/verify-certificate/[code]`) & Translations (`en`, `hi`, `mr`)**:
   - Subtle, functional shell (`src/components/internship/internship-shell.tsx`) covering Overview/Application, Learning Modules, Fictional Case Simulations, Community, Portfolio, Mentorship (`mentorship` flag OFF honest state), and Certificates (`certificates` flag OFF honest state + verified certificate renderer when ON).
   - Public verification route `/verify-certificate/[code]` carrying explicit non-accreditation disclosure.
5. **Security & E2E Testing**:
   - Prove students (`internship_applicant`, `psychology_student`) cannot access real user journals, moods, assessments, AI chats/memory, `/admin/*` endpoints, or other students' uploaded application documents.
   - Verify document upload checks, quiz/simulation progress, certificate flag/eligibility rules, mentorship honest unavailable state, moderation reporting, and Playwright + browser QA.
