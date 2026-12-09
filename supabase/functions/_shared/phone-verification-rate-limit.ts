export const PHONE_VERIFICATION_SEND_LIMIT_PER_CONNECTION = 5;
export const PHONE_VERIFICATION_SEND_LIMIT_GLOBAL = 20;

interface PhoneVerificationRateLimitInput {
  samePhoneConnectionCount: number;
  samePhoneGlobalCount: number;
}

export function isPhoneVerificationRateLimited({
  samePhoneConnectionCount,
  samePhoneGlobalCount,
}: PhoneVerificationRateLimitInput): boolean {
  return (
    samePhoneConnectionCount >= PHONE_VERIFICATION_SEND_LIMIT_PER_CONNECTION ||
    samePhoneGlobalCount >= PHONE_VERIFICATION_SEND_LIMIT_GLOBAL
  );
}
