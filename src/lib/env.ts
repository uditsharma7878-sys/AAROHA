import { z } from "zod";

const booleanFlagSchema = z
  .enum(["true", "false"])
  .optional()
  .transform((val) => val === "true");

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === "" ? undefined : val))
  .pipe(z.string().url().optional());

const optionalNonEmptySchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === "" ? undefined : val));

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_APP_URL: optionalUrlSchema.default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("AAROH"),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrlSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmptySchema,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmptySchema,
  AI_PROVIDER: z
    .enum(["gemini", "groq", "openrouter", "ollama"])
    .default("ollama"),
  AI_FAILOVER_PROVIDERS: optionalNonEmptySchema,
  AI_USER_DAILY_QUOTA: z.coerce.number().int().min(1).max(500).default(25),
  AI_GLOBAL_DAILY_QUOTA: z.coerce.number().int().min(1).max(10000).default(500),
  GEMINI_API_KEY: optionalNonEmptySchema,
  GROQ_API_KEY: optionalNonEmptySchema,
  OPENROUTER_API_KEY: optionalNonEmptySchema,
  OLLAMA_BASE_URL: optionalUrlSchema.default("http://127.0.0.1:11434"),
  GEMINI_MODEL: z.string().trim().default("gemini-2.0-flash"),
  GROQ_MODEL: z.string().trim().default("llama-3.1-8b-instant"),
  OPENROUTER_MODEL: z
    .string()
    .trim()
    .default("meta-llama/llama-3.1-8b-instruct:free"),
  OLLAMA_MODEL: z.string().trim().default("llama3.2"),
  EMAIL_PROVIDER: z.enum(["console", "resend", "supabase"]).default("console"),
  RESEND_API_KEY: optionalNonEmptySchema,
  EMAIL_FROM: z.string().trim().default("AAROH Support <no-reply@aaroh.local>"),
  FEATURE_FLAG_APPOINTMENTS: booleanFlagSchema,
  FEATURE_FLAG_MENTORSHIP: booleanFlagSchema,
  FEATURE_FLAG_CERTIFICATES: booleanFlagSchema,
  FEATURE_FLAG_PAYMENTS: booleanFlagSchema,
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Parses and validates runtime environment variables using Zod.
 * Accepts an explicit source object for deterministic testing.
 */
export function parseEnv(
  source: Record<string, string | undefined> = process.env
): AppEnv {
  return envSchema.parse(source);
}

let cachedEnv: AppEnv | null = null;

/**
 * Returns memoized validated environment variables.
 */
export function getEnv(): AppEnv {
  if (!cachedEnv) {
    if (typeof window !== "undefined") {
      cachedEnv = parseEnv({
        NODE_ENV: process.env.NODE_ENV,
        NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
        NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY:
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      });
    } else {
      cachedEnv = parseEnv();
    }
  }
  return cachedEnv;
}

/**
 * Checks whether public Supabase client configuration is present.
 */
export function isSupabaseConfigured(env: AppEnv = getEnv()): boolean {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
