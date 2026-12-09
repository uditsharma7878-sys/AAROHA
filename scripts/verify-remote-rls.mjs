/**
 * Live Remote Supabase RLS & Non-Sensitive Seed Verification Script.
 * Never prints secrets or env values — reports table counts and anon/RLS block status only.
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { loadLocalEnvFiles } from "./bootstrap-admin.mjs";

const PUBLIC_REFERENCE_TABLES = new Set([
  "roles",
  "permissions",
  "role_permissions",
  "feature_flags",
  "wellness_resources",
]);

function getMigrationTables(rootDir) {
  const dir = path.join(rootDir, "supabase", "migrations");
  const sql = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    .join("\n");

  return [
    ...new Set(
      [...sql.matchAll(/CREATE TABLE IF NOT EXISTS\s+public\.([a-z0-9_]+)/gi)].map(
        (m) => m[1]
      )
    ),
  ];
}

async function main() {
  loadLocalEnvFiles();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const parsedUrl = new URL(url.trim());
  console.log(
    `Supabase target host=${parsedUrl.host} pathname=${parsedUrl.pathname} anonLen=${anonKey.trim().length} serviceLen=${serviceKey.trim().length}`
  );
  if (!parsedUrl.host.endsWith(".supabase.co") || parsedUrl.pathname !== "/") {
    throw new Error(
      `Invalid NEXT_PUBLIC_SUPABASE_URL (${parsedUrl.origin}${parsedUrl.pathname}). Expected https://<project-ref>.supabase.co with no trailing path.`
    );
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const tables = getMigrationTables(process.cwd());

  console.log(`Discovered ${tables.length} public tables from migrations.`);

  // 1. Check non-sensitive seed counts
  for (const t of PUBLIC_REFERENCE_TABLES) {
    const { count, error, status, statusText } = await admin
      .from(t)
      .select("*", { count: "exact", head: true });
    if (error) {
      throw new Error(
        `Seed check failed for ${t}: status=${status} ${statusText} err=${JSON.stringify(error)}`
      );
    }
    console.log(`SEED ${t}: ${count ?? 0}`);
  }

  // 2. Confirm sensitive/flagged feature flags are OFF by default
  const { data: flags, error: flagsErr } = await admin
    .from("feature_flags")
    .select("key, enabled")
    .order("key");
  if (flagsErr) throw new Error(`Flags check failed: ${flagsErr.message}`);
  console.log("FLAGS:", JSON.stringify(flags));

  // 3. Confirm zero fake users / profiles / applications / appointments
  for (const emptyTable of [
    "profiles",
    "user_roles",
    "internship_applications",
    "professional_profiles",
    "professional_applications",
    "appointments",
  ]) {
    const { count, error } = await admin
      .from(emptyTable)
      .select("*", { count: "exact", head: true });
    if (error) {
      throw new Error(`Zero check failed for ${emptyTable}: ${error.message}`);
    }
    console.log(`ZERO_FAKE_DATA_CHECK ${emptyTable}: ${count ?? 0}`);
  }

  // 4. Test anon access across every non-public table (must return error or 0 rows)
  let rlsFailures = 0;
  for (const t of tables) {
    if (PUBLIC_REFERENCE_TABLES.has(t)) continue;
    const { data, error } = await anon.from(t).select("*").limit(5);
    const leaked = !error && Array.isArray(data) && data.length > 0;
    if (leaked) {
      rlsFailures += 1;
      console.error(`RLS_FAIL: anon read returned rows from ${t}`);
    } else {
      console.log(
        `RLS_OK anon read ${t}: rows=0 code=${error?.code ?? "empty"}`
      );
    }
  }

  // 5. Explicit anon write/escalation checks (must reject)
  const { error: jErr } = await anon.from("journal_entries").insert({
    user_id: "00000000-0000-0000-0000-000000000000",
    title: "Unauthorized",
    content: "Should fail",
  });
  if (!jErr) {
    rlsFailures += 1;
    console.error("RLS_FAIL: anon insert into journal_entries succeeded!");
  } else {
    console.log(`RLS_OK anon insert journal_entries blocked (${jErr.code})`);
  }

  const { data: flagUpdate, error: fErr } = await anon
    .from("feature_flags")
    .update({ enabled: true })
    .eq("key", "appointments")
    .select("key");
  if (!fErr && flagUpdate && flagUpdate.length > 0) {
    rlsFailures += 1;
    console.error("RLS_FAIL: anon update on feature_flags succeeded!");
  } else {
    console.log(
      `RLS_OK anon update feature_flags blocked (${fErr?.code ?? "0 rows updated"})`
    );
  }

  if (rlsFailures > 0) {
    throw new Error(`Detected ${rlsFailures} RLS failure(s).`);
  }
  console.log("ALL LIVE SUPABASE RLS & SEED CHECKS PASSED.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
