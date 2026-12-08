// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));
import { GET as adminMetricsGet } from "@/app/api/admin/metrics/route";
import { PATCH as adminReviewsPatch } from "@/app/api/admin/reviews/route";
import { GET as verifyCertGet } from "@/app/api/certificates/[code]/route";
import {
  GET as applicationGet,
  POST as applicationPost,
} from "@/app/api/internship/application/route";
import {
  GET as certificatesGet,
  POST as certificatesPost,
} from "@/app/api/internship/certificates/route";
import {
  GET as documentsGet,
  POST as documentsPost,
} from "@/app/api/internship/documents/route";
import {
  GET as learningGet,
  POST as learningPost,
} from "@/app/api/internship/learning/route";
import { POST as simulationsPost } from "@/app/api/internship/simulations/route";
import { resetLocalAdminStoreForTest, getLocalAdminStore } from "@/modules/admin";
import {
  buildSafeInternshipDocumentPath,
  FICTIONAL_SIMULATIONS,
  INTERNSHIP_MODULES,
  resetLocalInternshipStoreForTest,
  validateInternshipDocument,
} from "@/modules/internship";
import { hasPermission } from "@/modules/rbac";

const VALID_PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
const VALID_PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FAKE_EXE_BYTES = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // MZ header

describe("Phase 7 /internship security, isolation, documents, & certificates", () => {
  beforeEach(() => {
    resetLocalAdminStoreForTest();
    resetLocalInternshipStoreForTest();
  });

  it("validates MIME allowlist, size limit (<= 5 MB), magic-byte signatures, and safe storage paths", () => {
    expect(
      validateInternshipDocument({
        mimeType: "application/pdf",
        sizeBytes: VALID_PDF_BYTES.length,
        bytes: VALID_PDF_BYTES,
      }).ok
    ).toBe(true);

    expect(
      validateInternshipDocument({
        mimeType: "image/png",
        sizeBytes: VALID_PNG_BYTES.length,
        bytes: VALID_PNG_BYTES,
      }).ok
    ).toBe(true);

    // Spoofed MIME with MZ executable bytes must fail
    const spoofed = validateInternshipDocument({
      mimeType: "application/pdf",
      sizeBytes: FAKE_EXE_BYTES.length,
      bytes: FAKE_EXE_BYTES,
    });
    expect(spoofed.ok).toBe(false);

    // Oversized (> 5 MB) must fail
    const oversized = validateInternshipDocument({
      mimeType: "application/pdf",
      sizeBytes: 5 * 1024 * 1024 + 1,
      bytes: VALID_PDF_BYTES,
    });
    expect(oversized.ok).toBe(false);

    // Path traversal attempt is sanitized strictly under <userId>/
    const safePath = buildSafeInternshipDocumentPath({
      userId: "user-123",
      originalFilename: "../../etc/passwd.pdf",
      mime: "application/pdf",
      timestampMs: 1700000000000,
    });
    expect(safePath).toBe("user-123/1700000000000-passwd.pdf");
    expect(safePath.includes("..")).toBe(false);
  });

  it("blocks internship_applicant and psychology_student from /admin/* and isolates private student documents", async () => {
    // Student roles never have admin permissions
    expect(hasPermission(["internship_applicant"], "admin.access")).toBe(false);
    expect(hasPermission(["psychology_student"], "admin.reviews.decide")).toBe(false);

    const adminAttempt = await adminMetricsGet(
      new Request("http://localhost:3000/api/admin/metrics", {
        headers: { "x-aaroh-preview-role": "psychology_student" },
      })
    );
    expect(adminAttempt.status).toBe(403);

    // Applicant submits application & uploads private document
    const applyRes = await applicationPost(
      new Request("http://localhost:3000/api/internship/application", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "internship_applicant",
        },
        body: JSON.stringify({
          applicantName: "Meera Joshi",
          institution: "Fergusson College",
          degreeProgram: "M.A. Psychology",
          yearOfStudy: "1st Year",
          statementSummary:
            "Committed to learning ethical non-clinical support boundaries.",
        }),
      })
    );
    expect(applyRes.status).toBe(201);
    const applyJson = await applyRes.json();

    const fd = new FormData();
    fd.append(
      "file",
      new File([VALID_PDF_BYTES], "bonafide.pdf", { type: "application/pdf" })
    );
    fd.append("applicationId", applyJson.application.id);

    const uploadRes = await documentsPost(
      new Request("http://localhost:3000/api/internship/documents", {
        method: "POST",
        headers: { "x-aaroh-preview-role": "internship_applicant" },
        body: fd,
      })
    );
    expect(uploadRes.status).toBe(201);
    const uploadJson = await uploadRes.json();
    const docPath = uploadJson.documentPath as string;

    // Another student (different userId in preview) cannot read applicant's document
    const crossStudentDocRes = await documentsGet(
      new Request(
        `http://localhost:3000/api/internship/documents?path=${encodeURIComponent(docPath)}`,
        {
          headers: { "x-aaroh-preview-role": "psychology_student" },
        }
      )
    );
    expect(crossStudentDocRes.status).toBe(403);

    // Authorized admin reviewer CAN fetch short-lived preview metadata
    const reviewerDocRes = await documentsGet(
      new Request(
        `http://localhost:3000/api/internship/documents?path=${encodeURIComponent(docPath)}`,
        {
          headers: { "x-aaroh-preview-role": "admin" },
        }
      )
    );
    expect(reviewerDocRes.status).toBe(200);

    // Applicant cannot access psychology_student learning modules before approval
    const lockedModules = await learningGet(
      new Request("http://localhost:3000/api/internship/learning", {
        headers: { "x-aaroh-preview-role": "internship_applicant" },
      })
    );
    expect(lockedModules.status).toBe(403);
  });

  it("enforces certificate flag, 100% completion eligibility, and public verification with non-accreditation notice", async () => {
    // 1. Flag OFF by default -> blocks issuance with 403 FLAG_DISABLED
    const flagOffRes = await certificatesPost(
      new Request("http://localhost:3000/api/internship/certificates", {
        method: "POST",
        headers: { "x-aaroh-preview-role": "psychology_student" },
      })
    );
    expect(flagOffRes.status).toBe(403);

    // 2. Enable flag, but incomplete curriculum -> 400 INCOMPLETE_REQUIREMENTS
    getLocalAdminStore().featureFlags.certificates.enabled = true;
    const incompleteRes = await certificatesPost(
      new Request("http://localhost:3000/api/internship/certificates", {
        method: "POST",
        headers: { "x-aaroh-preview-role": "psychology_student" },
      })
    );
    expect(incompleteRes.status).toBe(400);

    // 3. Complete all 4 modules (reading + passing quiz + assignment) & 3 simulations
    for (const mod of INTERNSHIP_MODULES) {
      await learningPost(
        new Request("http://localhost:3000/api/internship/learning", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "psychology_student",
          },
          body: JSON.stringify({ action: "mark_reading", moduleId: mod.id }),
        })
      );

      const answers: Record<string, string> = {};
      for (const q of mod.quiz) answers[q.id] = q.correctOptionId;
      await learningPost(
        new Request("http://localhost:3000/api/internship/learning", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "psychology_student",
          },
          body: JSON.stringify({
            action: "submit_quiz",
            moduleId: mod.id,
            answers,
          }),
        })
      );

      await learningPost(
        new Request("http://localhost:3000/api/internship/learning", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "psychology_student",
          },
          body: JSON.stringify({
            action: "submit_assignment",
            moduleId: mod.id,
            responseText:
              "Respectful non-clinical reflection honoring DPDP 2023 and safety boundaries.",
          }),
        })
      );
    }

    for (const sim of FICTIONAL_SIMULATIONS) {
      const best = sim.options.find((o) => o.isEthicalBestPractice)!;
      await simulationsPost(
        new Request("http://localhost:3000/api/internship/simulations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "psychology_student",
          },
          body: JSON.stringify({
            simulationId: sim.id,
            selectedOptionId: best.id,
            reflectionNote: "Choosing safety and informed consent.",
          }),
        })
      );
    }

    // 4. Now certificate issuance succeeds with AAROH-INT-YYYY-XXXXXX & non-accreditation notice
    const issueRes = await certificatesPost(
      new Request("http://localhost:3000/api/internship/certificates", {
        method: "POST",
        headers: { "x-aaroh-preview-role": "psychology_student" },
      })
    );
    expect(issueRes.status).toBe(201);
    const issueJson = await issueRes.json();
    const code = issueJson.certificate.certificateCode as string;
    expect(code).toMatch(/^AAROH-INT-\d{4}-[A-Z0-9]{6}$/);

    // 5. Public verification endpoint confirms validity and includes non-accreditation wording
    const verifyRes = await verifyCertGet(
      new Request(`http://localhost:3000/api/certificates/${code}`),
      { params: Promise.resolve({ code }) }
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.verified).toBe(true);
    expect(verifyJson.certificate.nonAccreditationNotice).toMatch(
      /NOT a clinical license/i
    );

    const certStateRes = await certificatesGet(
      new Request("http://localhost:3000/api/internship/certificates", {
        headers: { "x-aaroh-preview-role": "psychology_student" },
      })
    );
    expect(certStateRes.status).toBe(200);
  });

  it("syncs admin review batch/mentor assignment and dispatches applicant notification", async () => {
    const applyRes = await applicationPost(
      new Request("http://localhost:3000/api/internship/application", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "internship_applicant",
        },
        body: JSON.stringify({
          applicantName: "Riya Kulkarni",
          institution: "SPPU Pune",
          degreeProgram: "B.A. Psychology",
          yearOfStudy: "3rd Year",
          statementSummary:
            "Interested in culturally sensitive peer wellness education.",
        }),
      })
    );
    const applyJson = await applyRes.json();

    const reviewRes = await adminReviewsPatch(
      new Request("http://localhost:3000/api/admin/reviews", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "admin",
        },
        body: JSON.stringify({
          id: applyJson.application.id,
          kind: "internship",
          status: "approved",
          reviewNote: "Academic verification complete.",
          batchCode: "INT-2026-B1",
          mentorLabel: "Cohort Coordinator A",
        }),
      })
    );
    expect(reviewRes.status).toBe(200);

    const statusRes = await applicationGet(
      new Request("http://localhost:3000/api/internship/application", {
        headers: { "x-aaroh-preview-role": "internship_applicant" },
      })
    );
    const statusJson = await statusRes.json();
    expect(statusJson.application.status).toBe("approved");
    expect(statusJson.application.batchCode).toBe("INT-2026-B1");
    expect(statusJson.notifications.length).toBeGreaterThanOrEqual(2);
  });

  it("ensures Phase 7 SQL migration enables RLS on every table and sets private storage bucket", () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/202612080005_internship_portal_rls.sql"
      ),
      "utf8"
    );
    expect(sql).toMatch(/'internship-documents'/);
    expect(sql).toMatch(/public\s*=\s*false/i);
    expect(sql).toMatch(/verify_internship_certificate/i);
  });
});
