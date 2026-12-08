import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAppSession } from "@/lib/supabase/route-auth";
import { scoreAssessment } from "@/modules/wellness";

const submitAssessmentSchema = z.object({
  assessmentKey: z.enum(["stress_load", "emotional_heaviness", "rest_burnout"]),
  answers: z.record(z.string(), z.coerce.number().int().min(0).max(3)),
});

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview", items: [] });
  }

  const { data, error } = await session.supabase
    .from("assessment_submissions")
    .select("id, assessment_key, total_score, reflection_band, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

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
      assessmentKey: row.assessment_key,
      totalScore: row.total_score,
      band: row.reflection_band,
      createdAt: row.created_at,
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

  const parsed = submitAssessmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid answers payload.",
      },
      { status: 400 }
    );
  }

  const scored = scoreAssessment(
    parsed.data.assessmentKey,
    parsed.data.answers
  );
  const createdAt = new Date().toISOString();

  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      item: {
        id: crypto.randomUUID(),
        assessmentKey: parsed.data.assessmentKey,
        totalScore: scored.totalScore,
        band: scored.band,
        createdAt,
      },
    });
  }

  const { data, error } = await session.supabase
    .from("assessment_submissions")
    .insert({
      user_id: session.user.id,
      assessment_key: parsed.data.assessmentKey,
      answers: parsed.data.answers,
      total_score: scored.totalScore,
      reflection_band: scored.band,
    })
    .select("id, assessment_key, total_score, reflection_band, created_at")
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
      assessmentKey: data.assessment_key,
      totalScore: data.total_score,
      band: data.reflection_band,
      createdAt: data.created_at,
    },
  });
}
