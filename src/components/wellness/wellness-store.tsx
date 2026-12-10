"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import type {
  AssessmentKey,
  AssessmentSnapshot,
  CheckInSnapshot,
  MoodSnapshot,
  ReflectionBand,
  WellnessResourceItem,
} from "@/modules/wellness";

export interface JournalEntryItem {
  id: string;
  title: string;
  content: string;
  moodEntryId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WellnessCheckInItem extends CheckInSnapshot {
  id: string;
  intentionNote: string;
}

export interface WellnessMoodItem extends MoodSnapshot {
  note: string;
}

export interface WellnessAssessmentItem extends AssessmentSnapshot {
  id: string;
  totalScore: number;
}

interface PreviewPersistedState {
  checkIns: WellnessCheckInItem[];
  moods: WellnessMoodItem[];
  journals: JournalEntryItem[];
  assessments: WellnessAssessmentItem[];
  aiMemoryOptIn: boolean;
}

interface WellnessContextValue {
  mode: "supabase" | "local_preview";
  loading: boolean;
  displayName: string;
  checkIns: WellnessCheckInItem[];
  moods: WellnessMoodItem[];
  journals: JournalEntryItem[];
  assessments: WellnessAssessmentItem[];
  resources: WellnessResourceItem[];
  aiMemoryOptIn: boolean;
  appointmentsEnabled: boolean;
  saveCheckIn: (
    input: Omit<WellnessCheckInItem, "id" | "checkInDate"> & {
      checkInDate?: string;
    }
  ) => Promise<void>;
  addMood: (input: {
    moodScore: number;
    emotionTags: string[];
    note: string;
  }) => Promise<void>;
  deleteMood: (id: string) => Promise<void>;
  createJournal: (input: {
    title: string;
    content: string;
    moodEntryId: string | null;
    tags: string[];
  }) => Promise<void>;
  updateJournal: (input: {
    id: string;
    title: string;
    content: string;
    moodEntryId: string | null;
    tags: string[];
  }) => Promise<void>;
  deleteJournal: (id: string) => Promise<void>;
  submitAssessment: (
    assessmentKey: AssessmentKey,
    answers: Record<string, number>
  ) => Promise<WellnessAssessmentItem | null>;
  setAiMemoryOptIn: (enabled: boolean) => Promise<void>;
  wipeAiMemory: () => Promise<void>;
  clearLocalPreview: () => void;
}

const PREVIEW_STORAGE_KEY = "aaroh_wellness_preview_v1";

const DEFAULT_PREVIEW_STATE: PreviewPersistedState = {
  checkIns: [],
  moods: [],
  journals: [],
  assessments: [],
  aiMemoryOptIn: false,
};

const WellnessContext = React.createContext<WellnessContextValue | null>(null);

export function WellnessPortalProvider({
  mode,
  displayName,
  initialAiMemoryOptIn,
  appointmentsEnabled,
  children,
}: {
  mode: "supabase" | "local_preview";
  displayName: string;
  initialAiMemoryOptIn: boolean;
  appointmentsEnabled: boolean;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const [loading, setLoading] = React.useState(true);
  const [checkIns, setCheckIns] = React.useState<WellnessCheckInItem[]>([]);
  const [moods, setMoods] = React.useState<WellnessMoodItem[]>([]);
  const [journals, setJournals] = React.useState<JournalEntryItem[]>([]);
  const [assessments, setAssessments] = React.useState<
    WellnessAssessmentItem[]
  >([]);
  const [resources, setResources] = React.useState<WellnessResourceItem[]>([]);
  const [aiMemoryOptIn, setAiMemoryState] =
    React.useState(initialAiMemoryOptIn);

  const persistPreview = React.useCallback(
    (next: PreviewPersistedState) => {
      if (mode !== "local_preview" || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    },
    [mode]
  );

  React.useEffect(() => {
    let active = true;

    async function load() {
      try {
        const resRes = await fetch(`/api/app/resources?locale=${locale}`);
        const resJson = (await resRes.json()) as {
          items?: WellnessResourceItem[];
        };
        if (active && resJson.items) {
          setResources(resJson.items);
        }

        if (mode === "local_preview") {
          try {
            const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
            if (raw && active) {
              const saved = JSON.parse(raw) as Partial<PreviewPersistedState>;
              setCheckIns(saved.checkIns ?? []);
              setMoods(saved.moods ?? []);
              setJournals(saved.journals ?? []);
              setAssessments(saved.assessments ?? []);
              setAiMemoryState(Boolean(saved.aiMemoryOptIn));
            }
          } catch {
            // Ignore malformed local storage
          }
          if (active) setLoading(false);
          return;
        }

        const [ciR, mR, jR, aR, pR] = await Promise.all([
          fetch("/api/app/check-ins"),
          fetch("/api/app/moods"),
          fetch("/api/app/journals"),
          fetch("/api/app/assessments"),
          fetch("/api/app/privacy"),
        ]);

        const [ciJ, mJ, jJ, aJ, pJ] = await Promise.all([
          ciR.json(),
          mR.json(),
          jR.json(),
          aR.json(),
          pR.json(),
        ]);

        if (!active) return;
        setCheckIns((ciJ.items as WellnessCheckInItem[]) ?? []);
        setMoods((mJ.items as WellnessMoodItem[]) ?? []);
        setJournals((jJ.items as JournalEntryItem[]) ?? []);
        setAssessments((aJ.items as WellnessAssessmentItem[]) ?? []);
        setAiMemoryState(Boolean(pJ.aiMemoryOptIn));
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [locale, mode]);

  const saveCheckIn: WellnessContextValue["saveCheckIn"] = async (input) => {
    const res = await fetch("/api/app/check-ins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      item?: WellnessCheckInItem;
    };
    if (res.ok && json.ok && json.item) {
      const savedItem = json.item;
      const nextList = [
        savedItem,
        ...checkIns.filter((c) => c.checkInDate !== savedItem.checkInDate),
      ];
      setCheckIns(nextList);
      persistPreview({
        checkIns: nextList,
        moods,
        journals,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const addMood: WellnessContextValue["addMood"] = async (input) => {
    const res = await fetch("/api/app/moods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      item?: WellnessMoodItem;
    };
    if (res.ok && json.ok && json.item) {
      const nextList = [json.item, ...moods];
      setMoods(nextList);
      persistPreview({
        checkIns,
        moods: nextList,
        journals,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const deleteMood: WellnessContextValue["deleteMood"] = async (id) => {
    const res = await fetch(`/api/app/moods?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const nextList = moods.filter((m) => m.id !== id);
      setMoods(nextList);
      persistPreview({
        checkIns,
        moods: nextList,
        journals,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const createJournal: WellnessContextValue["createJournal"] = async (
    input
  ) => {
    const res = await fetch("/api/app/journals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      item?: JournalEntryItem;
    };
    if (res.ok && json.ok && json.item) {
      const nextList = [json.item, ...journals];
      setJournals(nextList);
      persistPreview({
        checkIns,
        moods,
        journals: nextList,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const updateJournal: WellnessContextValue["updateJournal"] = async (
    input
  ) => {
    const res = await fetch("/api/app/journals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      item?: JournalEntryItem;
    };
    if (res.ok && json.ok && json.item) {
      const updated = json.item;
      const nextList = journals.map((j) =>
        j.id === updated.id ? { ...j, ...updated } : j
      );
      setJournals(nextList);
      persistPreview({
        checkIns,
        moods,
        journals: nextList,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const deleteJournal: WellnessContextValue["deleteJournal"] = async (id) => {
    const res = await fetch(`/api/app/journals?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const nextList = journals.filter((j) => j.id !== id);
      setJournals(nextList);
      persistPreview({
        checkIns,
        moods,
        journals: nextList,
        assessments,
        aiMemoryOptIn,
      });
    }
  };

  const submitAssessment: WellnessContextValue["submitAssessment"] = async (
    assessmentKey,
    answers
  ) => {
    const res = await fetch("/api/app/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assessmentKey, answers }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      item?: WellnessAssessmentItem & { band: ReflectionBand };
    };
    if (res.ok && json.ok && json.item) {
      const nextList = [json.item, ...assessments];
      setAssessments(nextList);
      persistPreview({
        checkIns,
        moods,
        journals,
        assessments: nextList,
        aiMemoryOptIn,
      });
      return json.item;
    }
    return null;
  };

  const setAiMemoryOptIn: WellnessContextValue["setAiMemoryOptIn"] = async (
    enabled
  ) => {
    const previous = aiMemoryOptIn;
    setAiMemoryState(enabled);
    const res = await fetch("/api/app/privacy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiMemoryOptIn: enabled }),
    });
    if (res.ok) {
      persistPreview({
        checkIns,
        moods,
        journals,
        assessments,
        aiMemoryOptIn: enabled,
      });
    } else {
      setAiMemoryState(previous);
    }
  };

  const wipeAiMemory = async () => {
    await fetch("/api/app/privacy", { method: "DELETE" });
  };

  const clearLocalPreview = () => {
    setCheckIns([]);
    setMoods([]);
    setJournals([]);
    setAssessments([]);
    setAiMemoryState(false);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(PREVIEW_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    persistPreview(DEFAULT_PREVIEW_STATE);
  };

  return (
    <WellnessContext.Provider
      value={{
        mode,
        loading,
        displayName,
        checkIns,
        moods,
        journals,
        assessments,
        resources,
        aiMemoryOptIn,
        appointmentsEnabled,
        saveCheckIn,
        addMood,
        deleteMood,
        createJournal,
        updateJournal,
        deleteJournal,
        submitAssessment,
        setAiMemoryOptIn,
        wipeAiMemory,
        clearLocalPreview,
      }}
    >
      {children}
    </WellnessContext.Provider>
  );
}

export function useWellnessStore(): WellnessContextValue {
  const ctx = React.useContext(WellnessContext);
  if (!ctx) {
    throw new Error(
      "useWellnessStore must be used inside WellnessPortalProvider"
    );
  }
  return ctx;
}
