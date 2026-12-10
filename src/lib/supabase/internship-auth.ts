import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  hasPermission,
  ROLES,
  type PermissionKey,
  type RoleKey,
} from "@/modules/rbac";
import type { AccountStatus } from "@/modules/auth/session";

export interface InternshipActorContext {
  mode: "supabase" | "local_preview";
  userId: string;
  email: string;
  displayName: string;
  roles: RoleKey[];
  supabase?: SupabaseClient;
  user?: User;
}

export type InternshipApiGuardResult =
  | { ok: true; actor: InternshipActorContext }
  | { ok: false; response: NextResponse };

export type InternshipPageGuardResult =
  | { kind: "authorized"; actor: InternshipActorContext }
  | { kind: "unauthenticated" }
  | { kind: "onboarding_required" }
  | { kind: "forbidden"; reason: string; status: 403 };

function parsePreviewRole(raw: string | undefined | null): RoleKey | null {
  if (!raw) return null;
  return (ROLES as readonly string[]).includes(raw) ? (raw as RoleKey) : null;
}

async function resolveSupabaseInternshipActor(
  supabase: SupabaseClient
): Promise<{
  authenticated: boolean;
  onboarded: boolean;
  is18PlusVerified: boolean;
  user: User | null;
  displayName: string;
  accountStatus: AccountStatus | null;
  roles: RoleKey[];
}> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      authenticated: false,
      onboarded: false,
      is18PlusVerified: false,
      user: null,
      displayName: "",
      accountStatus: null,
      roles: ["guest"],
    };
  }

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "display_name, primary_role_key, account_status, is_18_plus_verified, age_group"
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role_id, roles ( key )")
      .eq("user_id", user.id),
  ]);

  const roleSet = new Set<RoleKey>();
  if (
    profile?.primary_role_key &&
    (ROLES as readonly string[]).includes(profile.primary_role_key)
  ) {
    roleSet.add(profile.primary_role_key as RoleKey);
  }

  for (const row of roleRows ?? []) {
    const joined = (
      row as { roles?: { key?: string } | { key?: string }[] | null }
    ).roles;
    const roleKey = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    if (roleKey && (ROLES as readonly string[]).includes(roleKey)) {
      roleSet.add(roleKey as RoleKey);
    }
  }

  if (roleSet.size === 0) {
    roleSet.add("adult_user");
  }

  return {
    authenticated: true,
    onboarded: Boolean(profile),
    is18PlusVerified: Boolean(
      profile?.is_18_plus_verified && profile?.age_group === "adult_18_plus"
    ),
    user,
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "Student",
    accountStatus: (profile?.account_status as AccountStatus) ?? "active",
    roles: [...roleSet],
  };
}

function previewUserIdForRole(role: RoleKey): string {
  switch (role) {
    case "adult_user":
      return "00000000-0000-4000-8000-000000000011";
    case "internship_applicant":
      return "00000000-0000-4000-8000-000000000012";
    case "psychology_student":
      return "00000000-0000-4000-8000-000000000013";
    case "admin":
    case "super_admin":
      return "00000000-0000-4000-8000-000000000001";
    default:
      return "00000000-0000-4000-8000-000000000013";
  }
}

/**
 * Server-side permission guard for /api/internship/* routes.
 */
