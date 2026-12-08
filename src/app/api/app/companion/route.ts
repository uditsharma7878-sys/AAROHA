import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { requireAppSession } from "@/lib/supabase/route-auth";
import { buildAuditLogRecord } from "@/modules/audit";
import { checkRateLimit } from "@/modules/auth";
import {
  AIProviderUnavailableError,
  buildSafeCompanionSystemPrompt,
  completeWithConfiguredProviders,
  consumeAiQuota,
  evaluatePostModelSafety,
  evaluatePreModelSafety,
  extractSafeOptInMemory,
  getAiQuotaSnapshot,
  type CrisisResourceEntry,
  type SafetyCategory,
} from "@/modules/ai";

const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  locale: z.enum(["en", "hi", "mr"]).default("en"),
  sessionId: z.string().uuid().optional(),
  localMemoryOptIn: z.boolean().optional(),
  localMemorySummaries: z.array(z.string().max(400)).max(10).optional(),
});

function streamNdjsonReply(payload: {
  sessionId: string;
  provider: string;
  safetyFlag: SafetyCategory;
  content: string;
  crisisResources?: readonly CrisisResourceEntry[];
  memorySaved?: { memoryKey: string; summary: string } | null;
  quota: ReturnType<typeof getAiQuotaSnapshot>;
}) {
  const encoder = new TextEncoder();
  const words = payload.content.split(/(\s+)/);

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          JSON.stringify({
            type: "meta",
            sessionId: payload.sessionId,
            provider: payload.provider,
            safetyFlag: payload.safetyFlag,
            crisisResources: payload.crisisResources ?? [],
            quota: payload.quota,
          }) + "\n"
        )
      );

      for (const piece of words) {
        if (!piece) continue;
        controller.enqueue(
          encoder.encode(JSON.stringify({ type: "chunk", text: piece }) + "\n")
        );
      }

      controller.enqueue(
        encoder.encode(
          JSON.stringify({
            type: "done",
            memorySaved: payload.memorySaved ?? null,
          }) + "\n"
        )
      );
      controller.close();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET() {
  const env = getEnv();
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;

  const userId =
    session.kind === "authenticated" ? session.user.id : "local-preview-user";

  const quota = getAiQuotaSnapshot(
    userId,
    env.AI_USER_DAILY_QUOTA,
    env.AI_GLOBAL_DAILY_QUOTA
  );

  if (session.kind === "local_preview") {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      provider: env.AI_PROVIDER,
      failoverConfigured: Boolean(env.AI_FAILOVER_PROVIDERS),
      quota,
      messages: [],
    });
  }

  const { data: messages } = await session.supabase
    .from("ai_chat_messages")
    .select("id, session_id, role, content, safety_flag, provider, created_at")
    .order("created_at", { ascending: true })
    .limit(60);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    provider: env.AI_PROVIDER,
    failoverConfigured: Boolean(env.AI_FAILOVER_PROVIDERS),
    quota,
    messages: (messages ?? []).map((m) => ({
      id: m.id,
      sessionId: m.session_id,
      role: m.role,
      content: m.content,
      safetyFlag: m.safety_flag,
      provider: m.provider,
      createdAt: m.created_at,
    })),
  });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const burst = checkRateLimit(`ai:chat:ip:${ip}`, 30, 60 * 1000);
  if (!burst.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Please pause briefly before sending another message.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(burst.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please write a message between 1 and 2000 characters.",
      },
      { status: 400 }
    );
  }

  const env = getEnv();
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;

  const userId =
    session.kind === "authenticated" ? session.user.id : "local-preview-user";

  const quota = consumeAiQuota(
    userId,
    env.AI_USER_DAILY_QUOTA,
    env.AI_GLOBAL_DAILY_QUOTA
  );
  if (!quota.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: quota.reason ?? "QUOTA_EXCEEDED",
        message:
          quota.reason === "GLOBAL_QUOTA_EXCEEDED"
            ? "AAROH's shared daily AI companion budget has been reached for today. Breathing, journaling, and crisis resources remain unlimited."
            : "You have reached your daily AI companion message limit for today. Calm breathing, mood tracking, journaling, and crisis support remain open.",
        quota,
      },
      { status: 429 }
    );
  }

  // Resolve chat session ID when running against Supabase
  let activeSessionId = parsed.data.sessionId ?? crypto.randomUUID();
  let memoryEnabled = Boolean(parsed.data.localMemoryOptIn);
  let memorySummaries: string[] = parsed.data.localMemorySummaries ?? [];

  if (session.kind === "authenticated") {
    if (!parsed.data.sessionId) {
      const { data: createdSession } = await session.supabase
        .from("ai_chat_sessions")
        .insert({
          user_id: userId,
          locale: parsed.data.locale,
          title: parsed.data.message.slice(0, 60),
        })
        .select("id")
        .single();
      if (createdSession?.id) {
        activeSessionId = createdSession.id;
      }
    }

    const [{ data: memConsent }, { data: memRows }] = await Promise.all([
      session.supabase
        .from("consents")
        .select("granted")
        .eq("user_id", userId)
        .eq("consent_type", "ai_memory_opt_in")
        .order("granted_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      session.supabase
        .from("ai_memory_items")
        .select("summary")
        .eq("user_id", userId)
        .limit(8),
    ]);

    memoryEnabled = Boolean(memConsent?.granted);
    memorySummaries = memoryEnabled
      ? (memRows ?? []).map((r) => r.summary)
      : [];
  }

  // 1. Deterministic Pre-Model Safety Filter
  const preSafety = evaluatePreModelSafety(
    parsed.data.message,
    parsed.data.locale
  );
  if (preSafety.blocked && preSafety.responseText) {
    if (session.kind === "authenticated") {
      await session.supabase.from("ai_chat_messages").insert([
        {
          user_id: userId,
          session_id: activeSessionId,
          role: "user",
          content: parsed.data.message,
          safety_flag: preSafety.category,
          provider: "safety-filter",
        },
        {
          user_id: userId,
          session_id: activeSessionId,
          role: "assistant",
          content: preSafety.responseText,
          safety_flag: preSafety.category,
          provider: "safety-filter",
        },
      ]);
    }

    return streamNdjsonReply({
      sessionId: activeSessionId,
      provider: "safety-filter",
      safetyFlag: preSafety.category,
      content: preSafety.responseText,
      ...(preSafety.crisisResources
        ? { crisisResources: preSafety.crisisResources }
        : {}),
      memorySaved: null,
      quota,
    });
  }

  // 2. Call Configured AIProvider (with explicit-only failover)
  const systemPrompt = buildSafeCompanionSystemPrompt(
    parsed.data.locale,
    memoryEnabled ? memorySummaries : []
  );

  let modelReplyText = "";
  let usedProvider: string = env.AI_PROVIDER;

  try {
    const completion = await completeWithConfiguredProviders(
      {
        systemPrompt,
        userMessage: parsed.data.message,
        locale: parsed.data.locale,
      },
      env
    );
    modelReplyText = completion.content;
    usedProvider = completion.provider;
  } catch (err) {
    const attempted =
      err instanceof AIProviderUnavailableError
        ? err.attemptedProviders
        : [env.AI_PROVIDER];

    return NextResponse.json(
      {
        ok: false,
        code: "PROVIDER_UNAVAILABLE",
        provider: env.AI_PROVIDER,
        attemptedProviders: attempted,
        message:
          "The configured free AI model is currently unavailable or not running in this environment. You can still use Breathing Exercises, Private Journaling, Mood Tracking, and free Crisis Support anytime.",
        quota,
      },
      { status: 503 }
    );
  }

  // 3. Deterministic Post-Model Safety Audit
  const postSafety = evaluatePostModelSafety(
    modelReplyText,
    parsed.data.locale
  );
  const finalContent =
    postSafety.blocked && postSafety.responseText
      ? postSafety.responseText
      : modelReplyText;
  const finalFlag: SafetyCategory = postSafety.blocked
    ? postSafety.category
    : "none";

  // 4. Optional Isolated Non-Clinical Memory Extraction
  const extractedMemory = memoryEnabled
    ? extractSafeOptInMemory(parsed.data.message, finalFlag)
    : null;

  if (session.kind === "authenticated") {
    await session.supabase.from("ai_chat_messages").insert([
      {
        user_id: userId,
        session_id: activeSessionId,
        role: "user",
        content: parsed.data.message,
        safety_flag: "none",
        provider: usedProvider,
      },
      {
        user_id: userId,
        session_id: activeSessionId,
        role: "assistant",
        content: finalContent,
        safety_flag: finalFlag,
        provider: usedProvider,
      },
    ]);

    if (extractedMemory) {
      await session.supabase.from("ai_memory_items").upsert(
        {
          user_id: userId,
          memory_key: extractedMemory.memoryKey,
          summary: extractedMemory.summary,
        },
        { onConflict: "user_id,memory_key" }
      );
    }
  }

  return streamNdjsonReply({
    sessionId: activeSessionId,
    provider: usedProvider,
    safetyFlag: finalFlag,
    content: finalContent,
    ...(postSafety.crisisResources
      ? { crisisResources: postSafety.crisisResources }
      : {}),
    memorySaved: extractedMemory,
    quota,
  });
}

export async function DELETE() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;
  if (session.kind === "local_preview") {
    return NextResponse.json({ ok: true, mode: "local_preview" });
  }

  await session.supabase
    .from("ai_chat_messages")
    .delete()
    .eq("user_id", session.user.id);
  await session.supabase
    .from("ai_chat_sessions")
    .delete()
    .eq("user_id", session.user.id);

  const audit = buildAuditLogRecord({
    actorUserId: session.user.id,
    action: "ai.chats_deleted",
    resourceType: "ai_chat_sessions",
    resourceId: session.user.id,
  });
  await session.supabase.from("audit_logs").insert({
    actor_user_id: audit.actorUserId,
    action: audit.action,
    resource_type: audit.resourceType,
    resource_id: audit.resourceId,
    metadata: audit.metadata,
  });

  return NextResponse.json({ ok: true, mode: "supabase" });
}
