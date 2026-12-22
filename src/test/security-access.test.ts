import { describe, expect, it } from "vitest";
import { canCompleteTest, canReplaceLead, hasActiveTest, TEST_ACCESS_DURATION_MS, TEST_COMPLETION_GRACE_MS } from "../../supabase/functions/_shared/test-access-policy";
import { setTestAccessToken, testAccessHeaders } from "../lib/test-access";

describe("lead ownership", () => {
  it("rejects a different verified phone for the same email", () => {
    expect(canReplaceLead("+393331234567", "+393339876543", true)).toBe(false);
  });
  it("rejects an unverified matching phone", () => {
    expect(canReplaceLead("+393331234567", "+393331234567", false)).toBe(false);
  });
  it("preserves retakes after verifying the original phone", () => {
    expect(canReplaceLead("+393331234567", "+393331234567", true)).toBe(true);
  });
});
describe("paid test audio access", () => {
  const now = Date.parse("2026-12-07T13:00:00Z");
  it("allows an active saved test for thirty minutes", () => {
    expect(TEST_ACCESS_DURATION_MS).toBe(1800000);
    expect(hasActiveTest({ completed: false, test_access_expires_at: "2026-12-07T13:30:00Z" }, now)).toBe(true);
  });
  it("denies missing, expired and completed tests", () => {
    expect(hasActiveTest(null, now)).toBe(false);
    expect(hasActiveTest({ completed: false, test_access_expires_at: null }, now)).toBe(false);
    expect(hasActiveTest({ completed: false, test_access_expires_at: "2026-12-07T13:00:00Z" }, now)).toBe(false);
    expect(hasActiveTest({ completed: true, test_access_expires_at: "2026-12-07T13:30:00Z" }, now)).toBe(false);
  });
  it("adds the saved test credential and clears it on exit", () => {
    setTestAccessToken("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    expect(testAccessHeaders()).toEqual({ "x-test-token": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" });
    setTestAccessToken(null);
    expect(testAccessHeaders()).toEqual({});
  });

  it("accepts late results only within the grace period after access ends", () => {
    const expires = "2026-12-07T13:30:00Z";
    const end = Date.parse(expires);
    const lead = { created_at: "2026-12-07T13:00:00Z", test_access_expires_at: expires };
    expect(canCompleteTest(lead, end + 60 * 60 * 1000)).toBe(true);
    expect(canCompleteTest(lead, end + TEST_COMPLETION_GRACE_MS + 1000)).toBe(false);
    const legacy = { created_at: "2026-12-07T13:00:00Z", test_access_expires_at: null };
    expect(canCompleteTest(legacy, end + 60 * 60 * 1000)).toBe(true);
    expect(canCompleteTest(legacy, end + TEST_COMPLETION_GRACE_MS + 1000)).toBe(false);
    expect(canCompleteTest({ created_at: null, test_access_expires_at: null })).toBe(false);
  });
});
