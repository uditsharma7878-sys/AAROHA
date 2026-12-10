export interface QuotaCheckResult {
  allowed: boolean;
  reason?: "USER_QUOTA_EXCEEDED" | "GLOBAL_QUOTA_EXCEEDED";
  userUsed: number;
  userLimit: number;
  globalUsed: number;
  globalLimit: number;
}

const userDailyCounts = new Map<string, number>();
const globalDailyCounts = new Map<string, number>();

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getAiQuotaSnapshot(
  userId: string,
  userLimit: number,
  globalLimit: number,
  dateIso: string = todayUtc()
): QuotaCheckResult {
  const userKey = `${userId}:${dateIso}`;
  const userUsed = userDailyCounts.get(userKey) ?? 0;
  const globalUsed = globalDailyCounts.get(dateIso) ?? 0;

  if (userUsed >= userLimit) {
    return {
      allowed: false,
      reason: "USER_QUOTA_EXCEEDED",
      userUsed,
      userLimit,
      globalUsed,
      globalLimit,
    };
  }

  if (globalUsed >= globalLimit) {
    return {
      allowed: false,
      reason: "GLOBAL_QUOTA_EXCEEDED",
      userUsed,
      userLimit,
      globalUsed,
      globalLimit,
    };
  }

  return {
    allowed: true,
    userUsed,
    userLimit,
    globalUsed,
    globalLimit,
  };
}

/**
 * Atomically checks and increments per-user and global daily inference quotas.
 */
export function consumeAiQuota(
  userId: string,
  userLimit: number,
  globalLimit: number,
  dateIso: string = todayUtc()
): QuotaCheckResult {
  const check = getAiQuotaSnapshot(userId, userLimit, globalLimit, dateIso);
  if (!check.allowed) {
    return check;
  }

  const userKey = `${userId}:${dateIso}`;
  const nextUser = check.userUsed + 1;
  const nextGlobal = check.globalUsed + 1;

  userDailyCounts.set(userKey, nextUser);
  globalDailyCounts.set(dateIso, nextGlobal);

  return {
    allowed: true,
    userUsed: nextUser,
    userLimit,
    globalUsed: nextGlobal,
    globalLimit,
  };
}

export function resetAiQuotasForTest(): void {
  userDailyCounts.clear();
  globalDailyCounts.clear();
}
