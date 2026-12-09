import { describe, expect, it } from "vitest";
import { isPhoneVerificationRateLimited } from "../../supabase/functions/_shared/phone-verification-rate-limit";

describe("phone verification send limits", () => {
  it("allows a new phone on a shared connection even after other visitors requested codes", () => {
    expect(isPhoneVerificationRateLimited({
      samePhoneConnectionCount: 0,
      samePhoneGlobalCount: 0,
    })).toBe(false);
  });

  it("blocks the sixth send to the same phone on the same connection within an hour", () => {
    expect(isPhoneVerificationRateLimited({
      samePhoneConnectionCount: 5,
      samePhoneGlobalCount: 5,
    })).toBe(true);
  });

  it("blocks the twentieth global send to the same phone within an hour", () => {
    expect(isPhoneVerificationRateLimited({
      samePhoneConnectionCount: 1,
      samePhoneGlobalCount: 20,
    })).toBe(true);
  });
});
