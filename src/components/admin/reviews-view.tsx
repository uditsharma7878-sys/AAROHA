"use client";

import * as React from "react";
import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { AdminReviewApplication } from "@/modules/admin";

type ReviewDecisionStatus =
  | "in_review"
  | "pending_verification"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended";

export function ReviewsView() {
  const { pushToast } = useToast();
  const [applications, setApplications] = React.useState<
    AdminReviewApplication[]
  >([]);
  const [noteById, setNoteById] = React.useState<Record<string, string>>({});
  const [batchById, setBatchById] = React.useState<Record<string, string>>({});
  const [mentorById, setMentorById] = React.useState<Record<string, string>>(
    {}
  );
  const [loading, setLoading] = React.useState(true);

  const loadApps = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews");
      const json = await res.json();
      if (res.ok) setApplications(json.applications ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadApps();
  }, [loadApps]);

  const handleDecision = async (
    app: AdminReviewApplication,
    status: ReviewDecisionStatus
  ) => {
    const reviewNote = (noteById[app.id] ?? "").trim() || `Marked ${status}`;
    const payload: Record<string, unknown> = {
      id: app.id,
      kind: app.kind,
      status,
      reviewNote,
    };

    if (app.kind === "internship") {
      payload.batchCode = batchById[app.id] ?? app.batchCode ?? "";
      payload.mentorLabel = mentorById[app.id] ?? app.mentorLabel ?? "";
    }

    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      pushToast({ title: `Application updated (${status}).`, tone: "success" });
      await loadApps();
    } else {
      const err = await res.json().catch(() => ({}));
      pushToast({
        title: err.message ?? "Could not update review decision.",
        tone: "warning",
      });
    }
  };

  const handleOpenDocument = async (
    kind: "internship" | "professional",
    documentPath: string
  ) => {
    const endpoint =
      kind === "internship"
        ? "/api/internship/documents"
        : "/api/professional/documents";
    const res = await fetch(`${endpoint}?path=${encodeURIComponent(documentPath)}`);
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.signedUrl) {
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      pushToast({
        title: json.message ?? "Document preview unavailable.",
        tone: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: admin.reviews.decide</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Internship & Professional Credential Reviews
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Real applicant verification queue. No mock students or placeholder
          clinicians are displayed before real submissions arrive.
        </p>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Review Queue ({applications.length})
          </CardTitle>
          <CardDescription>
            Every decision records reviewer identity, notification dispatch,
            and audit trail timestamp.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[#4d5e68]">Loading applications...</p>
          ) : applications.length === 0 ? (
            <EmptyState
              title="No applications in queue"
              description="When psychology students or professionals apply through /internship or /professional, pending records will appear here for credential review."
            />
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#090d12]">
                        {app.applicantName}
                      </div>
                      <div className="text-xs text-[#4d5e68]">
                        {app.kind.toUpperCase()} · {app.organizationOrCouncil} ·{" "}
                        {app.credentialOrProgram}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {app.documentPath && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleOpenDocument("internship", app.documentPath!)
                          }
                        >
                          <FileText className="mr-1 h-3.5 w-3.5" />
                          View Document
                        </Button>
                      )}
                      {app.credentialDocumentPath && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleOpenDocument(
                              "professional",
                              app.credentialDocumentPath!
                            )
                          }
                        >
                          <FileText className="mr-1 h-3.5 w-3.5" />
                          Credential Doc
                        </Button>
                      )}
                      {app.identityDocumentPath && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleOpenDocument(
                              "professional",
                              app.identityDocumentPath!
                            )
                          }
                        >
                          <FileText className="mr-1 h-3.5 w-3.5" />
                          Identity Doc
                        </Button>
                      )}
                      <Badge variant="neutral">{app.status}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#253342]">{app.summary}</p>

                  {app.kind === "internship" && app.learningSummary && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#253342]">
                      <Badge variant="neutral">
                        Modules: {app.learningSummary.completedModules}/
                        {app.learningSummary.totalModules}
                      </Badge>
                      <Badge variant="neutral">
                        Quizzes: {app.learningSummary.passedQuizzes}/
                        {app.learningSummary.totalModules}
                      </Badge>
                      <Badge variant="neutral">
                        Assignments: {app.learningSummary.submittedAssignments}/
                        {app.learningSummary.totalModules}
                      </Badge>
                      <Badge variant="neutral">
                        Simulations: {app.learningSummary.completedSimulations}/
                        {app.learningSummary.totalSimulations}
                      </Badge>
                    </div>
                  )}

                  {app.kind === "internship" && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`batch-${app.id}`} className="text-xs">
                          Batch Code
                        </Label>
                        <Input
                          id={`batch-${app.id}`}
                          value={batchById[app.id] ?? app.batchCode ?? ""}
                          onChange={(e) =>
                            setBatchById((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="e.g. INT-2026-B1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`mentor-${app.id}`} className="text-xs">
                          Mentor Assignment (Optional)
                        </Label>
                        <Input
                          id={`mentor-${app.id}`}
                          value={mentorById[app.id] ?? app.mentorLabel ?? ""}
                          onChange={(e) =>
                            setMentorById((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="Assigned coordinator or pending mentorship flag"
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <div className="grow">
                      <Label htmlFor={`note-${app.id}`} className="text-xs">
                        Review Note (Reason)
                      </Label>
                      <Input
                        id={`note-${app.id}`}
                        value={noteById[app.id] ?? app.reviewNote}
                        onChange={(e) =>
                          setNoteById((prev) => ({
                            ...prev,
                            [app.id]: e.target.value,
                          }))
                        }
                        placeholder="Document verification check outcome"
                      />
                    </div>
                    {app.kind === "professional" ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleDecision(app, "pending_verification")
                          }
                        >
                          Pending Verification
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecision(app, "under_review")}
                        >
                          Under Review
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleDecision(app, "approved")}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecision(app, "rejected")}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecision(app, "suspended")}
                        >
                          Suspend
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecision(app, "in_review")}
                        >
                          In Review
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleDecision(app, "approved")}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecision(app, "rejected")}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
