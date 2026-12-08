import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getLocalProfessionalStore } from "@/modules/professional/local-preview-store";
import {
  hasPermission,
  ROLES,
  type PermissionKey,
  type RoleKey,
} from "@/modules/rbac";
import type { AccountStatus } from "@/modules/auth/session";

export interface ProfessionalActorContext {
  mode: "supabase" | "local_preview";
  userId: string;
  email: string;
  displayName: string;
  roles: RoleKey[];
  supabase?: SupabaseClient;
  user?: User;
}

export type ProfessionalApiGuardResult =
  | { ok: true; actor: ProfessionalActorContext }
  | { ok: false; response: NextResponse };

export type ProfessionalPageGuardResult =
  | { kind: "authorized"; actor: ProfessionalActorContext }
  | { kind: "unauthenticated" }
  | { kind: "onboarding_required" }
  | { kind: "forbidden"; reason: string; status: 403 };

function parsePreviewRole(raw: string | undefined | null): RoleKey | null {
  if (!raw) return null;
  return (ROLES as readonly string[]).includes(raw) ? (raw as RoleKey) : null;
}

function previewUserIdForRole(role: RoleKey): string {
  switch (role) {
    case "adult_user":
      return "00000000-0000-4000-8000-000000000011";
    case "verified_psychologist":
      return "00000000-0000-4000-8000-000000000021";
    case "psychology_student":
      return "00000000-0000-4000-8000-000000000013";
    case "admin":
    case "super_admin":
      return "00000000-0000-4000-8000-000000000001";
    default:
      return "00000000-0000-4000-8000-000000000021";
  }
}

async function resolveSupabaseActor(supabase: SupabaseClient): Promise<{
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
    displayName:
      profile?.display_name ?? user.email?.split("@")[0] ?? "Clinician",
    accountStatus: (profile?.account_status as AccountStatus) ?? "active",
    roles: [...roleSet],
  };
}

/**
 * Resolves preview role for /professional. Notice: never invents a fake profile!
 * If the default local preview applicant has been approved in /admin/reviews,
 * they automatically hold `verified_psychologist` in addition to `professional.apply`.
 */
function resolveLocalPreviewProfessionalActor(
  explicitRole: RoleKey | null
): {
  userId: string;
  roles: RoleKey[];
  displayName: string;
  email: string;
} {
  const role = explicitRole ?? "verified_psychologist";
  const userId = previewUserIdForRole(role);

  const proStore = getLocalProfessionalStore();
  const proProfile = proStore.profiles.find((p) => p.userId === userId);
  const roles = new Set<RoleKey>([role]);

  if (proProfile?.verificationStatus === "approved") {
    roles.add("verified_psychologist");
  }

  const names: Record<RoleKey, string> = {
    guest: "Guest",
    adult_user: "Adult Preview",
    internship_applicant: "Applicant Preview",
    psychology_student: "Student Preview",
    verified_psychologist: proProfile?.displayName ?? "Clinician Applicant Preview",
    admin: "Admin Preview",
    super_admin: "Super Admin Preview",
  };

  return {
    userId,
    roles: [...roles],
    displayName: names[role],
    email: `${role}@aaroh.local`,
  };
}

