export async function verifyTurnstileToken(
  token: string,
  ip: string | null,
): Promise<{ ok: boolean; codes: string[] }> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) return { ok: false, codes: ["missing-secret"] };
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const data = await r.json();
    return { ok: !!data.success, codes: Array.isArray(data["error-codes"]) ? data["error-codes"] : [] };
  } catch {
    return { ok: false, codes: ["network-error"] };
  }
}

/** A reused token is accepted only for a resend to a phone that already passed the check recently. */
export function isStaleTokenOnly(codes: string[]): boolean {
  return codes.length > 0 && codes.every((c) => c === "timeout-or-duplicate");
}
