/**
 * Resolves the safe public origin from the incoming HTTP request URL (never trusting
 * spoofable forwarded-host headers), falling back to NEXT_PUBLIC_APP_URL.
 */
export function resolveRequestOrigin(
  request: Request,
  fallbackUrl: string
): string {
  try {
    const parsed = new URL(request.url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // ignore malformed URL
  }
  return fallbackUrl.replace(/\/+$/, "");
}
