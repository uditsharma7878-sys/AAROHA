import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import {
  availabilitySlotCreateSchema,
  getLocalProfessionalStore,
  rangesOverlap,
  type AvailabilitySlotRecord,
} from "@/modules/professional";

const toggleSlotSchema = z.object({
  slotId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function GET(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const profile =
      store.profiles.find((p) => p.userId === actor.userId) ?? null;
    const slots = store.slots
      .filter((s) => s.professionalUserId === actor.userId)
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      verificationStatus: profile?.verificationStatus ?? null,
      slots,
    });
  }

  const [{ data: profileRow }, { data: slotRows }] = await Promise.all([
    actor.supabase
      .from("professional_profiles")
      .select("verification_status")
      .eq("user_id", actor.userId)
      .maybeSingle(),
    actor.supabase
      .from("professional_availability_slots")
      .select("*")
      .eq("professional_user_id", actor.userId)
      .order("starts_at", { ascending: true }),
  ]);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    verificationStatus: profileRow?.verification_status ?? null,
    slots: (slotRows ?? []).map((s) => ({
      id: s.id,
      professionalUserId: s.professional_user_id,
      startsAt: s.starts_at,
      endsAt: s.ends_at,
      timezone: s.timezone,
      sessionFormat: s.session_format,
      isActive: s.is_active,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    })),
  });
}

export async function POST(request: Request) {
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

  const parsed = availabilitySlotCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Valid ISO slot dates required." },
      { status: 400 }
    );
  }

  const startsMs = Date.parse(parsed.data.startsAt);
  const endsMs = Date.parse(parsed.data.endsAt);
  if (endsMs <= startsMs) {
    return NextResponse.json(
      { ok: false, code: "INVALID_RANGE", message: "End time must be after start time." },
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
          message:
            "Only approved, active professionals can publish availability slots.",
        },
        { status: 403 }
      );
    }

    const overlap = store.slots.find(
      (s) =>
        s.professionalUserId === actor.userId &&
        s.isActive &&
        rangesOverlap(s.startsAt, s.endsAt, parsed.data.startsAt, parsed.data.endsAt)
    );
    if (overlap) {
      return NextResponse.json(
        {
          ok: false,
          code: "SLOT_OVERLAP",
          message: "This availability slot overlaps an existing active slot.",
        },
        { status: 409 }
      );
    }

    const slot: AvailabilitySlotRecord = {
      id: crypto.randomUUID(),
      professionalUserId: actor.userId,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
      timezone: parsed.data.timezone,
      sessionFormat: parsed.data.sessionFormat,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    store.slots.push(slot);
    return NextResponse.json({ ok: true, mode: "local_preview", slot }, { status: 201 });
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
        message: "Only approved, active professionals can publish availability slots.",
      },
      { status: 403 }
    );
  }

  const { data, error } = await actor.supabase
    .from("professional_availability_slots")
    .insert({
      professional_user_id: actor.userId,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      timezone: parsed.data.timezone,
      session_format: parsed.data.sessionFormat,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    const isConflict = error.code === "23P01";
    return NextResponse.json(
      {
        ok: false,
        code: isConflict ? "SLOT_OVERLAP" : "DB_ERROR",
        message: isConflict
          ? "Availability slot overlaps an existing active slot."
          : error.message,
      },
      { status: isConflict ? 409 : 500 }
    );
  }

  return NextResponse.json({ ok: true, mode: "supabase", slot: data }, { status: 201 });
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

  const parsed = toggleSlotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Valid slotId and isActive required." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const slot = getLocalProfessionalStore().slots.find(
      (s) => s.id === parsed.data.slotId && s.professionalUserId === actor.userId
    );
    if (!slot) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Slot not found." },
        { status: 404 }
      );
    }
    slot.isActive = parsed.data.isActive;
    slot.updatedAt = new Date().toISOString();
    return NextResponse.json({ ok: true, slot });
  }

  const { data, error } = await actor.supabase
    .from("professional_availability_slots")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.slotId)
    .eq("professional_user_id", actor.userId)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: error?.message ?? "Slot not found." },
      { status: error ? 409 : 404 }
    );
  }

  return NextResponse.json({ ok: true, slot: data });
}
