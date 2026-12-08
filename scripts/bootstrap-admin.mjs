#!/usr/bin/env node
/**
 * AAROH Phase 6 — One-Time Passwordless Admin Bootstrap Script.
 *
 * Security guarantees:
 * - Zero hardcoded passwords or fallback credentials.
 * - Uses SUPABASE_SERVICE_ROLE_KEY strictly at runtime (never committed).
 * - Requires an existing verified auth user (or --invite email flow).
 * - Upserts an 18+ active profile, assigns `super_admin` (default) or `admin`
 *   in `public.user_roles`, and records an immutable sanitized `audit_logs` event.
 *
 * Usage:
 *   npm run bootstrap:admin -- --email founder@example.com
 *   node scripts/bootstrap-admin.mjs --email founder@example.com --role super_admin
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_BOOTSTRAP_ROLES = new Set(["super_admin", "admin"]);

export function loadLocalEnvFiles(
  cwd = process.cwd(),
  targetEnv = process.env
) {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(cwd, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let val = trimmed.slice(eqIndex + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!targetEnv[key]) {
        targetEnv[key] = val;
      }
    }
  }
}

export function validateBootstrapEmail(rawEmail) {
  const email = (rawEmail ?? "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new Error(
      "A valid email address is required (--email you@domain.com or ADMIN_BOOTSTRAP_EMAIL)."
    );
  }
  return email;
}

export function parseBootstrapOptions(
  argv = process.argv.slice(2),
  env = process.env
) {
  let emailArg = env.ADMIN_BOOTSTRAP_EMAIL ?? "";
  let role = "super_admin";
  let invite = false;
  let displayName = "";

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--password" || arg.startsWith("--password=")) {
      throw new Error(
        "Forbidden: admin bootstrap never accepts or hardcodes passwords. Use Google OAuth, verified email signup, or --invite."
      );
    }
    if (arg === "--email" && argv[i + 1]) {
      emailArg = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--email=")) {
      emailArg = arg.slice("--email=".length);
    } else if (arg === "--role" && argv[i + 1]) {
      role = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--role=")) {
      role = arg.slice("--role=".length);
    } else if (arg === "--name" && argv[i + 1]) {
      displayName = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--name=")) {
      displayName = arg.slice("--name=".length);
    } else if (arg === "--invite") {
      invite = true;
    }
  }

  const email = validateBootstrapEmail(emailArg);
  if (!ALLOWED_BOOTSTRAP_ROLES.has(role)) {
    throw new Error(
      `Invalid bootstrap role "${role}". Expected "super_admin" or "admin".`
    );
  }

  return {
    email,
    role,
    invite,
    displayName: displayName.trim() || email.split("@")[0] || "AAROH Admin",
  };
}

export async function runAdminBootstrap(supabase, options) {
  const { email, role, invite, displayName } = options;

  let matchedUser = null;
  let page = 1;
  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error) {
      throw new Error(`Failed querying auth users: ${error.message}`);
    }
    const found = (data?.users ?? []).find(
      (u) => (u.email ?? "").toLowerCase() === email
    );
    if (found) {
      matchedUser = found;
      break;
    }
    if (!data?.users || data.users.length < 100) break;
    page += 1;
  }

  if (!matchedUser) {
    if (!invite) {
      throw new Error(
        `No Supabase user found for ${email}. Sign up via /auth/register (and verify email) or Google Sign-In first, or re-run with --invite to send a passwordless invite link.`
      );
    }
    const { data: invited, error: inviteError } =
      await supabase.auth.admin.inviteUserByEmail(email, {
        data: { display_name: displayName, bootstrap_role: role },
      });
    if (inviteError || !invited?.user) {
      throw new Error(
        `Unable to send passwordless invite to ${email}: ${inviteError?.message ?? "unknown error"}`
      );
    }
    matchedUser = invited.user;
  } else if (!matchedUser.email_confirmed_at && !invite) {
    throw new Error(
      `Account for ${email} exists but email is not verified yet. Complete email verification before bootstrapping admin privileges.`
    );
  }

  const { data: roleRow, error: roleLookupError } = await supabase
    .from("roles")
    .select("id, key")
    .eq("key", role)
    .single();

  if (roleLookupError || !roleRow) {
    throw new Error(
      `Role "${role}" missing from public.roles. Apply Phase 1-6 database migrations first.`
    );
  }

  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: matchedUser.id,
      display_name: displayName,
      preferred_locale: "en",
      age_group: "adult_18_plus",
      is_18_plus_verified: true,
      primary_role_key: role,
      account_status: "active",
    },
    { onConflict: "id" }
  );

  if (profileError) {
    throw new Error(`Failed updating profile row: ${profileError.message}`);
  }

  const { error: userRoleError } = await supabase.from("user_roles").upsert(
    {
      user_id: matchedUser.id,
      role_id: roleRow.id,
      assigned_by: matchedUser.id,
    },
    { onConflict: "user_id,role_id" }
  );

  if (userRoleError) {
    throw new Error(`Failed granting ${role} role: ${userRoleError.message}`);
  }

  const { error: auditError } = await supabase.from("audit_logs").insert({
    actor_user_id: matchedUser.id,
    action: "admin.bootstrap.executed",
    resource_type: "user_roles",
    resource_id: matchedUser.id,
    reason: "One-time passwordless admin bootstrap script",
    metadata: {
      assignedRole: role,
      inviteTriggered: invite,
    },
  });

  if (auditError) {
    throw new Error(
      `Role assigned, but audit log insert failed: ${auditError.message}`
    );
  }

  return {
    ok: true,
    userId: matchedUser.id,
    role,
    invited: invite,
  };
}

async function main() {
  loadLocalEnvFiles();
  const options = parseBootstrapOptions(process.argv.slice(2), process.env);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const result = await runAdminBootstrap(supabase, options);
  console.log(
    JSON.stringify(
      {
        status: "bootstrapped",
        userId: result.userId,
        role: result.role,
        invited: result.invited,
      },
      null,
      2
    )
  );
}

const isEntrypoint =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntrypoint) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
