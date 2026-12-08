export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface LockStatus {
  locked: boolean;
  retryAfterSeconds: number;
  failedAttempts: number;
}

interface AuthAttemptRecord {
  failures: number;
  lockedUntilMs: number;
  lastAttemptMs: number;
}

const ipBuckets = new Map<string, number[]>();
const accountFailures = new Map<string, AuthAttemptRecord>();

const DEFAULT_LOCK_THRESHOLD = 5;
const DEFAULT_LOCK_DURATION_MS = 15 * 60 * 1000;

/**
 * Sliding-window IP/action rate limiter for auth and portal write routes.
 */
export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): RateLimitDecision {
  const recent = (ipBuckets.get(bucketKey) ?? []).filter(
    (ts) => nowMs - ts < windowMs
  );

  if (recent.length >= maxRequests) {
    ipBuckets.set(bucketKey, recent);
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (nowMs - oldest)) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(nowMs);
  ipBuckets.set(bucketKey, recent);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Checks whether an email/identifier is temporarily locked due to repeated
 * failed authentication attempts.
 */
export function getAuthLockStatus(
  identifier: string,
  nowMs: number = Date.now()
): LockStatus {
  const normalized = identifier.trim().toLowerCase();
  const entry = accountFailures.get(normalized);
  if (!entry) {
    return { locked: false, retryAfterSeconds: 0, failedAttempts: 0 };
  }

  if (entry.lockedUntilMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((entry.lockedUntilMs - nowMs) / 1000)
      ),
      failedAttempts: entry.failures,
    };
  }

  return {
    locked: false,
    retryAfterSeconds: 0,
    failedAttempts: entry.failures,
  };
}

/**
 * Records a failed sign-in attempt and locks after threshold attempts.
 */
export function recordFailedAuthAttempt(
  identifier: string,
  nowMs: number = Date.now(),
  threshold: number = DEFAULT_LOCK_THRESHOLD,
  lockDurationMs: number = DEFAULT_LOCK_DURATION_MS
): LockStatus {
  const normalized = identifier.trim().toLowerCase();
  const existing = accountFailures.get(normalized);

  const expiredWindow =
    existing && nowMs - existing.lastAttemptMs > lockDurationMs * 2;
  const failures = expiredWindow ? 1 : (existing?.failures ?? 0) + 1;

  const lockedUntilMs =
    failures >= threshold
      ? nowMs + lockDurationMs
      : (existing?.lockedUntilMs ?? 0);

  accountFailures.set(normalized, {
    failures,
    lockedUntilMs,
    lastAttemptMs: nowMs,
  });

  return getAuthLockStatus(normalized, nowMs);
}

/**
 * Clears brute-force counters after a verified sign-in.
 */
export function clearAuthLock(identifier: string): void {
  accountFailures.delete(identifier.trim().toLowerCase());
}

/**
 * Prevents open-redirect vulnerabilities in post-auth next parameters.
 */
export function sanitizeNextPath(
  nextPath: string | null | undefined,
  fallback = "/app"
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

/**
 * Test helper to isolate unit tests cleanly.
 */
export function resetAuthRateLimitersForTest(): void {
  ipBuckets.clear();
  accountFailures.clear();
}
