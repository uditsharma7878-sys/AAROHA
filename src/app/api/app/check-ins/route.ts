import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAppSession } from "@/lib/supabase/route-auth";

const checkInSchema = z.object({
  checkInDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  moodScore: z.coerce.number().int().min(1).max(5),
  energyLevel: z.coerce.number().int().min(1).max(5),
  stressLevel: z.coerce.number().int().min(1).max(5),
  sleepHours: z.coerce.number().min(0).max(24),
  intentionNote: z.string().trim().max(500).default(""),
});

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview", items: [] });
  }

  const { data, error } = await session.supabase
    .from("daily_check_ins")
    .select(
      "id, check_in_date, mood_score, energy_level, stress_level, sleep_hours, intention_note, created_at"
    )
    .order("check_in_date", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    items: (data ?? []).map((row) => ({
      id: row.id,
      checkInDate: row.check_in_date,
      moodScore: row.mood_score,
      energyLevel: row.energy_level,
      stressLevel: row.stress_level,
      sleepHours: Number(row.sleep_hours),
      intentionNote: row.intention_note,
    })),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = checkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Check your check-in fields.",
      },
      { status: 400 }
    );
  }

  const dateStr =
    parsed.data.checkInDate ?? new Date().toISOString().slice(0, 10);

  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      item: {
        id: crypto.randomUUID(),
        checkInDate: dateStr,
        ...parsed.data,
      },
    });
  }

  const { data, error } = await session.supabase
    .from("daily_check_ins")
    .upsert(
      {
        user_id: session.user.id,
        check_in_date: dateStr,
        mood_score: parsed.data.moodScore,
        energy_level: parsed.data.energyLevel,
        stress_level: parsed.data.stressLevel,
        sleep_hours: parsed.data.sleepHours,
        intention_note: parsed.data.intentionNote,
      },
      { onConflict: "user_id,check_in_date" }
    )
    .select(
      "id, check_in_date, mood_score, energy_level, stress_level, sleep_hours, intention_note"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: error?.message ?? "Save failed.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    item: {
      id: data.id,
      checkInDate: data.check_in_date,
      moodScore: data.mood_score,
      energyLevel: data.energy_level,
      stressLevel: data.stress_level,
      sleepHours: Number(data.sleep_hours),
      intentionNote: data.intention_note,
    },
  });
}
