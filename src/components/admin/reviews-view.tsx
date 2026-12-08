"use client";

import * as React from "react";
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

export function ReviewsView() {
  const { pushToast } = useToast();
  const [applications, setApplications] = React.useState<
    AdminReviewApplication[]
  >([]);
  const [noteById, setNoteById] = React.useState<Record<string, string>>({});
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
    status: "in_review" | "approved" | "verified" | "rejected"
  ) => {
    const reviewNote = (noteById[app.id] ?? "").trim() || `Marked ${status}`;
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: app.id,
        kind: app.kind,
        status,
        reviewNote,
      }),
    });
    if (res.ok) {
      pushToast({ title: `Application updated (${status}).`, tone: "success" });
      await loadApps();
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
            Every decision records reviewer identity and audit trail timestamp.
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
                    <Badge variant="neutral">{app.status}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-[#253342]">{app.summary}</p>
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <div className="grow">
                      <Label htmlFor={`note-${app.id}`} className="text-xs">
                        Review Note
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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDecision(app, "in_review")}
                    >
                      In Review
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleDecision(
                          app,
                          app.kind === "professional" ? "verified" : "approved"
                        )
                      }
                    >
                      {app.kind === "professional" ? "Verify" : "Approve"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDecision(app, "rejected")}
                    >
                      Reject
                    </Button>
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
