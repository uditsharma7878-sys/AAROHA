"use client";

import * as React from "react";
import { BookOpen, CheckCircle2, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type {
  AssignmentSubmissionRecord,
  ModuleProgressRecord,
} from "@/modules/internship/types";

interface ClientModule {
  id: string;
  order: number;
  title: string;
  durationMinutes: number;
  summary: string;
  objectives: string[];
  readingBody: string;
  referenceLinks: { label: string; url: string; note: string }[];
  quiz: {
    id: string;
    prompt: string;
    options: { id: string; label: string }[];
  }[];
  assignmentPrompt: string;
}

export function ModulesView() {
  const t = useTranslations("internshipPortal.modules");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [forbiddenMessage, setForbiddenMessage] = React.useState<string | null>(
    null
  );
  const [modules, setModules] = React.useState<ClientModule[]>([]);
  const [progress, setProgress] = React.useState<ModuleProgressRecord[]>([]);
  const [assignments, setAssignments] = React.useState<
    AssignmentSubmissionRecord[]
  >([]);
  const [quizAnswers, setQuizAnswers] = React.useState<
    Record<string, Record<string, string>>
  >({});
  const [quizFeedback, setQuizFeedback] = React.useState<
    Record<
      string,
      {
        score: number;
        total: number;
        passed: boolean;
        items: { questionId: string; correct: boolean; explanation: string }[];
      }
    >
  >({});
  const [assignmentDrafts, setAssignmentDrafts] = React.useState<
    Record<string, string>
  >({});

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/internship/learning");
      const json = await res.json();
      if (res.status === 403) {
        setForbiddenMessage(
          json.message ??
            "Structured learning modules unlock once your internship application is approved."
        );
        return;
      }
      if (res.ok) {
        setForbiddenMessage(null);
        setModules(json.modules ?? []);
        setProgress(json.progress ?? []);
        setAssignments(json.assignments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkReading = async (moduleId: string) => {
    const res = await fetch("/api/internship/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_reading", moduleId }),
    });
    if (res.ok) {
      pushToast({ title: t("toastReadingSaved"), tone: "success" });
      await loadData();
    }
  };

  const handleQuizSubmit = async (moduleId: string) => {
    const answers = quizAnswers[moduleId] ?? {};
    const res = await fetch("/api/internship/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_quiz", moduleId, answers }),
    });
    const json = await res.json();
    if (res.ok) {
      setQuizFeedback((prev) => ({
        ...prev,
        [moduleId]: {
          score: json.score,
          total: json.total,
          passed: json.passed,
          items: json.feedback ?? [],
        },
      }));
      pushToast({
        title: json.passed ? t("toastQuizPassed") : t("toastQuizRetry"),
        tone: json.passed ? "success" : "warning",
      });
      await loadData();
    }
  };

  const handleAssignmentSubmit = async (moduleId: string) => {
    const responseText = (assignmentDrafts[moduleId] ?? "").trim();
    const res = await fetch("/api/internship/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_assignment",
        moduleId,
        responseText,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      pushToast({ title: t("toastAssignmentSaved"), tone: "success" });
      await loadData();
    } else {
      pushToast({
        title: json.message ?? "Assignment must be at least 20 characters.",
        tone: "warning",
      });
    }
  };

  if (loading) {
    return <p className="text-sm text-[#4d5e68]">{t("loading")}</p>;
  }

  if (forbiddenMessage) {
    return (
      <Card className="border-amber-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lock className="h-5 w-5 text-amber-700" />
            {t("lockedTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[#253342]">
          {forbiddenMessage}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: internship.learn</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">
          {t("subtitle")}
        </p>
      </div>

      <div className="space-y-6">
        {modules.map((mod) => {
          const prog = progress.find((p) => p.moduleId === mod.id);
          const assignment = assignments.find((a) => a.moduleId === mod.id);
          const fb = quizFeedback[mod.id];

          return (
            <Card key={mod.id} className="border-stone-200 bg-white">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <BookOpen className="h-4 w-4 text-[#135e50]" />
                    {mod.title}
                  </CardTitle>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={prog?.readingCompleted ? "success" : "neutral"}>
                      {prog?.readingCompleted
                        ? t("readingDone")
                        : `${mod.durationMinutes} min`}
                    </Badge>
                    <Badge variant={prog?.quizPassed ? "success" : "neutral"}>
                      {prog?.quizPassed
                        ? `Quiz ${prog.quizScore}/${prog.quizTotal}`
                        : t("quizPending")}
                    </Badge>
                    <Badge variant={assignment ? "success" : "neutral"}>
                      {assignment ? t("assignmentDone") : t("assignmentPending")}
                    </Badge>
                  </div>
                </div>
                <CardDescription>{mod.summary}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4 text-sm text-[#253342]">
                  <p className="leading-relaxed">{mod.readingBody}</p>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-[#4d5e68]">
                    {mod.objectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs">
                    {mod.referenceLinks.map((ref) => (
                      <a
                        key={ref.label}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#135e50] underline"
                      >
                        {ref.label}
                      </a>
                    ))}
                  </div>
                  <div className="mt-4">
                    <Button
                      size="sm"
                      variant={prog?.readingCompleted ? "outline" : "default"}
                      onClick={() => handleMarkReading(mod.id)}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      {prog?.readingCompleted
                        ? t("readingDone")
                        : t("markReadingButton")}
                    </Button>
                  </div>
                </div>

                {/* Quiz */}
                <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
                  <div className="text-sm font-semibold text-[#090d12]">
                    {t("quizHeading")}
                  </div>
                  {mod.quiz.map((q) => (
                    <div key={q.id} className="space-y-1.5">
                      <div className="text-xs font-medium text-[#090d12]">
                        {q.prompt}
                      </div>
                      <div className="space-y-1">
                        {q.options.map((opt) => {
                          const selected = quizAnswers[mod.id]?.[q.id] === opt.id;
                          return (
                            <label
                              key={opt.id}
                              className="flex cursor-pointer items-start gap-2 rounded-lg border border-stone-200 px-3 py-2 text-xs text-[#253342] hover:bg-stone-50"
                            >
                              <input
                                type="radio"
                                name={`${mod.id}-${q.id}`}
                                checked={selected}
                                onChange={() =>
                                  setQuizAnswers((prev) => ({
                                    ...prev,
                                    [mod.id]: {
                                      ...(prev[mod.id] ?? {}),
                                      [q.id]: opt.id,
                                    },
                                  }))
                                }
                              />
                              <span>{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    onClick={() => handleQuizSubmit(mod.id)}
                  >
                    {t("submitQuizButton")}
                  </Button>

                  {fb && (
                    <Alert variant={fb.passed ? "success" : "warning"}>
                      <AlertTitle>
                        Quiz Result: {fb.score}/{fb.total}
                      </AlertTitle>
                      <AlertDescription>
                        <ul className="mt-1 space-y-1 text-xs">
                          {fb.items.map((item) => (
                            <li key={item.questionId}>
                              {item.correct ? "✓" : "✕"} {item.explanation}
                            </li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                {/* Assignment */}
                <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <Label htmlFor={`assign-${mod.id}`} className="text-xs font-semibold">
                    {t("assignmentHeading")}: {mod.assignmentPrompt}
                  </Label>
                  <Textarea
                    id={`assign-${mod.id}`}
                    rows={3}
                    value={
                      assignmentDrafts[mod.id] ?? assignment?.responseText ?? ""
                    }
                    onChange={(e) =>
                      setAssignmentDrafts((prev) => ({
                        ...prev,
                        [mod.id]: e.target.value,
                      }))
                    }
                    placeholder={t("assignmentPlaceholder")}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAssignmentSubmit(mod.id)}
                  >
                    {t("submitAssignmentButton")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
