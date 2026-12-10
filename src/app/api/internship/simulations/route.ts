import { NextResponse } from "next/server";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import {
  FICTIONAL_SIMULATIONS,
  getLocalInternshipStore,
  simulationAttemptSchema,
  type SimulationAttemptRecord,
} from "@/modules/internship";

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.learn", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const simulations = FICTIONAL_SIMULATIONS.map((sim) => ({
    id: sim.id,
    title: sim.title,
    fictionalNotice: sim.fictionalNotice,
    setting: sim.setting,
    vignette: sim.vignette,
    dilemmaQuestion: sim.dilemmaQuestion,
    options: sim.options.map((o) => ({
      id: o.id,
      label: o.label,
    })),
  }));

  if (actor.mode === "local_preview" || !actor.supabase) {
    const attempts = getLocalInternshipStore()
      .simulationAttempts.filter((a) => a.userId === actor.userId)
      .map((a) => {
        const sim = FICTIONAL_SIMULATIONS.find((s) => s.id === a.simulationId);
        const opt = sim?.options.find((o) => o.id === a.selectedOptionId);
        return {
          ...a,
          ethicsPrinciple: opt?.ethicsPrinciple ?? "",
          feedback: opt?.feedback ?? "",
        };
      });

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      simulations,
      attempts,
    });
  }

  const { data, error } = await actor.supabase
    .from("internship_simulation_attempts")
    .select(
      "id, user_id, simulation_id, selected_option_id, reflection_note, is_ethical_best_practice, created_at"
    )
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const attempts = (data ?? []).map((a) => {
    const sim = FICTIONAL_SIMULATIONS.find((s) => s.id === a.simulation_id);
    const opt = sim?.options.find((o) => o.id === a.selected_option_id);
    return {
      id: a.id,
      userId: a.user_id,
      simulationId: a.simulation_id,
      selectedOptionId: a.selected_option_id,
      reflectionNote: a.reflection_note,
      isEthicalBestPractice: a.is_ethical_best_practice,
      createdAt: a.created_at,
      ethicsPrinciple: opt?.ethicsPrinciple ?? "",
      feedback: opt?.feedback ?? "",
    };
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    simulations,
    attempts,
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

  const parsed = simulationAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid simulation choice." },
      { status: 400 }
    );
  }

  const sim = FICTIONAL_SIMULATIONS.find(
    (s) => s.id === parsed.data.simulationId
  );
  if (!sim) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "Simulation not found." },
      { status: 404 }
    );
  }

  const option = sim.options.find(
    (o) => o.id === parsed.data.selectedOptionId
  );
  if (!option) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Unknown option selected." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const attempt: SimulationAttemptRecord = {
      id: crypto.randomUUID(),
      userId: actor.userId,
      simulationId: sim.id,
      selectedOptionId: option.id,
      reflectionNote: parsed.data.reflectionNote,
      isEthicalBestPractice: option.isEthicalBestPractice,
      createdAt: now,
    };
    getLocalInternshipStore().simulationAttempts.unshift(attempt);
    return NextResponse.json(
      {
        ok: true,
        attempt: {
          ...attempt,
          ethicsPrinciple: option.ethicsPrinciple,
          feedback: option.feedback,
        },
      },
      { status: 201 }
    );
  }

  const { data, error } = await actor.supabase
    .from("internship_simulation_attempts")
    .insert({
      user_id: actor.userId,
      simulation_id: sim.id,
      selected_option_id: option.id,
      reflection_note: parsed.data.reflectionNote,
      is_ethical_best_practice: option.isEthicalBestPractice,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error?.message ?? "Insert failed." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      attempt: {
        id: data.id,
        userId: data.user_id,
        simulationId: data.simulation_id,
        selectedOptionId: data.selected_option_id,
        reflectionNote: data.reflection_note,
        isEthicalBestPractice: data.is_ethical_best_practice,
        createdAt: data.created_at,
        ethicsPrinciple: option.ethicsPrinciple,
        feedback: option.feedback,
      },
    },
    { status: 201 }
  );
}
