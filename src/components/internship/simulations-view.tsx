"use client";

import * as React from "react";
import { Lock, Scale } from "lucide-react";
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

interface ClientSimulation {
  id: string;
  title: string;
  fictionalNotice: string;
  setting: string;
  vignette: string;
  dilemmaQuestion: string;
  options: { id: string; label: string }[];
}

interface ClientAttempt {
  id: string;
  simulationId: string;
  selectedOptionId: string;
  reflectionNote: string;
  isEthicalBestPractice: boolean;
  ethicsPrinciple: string;
  feedback: string;
  createdAt: string;
}

export function SimulationsView() {
  const t = useTranslations("internshipPortal.simulations");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [forbiddenMessage, setForbiddenMessage] = React.useState<string | null>(
    null
  );
  const [simulations, setSimulations] = React.useState<ClientSimulation[]>([]);
  const [attempts, setAttempts] = React.useState<ClientAttempt[]>([]);
  const [selectedBySim, setSelectedBySim] = React.useState<
    Record<string, string>
  >({});
  const [noteBySim, setNoteBySim] = React.useState<Record<string, string>>({});

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/internship/simulations");
      const json = await res.json();
      if (res.status === 403) {
        setForbiddenMessage(
          json.message ??
            "Fictional case simulations require approved psychology_student access."
        );
        return;
      }
      if (res.ok) {
        setForbiddenMessage(null);
        setSimulations(json.simulations ?? []);
        setAttempts(json.attempts ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (simulationId: string) => {
    const selectedOptionId = selectedBySim[simulationId];
    if (!selectedOptionId) {
      pushToast({ title: t("selectOptionFirst"), tone: "warning" });
      return;
    }

    const res = await fetch("/api/internship/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        simulationId,
        selectedOptionId,
        reflectionNote: noteBySim[simulationId] ?? "",
      }),
    });
    const json = await res.json();
    if (res.ok) {
      pushToast({
        title: json.attempt?.isEthicalBestPractice
          ? t("toastBestPractice")
          : t("toastFeedbackLogged"),
        tone: json.attempt?.isEthicalBestPractice ? "success" : "warning",
      });
      await loadData();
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
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">
          {t("subtitle")}
        </p>
      </div>

      <Alert variant="warning">
        <AlertTitle>{t("fictionalBannerTitle")}</AlertTitle>
        <AlertDescription>{t("fictionalBannerBody")}</AlertDescription>
      </Alert>

      <div className="space-y-6">
        {simulations.map((sim) => {
          const latestAttempt = attempts.find(
            (a) => a.simulationId === sim.id
          );

          return (
            <Card key={sim.id} className="border-stone-200 bg-white">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Scale className="h-4 w-4 text-[#135e50]" />
                    {sim.title}
                  </CardTitle>
                  <Badge
                    variant={
                      latestAttempt?.isEthicalBestPractice
                        ? "success"
                        : latestAttempt
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {latestAttempt
                      ? latestAttempt.isEthicalBestPractice
                        ? t("statusBestPractice")
                        : t("statusReviewed")
                      : t("statusNotAttempted")}
                  </Badge>
                </div>
                <CardDescription>
                  {sim.setting} · {sim.fictionalNotice}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4 text-sm text-[#253342]">
                  {sim.vignette}
                </div>

                <div className="text-sm font-semibold text-[#090d12]">
                  {sim.dilemmaQuestion}
                </div>

                <div className="space-y-2">
                  {sim.options.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex cursor-pointer items-start gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs text-[#253342] hover:bg-stone-50"
                    >
                      <input
                        type="radio"
                        name={`sim-${sim.id}`}
                        checked={selectedBySim[sim.id] === opt.id}
                        onChange={() =>
                          setSelectedBySim((prev) => ({
                            ...prev,
                            [sim.id]: opt.id,
                          }))
                        }
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <Label htmlFor={`sim-note-${sim.id}`} className="text-xs">
                    {t("reflectionLabel")}
                  </Label>
                  <Textarea
                    id={`sim-note-${sim.id}`}
                    rows={2}
                    value={noteBySim[sim.id] ?? ""}
                    onChange={(e) =>
                      setNoteBySim((prev) => ({
                        ...prev,
                        [sim.id]: e.target.value,
                      }))
                    }
                    placeholder={t("reflectionPlaceholder")}
                  />
                </div>

                <Button size="sm" onClick={() => handleSubmit(sim.id)}>
                  {t("submitButton")}
                </Button>

                {latestAttempt && (
                  <Alert
                    variant={
                      latestAttempt.isEthicalBestPractice ? "success" : "info"
                    }
                  >
                    <AlertTitle>{latestAttempt.ethicsPrinciple}</AlertTitle>
                    <AlertDescription>{latestAttempt.feedback}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
