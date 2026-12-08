import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { requireAdultAppointmentsApiAccess } from "@/lib/supabase/professional-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  appointmentActionSchema,
  canProfessionalProvideServices,
  DoubleBookingConflictError,
  evaluateAppointmentPolicy,
  getLocalProfessionalStore,
  isAppointmentsServiceAvailable,
  pushLocalAppointmentNotification,
  rangesOverlap,
  reserveLocalAppointmentAtomically,
} from "@/modules/professional";

export async function GET(request: Request) {
  const guard = await requireAdultAppointmentsApiAccess(request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const adminStore = getLocalAdminStore();
    const flagEnabled = adminStore.featureFlags.appointments.enabled;

    const approvedProfiles = store.profiles.filter((p) =>
      canProfessionalProvideServices(p)
    );
    const serviceAvailable = isAppointmentsServiceAvailable({
      appointmentsFlagEnabled: flagEnabled,
      approvedProfilesCount: approvedProfiles.length,
    });

    const unavailableReason =
      approvedProfiles.length === 0
        ? "no_approved_professionals"
        : !flagEnabled
          ? "flag_disabled"
          : null;

    const professionals = serviceAvailable
      ? approvedProfiles.map((p) => {
          const availableSlots = store.slots.filter((s) => {
            if (s.professionalUserId !== p.userId || !s.isActive) return false;
            const taken = store.appointments.some(
              (a) =>
                a.professionalUserId === p.userId &&
                (a.status === "booked" || a.status === "confirmed") &&
                rangesOverlap(a.startsAt, a.endsAt, s.startsAt, s.endsAt)
            );
            return !taken;
          });
          return {
            userId: p.userId,
            displayName: p.displayName,
            headline: p.headline,
            bio: p.bio,
            registrationCouncil: p.registrationCouncil,
            specialization: p.specialization,
            practiceAreas: p.practiceAreas,
            languages: p.languages,
            sessionFormats: p.sessionFormats,
            timezone: p.timezone,
            cancellationNoticeHours: p.cancellationNoticeHours,
            rescheduleNoticeHours: p.rescheduleNoticeHours,
            availableSlots,
          };
        })
      : [];

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      flagEnabled,
      approvedCount: approvedProfiles.length,
      serviceAvailable,
      unavailableReason,
      professionals,
      appointments: store.appointments.filter(
        (a) => a.clientUserId === actor.userId
      ),
      notifications: store.appointmentNotifications.filter(
        (n) => n.userId === actor.userId
      ),
    });
  }

  const sb = actor.supabase;
  const [{ data: flagRow }, { data: proRows }, { data: myAppts }, { data: notifRows }] =
    await Promise.all([
      sb
        .from("feature_flags")
        .select("enabled")
        .eq("key", "appointments")
        .maybeSingle(),
      sb
        .from("professional_profiles")
        .select("*")
        .eq("verification_status", "approved")
        .eq("is_publicly_listed", true),
      sb
        .from("appointments")
        .select("*")
        .eq("client_user_id", actor.userId)
        .order("starts_at", { ascending: true }),
      sb
        .from("appointment_notifications")
        .select("*")
        .eq("user_id", actor.userId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const flagEnabled =
    typeof flagRow?.enabled === "boolean"
      ? flagRow.enabled
      : envFlags.appointments;
  const approvedList = proRows ?? [];
  const serviceAvailable = isAppointmentsServiceAvailable({
    appointmentsFlagEnabled: flagEnabled,
    approvedProfilesCount: approvedList.length,
  });

  const unavailableReason =
    approvedList.length === 0
      ? "no_approved_professionals"
      : !flagEnabled
        ? "flag_disabled"
        : null;

  let professionals: Array<Record<string, unknown>> = [];
  if (serviceAvailable) {
    const proIds = approvedList.map((p) => p.user_id);
    const { data: slotRows } = await sb
      .from("professional_availability_slots")
      .select("*")
      .in("professional_user_id", proIds)
      .eq("is_active", true)
      .order("starts_at", { ascending: true });

    professionals = approvedList.map((p) => ({
      userId: p.user_id,
      displayName: p.display_name,
      headline: p.headline,
      bio: p.bio,
      registrationCouncil: p.registration_council,
      specialization: p.specialization,
      practiceAreas: p.practice_areas ?? [],
      languages: p.languages ?? ["en"],
      sessionFormats: p.session_formats ?? ["video"],
      timezone: p.timezone,
      cancellationNoticeHours: p.cancellation_notice_hours,
      rescheduleNoticeHours: p.reschedule_notice_hours,
      availableSlots: (slotRows ?? [])
        .filter((s) => s.professional_user_id === p.user_id)
        .map((s) => ({
          id: s.id,
          professionalUserId: s.professional_user_id,
          startsAt: s.starts_at,
          endsAt: s.ends_at,
          timezone: s.timezone,
          sessionFormat: s.session_format,
          isActive: s.is_active,
        })),
    }));
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    flagEnabled,
    approvedCount: approvedList.length,
    serviceAvailable,
    unavailableReason,
    professionals,
    appointments: myAppts ?? [],
    notifications: notifRows ?? [],
  });
}

export async function POST(request: Request) {
  const guard = await requireAdultAppointmentsApiAccess(request);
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

  const parsed = appointmentActionSchema.safeParse(body);
  if (!parsed.success || parsed.data.action !== "book") {
    return NextResponse.json(
      {
        ok: false,
        code: "CONSENT_AND_SLOT_REQUIRED",
        message:
          "Booking requires a valid professional, slot, and explicit session confidentiality consent.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const booking = parsed.data;

  if (actor.userId === booking.professionalUserId) {
    return NextResponse.json(
      {
        ok: false,
        code: "SELF_BOOKING_FORBIDDEN",
        message: "You cannot book an appointment with yourself.",
      },
      { status: 400 }
    );
  }

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const adminStore = getLocalAdminStore();
    const flagEnabled = adminStore.featureFlags.appointments.enabled;
    const proProfile = store.profiles.find(
      (p) => p.userId === booking.professionalUserId
    );

    if (!flagEnabled || !proProfile || !canProfessionalProvideServices(proProfile)) {
      return NextResponse.json(
        {
          ok: false,
          code: "SERVICE_UNAVAILABLE",
          message: "Professional services are not available yet.",
        },
        { status: 403 }
      );
    }

    const slot = store.slots.find(
      (s) =>
        s.id === booking.slotId &&
        s.professionalUserId === booking.professionalUserId &&
        s.isActive
    );
    if (!slot) {
      return NextResponse.json(
        {
          ok: false,
          code: "SLOT_NOT_FOUND",
          message: "Selected availability slot is not active or does not exist.",
        },
        { status: 404 }
      );
    }

    try {
      const created = reserveLocalAppointmentAtomically({
        clientUserId: actor.userId,
        clientDisplayName: actor.displayName,
        professionalUserId: proProfile.userId,
        professionalDisplayName: proProfile.displayName,
        slotId: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        sessionFormat: slot.sessionFormat,
        sessionConfidentialityConsent: true,
        consentRecordedAt: new Date().toISOString(),
        clientNote: booking.clientNote,
        rescheduledFromId: null,
      });

      pushLocalAppointmentNotification({
        userId: actor.userId,
        appointmentId: created.id,
        title: "Appointment booked",
        body: `Session with ${proProfile.displayName} confirmed for ${created.startsAt}.`,
      });
      pushLocalAppointmentNotification({
        userId: proProfile.userId,
        appointmentId: created.id,
        title: "New session booked",
        body: `${actor.displayName} booked a ${created.sessionFormat} session for ${created.startsAt}.`,
      });

      return NextResponse.json(
        { ok: true, mode: "local_preview", appointment: created },
        { status: 201 }
      );
    } catch (err) {
      if (err instanceof DoubleBookingConflictError) {
        return NextResponse.json(
          { ok: false, code: err.code, message: err.message },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  const sb = actor.supabase;
  const [{ data: flagRow }, { data: proRow }, { data: slotRow }] =
    await Promise.all([
      sb
        .from("feature_flags")
        .select("enabled")
        .eq("key", "appointments")
        .maybeSingle(),
      sb
        .from("professional_profiles")
        .select("*")
        .eq("user_id", booking.professionalUserId)
        .eq("verification_status", "approved")
        .eq("is_publicly_listed", true)
        .maybeSingle(),
      sb
        .from("professional_availability_slots")
        .select("*")
        .eq("id", booking.slotId)
        .eq("professional_user_id", booking.professionalUserId)
        .eq("is_active", true)
        .maybeSingle(),
    ]);

  if (!flagRow?.enabled || !proRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        message: "Professional services are not available yet.",
      },
      { status: 403 }
    );
  }

  if (!slotRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "SLOT_NOT_FOUND",
        message: "Selected availability slot is not active or does not exist.",
      },
      { status: 404 }
    );
  }

  // Record explicit session confidentiality consent
  await sb.from("consents").insert({
    user_id: actor.userId,
    consent_type: "session_confidentiality",
    consent_version: "v1.0",
    granted: true,
    metadata: { professionalUserId: proRow.user_id },
  });

  const { data: created, error } = await sb
    .from("appointments")
    .insert({
      client_user_id: actor.userId,
      professional_user_id: proRow.user_id,
      slot_id: slotRow.id,
      starts_at: slotRow.starts_at,
      ends_at: slotRow.ends_at,
      session_format: slotRow.session_format,
      status: "booked",
      session_confidentiality_consent: true,
      client_note: booking.clientNote,
    })
    .select("*")
    .single();

  if (error || !created) {
    const isConflict = error?.code === "23P01";
    return NextResponse.json(
      {
        ok: false,
        code: isConflict ? "SLOT_ALREADY_BOOKED" : "DB_ERROR",
        message: isConflict
          ? "This time slot has already been booked."
          : (error?.message ?? "Booking failed."),
      },
      { status: isConflict ? 409 : 500 }
    );
  }

  await sb.from("appointment_notifications").insert([
    {
      user_id: actor.userId,
      appointment_id: created.id,
      title: "Appointment booked",
      body: `Session with ${proRow.display_name} booked for ${created.starts_at}.`,
    },
    {
      user_id: proRow.user_id,
      appointment_id: created.id,
      title: "New session booked",
      body: `${actor.displayName} booked a session for ${created.starts_at}.`,
    },
  ]);

  return NextResponse.json(
    { ok: true, mode: "supabase", appointment: created },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const guard = await requireAdultAppointmentsApiAccess(request);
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

  const parsed = appointmentActionSchema.safeParse(body);
  if (!parsed.success || parsed.data.action === "book") {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Use reschedule or cancel." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const actionData = parsed.data;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const appt = store.appointments.find(
      (a) =>
        a.id === actionData.appointmentId && a.clientUserId === actor.userId
    );
    if (!appt) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Appointment not found." },
        { status: 404 }
      );
    }

    const proProfile = store.profiles.find(
      (p) => p.userId === appt.professionalUserId
    );

    if (actionData.action === "cancel") {
      if (appt.status === "cancelled" || appt.status === "completed") {
        return NextResponse.json(
          { ok: false, code: "INVALID_STATE", message: "Appointment is already closed." },
          { status: 400 }
        );
      }

      const policy = evaluateAppointmentPolicy({
        startsAtIso: appt.startsAt,
        noticeHours: proProfile?.cancellationNoticeHours ?? 24,
      });

      appt.status = "cancelled";
      appt.cancellationReason = actionData.reason;
      appt.policyOutcome = policy.policyOutcome;
      appt.updatedAt = now;

      pushLocalAppointmentNotification({
        userId: appt.professionalUserId,
        appointmentId: appt.id,
        title: "Appointment cancelled",
        body: `${actor.displayName} cancelled session (${policy.policyOutcome}): ${actionData.reason}`,
      });

      return NextResponse.json({
        ok: true,
        mode: "local_preview",
        appointment: appt,
        policy,
      });
    }

    // Reschedule
    const reschedulePolicy = evaluateAppointmentPolicy({
      startsAtIso: appt.startsAt,
      noticeHours: proProfile?.rescheduleNoticeHours ?? 24,
    });
    if (!reschedulePolicy.withinPolicy) {
      return NextResponse.json(
        {
          ok: false,
          code: "POLICY_WINDOW_LOCKED",
          message: `Rescheduling requires at least ${proProfile?.rescheduleNoticeHours ?? 24} hours notice.`,
        },
        { status: 400 }
      );
    }

    const newSlot = store.slots.find(
      (s) =>
        s.id === actionData.newSlotId &&
        s.professionalUserId === appt.professionalUserId &&
        s.isActive
    );
    if (!newSlot) {
      return NextResponse.json(
        { ok: false, code: "SLOT_NOT_FOUND", message: "New slot unavailable." },
        { status: 404 }
      );
    }

    try {
      const replacement = reserveLocalAppointmentAtomically({
        clientUserId: actor.userId,
        clientDisplayName: actor.displayName,
        professionalUserId: appt.professionalUserId,
        professionalDisplayName: appt.professionalDisplayName,
        slotId: newSlot.id,
        startsAt: newSlot.startsAt,
        endsAt: newSlot.endsAt,
        sessionFormat: newSlot.sessionFormat,
        sessionConfidentialityConsent: true,
        consentRecordedAt: appt.consentRecordedAt,
        clientNote: appt.clientNote,
        rescheduledFromId: appt.id,
      });
      appt.status = "rescheduled";
      appt.policyOutcome = reschedulePolicy.policyOutcome;
      appt.updatedAt = now;

      pushLocalAppointmentNotification({
        userId: appt.professionalUserId,
        appointmentId: replacement.id,
        title: "Appointment rescheduled",
        body: `${actor.displayName} rescheduled session to ${replacement.startsAt}.`,
      });

      return NextResponse.json({
        ok: true,
        mode: "local_preview",
        appointment: replacement,
      });
    } catch (err) {
      if (err instanceof DoubleBookingConflictError) {
        return NextResponse.json(
          { ok: false, code: err.code, message: err.message },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  // Supabase mode
  const sb = actor.supabase;
  const { data: apptRow } = await sb
    .from("appointments")
    .select("*")
    .eq("id", actionData.appointmentId)
    .eq("client_user_id", actor.userId)
    .maybeSingle();

  if (!apptRow) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "Appointment not found." },
      { status: 404 }
    );
  }

  const { data: proRow } = await sb
    .from("professional_profiles")
    .select("*")
    .eq("user_id", apptRow.professional_user_id)
    .maybeSingle();

  if (actionData.action === "cancel") {
    const policy = evaluateAppointmentPolicy({
      startsAtIso: apptRow.starts_at,
      noticeHours: proRow?.cancellation_notice_hours ?? 24,
    });

    const { data: updated, error } = await sb
      .from("appointments")
      .update({
        status: "cancelled",
        cancellation_reason: actionData.reason,
        policy_outcome: policy.policyOutcome,
      })
      .eq("id", apptRow.id)
      .eq("client_user_id", actor.userId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error.message },
        { status: 500 }
      );
    }

    await sb.from("appointment_notifications").insert({
      user_id: apptRow.professional_user_id,
      appointment_id: apptRow.id,
      title: "Appointment cancelled",
      body: `${actor.displayName} cancelled session (${policy.policyOutcome}).`,
    });

    return NextResponse.json({ ok: true, mode: "supabase", appointment: updated, policy });
  }

  const reschedulePolicy = evaluateAppointmentPolicy({
    startsAtIso: apptRow.starts_at,
    noticeHours: proRow?.reschedule_notice_hours ?? 24,
  });
  if (!reschedulePolicy.withinPolicy) {
    return NextResponse.json(
      {
        ok: false,
        code: "POLICY_WINDOW_LOCKED",
        message: `Rescheduling requires at least ${proRow?.reschedule_notice_hours ?? 24} hours notice.`,
      },
      { status: 400 }
    );
  }

  const { data: newSlot } = await sb
    .from("professional_availability_slots")
    .select("*")
    .eq("id", actionData.newSlotId)
    .eq("professional_user_id", apptRow.professional_user_id)
    .eq("is_active", true)
    .maybeSingle();

  if (!newSlot) {
    return NextResponse.json(
      { ok: false, code: "SLOT_NOT_FOUND", message: "New slot unavailable." },
      { status: 404 }
    );
  }

  const { data: inserted, error: insertErr } = await sb
    .from("appointments")
    .insert({
      client_user_id: actor.userId,
      professional_user_id: apptRow.professional_user_id,
      slot_id: newSlot.id,
      starts_at: newSlot.starts_at,
      ends_at: newSlot.ends_at,
      session_format: newSlot.session_format,
      status: "booked",
      session_confidentiality_consent: true,
      client_note: apptRow.client_note,
      rescheduled_from_id: apptRow.id,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    const isConflict = insertErr?.code === "23P01";
    return NextResponse.json(
      {
        ok: false,
        code: isConflict ? "SLOT_ALREADY_BOOKED" : "DB_ERROR",
        message: isConflict
          ? "Selected new slot is already booked."
          : (insertErr?.message ?? "Reschedule failed."),
      },
      { status: isConflict ? 409 : 500 }
    );
  }

  await sb
    .from("appointments")
    .update({
      status: "rescheduled",
      policy_outcome: reschedulePolicy.policyOutcome,
    })
    .eq("id", apptRow.id);

  await sb.from("appointment_notifications").insert({
    user_id: apptRow.professional_user_id,
    appointment_id: inserted.id,
    title: "Appointment rescheduled",
    body: `${actor.displayName} rescheduled session to ${inserted.starts_at}.`,
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    appointment: inserted,
  });
}
