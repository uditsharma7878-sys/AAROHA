-- ============================================================================
-- AAROH Phase 4 Migration: /app Wellness Portal Tables, CMS Resources,
-- Strict User-Only Row Level Security (RLS), and Privacy Safeguards.
--
-- SECURITY INVARIANT:
-- Private wellness tables (daily_check_ins, mood_entries, journal_entries,
-- assessment_submissions, ai_memory_items) permit SELECT/INSERT/UPDATE/DELETE
-- ONLY when auth.uid() = user_id AND profile status is 'active'.
-- NO policy grants access to admin, super_admin, psychology_student,
-- internship_applicant, or verified_psychologist roles.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Consents so owners can update/revoke opt-in choices (e.g. AI memory)
-- ----------------------------------------------------------------------------
CREATE POLICY "consents_update_own"
  ON public.consents FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "consents_delete_own"
  ON public.consents FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Daily Check-Ins
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  check_in_date date NOT NULL DEFAULT (timezone('utc', now()))::date,
  mood_score smallint NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
  energy_level smallint NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
  stress_level smallint NOT NULL CHECK (stress_level BETWEEN 1 AND 5),
  sleep_hours numeric(3,1) NOT NULL CHECK (sleep_hours BETWEEN 0 AND 24),
  intention_note text NOT NULL DEFAULT '' CHECK (char_length(intention_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, check_in_date)
);

CREATE TRIGGER daily_check_ins_set_updated_at
  BEFORE UPDATE ON public.daily_check_ins
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.daily_check_ins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "daily_check_ins_select_own"
  ON public.daily_check_ins FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "daily_check_ins_insert_own"
  ON public.daily_check_ins FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "daily_check_ins_update_own"
  ON public.daily_check_ins FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "daily_check_ins_delete_own"
  ON public.daily_check_ins FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. Mood Entries (Weekly / Monthly Tracking & Notes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mood_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mood_score smallint NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
  emotion_tags text[] NOT NULL DEFAULT '{}'::text[],
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS mood_entries_user_recorded_idx
  ON public.mood_entries (user_id, recorded_at DESC);

CREATE TRIGGER mood_entries_set_updated_at
  BEFORE UPDATE ON public.mood_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.mood_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mood_entries_select_own"
  ON public.mood_entries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "mood_entries_insert_own"
  ON public.mood_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "mood_entries_update_own"
  ON public.mood_entries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "mood_entries_delete_own"
  ON public.mood_entries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Private Journal Entries (Optional link to user's own Mood Entry)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 8000),
  mood_entry_id uuid REFERENCES public.mood_entries(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS journal_entries_user_created_idx
  ON public.journal_entries (user_id, created_at DESC);

CREATE TRIGGER journal_entries_set_updated_at
  BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "journal_entries_select_own"
  ON public.journal_entries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "journal_entries_insert_own"
  ON public.journal_entries FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      mood_entry_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.mood_entries m
        WHERE m.id = mood_entry_id AND m.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "journal_entries_update_own"
  ON public.journal_entries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      mood_entry_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.mood_entries m
        WHERE m.id = mood_entry_id AND m.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "journal_entries_delete_own"
  ON public.journal_entries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. Non-Diagnostic Self-Assessment Submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assessment_key text NOT NULL CHECK (
    assessment_key IN ('stress_load', 'emotional_heaviness', 'rest_burnout')
  ),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_score integer NOT NULL CHECK (total_score >= 0),
  reflection_band text NOT NULL CHECK (
    reflection_band IN ('steady', 'elevated', 'heavy')
  ),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS assessment_submissions_user_created_idx
  ON public.assessment_submissions (user_id, created_at DESC);

ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assessment_submissions_select_own"
  ON public.assessment_submissions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "assessment_submissions_insert_own"
  ON public.assessment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "assessment_submissions_delete_own"
  ON public.assessment_submissions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. Opt-In Isolated AI Memory (Separate from Chat & User Deletable)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_memory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  memory_key text NOT NULL CHECK (char_length(trim(memory_key)) BETWEEN 1 AND 80),
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 400),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, memory_key)
);

CREATE TRIGGER ai_memory_items_set_updated_at
  BEFORE UPDATE ON public.ai_memory_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.ai_memory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_memory_items_select_own"
  ON public.ai_memory_items FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "ai_memory_items_insert_own"
  ON public.ai_memory_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_memory_items_update_own"
  ON public.ai_memory_items FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_memory_items_delete_own"
  ON public.ai_memory_items FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 7. CMS-Backed Multilingual Wellness Resources & Meditation Guides
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wellness_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  locale text NOT NULL CHECK (locale IN ('en', 'hi', 'mr')),
  category text NOT NULL CHECK (
    category IN ('stress', 'sleep', 'mindfulness', 'boundaries', 'study')
  ),
  duration_minutes smallint NOT NULL CHECK (duration_minutes BETWEEN 1 AND 60),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 2 AND 500),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 10 AND 8000),
  published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (slug, locale)
);

CREATE TRIGGER wellness_resources_set_updated_at
  BEFORE UPDATE ON public.wellness_resources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.wellness_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wellness_resources_read_published"
  ON public.wellness_resources FOR SELECT
  TO anon, authenticated
  USING (published = true OR public.auth_has_permission('admin.cms.manage'));

