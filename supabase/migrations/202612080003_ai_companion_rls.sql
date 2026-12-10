-- ============================================================================
-- AAROH Phase 5 Migration: AI Companion Chat History & Daily Quotas
--
-- SECURITY INVARIANT:
-- Chat transcripts (ai_chat_sessions, ai_chat_messages) remain strictly
-- isolated per user (auth.uid() = user_id) and separate from ai_memory_items.
-- Admins, students, interns, and psychologists have ZERO read access.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Reflection session'
    CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'hi', 'mr')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER ai_chat_sessions_set_updated_at
  BEFORE UPDATE ON public.ai_chat_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_chat_sessions_select_own"
  ON public.ai_chat_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "ai_chat_sessions_insert_own"
  ON public.ai_chat_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_chat_sessions_delete_own"
  ON public.ai_chat_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 6000),
  safety_flag text NOT NULL DEFAULT 'none' CHECK (
    safety_flag IN (
      'none',
      'crisis',
      'abuse',
      'diagnosis',
      'medication',
      'prompt_injection',
      'privacy_probing',
      'dependency',
      'outage'
    )
  ),
  provider text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ai_chat_messages_user_created_idx
  ON public.ai_chat_messages (user_id, created_at DESC);

ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_chat_messages_select_own"
  ON public.ai_chat_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "ai_chat_messages_insert_own"
  ON public.ai_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_chat_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "ai_chat_messages_delete_own"
  ON public.ai_chat_messages FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_daily_quotas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quota_date date NOT NULL DEFAULT (timezone('utc', now()))::date,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, quota_date)
);

CREATE TRIGGER ai_daily_quotas_set_updated_at
  BEFORE UPDATE ON public.ai_daily_quotas
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.ai_daily_quotas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_daily_quotas_select_own"
  ON public.ai_daily_quotas FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "ai_daily_quotas_insert_own"
  ON public.ai_daily_quotas FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_daily_quotas_update_own"
  ON public.ai_daily_quotas FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
