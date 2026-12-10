import type { ReflectionBand } from "./assessments";

export interface CheckInSnapshot {
  moodScore: number;
  energyLevel: number;
  stressLevel: number;
  sleepHours: number;
  checkInDate: string;
}

export interface MoodSnapshot {
  id: string;
  moodScore: number;
  emotionTags: string[];
  recordedAt: string;
}

export interface AssessmentSnapshot {
  assessmentKey: string;
  band: ReflectionBand;
  createdAt: string;
}

export interface WellnessRecommendation {
  id: string;
  actionHref:
    | "/app/exercises"
    | "/app/journal"
    | "/app/resources"
    | "/app/assessments"
    | "/crisis";
  reasonKey:
    | "first_check_in"
    | "high_stress"
    | "low_sleep"
    | "low_mood_trend"
    | "heavy_assessment"
    | "elevated_assessment"
    | "steady_journal";
  priority: "urgent" | "high" | "gentle";
}

/**
 * Computes transparent, data-grounded wellness recommendations strictly from
 * actual user check-ins, mood history, journals, and assessment reflections.
 * Never fabricates trends when data is empty.
 */
export function buildUserWellnessRecommendations(input: {
  checkIns: readonly CheckInSnapshot[];
  moods: readonly MoodSnapshot[];
  assessments: readonly AssessmentSnapshot[];
  journalCount: number;
}): WellnessRecommendation[] {
  const recs: WellnessRecommendation[] = [];

  if (input.checkIns.length === 0 && input.moods.length === 0) {
    recs.push({
      id: "rec-first-checkin",
      actionHref: "/app/exercises",
      reasonKey: "first_check_in",
      priority: "gentle",
    });
    return recs;
  }

  const latestAssessment = input.assessments[0];
  if (latestAssessment?.band === "heavy") {
    recs.push({
      id: "rec-heavy-referral",
      actionHref: "/crisis",
      reasonKey: "heavy_assessment",
      priority: "urgent",
    });
  } else if (latestAssessment?.band === "elevated") {
    recs.push({
      id: "rec-elevated-resources",
      actionHref: "/app/resources",
      reasonKey: "elevated_assessment",
      priority: "high",
    });
  }

  const latestCheckIn = input.checkIns[0];
  if (latestCheckIn && latestCheckIn.stressLevel >= 4) {
    recs.push({
      id: "rec-high-stress",
      actionHref: "/app/exercises",
      reasonKey: "high_stress",
      priority: "high",
    });
  }

  if (latestCheckIn && latestCheckIn.sleepHours < 6.5) {
    recs.push({
      id: "rec-low-sleep",
      actionHref: "/app/resources",
      reasonKey: "low_sleep",
      priority: "high",
    });
  }

  const recentMoods = input.moods.slice(0, 5);
  if (recentMoods.length >= 2) {
    const avgMood =
      recentMoods.reduce((sum, item) => sum + item.moodScore, 0) /
      recentMoods.length;
    if (avgMood <= 2.5) {
      recs.push({
        id: "rec-low-mood",
        actionHref: "/app/journal",
        reasonKey: "low_mood_trend",
        priority: "high",
      });
    }
  }

  if (recs.length === 0 && input.journalCount >= 0) {
    recs.push({
      id: "rec-steady-journal",
      actionHref: "/app/journal",
      reasonKey: "steady_journal",
      priority: "gentle",
    });
  }

  return recs.slice(0, 3);
}
