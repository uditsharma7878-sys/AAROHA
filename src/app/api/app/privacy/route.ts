import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAppSession } from "@/lib/supabase/route-auth";

const toggleMemorySchema = z.object({
  aiMemoryOptIn: z.boolean(),
});

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      aiMemoryOptIn: false,
      memoryItems: [],
    });
  }

  const [{ data: consent }, { data: memories }] = await Promise.all([
    session.supabase
      .from("consents")
      .select("granted")
      .eq("user_id", session.user.id)
      .eq("consent_type", "ai_memory_opt_in")
      .order("granted_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    session.supabase
      .from("ai_memory_items")
      .select("id, memory_key, summary, updated_at")
      .order("updated_at", { ascending: false }),
  ]);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    aiMemoryOptIn: Boolean(consent?.granted),
    memoryItems: (memories ?? []).map((m) => ({
      id: m.id,
      memoryKey: m.memory_key,
      summary: m.summary,
      updatedAt: m.updated_at,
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

  const parsed = toggleMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Boolean flag required.",
      },
      { status: 400 }
    );
  }

  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      aiMemoryOptIn: parsed.data.aiMemoryOptIn,
    });
  }

  const { error } = await session.supabase.from("consents").insert({
    user_id: session.user.id,
    consent_type: "ai_memory_opt_in",
    consent_version: "2026-12-v1",
    granted: parsed.data.aiMemoryOptIn,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    aiMemoryOptIn: parsed.data.aiMemoryOptIn,
  });
}

export async function DELETE(request: Request) {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  const itemId = new URL(request.url).searchParams.get("id");

  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      deletedId: itemId,
    });
  }

  let query = session.supabase
    .from("ai_memory_items")
    .delete()
    .eq("user_id", session.user.id);

  if (itemId) {
    query = query.eq("id", itemId);
  }

  const { error } = await query;

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    deletedId: itemId,
  });
}
