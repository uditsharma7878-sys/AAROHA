import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAppSession } from "@/lib/supabase/route-auth";

const moodSchema = z.object({
  moodScore: z.coerce.number().int().min(1).max(5),
  emotionTags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
  note: z.string().trim().max(1000).default(""),
  recordedAt: z.string().datetime().optional(),
});

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview", items: [] });
  }

  const { data, error } = await session.supabase
    .from("mood_entries")
    .select("id, mood_score, emotion_tags, note, recorded_at")
    .order("recorded_at", { ascending: false })
    .limit(60);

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
      moodScore: row.mood_score,
      emotionTags: row.emotion_tags ?? [],
      note: row.note,
      recordedAt: row.recorded_at,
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

  const parsed = moodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid mood entry." },
      { status: 400 }
    );
  }

  const recordedAt = parsed.data.recordedAt ?? new Date().toISOString();
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      item: {
        id: crypto.randomUUID(),
        moodScore: parsed.data.moodScore,
        emotionTags: parsed.data.emotionTags,
        note: parsed.data.note,
        recordedAt,
      },
    });
  }

  const { data, error } = await session.supabase
    .from("mood_entries")
    .insert({
      user_id: session.user.id,
      mood_score: parsed.data.moodScore,
      emotion_tags: parsed.data.emotionTags,
      note: parsed.data.note,
      recorded_at: recordedAt,
    })
    .select("id, mood_score, emotion_tags, note, recorded_at")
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
      moodScore: data.mood_score,
      emotionTags: data.emotion_tags ?? [],
      note: data.note,
      recordedAt: data.recorded_at,
    },
  });
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { ok: false, code: "MISSING_ID", message: "Entry ID is required." },
      { status: 400 }
    );
  }

  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview", id });
  }

  const { error } = await session.supabase
    .from("mood_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", session.user.id);

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, mode: "supabase", id });
}
