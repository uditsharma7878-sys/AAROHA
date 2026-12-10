import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  getLocalProfessionalStore,
  professionalApplicationSchema,
  pushLocalProfessionalNotification,
  syncLocalProfessionalAppToAdminQueue,
  type ProfessionalApplicationRecord,
  type ProfessionalProfileRecord,
} from "@/modules/professional";

export async function GET(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const adminStore = getLocalAdminStore();

    const application =
      store.applications.find((a) => a.userId === actor.userId) ?? null;
    if (application) {
      const adminRow = adminStore.professionalApps.find(
        (r) => r.id === application.id
      );
      if (adminRow) {
        application.status = adminRow.status as ProfessionalApplicationRecord["status"];
        application.reviewNote = adminRow.reviewNote;
        application.reviewedAt = adminRow.reviewedAt;
      }
    }

    const profile =
      store.profiles.find((p) => p.userId === actor.userId) ?? null;

    const notifications = store.proNotifications.filter(
      (n) => n.userId === actor.userId
    );

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      roles: actor.roles,
      application,
      profile,
      notifications,
      flags: {
        mentorship: adminStore.featureFlags.mentorship.enabled,
        appointments: adminStore.featureFlags.appointments.enabled,
      },
    });
  }

  const sb = actor.supabase;
  const [
    { data: appRows },
    { data: profileRow },
    { data: notifRows },
    { data: flagRows },
  ] = await Promise.all([
    sb
      .from("professional_applications")
      .select(
        "id, user_id, full_name, registration_council, license_reference, specialization, years_experience, languages, practice_areas, bio_summary, status, review_note, credential_document_path, credential_document_mime, credential_document_size_bytes, identity_document_path, identity_document_mime, identity_document_size_bytes, reviewed_at, created_at, updated_at"
      )
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("professional_profiles")
      .select("*")
      .eq("user_id", actor.userId)
      .maybeSingle(),
    sb
      .from("professional_notifications")
      .select("id, user_id, application_id, title, body, read_at, created_at")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(20),
    sb
      .from("feature_flags")
      .select("key, enabled")
      .in("key", ["mentorship", "appointments"]),
  ]);

  const flagMap = new Map((flagRows ?? []).map((f) => [f.key, f.enabled]));
  const r = appRows?.[0];
  const application: ProfessionalApplicationRecord | null = r
    ? {
        id: r.id,
        userId: r.user_id,
        fullName: r.full_name,
        registrationCouncil: r.registration_council,
        licenseReference: r.license_reference,
        specialization: r.specialization,
        yearsExperience: r.years_experience ?? 0,
        languages: r.languages ?? ["en"],
        practiceAreas: r.practice_areas ?? [],
        bioSummary: r.bio_summary ?? "",
        status: r.status,
        reviewNote: r.review_note,
        credentialDocumentPath: r.credential_document_path ?? null,
        credentialDocumentMime: r.credential_document_mime ?? null,
        credentialDocumentSizeBytes: r.credential_document_size_bytes ?? null,
        identityDocumentPath: r.identity_document_path ?? null,
        identityDocumentMime: r.identity_document_mime ?? null,
        identityDocumentSizeBytes: r.identity_document_size_bytes ?? null,
        reviewedAt: r.reviewed_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }
    : null;

  const profile: ProfessionalProfileRecord | null = profileRow
    ? {
        userId: profileRow.user_id,
        displayName: profileRow.display_name,
        headline: profileRow.headline,
        bio: profileRow.bio,
        registrationCouncil: profileRow.registration_council,
        licenseReference: profileRow.license_reference,
        specialization: profileRow.specialization,
        practiceAreas: profileRow.practice_areas ?? [],
        languages: profileRow.languages ?? ["en"],
        sessionFormats: profileRow.session_formats ?? ["video"],
        timezone: profileRow.timezone,
        cancellationNoticeHours: profileRow.cancellation_notice_hours,
        rescheduleNoticeHours: profileRow.reschedule_notice_hours,
        mentorshipOptIn: profileRow.mentorship_opt_in,
        confidentialityAcknowledged: profileRow.confidentiality_acknowledged,
        verificationStatus: profileRow.verification_status,
        isPubliclyListed: profileRow.is_publicly_listed,
        createdAt: profileRow.created_at,
        updatedAt: profileRow.updated_at,
      }
    : null;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    roles: actor.roles,
    application,
    profile,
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
      appointments: flagMap.get("appointments") ?? envFlags.appointments,
    },
  });
}

