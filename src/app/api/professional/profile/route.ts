import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  getLocalProfessionalStore,
  professionalProfileUpdateSchema,
} from "@/modules/professional";

export async function GET(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const adminStore = getLocalAdminStore();
    const profile =
      store.profiles.find((p) => p.userId === actor.userId) ?? null;

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      profile,
      flags: {
        mentorship: adminStore.featureFlags.mentorship.enabled,
        appointments: adminStore.featureFlags.appointments.enabled,
      },
    });
  }

  const [{ data: profileRow }, { data: flagRows }] = await Promise.all([
    actor.supabase
      .from("professional_profiles")
      .select("*")
      .eq("user_id", actor.userId)
      .maybeSingle(),
    actor.supabase
      .from("feature_flags")
      .select("key, enabled")
      .in("key", ["mentorship", "appointments"]),
  ]);

  const flagMap = new Map((flagRows ?? []).map((f) => [f.key, f.enabled]));

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    profile: profileRow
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
      : null,
    flags: {
      mentorship: flagMap.get("mentorship") ?? envFlags.mentorship,
      appointments: flagMap.get("appointments") ?? envFlags.appointments,
    },
  });
}

export async function PATCH(request: Request) {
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

  const parsed = professionalProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid profile fields." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const profile = store.profiles.find((p) => p.userId === actor.userId);
    if (!profile) {
      return NextResponse.json(
        {
          ok: false,
          code: "PROFILE_NOT_FOUND",
          message: "Submit your professional application first.",
        },
        { status: 404 }
      );
    }

    if (parsed.data.isPubliclyListed && profile.verificationStatus !== "approved") {
      return NextResponse.json(
        {
          ok: false,
          code: "APPROVAL_REQUIRED",
          message:
            "Pending, under-review, rejected, or suspended accounts cannot be listed publicly.",
        },
        { status: 403 }
      );
    }

    profile.headline = parsed.data.headline;
    profile.bio = parsed.data.bio;
    profile.specialization = parsed.data.specialization;
    profile.practiceAreas = parsed.data.practiceAreas;
    profile.languages = parsed.data.languages;
    profile.sessionFormats = parsed.data.sessionFormats;
    profile.timezone = parsed.data.timezone;
    profile.cancellationNoticeHours = parsed.data.cancellationNoticeHours;
    profile.rescheduleNoticeHours = parsed.data.rescheduleNoticeHours;
    profile.mentorshipOptIn = parsed.data.mentorshipOptIn;
    profile.confidentialityAcknowledged = parsed.data.confidentialityAcknowledged;
    profile.isPubliclyListed =
      profile.verificationStatus === "approved"
        ? parsed.data.isPubliclyListed
        : false;
    profile.updatedAt = now;

    return NextResponse.json({ ok: true, mode: "local_preview", profile });
  }

  const { data: existing } = await actor.supabase
    .from("professional_profiles")
    .select("verification_status")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      {
        ok: false,
        code: "PROFILE_NOT_FOUND",
        message: "Submit your professional application first.",
      },
      { status: 404 }
    );
  }

  if (
    parsed.data.isPubliclyListed &&
    existing.verification_status !== "approved"
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: "APPROVAL_REQUIRED",
        message:
          "Pending, under-review, rejected, or suspended accounts cannot be listed publicly.",
      },
      { status: 403 }
    );
  }

  const { data, error } = await actor.supabase
    .from("professional_profiles")
    .update({
      headline: parsed.data.headline,
      bio: parsed.data.bio,
      specialization: parsed.data.specialization,
      practice_areas: parsed.data.practiceAreas,
      languages: parsed.data.languages,
      session_formats: parsed.data.sessionFormats,
      timezone: parsed.data.timezone,
      cancellation_notice_hours: parsed.data.cancellationNoticeHours,
      reschedule_notice_hours: parsed.data.rescheduleNoticeHours,
      mentorship_opt_in: parsed.data.mentorshipOptIn,
      confidentiality_acknowledged: parsed.data.confidentialityAcknowledged,
      is_publicly_listed:
        existing.verification_status === "approved"
          ? parsed.data.isPubliclyListed
          : false,
    })
    .eq("user_id", actor.userId)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error?.message ?? "Update failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, mode: "supabase", profile: data });
}
