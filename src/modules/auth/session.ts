import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppLocale } from "@/i18n/routing";
import type { RoleKey } from "@/modules/rbac";

export type AccountStatus = "active" | "suspended" | "deleted";

export interface AuthenticatedProfile {
  id: string;
  email: string;
  displayName: string;
  preferredLocale: AppLocale;
  ageGroup: "adult_18_plus" | "teen_future" | "child_future";
  is18PlusVerified: boolean;
  primaryRole: RoleKey;
  accountStatus: AccountStatus;
  aiMemoryOptIn: boolean;
  onboarded: boolean;
}

export interface SessionContextResult {
  mode: "supabase" | "local_preview";
  authenticated: boolean;
  userId: string | null;
  profile: AuthenticatedProfile | null;
  blockedReason:
    "unauthenticated" | "suspended" | "deleted" | "under_18" | null;
}

/**
 * Resolves the current authenticated user, profile status, 18+ eligibility,
 * and opt-in AI memory consent state from Supabase (or returns an explicit
 * unconfigured local-preview marker when Supabase env vars are absent).
 */
export async function getAuthenticatedWellnessContext(): Promise<SessionContextResult> {
  if (!isSupabaseConfigured()) {
    return {
      mode: "local_preview",
      authenticated: false,
      userId: null,
      profile: null,
      blockedReason: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      mode: "local_preview",
      authenticated: false,
      userId: null,
      profile: null,
      blockedReason: null,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      mode: "supabase",
      authenticated: false,
      userId: null,
      profile: null,
      blockedReason: "unauthenticated",
    };
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select(
      "id, display_name, preferred_locale, age_group, is_18_plus_verified, primary_role_key, account_status"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (!profileRow) {
    return {
      mode: "supabase",
      authenticated: true,
      userId: user.id,
      profile: {
        id: user.id,
        email: user.email ?? "",
        displayName:
          (typeof user.user_metadata?.display_name === "string" &&
            user.user_metadata.display_name) ||
          user.email?.split("@")[0] ||
          "Friend",
        preferredLocale: "en",
        ageGroup: "adult_18_plus",
        is18PlusVerified: false,
        primaryRole: "adult_user",
        accountStatus: "active",
        aiMemoryOptIn: false,
        onboarded: false,
      },
      blockedReason: null,
    };
  }

  const status = profileRow.account_status as AccountStatus;
  if (status === "suspended" || status === "deleted") {
    return {
      mode: "supabase",
      authenticated: false,
      userId: user.id,
      profile: null,
      blockedReason: status,
    };
  }

  if (
    !profileRow.is_18_plus_verified ||
    profileRow.age_group !== "adult_18_plus"
  ) {
    return {
      mode: "supabase",
      authenticated: false,
      userId: user.id,
      profile: null,
      blockedReason: "under_18",
    };
  }

  const { data: memoryConsent } = await supabase
    .from("consents")
    .select("granted")
    .eq("user_id", user.id)
    .eq("consent_type", "ai_memory_opt_in")
    .order("granted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return {
    mode: "supabase",
    authenticated: true,
    userId: user.id,
    profile: {
      id: profileRow.id,
      email: user.email ?? "",
      displayName: profileRow.display_name,
      preferredLocale: profileRow.preferred_locale as AppLocale,
      ageGroup: profileRow.age_group as "adult_18_plus",
      is18PlusVerified: Boolean(profileRow.is_18_plus_verified),
      primaryRole: profileRow.primary_role_key as RoleKey,
      accountStatus: status,
      aiMemoryOptIn: Boolean(memoryConsent?.granted),
      onboarded: true,
    },
    blockedReason: null,
  };
}
