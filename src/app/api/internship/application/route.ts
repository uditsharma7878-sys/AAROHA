import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  getLocalInternshipStore,
  internshipApplicationSchema,
  pushLocalInternshipNotification,
  syncLocalInternshipAppToAdminQueue,
  type InternshipApplicationRecord,
} from "@/modules/internship";

const patchActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_notification_read"),
    notificationId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("withdraw_application"),
    applicationId: z.string().uuid(),
  }),
]);

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.apply", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const adminStore = getLocalAdminStore();

    // Sync any status/batch/mentor changes made via /admin/reviews back to the applicant record
    const apps = store.applications
      .filter((a) => a.userId === actor.userId)
      .map((a) => {
        const adminRow = adminStore.internshipApps.find((row) => row.id === a.id);
        if (adminRow) {
          a.status = adminRow.status as InternshipApplicationRecord["status"];
          a.reviewNote = adminRow.reviewNote;
          a.reviewedAt = adminRow.reviewedAt;
        }
        return a;
      });

    const notifications = store.notifications.filter(
      (n) => n.userId === actor.userId
    );

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      roles: actor.roles,
      application: apps[0] ?? null,
      notifications,
      flags: {
        mentorship: adminStore.featureFlags.mentorship.enabled,
        certificates: adminStore.featureFlags.certificates.enabled,
      },
    });
  }

  const sb = actor.supabase;
  const [{ data: appRows }, { data: notifRows }, { data: flagRows }] =
    await Promise.all([
      sb
        .from("internship_applications")
        .select(
          "id, user_id, applicant_name, institution, degree_program, year_of_study, statement_summary, status, review_note, batch_code, mentor_label, document_path, document_mime, document_size_bytes, reviewed_at, created_at, updated_at"
        )
        .eq("user_id", actor.userId)
        .order("created_at", { ascending: false })
        .limit(1),
      sb
        .from("internship_notifications")
        .select("id, user_id, application_id, title, body, read_at, created_at")
        .eq("user_id", actor.userId)
        .order("created_at", { ascending: false })
        .limit(20),
      sb
        .from("feature_flags")
        .select("key, enabled")
        .in("key", ["mentorship", "certificates"]),
    ]);

  const flagMap = new Map((flagRows ?? []).map((f) => [f.key, f.enabled]));
  const row = appRows?.[0];
  const application: InternshipApplicationRecord | null = row
    ? {
        id: row.id,
        userId: row.user_id,
        applicantName: row.applicant_name,
        institution: row.institution,
        degreeProgram: row.degree_program,
        yearOfStudy: row.year_of_study,
        statementSummary: row.statement_summary,
        status: row.status,
        reviewNote: row.review_note,
        batchCode: row.batch_code,
        mentorLabel: row.mentor_label,
        documentPath: row.document_path,
        documentMime: row.document_mime,
        documentSizeBytes: row.document_size_bytes,
        reviewedAt: row.reviewed_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    : null;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    roles: actor.roles,
    application,
    notifications: (notifRows ?? []).map((n) => ({
      id: n.id,
      userId: n.user_id,
      applicationId: n.application_id,
      title: n.title,
      body: n.body,
      readAt: n.read_at,
      createdAt: n.created_at,
    })),
    flags: {
      mentorship: flagMap.get("mentorship") ?? envFlags.mentorship,
      certificates: flagMap.get("certificates") ?? envFlags.certificates,
    },
  });
}

export async function POST(request: Request) {
  const guard = await requireInternshipApiAccess("internship.apply", request);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = internshipApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Please fill applicant name, institution, degree program, year of study, and a 10+ character statement.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const existingActive = store.applications.find(
      (a) =>
        a.userId === actor.userId &&
        (a.status === "pending" ||
          a.status === "in_review" ||
          a.status === "approved")
    );
    if (existingActive) {
      return NextResponse.json(
        {
          ok: false,
          code: "DUPLICATE_APPLICATION",
          message: "You already have an active or approved application.",
        },
        { status: 409 }
      );
    }

    const created: InternshipApplicationRecord = {
      id: crypto.randomUUID(),
      userId: actor.userId,
      applicantName: parsed.data.applicantName,
      institution: parsed.data.institution,
      degreeProgram: parsed.data.degreeProgram,
      yearOfStudy: parsed.data.yearOfStudy,
      statementSummary: parsed.data.statementSummary,
      status: "pending",
      reviewNote: "",
      batchCode: null,
      mentorLabel: null,
      documentPath: null,
      documentMime: null,
      documentSizeBytes: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    store.applications.unshift(created);
    syncLocalInternshipAppToAdminQueue(created);
    pushLocalInternshipNotification({
      userId: actor.userId,
      applicationId: created.id,
      title: "Application received",
      body: "Your psychology internship application is now queued for admin review in /admin/reviews.",
    });

    return NextResponse.json(
      { ok: true, mode: "local_preview", application: created },
      { status: 201 }
    );
  }

  const { data: existing } = await actor.supabase
    .from("internship_applications")
    .select("id, status")
    .eq("user_id", actor.userId)
    .in("status", ["pending", "in_review", "approved"])
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "DUPLICATE_APPLICATION",
        message: "You already have an active or approved application.",
      },
      { status: 409 }
    );
  }

  const { data, error } = await actor.supabase
    .from("internship_applications")
    .insert({
      user_id: actor.userId,
      applicant_name: parsed.data.applicantName,
      institution: parsed.data.institution,
      degree_program: parsed.data.degreeProgram,
      year_of_study: parsed.data.yearOfStudy,
      statement_summary: parsed.data.statementSummary,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: error?.message ?? "Could not submit application.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, mode: "supabase", application: data },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const guard = await requireInternshipApiAccess("internship.apply", request);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = patchActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid action payload." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  const actionData = parsed.data;
  if (actionData.action === "mark_notification_read") {
    if (actor.mode === "local_preview" || !actor.supabase) {
      const store = getLocalInternshipStore();
      const note = store.notifications.find(
        (n) => n.id === actionData.notificationId && n.userId === actor.userId
      );
      if (!note) {
        return NextResponse.json(
          { ok: false, code: "NOT_FOUND", message: "Notification not found." },
          { status: 404 }
        );
      }
      note.readAt = now;
      return NextResponse.json({ ok: true, notification: note });
    }

    const { data, error } = await actor.supabase
      .from("internship_notifications")
      .update({ read_at: now })
      .eq("id", actionData.notificationId)
      .eq("user_id", actor.userId)
      .select("*")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Notification not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, notification: data });
  }

  // Withdraw pending application
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const app = store.applications.find(
      (a) =>
        a.id === actionData.applicationId &&
        a.userId === actor.userId &&
        (a.status === "pending" || a.status === "in_review")
    );
    if (!app) {
      return NextResponse.json(
        {
          ok: false,
          code: "NOT_FOUND",
          message: "No pending application found to withdraw.",
        },
        { status: 404 }
      );
    }
    app.status = "withdrawn";
    app.updatedAt = now;
    syncLocalInternshipAppToAdminQueue(app);
    return NextResponse.json({ ok: true, application: app });
  }

  const { data, error } = await actor.supabase
    .from("internship_applications")
    .update({ status: "withdrawn" })
    .eq("id", actionData.applicationId)
    .eq("user_id", actor.userId)
    .in("status", ["pending", "in_review"])
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: error?.message ?? "Pending application not found.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, application: data });
}