export async function POST(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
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

  const parsed = professionalApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Please fill full name, council, license reference, specialization, practice areas, languages, and a 10+ character bio summary.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const existingActive = store.applications.find(
      (a) =>
        a.userId === actor.userId &&
        ["submitted", "pending_verification", "under_review", "approved"].includes(
          a.status
        )
    );
    if (existingActive) {
      return NextResponse.json(
        {
          ok: false,
          code: "DUPLICATE_APPLICATION",
          message: "You already have an active or approved professional application.",
        },
        { status: 409 }
      );
    }

    const app: ProfessionalApplicationRecord = {
      id: crypto.randomUUID(),
      userId: actor.userId,
      fullName: parsed.data.fullName,
      registrationCouncil: parsed.data.registrationCouncil,
      licenseReference: parsed.data.licenseReference,
      specialization: parsed.data.specialization,
      yearsExperience: parsed.data.yearsExperience,
      languages: parsed.data.languages,
      practiceAreas: parsed.data.practiceAreas,
      bioSummary: parsed.data.bioSummary,
      status: "submitted",
      reviewNote: "",
      credentialDocumentPath: null,
      credentialDocumentMime: null,
      credentialDocumentSizeBytes: null,
      identityDocumentPath: null,
      identityDocumentMime: null,
      identityDocumentSizeBytes: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const profile: ProfessionalProfileRecord = {
      userId: actor.userId,
      displayName: parsed.data.fullName,
      headline: `${parsed.data.specialization} · ${parsed.data.registrationCouncil}`,
      bio: parsed.data.bioSummary,
      registrationCouncil: parsed.data.registrationCouncil,
      licenseReference: parsed.data.licenseReference,
      specialization: parsed.data.specialization,
      practiceAreas: parsed.data.practiceAreas,
      languages: parsed.data.languages,
      sessionFormats: ["video"],
      timezone: "Asia/Kolkata",
      cancellationNoticeHours: 24,
      rescheduleNoticeHours: 24,
      mentorshipOptIn: false,
      confidentialityAcknowledged: true,
      verificationStatus: "submitted",
      isPubliclyListed: false,
      createdAt: now,
      updatedAt: now,
    };

    store.applications.unshift(app);
    const existingProfileIdx = store.profiles.findIndex(
      (p) => p.userId === actor.userId
    );
    if (existingProfileIdx >= 0) {
      store.profiles[existingProfileIdx] = profile;
    } else {
      store.profiles.push(profile);
    }

    syncLocalProfessionalAppToAdminQueue(app);
    pushLocalProfessionalNotification({
      userId: actor.userId,
      applicationId: app.id,
      title: "Application submitted",
      body: "Upload both credential and identity verification documents to move to pending_verification.",
    });

    return NextResponse.json(
      { ok: true, mode: "local_preview", application: app, profile },
      { status: 201 }
    );
  }

  const { data: existing } = await actor.supabase
    .from("professional_applications")
    .select("id, status")
    .eq("user_id", actor.userId)
    .in("status", ["submitted", "pending_verification", "under_review", "approved"])
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "DUPLICATE_APPLICATION",
        message: "You already have an active or approved professional application.",
      },
      { status: 409 }
    );
  }

  const { data: appRow, error: appErr } = await actor.supabase
    .from("professional_applications")
    .insert({
      user_id: actor.userId,
      full_name: parsed.data.fullName,
      registration_council: parsed.data.registrationCouncil,
      license_reference: parsed.data.licenseReference,
      specialization: parsed.data.specialization,
      years_experience: parsed.data.yearsExperience,
      languages: parsed.data.languages,
      practice_areas: parsed.data.practiceAreas,
      bio_summary: parsed.data.bioSummary,
      status: "submitted",
    })
    .select("*")
    .single();

  if (appErr || !appRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: appErr?.message ?? "Failed to submit professional application.",
      },
      { status: 500 }
    );
  }

  await actor.supabase.from("professional_profiles").upsert(
    {
      user_id: actor.userId,
      display_name: parsed.data.fullName,
      headline: `${parsed.data.specialization} · ${parsed.data.registrationCouncil}`,
      bio: parsed.data.bioSummary,
      registration_council: parsed.data.registrationCouncil,
      license_reference: parsed.data.licenseReference,
      specialization: parsed.data.specialization,
      practice_areas: parsed.data.practiceAreas,
      languages: parsed.data.languages,
      verification_status: "submitted",
      is_publicly_listed: false,
    },
    { onConflict: "user_id" }
  );

  return NextResponse.json(
    { ok: true, mode: "supabase", application: appRow },
    { status: 201 }
  );
}
