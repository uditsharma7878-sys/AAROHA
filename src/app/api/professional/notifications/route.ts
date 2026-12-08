import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import { getLocalProfessionalStore } from "@/modules/professional";

const markReadSchema = z.object({
  kind: z.enum(["professional", "appointment"]),
  id: z.string().uuid(),
});

export async function GET(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      professionalNotifications: store.proNotifications.filter(
        (n) => n.userId === actor.userId
      ),
      appointmentNotifications: store.appointmentNotifications.filter(
        (n) => n.userId === actor.userId
      ),
    });
  }

  const [{ data: proRows }, { data: apptRows }] = await Promise.all([
    actor.supabase
      .from("professional_notifications")
      .select("id, user_id, application_id, title, body, read_at, created_at")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(30),
    actor.supabase
      .from("appointment_notifications")
      .select("id, user_id, appointment_id, title, body, read_at, created_at")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    professionalNotifications: (proRows ?? []).map((n) => ({
      id: n.id,
      userId: n.user_id,
      applicationId: n.application_id,
      title: n.title,
      body: n.body,
      readAt: n.read_at,
      createdAt: n.created_at,
    })),
    appointmentNotifications: (apptRows ?? []).map((n) => ({
      id: n.id,
      userId: n.user_id,
      appointmentId: n.appointment_id,
      title: n.title,
      body: n.body,
      readAt: n.read_at,
      createdAt: n.created_at,
    })),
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

  const parsed = markReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Valid kind and id required." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
    const list =
      parsed.data.kind === "professional"
        ? store.proNotifications
        : store.appointmentNotifications;
    const item = list.find(
      (n) => n.id === parsed.data.id && n.userId === actor.userId
    );
    if (!item) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Notification not found." },
        { status: 404 }
      );
    }
    item.readAt = now;
    return NextResponse.json({ ok: true, notification: item });
  }

  const table =
    parsed.data.kind === "professional"
      ? "professional_notifications"
      : "appointment_notifications";

  const { data, error } = await actor.supabase
    .from(table)
    .update({ read_at: now })
    .eq("id", parsed.data.id)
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
