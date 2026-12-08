# Phase 5 Plan: AI Wellness Companion & Safety Architecture

## Scope

Implement the privacy-first, safety-gated AI Companion inside `/app/companion`, strictly enforcing server-side provider keys, explicit-only failover, per-user and global quotas, multi-language pre/post safety filtering (English, Hindi, Marathi, Hinglish), separated opt-in AI memory, and comprehensive safety/RLS verification.

## Deliverables

1. **Documentation & Policy**:
   - `docs/AI-SAFETY-POLICY.md`: Document provider data retention/training policies (Ollama local, Groq zero-training free tier, OpenRouter filterable free models, Gemini free tier), safest free-tier recommendation, crisis workflow, prompt-injection & anti-dependency safeguards, and memory separation.
2. **Database & RLS (`supabase/migrations/202612080003_ai_companion_rls.sql`)**:
   - `public.ai_chat_sessions`, `public.ai_chat_messages`, and `public.ai_daily_quotas` with Row Level Security (`auth.uid() = user_id` ONLY—zero admin, student, or psychologist read access).
3. **AI Provider Layer (`src/modules/ai/`)**:
   - `AIProvider` interface with concrete server-side adapters for **Gemini**, **Groq**, **OpenRouter**, and **Ollama**.
   - **Explicit-only failover**: only swaps to providers listed in `AI_FAILOVER_PROVIDERS`; otherwise returns graceful outage state.
   - Sliding daily per-user and global request quotas (`AI_USER_DAILY_QUOTA`, `AI_GLOBAL_DAILY_QUOTA`).
   - Pre-model & post-model safety filter (`src/modules/ai/safety.ts`) handling crisis (`en`, `hi`, `mr`, `hinglish`), abuse, prompt injection, privacy probing, diagnosis requests, medication requests, and dependency-seeking.
4. **Companion API & `/app/companion` UI**:
   - Streaming chat endpoint (`/api/app/companion`) with `"delete all my chats"`, separate opt-in memory controls (`/api/app/privacy`), crisis banner reading `config/crisis-resources.json` (`VERIFY_BEFORE_LAUNCH` preserved), and graceful outage/quota fallbacks.
5. **Testing**:
   - Automated unit/safety test suite covering normal chat, 4-language suicidal ideation, self-harm, abuse, diagnosis, medication, prompt injection, privacy probing, dependency, memory opt-in/delete, explicit-only failover, quotas, outage, and RLS isolation, plus Playwright E2E + responsive browser verification.
