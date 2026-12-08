import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  evaluateAdminAuthorization,
  evaluateRoleMutationGuard,
  resetLocalAdminStoreForTest,
} from "@/modules/admin";
import { PERMISSIONS, ROLES, type RoleKey } from "@/modules/rbac";
import {
  parseBootstrapOptions,
  runAdminBootstrap,
} from "../../scripts/bootstrap-admin.mjs";

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const SUPER_ADMIN_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";

let mockActor = {
  id: USER_ID,
  email: "user@aaroh.local",
  roles: ["adult_user"] as RoleKey[],
  accountStatus: "active",
};
let mockAuthenticated = true;

const hoistedMocks = vi.hoisted(() => ({
  auditInserts: [] as Array<Record<string, unknown>>,
  breakGlassInserts: [] as Array<Record<string, unknown>>,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

vi.mock("@/lib/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/env")>();
  return {
    ...actual,
    isSupabaseConfigured: () => true,
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: mockAuthenticated
            ? { id: mockActor.id, email: mockActor.email }
            : null,
        },
        error: mockAuthenticated ? null : new Error("unauthenticated"),
      }),
    },
    from: (table: string) => {
      const builder: Record<string, unknown> = {};
      let eqColumn = "";
      let eqVal = "";

      const chain = new Proxy(builder, {
        get(_target, prop) {
          if (
            prop === "select" ||
            prop === "in" ||
            prop === "ilike" ||
            prop === "order" ||
            prop === "limit"
          ) {
            return () => chain;
          }
          if (prop === "eq") {
            return (col: string, val: string) => {
              eqColumn = col;
              eqVal = val;
              return chain;
            };
          }
          if (prop === "maybeSingle") {
            return async () => {
              if (table === "profiles") {
                const targetId = eqColumn === "id" ? eqVal : mockActor.id;
                return {
                  data: {
                    id: targetId,
                    display_name: "Test Profile",
                    primary_role_key:
                      targetId === mockActor.id
                        ? mockActor.roles[0]
                        : "adult_user",
                    account_status:
                      targetId === mockActor.id
                        ? mockActor.accountStatus
                        : "active",
                  },
                  error: null,
                };
              }
              if (table === "roles") {
                return { data: { id: "role-uuid", key: eqVal }, error: null };
              }
              return {
                data: { key: "appointments", enabled: false },
                error: null,
              };
            };
          }
          if (prop === "insert") {
            return (payload: Record<string, unknown>) => {
              if (table === "audit_logs")
                hoistedMocks.auditInserts.push(payload);
              if (table === "break_glass_events")
                hoistedMocks.breakGlassInserts.push(payload);
              return {
                select: () => ({
                  single: async () => ({
                    data: {
                      id: "44444444-4444-4444-8444-444444444444",
                      ...payload,
                      created_at: new Date().toISOString(),
                    },
                    error: null,
                  }),
                }),
                then: (resolve: (v: { error: null }) => void) =>
                  resolve({ error: null }),
              };
            };
          }
          if (prop === "update" || prop === "delete") {
            return () => chain;
          }
          if (prop === "then") {
            return (
              resolve: (v: {
                data: unknown[];
                count: number;
                error: null;
              }) => void
            ) => {
              if (table === "user_roles") {
                resolve({
                  data: mockActor.roles.map((r) => ({
                    user_id: mockActor.id,
                    roles: { key: r },
                  })),
                  count: mockActor.roles.length,
                  error: null,
                });
                return;
              }
              resolve({ data: [], count: 0, error: null });
            };
          }
          return () => chain;
        },
      });
      return chain;
    },
  }),
}));

import { GET as metricsGet } from "@/app/api/admin/metrics/route";
import {
  GET as usersGet,
  PATCH as usersPatch,
} from "@/app/api/admin/users/route";
import { GET as reviewsGet } from "@/app/api/admin/reviews/route";
import { GET as cmsGet } from "@/app/api/admin/cms/route";
import { GET as moderationGet } from "@/app/api/admin/moderation/route";
import { GET as notificationsGet } from "@/app/api/admin/notifications/route";
import {
  GET as flagsGet,
  PATCH as flagsPatch,
} from "@/app/api/admin/flags/route";
import { GET as auditGet } from "@/app/api/admin/audit/route";
import {
  GET as settingsGet,
  PATCH as settingsPatch,
} from "@/app/api/admin/settings/route";
import {
  GET as breakGlassGet,
  POST as breakGlassPost,
} from "@/app/api/admin/break-glass/route";

