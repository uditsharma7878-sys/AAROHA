import { NextResponse } from "next/server";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import {
  getLocalInternshipStore,
  INTERNSHIP_MODULES,
  moduleProgressActionSchema,
  type AssignmentSubmissionRecord,
  type ModuleProgressRecord,
} from "@/modules/internship";

const PASSING_SCORE_THRESHOLD = 2;

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.learn", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const sanitizedModules = INTERNSHIP_MODULES.map((m) => ({
    id: m.id,
    order: m.order,
    title: m.title,
    durationMinutes: m.durationMinutes,
    summary: m.summary,
    objectives: m.objectives,
    readingBody: m.readingBody,
    referenceLinks: m.referenceLinks,
    quiz: m.quiz.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
    })),
    assignmentPrompt: m.assignmentPrompt,
  }));

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const progress = store.moduleProgress.get(actor.userId) ?? [];
    const assignments = store.assignments.filter(
      (a) => a.userId === actor.userId
    );

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      modules: sanitizedModules,
      progress,
      assignments,
    });
  }

  const [{ data: progRows }, { data: assignRows }] = await Promise.all([
    actor.supabase
      .from("internship_module_progress")
      .select(
        "module_id, reading_completed, quiz_score, quiz_total, quiz_passed, updated_at"
      )
      .eq("user_id", actor.userId),
    actor.supabase
      .from("internship_assignment_submissions")
      .select("id, user_id, module_id, response_text, status, submitted_at, updated_at")
      .eq("user_id", actor.userId),
  ]);

  const progress: ModuleProgressRecord[] = (progRows ?? []).map((p) => ({
    moduleId: p.module_id,
    readingCompleted: p.reading_completed,
    quizScore: p.quiz_score,
    quizTotal: p.quiz_total,
    quizPassed: p.quiz_passed,
    updatedAt: p.updated_at,
  }));

  const assignments: AssignmentSubmissionRecord[] = (assignRows ?? []).map(
    (a) => ({
      id: a.id,
      userId: a.user_id,
      moduleId: a.module_id,
      responseText: a.response_text,
      status: a.status,
      submittedAt: a.submitted_at,
      updatedAt: a.updated_at,
    })
  );

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    modules: sanitizedModules,
    progress,
    assignments,
  });
}

export async function POST(request: Request) {
  const guard = await requireInternshipApiAccess("internship.learn", request);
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

  const parsed = moduleProgressActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid learning payload." },
      { status: 400 }
    );
  }

  const mod = INTERNSHIP_MODULES.find((m) => m.id === parsed.data.moduleId);
  if (!mod) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "Unknown learning module." },
      { status: 404 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (parsed.data.action === "mark_reading") {
    if (actor.mode === "local_preview" || !actor.supabase) {
      const store = getLocalInternshipStore();
      const list = store.moduleProgress.get(actor.userId) ?? [];
      const existing = list.find((p) => p.moduleId === mod.id);
      if (existing) {
        existing.readingCompleted = true;
        existing.updatedAt = now;
      } else {
        list.push({
          moduleId: mod.id,
          readingCompleted: true,
          quizScore: 0,
          quizTotal: mod.quiz.length,
          quizPassed: false,
          updatedAt: now,
        });
      }
      store.moduleProgress.set(actor.userId, list);
      return NextResponse.json({
        ok: true,
        progress: list.find((p) => p.moduleId === mod.id),
      });
    }

    const { data, error } = await actor.supabase
      .from("internship_module_progress")
      .upsert(
        {
          user_id: actor.userId,
          module_id: mod.id,
          reading_completed: true,
        },
        { onConflict: "user_id,module_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, progress: data });
  }

  if (parsed.data.action === "submit_quiz") {
    let score = 0;
    const feedback = mod.quiz.map((q) => {
      const chosen = parsed.data.action === "submit_quiz"
        ? parsed.data.answers[q.id]
        : undefined;
      const correct = chosen === q.correctOptionId;
      if (correct) score += 1;
      return {
        questionId: q.id,
        correct,
        explanation: q.explanation,
      };
    });

    const total = mod.quiz.length;
    const passed = score >= PASSING_SCORE_THRESHOLD;

    if (actor.mode === "local_preview" || !actor.supabase) {
      const store = getLocalInternshipStore();
      const list = store.moduleProgress.get(actor.userId) ?? [];
      const existing = list.find((p) => p.moduleId === mod.id);
      if (existing) {
        existing.quizScore = Math.max(existing.quizScore, score);
        existing.quizTotal = total;
        existing.quizPassed = existing.quizPassed || passed;
        existing.updatedAt = now;
      } else {
        list.push({
          moduleId: mod.id,
          readingCompleted: false,
          quizScore: score,
          quizTotal: total,
          quizPassed: passed,
          updatedAt: now,
        });
      }
      store.moduleProgress.set(actor.userId, list);
      return NextResponse.json({
        ok: true,
        score,
        total,
        passed,
        feedback,
        progress: list.find((p) => p.moduleId === mod.id),
      });
    }

    const { data, error } = await actor.supabase
      .from("internship_module_progress")
      .upsert(
        {
          user_id: actor.userId,
          module_id: mod.id,
          quiz_score: score,
          quiz_total: total,
          quiz_passed: passed,
        },
        { onConflict: "user_id,module_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      score,
      total,
      passed,
      feedback,
      progress: data,
    });
  }

  // submit_assignment
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const existing = store.assignments.find(
      (a) => a.userId === actor.userId && a.moduleId === mod.id
    );
    if (existing) {
      existing.responseText = parsed.data.responseText;
      existing.updatedAt = now;
      return NextResponse.json({ ok: true, assignment: existing });
    }
    const created: AssignmentSubmissionRecord = {
      id: crypto.randomUUID(),
      userId: actor.userId,
      moduleId: mod.id,
      responseText: parsed.data.responseText,
      status: "submitted",
      submittedAt: now,
      updatedAt: now,
    };
    store.assignments.push(created);
    return NextResponse.json({ ok: true, assignment: created }, { status: 201 });
  }

  const { data, error } = await actor.supabase
    .from("internship_assignment_submissions")
    .upsert(
      {
        user_id: actor.userId,
        module_id: mod.id,
        response_text: parsed.data.responseText,
        status: "submitted",
      },
      { onConflict: "user_id,module_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, assignment: data }, { status: 201 });
}
