import { randomBytes } from "node:crypto";
import { FICTIONAL_SIMULATIONS, INTERNSHIP_MODULES } from "./curriculum";
import type {
  AssignmentSubmissionRecord,
  CertificateEligibilityResult,
  ModuleProgressRecord,
  SimulationAttemptRecord,
} from "./types";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a unique, human-verifiable certificate code matching
 * `^AAROH-INT-[0-9]{4}-[A-Z0-9]{6}$`.
 */
export function generateInternshipCertificateCode(year = new Date().getUTCFullYear()): string {
  const bytes = randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return `AAROH-INT-${year}-${suffix}`;
}

/**
 * Evaluates whether a learner has satisfied every module reading, graded quiz,
 * written assignment, and fictional ethical case simulation requirement.
 */
export function evaluateCertificateEligibility(params: {
  applicationApproved: boolean;
  moduleProgress: readonly ModuleProgressRecord[];
  assignments: readonly AssignmentSubmissionRecord[];
  simulationAttempts: readonly SimulationAttemptRecord[];
}): CertificateEligibilityResult {
  const progressByModule = new Map(
    params.moduleProgress.map((p) => [p.moduleId, p])
  );
  const assignmentByModule = new Set(
    params.assignments.map((a) => a.moduleId)
  );
  const completedSimIds = new Set(
    params.simulationAttempts.map((s) => s.simulationId)
  );

  const missingItems: string[] = [];
  if (!params.applicationApproved) {
    missingItems.push("Approved internship enrollment status");
  }

  let completedModules = 0;
  let passedQuizzes = 0;
  let submittedAssignments = 0;

  for (const mod of INTERNSHIP_MODULES) {
    const prog = progressByModule.get(mod.id);
    const hasReading = Boolean(prog?.readingCompleted);
    const hasQuiz = Boolean(prog?.quizPassed);
    const hasAssignment = assignmentByModule.has(mod.id);

    if (hasReading) completedModules += 1;
    else missingItems.push(`Complete reading: ${mod.title}`);

    if (hasQuiz) passedQuizzes += 1;
    else missingItems.push(`Pass quiz: ${mod.title}`);

    if (hasAssignment) submittedAssignments += 1;
    else missingItems.push(`Submit reflection assignment: ${mod.title}`);
  }

  let completedSimulations = 0;
  for (const sim of FICTIONAL_SIMULATIONS) {
    if (completedSimIds.has(sim.id)) {
      completedSimulations += 1;
    } else {
      missingItems.push(`Complete fictional case simulation: ${sim.title}`);
    }
  }

  return {
    eligible: missingItems.length === 0,
    completedModules,
    totalModules: INTERNSHIP_MODULES.length,
    passedQuizzes,
    submittedAssignments,
    completedSimulations,
    totalSimulations: FICTIONAL_SIMULATIONS.length,
    missingItems,
  };
}
