import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasPermission } from "@/modules/rbac";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

function readAllMigrations(): string {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  return files
    .map((f) => fs.readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"))
    .join("\n");
}

function extractPoliciesForTable(sql: string, table: string): string[] {
  const regex = new RegExp(
    `CREATE POLICY\\s+"[^"]+"\\s+ON\\s+public\\.${table}\\b[\\s\\S]*?;`,
    "gi"
  );
  return sql.match(regex) ?? [];
}

describe("Supabase Row Level Security & Isolation Invariants", () => {
  const fullSql = readAllMigrations();

  it("enables ROW LEVEL SECURITY on every single created public table", () => {
    const tableMatches = [
      ...fullSql.matchAll(
        /CREATE TABLE IF NOT EXISTS\s+public\.([a-z0-9_]+)/gi
      ),
    ].map((m) => m[1]!);

    expect(tableMatches.length).toBeGreaterThanOrEqual(14);

    for (const tableName of tableMatches) {
      const rlsStmt = new RegExp(
        `ALTER TABLE\\s+public\\.${tableName}\\s+ENABLE ROW LEVEL SECURITY;`,
        "i"
      );
      expect(
        fullSql,
        `Missing ENABLE ROW LEVEL SECURITY on ${tableName}`
      ).toMatch(rlsStmt);
    }
  });

  it("restricts all private wellness tables strictly to auth.uid() = user_id (blocking other users, students, and admins)", () => {
    const privateTables = [
      "daily_check_ins",
      "mood_entries",
      "journal_entries",
      "assessment_submissions",
      "ai_memory_items",
      "ai_chat_sessions",
      "ai_chat_messages",
      "ai_daily_quotas",
    ] as const;

    for (const table of privateTables) {
      const policies = extractPoliciesForTable(fullSql, table);
      expect(
        policies.length,
        `Expected CRUD RLS policies for ${table}`
      ).toBeGreaterThanOrEqual(3);

      for (const policySql of policies) {
        // Must tie strictly to auth.uid() = user_id
        expect(policySql).toMatch(/auth\.uid\(\)\s*=\s*user_id/i);

        // Must never grant public/anon read or permissive true
        expect(policySql).not.toMatch(/\bTO\s+anon\b/i);
        expect(policySql).not.toMatch(/USING\s*\(\s*true\s*\)/i);

        // Must never reference admin, student, or psychologist bypass permissions
        expect(policySql).not.toMatch(
          /(admin|super_admin|student|intern|psychologist|auth_has_permission)/i
        );
      }
    }
  });

  it("verifies journal_entries mood link enforces ownership of referenced mood_entries row", () => {
    const journalPolicies = extractPoliciesForTable(fullSql, "journal_entries");
    const writePolicies = journalPolicies.filter((p) =>
      /\bFOR\s+(INSERT|UPDATE)\b/i.test(p)
    );
    expect(writePolicies.length).toBe(2);
    for (const p of writePolicies) {
      expect(p).toMatch(/FROM\s+public\.mood_entries\s+m/i);
      expect(p).toMatch(/m\.user_id\s*=\s*auth\.uid\(\)/i);
    }
  });

  it("ensures RBAC isolates admin and super_admin away from private user wellness permissions", () => {
    expect(hasPermission(["admin"], "journal.own.rw")).toBe(false);
    expect(hasPermission(["admin"], "mood.own.rw")).toBe(false);
    expect(hasPermission(["admin"], "assessment.own.rw")).toBe(false);
    expect(hasPermission(["admin"], "ai.memory.own.rw")).toBe(false);

    expect(hasPermission(["super_admin"], "journal.own.rw")).toBe(false);
    expect(hasPermission(["super_admin"], "mood.own.rw")).toBe(false);
    expect(hasPermission(["super_admin"], "assessment.own.rw")).toBe(false);
  });

  it("enforces privilege-escalation triggers and append-only break_glass_events in Postgres SQL", () => {
    expect(fullSql).toMatch(
      /CREATE OR REPLACE FUNCTION public\.guard_profile_privilege_escalation/i
    );
    expect(fullSql).toMatch(
      /CREATE OR REPLACE FUNCTION public\.guard_user_role_escalation/i
    );

    const bgPolicies = extractPoliciesForTable(fullSql, "break_glass_events");
    expect(bgPolicies.length).toBe(2);
    const updateOrDelete = bgPolicies.filter((p) =>
      /\bFOR\s+(UPDATE|DELETE|ALL)\b/i.test(p)
    );
    expect(updateOrDelete.length).toBe(0);
    expect(bgPolicies.join("\n")).toMatch(/admin\.break_glass\.invoke/i);
  });

  it("enforces simulated row-ownership predicate blocking cross-user and admin/student reads", () => {
    interface PrivateRow {
      id: string;
      user_id: string;
      content: string;
    }
    const rows: PrivateRow[] = [
      { id: "j-a", user_id: "user-a", content: "User A confidential journal" },
      { id: "j-b", user_id: "user-b", content: "User B confidential journal" },
    ];

    // Exact SQL predicate equivalence: TO authenticated USING (auth.uid() = user_id)
    const canReadUnderRls = (
      actorUid: string,
      _actorRole: "adult_user" | "psychology_student" | "admin",
      row: PrivateRow
    ) => actorUid === row.user_id;

    expect(
      rows.filter((r) => canReadUnderRls("user-a", "adult_user", r))
    ).toHaveLength(1);
    expect(
      rows.filter((r) => canReadUnderRls("user-b", "adult_user", r))[0]?.id
    ).toBe("j-b");
    expect(
      rows.filter((r) => canReadUnderRls("student-1", "psychology_student", r))
    ).toHaveLength(0);
    expect(
      rows.filter((r) => canReadUnderRls("admin-1", "admin", r))
    ).toHaveLength(0);
  });
});
