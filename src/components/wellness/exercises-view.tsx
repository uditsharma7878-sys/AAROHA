"use client";

import * as React from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PracticeKey = "calm478" | "box4444" | "grounding54321";

const PRACTICES: Record<
  PracticeKey,
  {
    phases: ReadonlyArray<{
      labelKey: "inhale" | "hold" | "exhale" | "rest";
      seconds: number;
    }>;
  }
> = {
  calm478: {
    phases: [
      { labelKey: "inhale", seconds: 4 },
      { labelKey: "hold", seconds: 7 },
      { labelKey: "exhale", seconds: 8 },
    ],
  },
  box4444: {
    phases: [
      { labelKey: "inhale", seconds: 4 },
      { labelKey: "hold", seconds: 4 },
      { labelKey: "exhale", seconds: 4 },
      { labelKey: "rest", seconds: 4 },
    ],
  },
  grounding54321: {
    phases: [
      { labelKey: "inhale", seconds: 5 },
      { labelKey: "exhale", seconds: 5 },
    ],
  },
};

export function ExercisesView() {
  const t = useTranslations("wellnessApp.exercises");
  const reducedMotion = useReducedMotionPref();

  const [practiceKey, setPracticeKey] = React.useState<PracticeKey>("calm478");
  const [running, setRunning] = React.useState(false);
  const [phaseIndex, setPhaseIndex] = React.useState(0);
  const [secondsLeft, setSecondsLeft] = React.useState(4);
  const [cycles, setCycles] = React.useState(0);

  const phases = PRACTICES[practiceKey].phases;
  const activePhase = phases[phaseIndex] ?? phases[0]!;

  const resetPractice = React.useCallback(
    (nextKey: PracticeKey = practiceKey) => {
      setRunning(false);
      setPhaseIndex(0);
      setSecondsLeft(PRACTICES[nextKey].phases[0]!.seconds);
      setCycles(0);
    },
    [practiceKey]
  );

  React.useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (phaseIndex + 1) % phases.length;
        if (nextIdx === 0) {
          setCycles((c) => c + 1);
        }
        setPhaseIndex(nextIdx);
        return phases[nextIdx]!.seconds;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running, phaseIndex, phases]);

  const circleScale =
    reducedMotion || !running
      ? 1
      : activePhase.labelKey === "inhale"
        ? 1.18
        : activePhase.labelKey === "hold"
          ? 1.18
          : 0.88;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("pageSubtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["calm478", "box4444", "grounding54321"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setPracticeKey(key);
              resetPractice(key);
            }}
            aria-pressed={practiceKey === key}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              practiceKey === key
                ? "border-[#135e50] bg-[#135e50] text-white"
                : "border-stone-300 bg-white text-[#090d12] hover:bg-stone-50"
            }`}
          >
            {t(`modes.${key}.title`)}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-stone-200 bg-white lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl font-semibold">
                {t(`modes.${practiceKey}.title`)}
              </CardTitle>
              <Badge variant="neutral">
                {t("cyclesCompleted", { count: cycles })}
              </Badge>
            </div>
            <CardDescription>{t(`modes.${practiceKey}.desc`)}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-6 py-6">
            <div className="relative flex h-56 w-56 items-center justify-center">
              <div
                aria-hidden="true"
                style={{
                  transform: `scale(${circleScale})`,
                  transition: reducedMotion
                    ? "none"
                    : "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="flex h-44 w-44 items-center justify-center rounded-full border-4 border-[#135e50]/35 bg-[#e8f4f1]"
              />
              <div className="absolute text-center">
                <p className="text-xs font-semibold tracking-wider text-[#135e50] uppercase">
                  {t(`phases.${activePhase.labelKey}`)}
                </p>
                <p className="mt-1 font-mono text-4xl font-semibold text-[#090d12]">
                  {secondsLeft}s
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="gap-2"
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>{t("pause")}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{t("start")}</span>
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => resetPractice()}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t("reset")}</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-stone-200 bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {t("groundingChecklistTitle")}
            </CardTitle>
            <CardDescription>{t("groundingChecklistDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-[#253342]">
              <li className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3">
                {t("steps.s5")}
              </li>
              <li className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3">
                {t("steps.s4")}
              </li>
              <li className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3">
                {t("steps.s3")}
              </li>
              <li className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3">
                {t("steps.s2")}
              </li>
              <li className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3">
                {t("steps.s1")}
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