export async function requireInternshipApiAccess(
  requiredPermission: PermissionKey,
  request?: Request
): Promise<InternshipApiGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const headerRole = request?.headers.get("x-aaroh-preview-role");
    const cookieRole = cookieStore.get("aaroh_preview_role")?.value;
    const resolvedRole =
      parsePreviewRole(headerRole) ??
      parsePreviewRole(cookieRole) ??
      "psychology_student";

    if (resolvedRole === "guest") {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "UNAUTHENTICATED",
            message: "Sign in required to access the /internship portal.",
          },
          { status: 401 }
        ),
      };
    }

    if (!hasPermission([resolvedRole], requiredPermission)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "FORBIDDEN",
            message: `Missing required permission: ${requiredPermission}`,
          },
          { status: 403 }
        ),
      };
    }

    const previewNames: Record<RoleKey, string> = {
      guest: "Guest",
      adult_user: "Aarav (Adult Preview)",
      internship_applicant: "Meera (Applicant Preview)",
      psychology_student: "Priya (Student Preview)",
      verified_psychologist: "Dr. Preview",
      admin: "Admin Preview",
      super_admin: "Super Admin Preview",
    };

    return {
      ok: true,
      actor: {
        mode: "local_preview",
        userId: previewUserIdForRole(resolvedRole),
        email: `${resolvedRole}@aaroh.local`,
        displayName: previewNames[resolvedRole],
        roles: [resolvedRole],
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "UNAUTHENTICATED",
          message: "Supabase client unavailable.",
        },
        { status: 401 }
      ),
    };
  }

  const resolved = await resolveSupabaseInternshipActor(supabase);
  if (!resolved.authenticated || !resolved.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, code: "UNAUTHENTICATED", message: "Sign in required." },
        { status: 401 }
      ),
    };
  }

  if (resolved.accountStatus !== "active") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_INACTIVE",
          message: "Account is suspended or deleted.",
        },
        { status: 403 }
      ),
    };
  }

  if (!resolved.onboarded || !resolved.is18PlusVerified) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "AGE_VERIFICATION_REQUIRED",
          message: "18+ verification and onboarding required.",
        },
        { status: 403 }
      ),
    };
  }

  if (!hasPermission(resolved.roles, requiredPermission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN",
          message: `Missing required permission: ${requiredPermission}`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    actor: {
      mode: "supabase",
      userId: resolved.user.id,
      email: resolved.user.email ?? "",
      displayName: resolved.displayName,
      roles: resolved.roles,
      supabase,
      user: resolved.user,
    },
  };
}

/**
 * Page/layout guard for /internship/* routes.
 * Allows authenticated 18+ adults (`internship.apply` or `internship.access`)
 * to enter the portal so they can submit/track their application, while
 * restricting learning modules & certificates cleanly in UI + APIs.
 */
export async function requireInternshipPageAccess(): Promise<InternshipPageGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const previewRole =
      parsePreviewRole(cookieStore.get("aaroh_preview_role")?.value) ??
      "psychology_student";

    if (previewRole === "guest") {
      return { kind: "unauthenticated" };
    }

    if (
      !hasPermission([previewRole], "internship.apply") &&
      !hasPermission([previewRole], "internship.access")
    ) {
      return {
        kind: "forbidden",
        status: 403,
        reason:
          "Your current role does not include student or internship applicant permissions.",
      };
    }

    return {
      kind: "authorized",
      actor: {
        mode: "local_preview",
        userId: previewUserIdForRole(previewRole),
        email: `${previewRole}@aaroh.local`,
        displayName:
          previewRole === "adult_user"
            ? "Aarav (Adult Preview)"
            : previewRole === "internship_applicant"
              ? "Meera (Applicant Preview)"
              : "Priya (Student Preview)",
        roles: [previewRole],
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { kind: "unauthenticated" };
  }

  const resolved = await resolveSupabaseInternshipActor(supabase);
  if (!resolved.authenticated || !resolved.user) {
    return { kind: "unauthenticated" };
  }

  if (resolved.accountStatus !== "active") {
    return {
      kind: "forbidden",
      status: 403,
      reason: "Suspended or deleted accounts cannot access /internship.",
    };
  }

  if (!resolved.onboarded || !resolved.is18PlusVerified) {
    return { kind: "onboarding_required" };
  }

  if (
    !hasPermission(resolved.roles, "internship.apply") &&
    !hasPermission(resolved.roles, "internship.access")
  ) {
    return {
      kind: "forbidden",
      status: 403,
      reason:
        "Missing internship.apply or internship.access permission for this account.",
    };
  }

  return {
    kind: "authorized",
    actor: {
      mode: "supabase",
      userId: resolved.user.id,
      email: resolved.user.email ?? "",
      displayName: resolved.displayName,
      roles: resolved.roles,
      supabase,
      user: resolved.user,
    },
  };
}
