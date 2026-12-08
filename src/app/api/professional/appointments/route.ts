import { NextResponse } from "next/server";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import {
  getLocalProfessionalStore,
  professionalAppointmentStatusSchema,
  pushLocalAppointmentNotification,
} from "@/modules/professional";

export async function GET(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.access", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const profile =
      store.profiles.find((p) => p.userId === actor.userId) ?? null;
    if (!profile || profile.verificationStatus !== "approved") {
      return NextResponse.json({
        ok: true,
        mode: "local_preview",
        approved: false,
        appointments: [],
      });
    }

    const appointments = store.appointments.filter(
      (a) => a.professionalUserId === actor.userId
    );
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      approved: true,
      appointments,
    });
  }

  const [{ data: profileRow }, { data: rows, error }] = await Promise.all([
    actor.supabase
      .from("professional_profiles")
      .select("verification_status")
      .eq("user_id", actor.userId)
      .maybeSingle(),
    actor.supabase
      .from("appointments")
      .select(
        "id, client_user_id, professional_user_id, slot_id, starts_at, ends_at, session_format, status, session_confidentiality_consent, consent_recorded_at, client_note, cancellation_reason, policy_outcome, rescheduled_from_id, created_at, updated_at"
      )
      .eq("professional_user_id", actor.userId)
      .order("starts_at", { ascending: true }),
  ]);

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    approved: profileRow?.verification_status === "approved",
    appointments: (rows ?? []).map((a) => ({
      id: a.id,
      clientUserId: a.client_user_id,
      clientDisplayName: "Verified Adult Client",
      professionalUserId: a.professional_user_id,
      professionalDisplayName: actor.displayName,
      slotId: a.slot_id,
      startsAt: a.starts_at,
      endsAt: a.ends_at,
      sessionFormat: a.session_format,
      status: a.status,
      sessionConfidentialityConsent: a.session_confidentiality_consent,
      consentRecordedAt: a.consent_recorded_at,
      clientNote: a.client_note,
      cancellationReason: a.cancellation_reason,
      policyOutcome: a.policy_outcome,
      rescheduledFromId: a.rescheduled_from_id,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    })),
  });
}

export async function PATCH(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.access", request);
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

  const parsed = professionalAppointmentStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid status update." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const profile = store.profiles.find((p) => p.userId === actor.userId);
    if (!profile || profile.verificationStatus !== "approved") {
      return NextResponse.json(
        {
          ok: false,
          code: "APPROVAL_REQUIRED",
          message: "Suspended or unapproved professionals cannot manage sessions.",
        },
        { status: 403 }
      );
    }

    const appt = store.appointments.find(
      (a) =>
        a.id === parsed.data.appointmentId &&
        a.professionalUserId === actor.userId
    );
    if (!appt) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Appointment not found." },
        { status: 404 }
      );
    }

    appt.status = parsed.data.status;
    if (parsed.data.reason) {
      appt.cancellationReason = parsed.data.reason;
    }
    appt.updatedAt = now;

    pushLocalAppointmentNotification({
      userId: appt.clientUserId,
      appointmentId: appt.id,
      title: `Session update: ${appt.status}`,
      body: parsed.data.reason
        ? `${appt.professionalDisplayName} marked your session ${appt.status}: ${parsed.data.reason}`
        : `${appt.professionalDisplayName} marked your session ${appt.status}.`,
    });

    return NextResponse.json({ ok: true, mode: "local_preview", appointment: appt });
  }

  const { data: profileRow } = await actor.supabase
    .from("professional_profiles")
    .select("verification_status")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!profileRow || profileRow.verification_status !== "approved") {
    return NextResponse.json(
      {
        ok: false,
        code: "APPROVAL_REQUIRED",
        message: "Suspended or unapproved professionals cannot manage sessions.",
      },
      { status: 403 }
    );
  }

  const { data, error } = await actor.supabase
    .from("appointments")
    .update({
      status: parsed.data.status,
      cancellation_reason: parsed.data.reason || "",
    })
    .eq("id", parsed.data.appointmentId)
    .eq("professional_user_id", actor.userId)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: error?.message ?? "Not found." },
      { status: error ? 500 : 404 }
    );
  }

  await actor.supabase.from("appointment_notifications").insert({
    user_id: data.client_user_id,
    appointment_id: data.id,
    title: `Session update: ${data.status}`,
    body: parsed.data.reason || `Your session status is now ${data.status}.`,
  });

  return NextResponse.json({ ok: true, mode: "supabase", appointment: data });
}
