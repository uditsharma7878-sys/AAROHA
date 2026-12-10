export interface BootstrapOptions {
  email: string;
  role: "super_admin" | "admin";
  invite: boolean;
  displayName: string;
}

export function validateBootstrapEmail(rawEmail: string): string;
export function parseBootstrapOptions(
  argv?: string[],
  env?: Record<string, string | undefined>
): BootstrapOptions;
export function runAdminBootstrap(
  supabase: unknown,
  options: BootstrapOptions
): Promise<{
  ok: boolean;
  userId: string;
  role: "super_admin" | "admin";
  invited: boolean;
}>;
