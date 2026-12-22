export const TEST_ACCESS_DURATION_MS = 30 * 60 * 1000;

export function canReplaceLead(existingPhone: string, verifiedPhone: string, phoneVerified: boolean): boolean {
  return phoneVerified && existingPhone === verifiedPhone;
}

export function hasActiveTest(lead: { completed: boolean; test_access_expires_at: string | null } | null, now = Date.now()): boolean {
  return !!lead && !lead.completed && !!lead.test_access_expires_at && Date.parse(lead.test_access_expires_at) > now;
}

// Slow participants may finish after audio access ends, so results are accepted
// for a limited grace period; afterwards the token can no longer change the lead.
export const TEST_COMPLETION_GRACE_MS = 24 * 60 * 60 * 1000;

export function canCompleteTest(
  lead: { created_at: string | null; test_access_expires_at: string | null },
  now = Date.now(),
): boolean {
  const accessEnd = lead.test_access_expires_at
    ? Date.parse(lead.test_access_expires_at)
    : lead.created_at
      ? Date.parse(lead.created_at) + TEST_ACCESS_DURATION_MS
      : NaN;
  return Number.isFinite(accessEnd) && now <= accessEnd + TEST_COMPLETION_GRACE_MS;
}
