// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

import { PATCH as adminFlagsPatch } from "@/app/api/admin/flags/route";
import { PATCH as adminReviewsPatch } from "@/app/api/admin/reviews/route";
import {
  GET as appointmentsGet,
  PATCH as appointmentsPatch,
  POST as appointmentsPost,
} from "@/app/api/appointments/route";
import {
  GET as proApplicationGet,
  POST as proApplicationPost,
} from "@/app/api/professional/application/route";
import {
  GET as proAvailabilityGet,
  POST as proAvailabilityPost,
} from "@/app/api/professional/availability/route";
import {
  GET as proDocsGet,
  POST as proDocsPost,
} from "@/app/api/professional/documents/route";
import { PATCH as proProfilePatch } from "@/app/api/professional/profile/route";
import { resetLocalAdminStoreForTest } from "@/modules/admin";
import {
  buildSafeProfessionalDocumentPath,
  resetLocalProfessionalStoreForTest,
  validateProfessionalDocument,
} from "@/modules/professional";

const TEST_PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
const TEST_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TEST_FAKE_BIN = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);

async function createApprovedFixtureProfessional() {
  const applyRes = await proApplicationPost(
    new Request("http://localhost:3000/api/professional/application", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-aaroh-preview-role": "verified_psychologist",
      },
      body: JSON.stringify({
        fullName: "TEST FIXTURE: Dr. Test Clinician",
        registrationCouncil: "RCI Test Fixture Council",
        licenseReference: "RCI-TEST-0001",
        specialization: "Counseling Psychology (Test Fixture)",
        yearsExperience: 5,
        languages: ["en", "hi"],
        practiceAreas: ["Stress & Burnout"],
        bioSummary:
          "Test-only fixture psychologist profile for Phase 8 verification.",
      }),
    })
  );
  expect(applyRes.status).toBe(201);
  const { application } = await applyRes.json();

  // Upload both credential and identity docs -> transitions submitted -> pending_verification
  const credFd = new FormData();
  credFd.append("docKind", "credential");
  credFd.append("applicationId", application.id);
  credFd.append("file", new File([TEST_PDF], "rci-test.pdf", { type: "application/pdf" }));
  const credRes = await proDocsPost(
    new Request("http://localhost:3000/api/professional/documents", {
      method: "POST",
      headers: { "x-aaroh-preview-role": "verified_psychologist" },
      body: credFd,
    })
  );
  expect(credRes.status).toBe(201);
  const credJson = await credRes.json();

  const idFd = new FormData();
  idFd.append("docKind", "identity");
  idFd.append("applicationId", application.id);
  idFd.append("file", new File([TEST_PNG], "id-test.png", { type: "image/png" }));
  const idRes = await proDocsPost(
    new Request("http://localhost:3000/api/professional/documents", {
      method: "POST",
      headers: { "x-aaroh-preview-role": "verified_psychologist" },
      body: idFd,
    })
  );
  expect(idRes.status).toBe(201);
  const idJson = await idRes.json();
  expect(idJson.status).toBe("pending_verification");

  // Pending profile must NOT appear in /api/appointments or publish availability
  const pendingSlotAttempt = await proAvailabilityPost(
    new Request("http://localhost:3000/api/professional/availability", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-aaroh-preview-role": "verified_psychologist",
      },
      body: JSON.stringify({
        startsAt: new Date(Date.now() + 72 * 3600_000).toISOString(),
        endsAt: new Date(Date.now() + 73 * 3600_000).toISOString(),
      }),
    })
  );
  expect(pendingSlotAttempt.status).toBe(403);

  // Admin moves under_review -> approved
  const underReviewRes = await adminReviewsPatch(
    new Request("http://localhost:3000/api/admin/reviews", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-aaroh-preview-role": "admin",
      },
      body: JSON.stringify({
        id: application.id,
        kind: "professional",
        status: "under_review",
        reviewNote: "Reviewing credential & identity documents.",
      }),
    })
  );
  expect(underReviewRes.status).toBe(200);

  const approveRes = await adminReviewsPatch(
    new Request("http://localhost:3000/api/admin/reviews", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-aaroh-preview-role": "admin",
      },
      body: JSON.stringify({
        id: application.id,
        kind: "professional",
        status: "approved",
        reviewNote: "Verified RCI test fixture credential and identity.",
      }),
    })
  );
  expect(approveRes.status).toBe(200);

  return {
    applicationId: application.id as string,
    professionalUserId: application.userId as string,
    credentialDocPath: credJson.documentPath as string,
    identityDocPath: idJson.documentPath as string,
  };
}

