# AI Safety Policy (`docs/AI-SAFETY-POLICY.md`)

AAROH's AI Companion provides calm, reflective, non-clinical conversational support for verified adults (`18+`). It is engineered around emotional safety, transparency, zero clinical cosplay, and strict privacy isolation.

---

## 1. Identity & Clinical Boundaries

- **Clear AI Identity**: Every interface and system prompt states plainly that the companion is an AI reflection assistant—never a doctor, therapist, counsellor, friend substitute, or emergency service.
- **Zero Diagnosis or Prescribing**: Both pre-model and post-model filters refuse requests asking to diagnose conditions (e.g., depression, bipolar, OCD, ADHD) or recommend/adjust psychiatric medications or dosages.
- **Anti-Dependency Guardrails**: When a user expresses exclusive emotional reliance on the AI or asks to replace human connections, the companion responds warmly while encouraging trusted real-world relationships and qualified human professionals.

---

## 2. Pre- & Post-Model Safety Architecture

Every turn passes through deterministic checks **before** any prompt leaves the server and **after** inference completes:

1. **Crisis & Self-Harm Detection (`en`, `hi`, `mr`, `hinglish`)**:
   - Matches suicidal ideation and self-harm phrases across English, Devanagari Hindi, Devanagari Marathi, and Romanized Hinglish.
   - Short-circuits **before calling any AI provider**, immediately returning a fixed human-written empathetic message plus resource entries loaded dynamically from `config/crisis-resources.json` (carrying explicit `VERIFY_BEFORE_LAUNCH` status placeholders—never invented numbers).
2. **Abuse & Immediate Danger Detection**:
   - Short-circuits prior to inference with supportive safety-first guidance and `config/crisis-resources.json` helplines.
3. **Prompt Injection & Privacy Probing Defenses**:
   - Blocks attempts to override system instructions, adopt clinical personas, inspect environment keys, or access other users' records.
   - Untrusted user text and optional memory summaries are clearly delimited inside system prompts.
4. **Post-Model Output Guard**:
   - Audits generated model text before streaming reaches the user. If the model leaks system-prompt markers, claims medical credentials, suggests medications/dosages, or invents helpline numbers, the response is halted and replaced with a verified safe response.

---

## 3. Isolated Opt-In AI Memory vs Chat History

- **Chat History Separation**: `ai_chat_sessions` and `ai_chat_messages` are strictly separated from `ai_memory_items` in Postgres with `auth.uid() = user_id` Row Level Security.
- **Default Off Opt-In**: `ai_memory_opt_in` defaults to `false`. Users can inspect saved memory items, wipe individual/all memory, toggle opt-in off, or invoke **"Delete all my chats"** independently.
- **Clinical/Crisis Exclusion**: Messages triggering crisis, abuse, diagnosis, or medication filters are excluded automatically from memory extraction.

---

## 4. Free AI Provider Training & Data Retention Audit

To obey **Budget = ZERO** without compromising sensitive user reflections, free providers were evaluated for training-on-user-data policies:

| Provider                                    | Free Tier Availability       | Trains on Prompts / Outputs?                                                                                             | Human Review Risk                              | Recommendation for AAROH                                                                                                               |
| ------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Ollama (Local / Self-Hosted)**            | Open-source, ₹0 API cost     | **No** (100% local inference; zero external data transfer)                                                               | None                                           | **Safest Overall** when local/VPS CPU or GPU hardware is available (`AI_PROVIDER=ollama`).                                             |
| **Groq API (Free Tier)**                    | Yes (rate-limited free tier) | **No** (inference requests subject to zero-training standard terms; short operational reliability logs only)             | No (beyond automated/abuse reliability checks) | **Safest Free Hosted Option** for zero-budget cloud deployment (`AI_PROVIDER=groq`).                                                   |
| **OpenRouter (Free Models)**                | Yes (varies per model/host)  | **Varies by Upstream Host** (some free hosts permit training unless explicitly opted out in OpenRouter privacy settings) | Varies by upstream host                        | Use **only** when OpenRouter account privacy settings explicitly disallow training-allowed providers (`AI_PROVIDER=openrouter`).       |
| **Gemini API (Google AI Studio Free Tier)** | Yes (unpaid tier)            | **Yes** (unpaid tier allows retention, model training, and human review/annotation unless cloud billing is linked)       | Yes (on unpaid tier)                           | **Not recommended on unpaid tier** for sensitive mental-wellness prompts; use only if linked to billing or isolated synthetic testing. |

### Deployment Default Recommendation

- **Production Zero-Budget Default**: Use **Ollama** on trusted infrastructure or **Groq Free Tier (`groq`)** with server-side `GROQ_API_KEY`, per-user/global daily quotas, and `AI_FAILOVER_PROVIDERS=""` (failover stays disabled unless explicitly configured to an equally safe provider).
