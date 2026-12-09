// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GET as verifyCertificateGet } from "@/app/api/certificates/[code]/route";
import { POST as contactPost } from "@/app/api/contact/route";

const ROOT = process.cwd();

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (/\.(ts|tsx|mjs|md|json|sql)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("Phase 9 security hardening: RLS coverage, secret hygiene, headers & rate limiting", () => {
  it("verifies EVERY table across ALL migrations enables RLS and defines policies", () => {
    const migrationsDir = path.join(ROOT, "supabase/migrations");
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(8);

    const fullSql = files
      .map((f) => fs.readFileSync(path.join(migrationsDir, f), "utf8"))
      .join("\n");

    const tables = [
      ...fullSql.matchAll(
        /CREATE TABLE IF NOT EXISTS\s+public\.([a-z0-9_]+)/gi
      ),
    ].map((m) => m[1]!);

    expect(tables.length).toBeGreaterThanOrEqual(25);

    for (const table of tables) {
      expect(fullSql, `Missing RLS on ${table}`).toMatch(
        new RegExp(
          `ALTER TABLE\\s+public\\.${table}\\s+ENABLE ROW LEVEL SECURITY;`,
          "i"
        )
      );
      expect(fullSql, `Missing CREATE POLICY on ${table}`).toMatch(
        new RegExp(`CREATE POLICY\\s+"[^"]+"\\s+ON\\s+public\\.${table}\\b`, "i")
      );
    }
  });

  it("verifies zero real API keys, JWTs, or secret tokens exist in tracked code or docs", () => {
    const scanDirs = [
      path.join(ROOT, "src"),
      path.join(ROOT, "scripts"),
      path.join(ROOT, "docs"),
    ];
    const files = [
      ...scanDirs.flatMap((d) => collectSourceFiles(d)),
      path.join(ROOT, ".env.example"),
    ];

    const secretPatterns = [
      /AIza[0-9A-Za-z_-]{30,}/,
      /sk-[A-Za-z0-9]{20,}/,
      /ghp_[A-Za-z0-9]{20,}/,
      /re_[A-Za-z0-9_]{24,}/,
      /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/,
    ];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      for (const pattern of secretPatterns) {
        expect(content, `Secret pattern matched in ${file}`).not.toMatch(
          pattern
        );
      }
    }
  });

  it("enforces Content-Security-Policy and hardening headers in next.config.ts", () => {
    const configContent = fs.readFileSync(
      path.join(ROOT, "next.config.ts"),
      "utf8"
    );
    expect(configContent).toContain("Content-Security-Policy");
    expect(configContent).toContain("frame-ancestors 'none'");
    expect(configContent).toContain("X-Frame-Options");
    expect(configContent).toContain("X-Content-Type-Options");
    expect(configContent).toContain("Referrer-Policy");
    expect(configContent).toContain("Permissions-Policy");
    expect(configContent).toContain("poweredByHeader: false");
  });

  it("enforces rate limiting with 429 + Retry-After on public certificate verification and contact APIs", async () => {
    const uniqueCertIp = "198.51.100.77";
    for (let i = 0; i < 30; i++) {
      const res = await verifyCertificateGet(
        new Request("http://localhost:3000/api/certificates/AAROH-INT-2026-ABCDEF", {
          headers: { "x-forwarded-for": uniqueCertIp },
        }),
        { params: Promise.resolve({ code: "AAROH-INT-2026-ABCDEF" }) }
      );
      expect(res.status).not.toBe(429);
    }

    const certLimited = await verifyCertificateGet(
      new Request("http://localhost:3000/api/certificates/AAROH-INT-2026-ABCDEF", {
        headers: { "x-forwarded-for": uniqueCertIp },
      }),
      { params: Promise.resolve({ code: "AAROH-INT-2026-ABCDEF" }) }
    );
    expect(certLimited.status).toBe(429);
    expect(certLimited.headers.get("retry-after")).toBeTruthy();

    const uniqueContactIp = "198.51.100.88";
    for (let i = 0; i < 5; i++) {
      const res = await contactPost(
        new Request("http://localhost:3000/api/contact", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": uniqueContactIp,
          },
          body: JSON.stringify({
            name: "Test",
            email: "test@example.com",
            topic: "general",
            message: "Checking contact rate limiting behavior.",
          }),
        })
      );
      expect(res.status).not.toBe(429);
    }

    const contactLimited = await contactPost(
      new Request("http://localhost:3000/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": uniqueContactIp,
        },
        body: JSON.stringify({
          name: "Test",
          email: "test@example.com",
          topic: "general",
          message: "Sixth request should be rate limited cleanly.",
        }),
      })
    );
    expect(contactLimited.status).toBe(429);
    expect(contactLimited.headers.get("retry-after")).toBeTruthy();
  });
});
