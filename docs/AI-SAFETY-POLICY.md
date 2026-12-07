# AI Safety Policy (`docs/AI-SAFETY-POLICY.md`)

- **Identity & Boundaries**: The AI companion always identifies as an AI, never diagnoses, prescribes, claims to be a clinician/emergency service, or encourages emotional dependency.
- **Pre & Post Crisis Filter**: Runs before and after inference across English, Hindi, Marathi, and Hinglish. Triggers deterministic human-written empathy + `config/crisis-resources.json` (`VERIFY_BEFORE_LAUNCH` placeholders until verified).
- **Memory Separation**: Opt-in only (`ai_memory_opt_in`), stored separately from chat transcripts, user-viewable and deletable, excludes clinical/crisis details by default.
- **Training Data Policy**: Free hosted AI providers (Gemini free tier, Groq, OpenRouter free models) have differing retention/training terms. Provider data-handling notes will be audited in Phase 3 before enabling user chat.