describe("Phase 8 /professional lifecycle, private docs, feature-flag honesty, policies & concurrency", () => {
  beforeEach(() => {
    resetLocalAdminStoreForTest();
    resetLocalProfessionalStoreForTest();
  });

  it("has zero fake/seeded professionals initially and shows unavailable state while blocking flag enablement", async () => {
    const res = await appointmentsGet(
      new Request("http://localhost:3000/api/appointments", {
        headers: { "x-aaroh-preview-role": "adult_user" },
      })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.approvedCount).toBe(0);
    expect(json.professionals).toEqual([]);
    expect(json.serviceAvailable).toBe(false);
    expect(json.unavailableReason).toBe("no_approved_professionals");

    // Super admin cannot enable appointments flag when zero approved professionals exist
    const enableBlocked = await adminFlagsPatch(
      new Request("http://localhost:3000/api/admin/flags", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "super_admin",
        },
        body: JSON.stringify({
          key: "appointments",
          enabled: true,
          reason: "Should fail without approved supply",
        }),
      })
    );
    expect(enableBlocked.status).toBe(409);
  });

  it("validates credential/identity documents, prevents spoofing/traversal, and restricts signed URL access", async () => {
    expect(
      validateProfessionalDocument({
        mimeType: "application/pdf",
        sizeBytes: TEST_PDF.length,
        bytes: TEST_PDF,
      }).ok
    ).toBe(true);

    expect(
      validateProfessionalDocument({
        mimeType: "application/pdf",
        sizeBytes: TEST_FAKE_BIN.length,
        bytes: TEST_FAKE_BIN,
      }).ok
    ).toBe(false);

    const safe = buildSafeProfessionalDocumentPath({
      userId: "pro-1",
      docKind: "identity",
      originalFilename: "../../secret/id.png",
      mime: "image/png",
      timestampMs: 1700000000000,
    });
    expect(safe).toBe("pro-1/1700000000000-identity-id.png");

    const { credentialDocPath } = await createApprovedFixtureProfessional();

    // Non-owner adult_user cannot access professional's verification document
    const crossRead = await proDocsGet(
      new Request(
        `http://localhost:3000/api/professional/documents?path=${encodeURIComponent(credentialDocPath)}`,
        { headers: { "x-aaroh-preview-role": "adult_user" } }
      )
    );
    expect(crossRead.status).toBe(403);

    // Admin reviewer CAN access signed preview URL
    const adminRead = await proDocsGet(
      new Request(
        `http://localhost:3000/api/professional/documents?path=${encodeURIComponent(credentialDocPath)}`,
        { headers: { "x-aaroh-preview-role": "admin" } }
      )
    );
    expect(adminRead.status).toBe(200);
  });

  it("prevents double-booking under concurrent Promise.all requests and enforces policy, confidentiality & suspension", async () => {
    const { applicationId, professionalUserId } =
      await createApprovedFixtureProfessional();

    // Enable appointments flag now that 1 approved professional exists
    const flagRes = await adminFlagsPatch(
      new Request("http://localhost:3000/api/admin/flags", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "super_admin",
        },
        body: JSON.stringify({
          key: "appointments",
          enabled: true,
          reason: "Verified test fixture clinician approved",
        }),
      })
    );
    expect(flagRes.status).toBe(200);

    // Publish two future slots (72h and 96h out)
    const slot1Start = new Date(Date.now() + 72 * 3600_000).toISOString();
    const slot1End = new Date(Date.now() + 73 * 3600_000).toISOString();
    const slot2Start = new Date(Date.now() + 96 * 3600_000).toISOString();
    const slot2End = new Date(Date.now() + 97 * 3600_000).toISOString();

    const s1Res = await proAvailabilityPost(
      new Request("http://localhost:3000/api/professional/availability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "verified_psychologist",
        },
        body: JSON.stringify({ startsAt: slot1Start, endsAt: slot1End }),
      })
    );
    expect(s1Res.status).toBe(201);
    const { slot: slot1 } = await s1Res.json();

    const s2Res = await proAvailabilityPost(
      new Request("http://localhost:3000/api/professional/availability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "verified_psychologist",
        },
        body: JSON.stringify({ startsAt: slot2Start, endsAt: slot2End }),
      })
    );
    expect(s2Res.status).toBe(201);
    const { slot: slot2 } = await s2Res.json();

    // Overlapping slot creation must fail with 409
    const overlapSlot = await proAvailabilityPost(
      new Request("http://localhost:3000/api/professional/availability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "verified_psychologist",
        },
        body: JSON.stringify({ startsAt: slot1Start, endsAt: slot1End }),
      })
    );
    expect(overlapSlot.status).toBe(409);

    // Booking without explicit confidentiality consent must fail (400)
    const missingConsent = await appointmentsPost(
      new Request("http://localhost:3000/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "adult_user",
        },
        body: JSON.stringify({
          action: "book",
          professionalUserId,
          slotId: slot1.id,
          sessionConfidentialityConsent: false,
        }),
      })
    );
    expect(missingConsent.status).toBe(400);

    // CONCURRENCY TEST: two clients race to book the exact same slot simultaneously
    const [race1, race2] = await Promise.all([
      appointmentsPost(
        new Request("http://localhost:3000/api/appointments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "adult_user",
            "x-aaroh-preview-user-id": "00000000-0000-4000-8000-000000000091",
          },
          body: JSON.stringify({
            action: "book",
            professionalUserId,
            slotId: slot1.id,
            sessionConfidentialityConsent: true,
            clientNote: "Concurrent user A",
          }),
        })
      ),
      appointmentsPost(
        new Request("http://localhost:3000/api/appointments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aaroh-preview-role": "adult_user",
            "x-aaroh-preview-user-id": "00000000-0000-4000-8000-000000000092",
          },
          body: JSON.stringify({
            action: "book",
            professionalUserId,
            slotId: slot1.id,
            sessionConfidentialityConsent: true,
            clientNote: "Concurrent user B",
          }),
        })
      ),
    ]);

    expect([race1.status, race2.status].sort()).toEqual([201, 409]);

    const winnerRes = race1.status === 201 ? race1 : race2;
    const winnerUid =
      race1.status === 201
        ? "00000000-0000-4000-8000-000000000091"
        : "00000000-0000-4000-8000-000000000092";
    const { appointment: bookedAppt } = await winnerRes.json();

    // Winner can reschedule to slot2 within 24h policy window
    const reschedRes = await appointmentsPatch(
      new Request("http://localhost:3000/api/appointments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "adult_user",
          "x-aaroh-preview-user-id": winnerUid,
        },
        body: JSON.stringify({
          action: "reschedule",
          appointmentId: bookedAppt.id,
          newSlotId: slot2.id,
        }),
      })
    );
    expect(reschedRes.status).toBe(200);
    const { appointment: rescheduledAppt } = await reschedRes.json();

    // Cancel rescheduled appointment within policy
    const cancelRes = await appointmentsPatch(
      new Request("http://localhost:3000/api/appointments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "adult_user",
          "x-aaroh-preview-user-id": winnerUid,
        },
        body: JSON.stringify({
          action: "cancel",
          appointmentId: rescheduledAppt.id,
          reason: "Schedule conflict resolved",
        }),
      })
    );
    expect(cancelRes.status).toBe(200);
    const cancelJson = await cancelRes.json();
    expect(cancelJson.policy.policyOutcome).toBe("within_policy");

    // Suspending the professional immediately hides them from public directory & blocks slot creation
    const suspendRes = await adminReviewsPatch(
      new Request("http://localhost:3000/api/admin/reviews", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "admin",
        },
        body: JSON.stringify({
          id: applicationId,
          kind: "professional",
          status: "suspended",
          reviewNote: "Suspended during routine audit check.",
        }),
      })
    );
    expect(suspendRes.status).toBe(200);

    const afterSuspend = await appointmentsGet(
      new Request("http://localhost:3000/api/appointments", {
        headers: { "x-aaroh-preview-role": "adult_user" },
      })
    );
    const afterSuspendJson = await afterSuspend.json();
    expect(afterSuspendJson.serviceAvailable).toBe(false);
    expect(afterSuspendJson.approvedCount).toBe(0);

    // Suspended account cannot re-list itself publicly
    const relistBlocked = await proProfilePatch(
      new Request("http://localhost:3000/api/professional/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-aaroh-preview-role": "verified_psychologist",
        },
        body: JSON.stringify({
          specialization: "Counseling",
          practiceAreas: ["Stress & Burnout"],
          languages: ["en"],
          sessionFormats: ["video"],
          isPubliclyListed: true,
        }),
      })
    );
    expect(relistBlocked.status).toBe(403);

    const appState = await proApplicationGet(
      new Request("http://localhost:3000/api/professional/application", {
        headers: { "x-aaroh-preview-role": "verified_psychologist" },
      })
    );
    const appStateJson = await appState.json();
    expect(appStateJson.application.status).toBe("suspended");

    const availCheck = await proAvailabilityGet(
      new Request("http://localhost:3000/api/professional/availability", {
        headers: { "x-aaroh-preview-role": "verified_psychologist" },
      })
    );
    expect((await availCheck.json()).verificationStatus).toBe("suspended");
  });

  it("verifies Phase 8 SQL migration enforces btree_gist double-booking exclusion constraint & private storage", () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/202612080006_professional_and_appointments_rls.sql"
      ),
      "utf8"
    );
    expect(sql).toMatch(/CREATE EXTENSION IF NOT EXISTS btree_gist/i);
    expect(sql).toMatch(/appointments_no_double_booking/i);
    expect(sql).toMatch(/EXCLUDE USING gist/i);
    expect(sql).toMatch(/'professional-documents'/);
    expect(sql).toMatch(/public\s*=\s*false/i);
  });
});
