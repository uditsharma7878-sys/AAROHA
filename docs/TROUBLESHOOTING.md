# Troubleshooting Guide (`docs/TROUBLESHOOTING.md`)

## 1. Windows PowerShell: `npm.ps1 cannot be loaded`

- **Symptom**: Running `npm run dev` fails with `PSSecurityException` / `running scripts is disabled on this system`.
- **Fix**: Use `npm.cmd` and `npx.cmd` in PowerShell (e.g., `npm.cmd run dev`, `npm.cmd test`, `npm.cmd run test:e2e`), or run from Git Bash / Command Prompt.

## 2. Running Locally Without Supabase (`.env.local` Absent)

- **Behavior**: When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are blank, AAROH boots in **Local Preview Mode** (no fake clinicians or fake students are seeded; in-memory state resets on server restart).
- **Preview Role Switching**: To test role-scoped portals locally without Supabase, set the `aaroh_preview_role` cookie (`guest`, `adult_user`, `internship_applicant`, `psychology_student`, `verified_psychologist`, `admin`, `super_admin`) in browser DevTools or Playwright tests. When Supabase IS configured, preview cookies/headers are ignored completely.

## 3. AI Companion Shows `"AI Provider Currently Unavailable"`

- **Cause**: `AI_PROVIDER=ollama` is the default zero-cost setting, and local Ollama (`http://127.0.0.1:11434`) is not running or lacks `OLLAMA_MODEL` (`llama3.2`), or hosted free keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`) are not set in `.env.local`.
- **Fix**:
  - Start Ollama (`ollama serve` and `ollama pull llama3.2`), **or**
  - Set `AI_PROVIDER=groq` / `gemini` / `openrouter` with a valid free-tier key in `.env.local` and restart the dev server.
  - Note: Pre-model crisis detection and breathing/journaling fallbacks always work offline without an LLM.

## 4. Cannot Enable `appointments` Feature Flag (`409 NO_APPROVED_PROFESSIONALS`)

- **Cause**: By design (`AGENTS.md`), `appointments` cannot be turned ON until at least one real/test-fixture professional is `approved` and publicly listed.
- **Fix**: Submit an application in `/professional`, approve it in `/admin/reviews`, and then enable `appointments` in `/admin/flags`.

## 5. Double-Booking or Overlap Errors (`409 SLOT_ALREADY_BOOKED` / `SLOT_OVERLAP`)

- **Cause**: Postgres `btree_gist` exclusion constraints (`appointments_no_double_booking`, `availability_no_overlap`) and atomic reservation locks reject overlapping active time ranges.
- **Fix**: Choose a non-overlapping future time window or cancel/deactivate the conflicting slot first.

## 6. Playwright E2E Port 3000 Conflict or Build Mismatch

- **Cause**: An existing `next dev` server is running on port 3000, or `.next` was not rebuilt before `playwright test` (`playwright.config.ts` runs `npm.cmd run start -- --port 3000` with `reuseExistingServer: !process.env.CI`).
- **Fix**: Stop any running server on port 3000, run `npm.cmd run build`, and then run `npm.cmd run test:e2e`.