describe("Phase 6 Admin Bootstrap, RBAC Enforcement & Privilege-Escalation Prevention", () => {
  beforeEach(() => {
    resetLocalAdminStoreForTest();
    hoistedMocks.auditInserts = [];
    hoistedMocks.breakGlassInserts = [];
    mockAuthenticated = true;
    mockActor = {
      id: USER_ID,
      email: "user@aaroh.local",
      roles: ["adult_user"],
      accountStatus: "active",
    };
  });

  it("enforces passwordless admin bootstrap script rules and rejects hardcoded/CLI passwords", async () => {
    expect(() =>
      parseBootstrapOptions(
        ["--email", "admin@aaroh.org", "--password", "secret"],
        {}
      )
    ).toThrow(/never accepts or hardcodes passwords/i);

    expect(() =>
      parseBootstrapOptions(["--email", "invalid-email"], {})
    ).toThrow(/valid email/i);

    expect(() =>
      parseBootstrapOptions(
        ["--email", "user@aaroh.org", "--role", "adult_user"],
        {}
      )
    ).toThrow(/Invalid bootstrap role/i);

    const opts = parseBootstrapOptions(["--email", "Founder@Aaroh.org"], {});
    expect(opts.email).toBe("founder@aaroh.org");
    expect(opts.role).toBe("super_admin");

    // Unverified user must be rejected
    const unverifiedSupabase = {
      auth: {
        admin: {
          listUsers: async () => ({
            data: {
              users: [
                {
                  id: SUPER_ADMIN_ID,
                  email: "founder@aaroh.org",
                  email_confirmed_at: null,
                },
              ],
            },
            error: null,
          }),
        },
      },
    };
    await expect(runAdminBootstrap(unverifiedSupabase, opts)).rejects.toThrow(
      /not verified/i
    );

    // Verified user bootstraps cleanly with profile, role, and sanitized audit event
    const writes: string[] = [];
    const validSupabase = {
      auth: {
        admin: {
          listUsers: async () => ({
            data: {
              users: [
                {
                  id: SUPER_ADMIN_ID,
                  email: "founder@aaroh.org",
                  email_confirmed_at: "2026-12-01T00:00:00Z",
                },
              ],
            },
            error: null,
          }),
        },
      },
      from: (table: string) => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: { id: "role-sa-id", key: "super_admin" },
              error: null,
            }),
          }),
        }),
        upsert: async () => {
          writes.push(`upsert:${table}`);
          return { error: null };
        },
        insert: async () => {
          writes.push(`insert:${table}`);
          return { error: null };
        },
      }),
    };

    const res = await runAdminBootstrap(validSupabase, opts);
    expect(res).toEqual({
      ok: true,
      userId: SUPER_ADMIN_ID,
      role: "super_admin",
      invited: false,
    });
    expect(writes).toEqual([
      "upsert:profiles",
      "upsert:user_roles",
      "insert:audit_logs",
    ]);
  });

  it("blocks every non-admin role from all admin API permissions and handles suspended accounts", () => {
    const nonAdminRoles: RoleKey[] = [
      "guest",
      "adult_user",
      "internship_applicant",
      "psychology_student",
      "verified_psychologist",
    ];
    const adminPermissions = PERMISSIONS.filter((p) => p.startsWith("admin."));

    for (const role of nonAdminRoles) {
      for (const perm of adminPermissions) {
        const res = evaluateAdminAuthorization({
          authenticated: role !== "guest",
          accountStatus: role !== "guest" ? "active" : null,
          roles: [role],
          requiredPermission: perm,
        });
        expect(res.allowed, `${role} should not hold ${perm}`).toBe(false);
        expect(res.status).toBe(role === "guest" ? 401 : 403);
      }
    }

    const suspendedAdmin = evaluateAdminAuthorization({
      authenticated: true,
      accountStatus: "suspended",
      roles: ["super_admin"],
      requiredPermission: "admin.access",
    });
    expect(suspendedAdmin.allowed).toBe(false);
    expect(suspendedAdmin.code).toBe("ACCOUNT_INACTIVE");
  });

  it("prevents self-modification and admin -> super_admin privilege escalation", () => {
    // Self-modification blocked even for super_admin
    const selfEdit = evaluateRoleMutationGuard({
      actorUserId: SUPER_ADMIN_ID,
      actorRoles: ["super_admin"],
      targetUserId: SUPER_ADMIN_ID,
      targetCurrentRoles: ["super_admin"],
      nextRole: "adult_user",
    });
    expect(selfEdit.allowed).toBe(false);
    expect(selfEdit.code).toBe("SELF_MODIFICATION_FORBIDDEN");

    // Standard admin cannot promote a regular user to admin or super_admin
    const escalateToSuper = evaluateRoleMutationGuard({
      actorUserId: ADMIN_ID,
      actorRoles: ["admin"],
      targetUserId: USER_ID,
      targetCurrentRoles: ["adult_user"],
      nextRole: "super_admin",
    });
    expect(escalateToSuper.allowed).toBe(false);
    expect(escalateToSuper.code).toBe("PRIVILEGE_ESCALATION_FORBIDDEN");

    const escalateToAdmin = evaluateRoleMutationGuard({
      actorUserId: ADMIN_ID,
      actorRoles: ["admin"],
      targetUserId: USER_ID,
      targetCurrentRoles: ["adult_user"],
      nextRole: "admin",
    });
    expect(escalateToAdmin.allowed).toBe(false);
    expect(escalateToAdmin.code).toBe("PRIVILEGE_ESCALATION_FORBIDDEN");

    // Standard admin CAN approve non-privileged role transitions (e.g., internship_applicant -> psychology_student)
    const allowedAssign = evaluateRoleMutationGuard({
      actorUserId: ADMIN_ID,
      actorRoles: ["admin"],
      targetUserId: USER_ID,
      targetCurrentRoles: ["internship_applicant"],
      nextRole: "psychology_student",
    });
    expect(allowedAssign.allowed).toBe(true);
  });

  it("blocks unauthenticated and non-admin requests across EVERY /api/admin/* route handler in Supabase mode", async () => {
    const req = () => new Request("http://localhost:3000/api/admin/test");
    const routes = [
      metricsGet,
      usersGet,
      reviewsGet,
      cmsGet,
      moderationGet,
      notificationsGet,
      flagsGet,
      auditGet,
      settingsGet,
      breakGlassGet,
    ];

    // 1. Unauthenticated -> 401 across every route
    mockAuthenticated = false;
    for (const handler of routes) {
      const res = await handler(req());
      expect(res.status).toBe(401);
    }

    // 2. Authenticated non-admin roles -> 403 across every route + logged denial
    mockAuthenticated = true;
    for (const role of [
      "adult_user",
      "psychology_student",
      "verified_psychologist",
    ] as RoleKey[]) {
      mockActor = {
        id: USER_ID,
        email: "u@aaroh.local",
        roles: [role],
        accountStatus: "active",
      };
      for (const handler of routes) {
        const res = await handler(req());
        expect(res.status, `${role} unexpectedly passed admin route`).toBe(403);
      }
    }
    expect(hoistedMocks.auditInserts.length).toBeGreaterThan(0);
    expect(hoistedMocks.auditInserts[0]!.action).toBe("admin.access.denied");
  });

  it("blocks standard admin privilege escalation via API endpoints while allowing super_admin logged break-glass", async () => {
    // Standard admin cannot toggle feature flags, settings, break-glass, or assign super_admin
    mockActor = {
      id: ADMIN_ID,
      email: "admin@aaroh.local",
      roles: ["admin"],
      accountStatus: "active",
    };

    const flagAttempt = await flagsPatch(
      new Request("http://localhost:3000/api/admin/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "appointments",
          enabled: true,
          reason: "Unauthorized attempt",
        }),
      })
    );
    expect(flagAttempt.status).toBe(403);

    const settingAttempt = await settingsPatch(
      new Request("http://localhost:3000/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "registrations_open_18_plus",
          valueJson: { enabled: false },
          reason: "Unauthorized attempt",
        }),
      })
    );
    expect(settingAttempt.status).toBe(403);

    const bgAttempt = await breakGlassPost(
      new Request("http://localhost:3000/api/admin/break-glass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "imminent_life_safety",
          referenceTicket: "INC-999",
          justification:
            "Standard admin trying break-glass escalation should fail cleanly.",
        }),
      })
    );
    expect(bgAttempt.status).toBe(403);

    const userEscalateAttempt = await usersPatch(
      new Request("http://localhost:3000/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: USER_ID,
          primaryRole: "super_admin",
          accountStatus: "active",
          reason: "Escalation test",
        }),
      })
    );
    expect(userEscalateAttempt.status).toBe(403);

    // Super admin CAN invoke logged break-glass cleanly and records both ledgers
    mockActor = {
      id: SUPER_ADMIN_ID,
      email: "super@aaroh.local",
      roles: ["super_admin"],
      accountStatus: "active",
    };

    const bgAllowed = await breakGlassPost(
      new Request("http://localhost:3000/api/admin/break-glass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "imminent_life_safety",
          referenceTicket: "SAFE-2026-101",
          justification:
            "Documented statutory emergency escalation verified by lead counsel.",
          durationMinutes: 60,
        }),
      })
    );
    expect(bgAllowed.status).toBe(201);
    expect(hoistedMocks.breakGlassInserts.length).toBe(1);
    expect(
      hoistedMocks.auditInserts.some(
        (a) => a.action === "admin.break_glass.invoked"
      )
    ).toBe(true);
  });

  it("ensures every role constant matches Phase 6 expectation", () => {
    expect(ROLES).toContain("super_admin");
    expect(ROLES).toContain("admin");
  });
});
