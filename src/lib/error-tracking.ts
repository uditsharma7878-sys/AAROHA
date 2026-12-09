export interface SafeErrorReport {
  source: "client-boundary" | "server-action" | "api";
  message: string;
  pathname?: string;
  code?: string;
  digest?: string;
}

const REDACT_EMAIL = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const REDACT_JWT = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+/g;

export function sanitizeErrorMessage(raw: string): string {
  return raw
    .replace(REDACT_EMAIL, "[redacted-email]")
    .replace(REDACT_JWT, "[redacted-token]")
    .slice(0, 240);
}

export function sanitizePathname(raw?: string): string {
  if (!raw) return "/";
  const base = raw.split("?")[0]?.split("#")[0] ?? "/";
  return base.slice(0, 120);
}

export function reportSafeError(report: SafeErrorReport): void {
  const payload = {
    event: "aaroh.error",
    ts: new Date().toISOString(),
    source: report.source,
    pathname: sanitizePathname(report.pathname),
    code: report.code ? report.code.slice(0, 48) : undefined,
    digest: report.digest ? report.digest.slice(0, 64) : undefined,
    message: sanitizeErrorMessage(report.message || "Unexpected runtime error"),
  };
  console.error(JSON.stringify(payload));
}