export async function requireProfessionalApiAccess(
  requiredPermission: PermissionKey,
  request?: Request
): Promise<ProfessionalApiGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const headerRole = request?.headers.get("x-aaroh-preview-role");
    const cookieRole = cookieStore.get("aaroh_preview_role")?.value;
    const explicitRole =
      parsePreviewRole(headerRole) ?? parsePreviewRole(cookieRole);

    if (explicitRole === "guest") {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "UNAUTHENTICATED",
            message: "Sign in required to access /professional.",
          },
          { status: 401 }
        ),
      };
    }

    const preview = resolveLocalPreviewProfessionalActor(explicitRole);
    const hasAccess =
      hasPermission(preview.roles, requiredPermission) ||
      (requiredPermission === "professional.apply" &&
        hasPermission(preview.roles, "professional.access"));

    if (!hasAccess) {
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
        mode: "local_preview",
        userId: preview.userId,
        email: preview.email,
        displayName: preview.displayName,
        roles: preview.roles,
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

  const resolved = await resolveSupabaseActor(supabase);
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
          message: "Suspended or deleted accounts cannot access /professional.",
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

  const hasAccess =
    hasPermission(resolved.roles, requiredPermission) ||
    (requiredPermission === "professional.apply" &&
      hasPermission(resolved.roles, "professional.access"));

  if (!hasAccess) {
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

export async function requireProfessionalPageAccess(): Promise<ProfessionalPageGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const explicitRole = parsePreviewRole(
      cookieStore.get("aaroh_preview_role")?.value
    );

    if (explicitRole === "guest") {
      return { kind: "unauthenticated" };
    }

    const preview = resolveLocalPreviewProfessionalActor(explicitRole);
    if (
      !hasPermission(preview.roles, "professional.apply") &&
      !hasPermission(preview.roles, "professional.access")
    ) {
      return {
        kind: "forbidden",
        status: 403,
        reason:
          "Your current role does not include professional applicant or practitioner permissions.",
      };
    }

    return {
      kind: "authorized",
      actor: {
        mode: "local_preview",
        userId: preview.userId,
        email: preview.email,
        displayName: preview.displayName,
        roles: preview.roles,
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { kind: "unauthenticated" };
  }

  const resolved = await resolveSupabaseActor(supabase);
  if (!resolved.authenticated || !resolved.user) {
    return { kind: "unauthenticated" };
  }

  if (resolved.accountStatus !== "active") {
    return {
      kind: "forbidden",
      status: 403,
      reason: "Suspended or deleted accounts cannot access /professional.",
    };
  }

  if (!resolved.onboarded || !resolved.is18PlusVerified) {
    return { kind: "onboarding_required" };
  }

  if (
    !hasPermission(resolved.roles, "professional.apply") &&
    !hasPermission(resolved.roles, "professional.access")
  ) {
    return {
      kind: "forbidden",
      status: 403,
      reason:
        "Missing professional.apply or professional.access permission for this account.",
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

export async function requireAdultAppointmentsApiAccess(
  request?: Request
): Promise<ProfessionalApiGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const headerRole = request?.headers.get("x-aaroh-preview-role");
    const cookieRole = cookieStore.get("aaroh_preview_role")?.value;
    const explicitRole =
      parsePreviewRole(headerRole) ?? parsePreviewRole(cookieRole) ?? "adult_user";

    if (explicitRole === "guest") {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, code: "UNAUTHENTICATED", message: "Sign in required." },
          { status: 401 }
        ),
      };
    }

    if (!hasPermission([explicitRole], "wellness.access")) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "FORBIDDEN",
            message: "Appointments require an active adult wellness account.",
          },
          { status: 403 }
        ),
      };
    }

    const userHeaderId = request?.headers.get("x-aaroh-preview-user-id");
    return {
      ok: true,
      actor: {
        mode: "local_preview",
        userId: userHeaderId || previewUserIdForRole(explicitRole),
        email: `${explicitRole}@aaroh.local`,
        displayName:
          explicitRole === "adult_user"
            ? "Adult Preview"
            : `${explicitRole} Preview`,
        roles: [explicitRole],
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, code: "UNAUTHENTICATED", message: "Supabase unavailable." },
        { status: 401 }
      ),
    };
  }

  const resolved = await resolveSupabaseActor(supabase);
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
        { ok: false, code: "ACCOUNT_INACTIVE", message: "Account inactive." },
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
          message: "18+ verification required.",
        },
        { status: 403 }
      ),
    };
  }

  if (!hasPermission(resolved.roles, "wellness.access")) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, code: "FORBIDDEN", message: "Missing wellness.access." },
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
