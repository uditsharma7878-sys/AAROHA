import { describe, expect, it } from "vitest";
import {
  assertPermission,
  ForbiddenError,
  getPermissionsForRoles,
  hasPermission,
} from "@/modules/rbac";

describe("RBAC permissions", () => {
  it("grants wellness and own private data permissions to adult_user", () => {
    expect(hasPermission(["adult_user"], "wellness.access")).toBe(true);
    expect(hasPermission(["adult_user"], "journal.own.rw")).toBe(true);
    expect(hasPermission(["adult_user"], "admin.access")).toBe(false);
  });

  it("isolates private user wellness permissions from admin and super_admin", () => {
    const adminPerms = getPermissionsForRoles(["admin", "super_admin"]);
    expect(adminPerms.has("admin.access")).toBe(true);
    expect(adminPerms.has("journal.own.rw")).toBe(false);
    expect(adminPerms.has("mood.own.rw")).toBe(false);
    expect(adminPerms.has("assessment.own.rw")).toBe(false);
    expect(adminPerms.has("ai.memory.own.rw")).toBe(false);
  });

  it("throws ForbiddenError when permission is missing", () => {
    expect(() => assertPermission(["guest"], "wellness.access")).toThrow(
      ForbiddenError
    );
  });
});
