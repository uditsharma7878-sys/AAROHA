import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAppSession } from "@/lib/supabase/route-auth";

const createJournalSchema = z.object({
  title: z.string().trim().min(1).max(180),
  content: z.string().trim().min(1).max(8000),
  moodEntryId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
});

const patchJournalSchema = createJournalSchema.extend({
  id: z.string().uuid(),
});

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview", items: [] });
  }

  const { data, error } = await session.supabase
    .from("journal_entries")
    .select("id, title, content, mood_entry_id, tags, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(50);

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
      title: row.title,
      content: row.content,
      moodEntryId: row.mood_entry_id,
      tags: row.tags ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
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

  const parsed = createJournalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Title and content required.",
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      item: {
        id: crypto.randomUUID(),
        title: parsed.data.title,
        content: parsed.data.content,
        moodEntryId: parsed.data.moodEntryId ?? null,
        tags: parsed.data.tags,
        createdAt: now,
        updatedAt: now,
      },
    });
  }

  const { data, error } = await session.supabase
    .from("journal_entries")
    .insert({
      user_id: session.user.id,
      title: parsed.data.title,
      content: parsed.data.content,
      mood_entry_id: parsed.data.moodEntryId ?? null,
      tags: parsed.data.tags,
    })
    .select("id, title, content, mood_entry_id, tags, created_at, updated_at")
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
      title: data.title,
      content: data.content,
      moodEntryId: data.mood_entry_id,
      tags: data.tags ?? [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
  });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = patchJournalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid ID, title, and content required.",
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
      item: {
        id: parsed.data.id,
        title: parsed.data.title,
        content: parsed.data.content,
        moodEntryId: parsed.data.moodEntryId ?? null,
        tags: parsed.data.tags,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  const { data, error } = await session.supabase
    .from("journal_entries")
    .update({
      title: parsed.data.title,
      content: parsed.data.content,
      mood_entry_id: parsed.data.moodEntryId ?? null,
      tags: parsed.data.tags,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", session.user.id)
    .select("id, title, content, mood_entry_id, tags, created_at, updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: error?.message ?? "Update failed.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    item: {
      id: data.id,
      title: data.title,
      content: data.content,
      moodEntryId: data.mood_entry_id,
      tags: data.tags ?? [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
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
    .from("journal_entries")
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