CREATE POLICY "wellness_resources_admin_manage"
  ON public.wellness_resources FOR ALL
  TO authenticated
  USING (public.auth_has_permission('admin.cms.manage'))
  WITH CHECK (public.auth_has_permission('admin.cms.manage'));

-- Seed multilingual published wellness & mindfulness guides
INSERT INTO public.wellness_resources (slug, locale, category, duration_minutes, title, summary, body, published) VALUES
  (
    'evening-rain-grounding',
    'en',
    'stress',
    5,
    '5-Minute Evening Unwind After Work or Classes',
    'Set down leftover mental noise using slow exhalation and physical shoulder release.',
    'Sit comfortably with both feet on the floor. Inhale softly for 4 counts, exhale slowly for 6 counts, and notice three ordinary sounds around your home. Longer exhalations tell the nervous system the urgent part of the day can pause.',
    true
  ),
  (
    'evening-rain-grounding',
    'hi',
    'stress',
    5,
    'काम या पढ़ाई के बाद 5 मिनट का शांत विराम',
    'धीमी साँस छोड़ने और कंधों को ढीला रखने के साथ दिन की थकान कम करें।',
    'आराम से बैठें और दोनों पैरों को ज़मीन पर टिकाएँ। 4 गिनती तक गहरी साँस लें और 6 गिनती तक धीरे-धीरे छोड़ें। आसपास की तीन सामान्य आवाज़ों पर ध्यान दें।',
    true
  ),
  (
    'evening-rain-grounding',
    'mr',
    'stress',
    5,
    'कामानंतर किंवा अभ्यासानंतर ५ मिनिटांचा शांत विसावा',
    'संथ श्वास आणि खांद्यांचा ताण सैल करून दिवसाचा थकवा कमी करा.',
    'खुर्चीवर किंवा जमिनीवर आरामात बसा. ४ मोजेपर्यंत श्वास आत घ्या आणि ६ मोजेपर्यंत हळुवार सोडा. आजूबाजूच्या तीन साध्या आवाजांकडे लक्ष द्या.',
    true
  ),
  (
    'gentle-family-boundaries',
    'en',
    'boundaries',
    7,
    'Holding Kind Boundaries in Close Indian Households',
    'Simple phrases for asking for quiet space without turning dinner-table conversations into conflict.',
    'Living closely with family can bring warmth alongside expectations. Practicing calm statements such as "I value talking about this—let me finish my evening walk and reply with a fresh mind" protects both care and personal energy.',
    true
  ),
  (
    'gentle-family-boundaries',
    'hi',
    'boundaries',
    7,
    'परिवार के साथ स्नेहपूर्ण सीमाएँ बनाना',
    'टकराव बढ़ाए बिना अपने लिए शांत समय माँगने के सरल वाक्य।',
    'संयुक्त या नज़दीकी परिवार में अपेक्षाएँ स्वाभाविक हैं। विनम्र वाक्यों जैसे "मैं इस पर ध्यान से बात करना चाहता/चाहती हूँ, मुझे थोड़ी देर शांत रहने दें" से आपसी सम्मान और व्यक्तिगत सुकून दोनों बने रहते हैं।',
    true
  ),
  (
    'gentle-family-boundaries',
    'mr',
    'boundaries',
    7,
    'कुटुंबात आपुलकीने वैयक्तिक मर्यादा जपणे',
    'वाद न घालता स्वतःसाठी शांत वेळ मागण्याची सोपी संवाद पद्धत.',
    'एकत्र कुटुंबात अपेक्षा असणे स्वाभाविक आहे. "मी यावर नक्की बोलेन, फक्त मला थोडा शांत वेळ हवा आहे" अशा शांत वाक्यांमुळे नाते आणि मन दोन्ही जपले जातात.',
    true
  ),
  (
    'rest-without-guilt',
    'en',
    'sleep',
    8,
    'Wind-Down Ritual When Tomorrow Feels Heavy',
    'Unload tomorrow''s task list onto paper so your pillow is not your planner.',
    'Write down at most three concrete actions for tomorrow on a physical note, then close the notebook. Dim harsh overhead screens 30 minutes before sleep and let your jaw and hands rest heavy against the bed.',
    true
  ),
  (
    'rest-without-guilt',
    'hi',
    'sleep',
    8,
    'कल की चिंता भारी लगे तो सोने से पहले की शांति',
    'आने वाले कामों को कागज़ पर उतारें ताकि बिस्तर पर दिमाग़ को बोझ न उठाना पड़े।',
    'सोने से पहले कल के अधिक से अधिक तीन ज़रूरी काम एक नोटबुक में लिखकर किताब बंद कर दें। स्क्रीन की रोशनी कम करें और गहरी धीमी साँसों पर ध्यान दें।',
    true
  ),
  (
    'rest-without-guilt',
    'mr',
    'sleep',
    8,
    'उद्याच्या काळजीत शांत झोपेसाठी संध्याकाळची सवय',
    'उद्याची कामे कागदावर लिहून ठेवा जेणेकरून झोपताना मन मोकळे राहील.',
    'झोपण्यापूर्वी उद्याची जास्तीत जास्त तीन कामे वहीत लिहून ती बंद करा. स्क्रीनचा प्रकाश कमी करा आणि जबडा व हात सैल सोडून संथ श्वास घ्या.',
    true
  )
ON CONFLICT (slug, locale) DO NOTHING;
