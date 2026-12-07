export const TEST_ACCESS_DURATION_MS = 30 * 60 * 1000;

export function canReplaceLead(existingPhone: string, verifiedPhone: string, phoneVerified: boolean): boolean {
  return phoneVerified && existingPhone === verifiedPhone;
}

export function hasActiveTest(lead: { completed: boolean; test_access_expires_at: string | null } | null, now = Date.now()): boolean {
  return !!lead && !lead.completed && !!lead.test_access_expires_at && Date.parse(lead.test_access_expires_at) > now;
}