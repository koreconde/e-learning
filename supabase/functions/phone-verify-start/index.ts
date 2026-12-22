import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";
import { parsePhoneNumberFromString } from "npm:libphonenumber-js@1.13.2";
import { startVerification } from "../_shared/twilio-verify.ts";
import { phoneVerificationError } from "../_shared/phone-verification-error.ts";
import { isPhoneVerificationRateLimited } from "../_shared/phone-verification-rate-limit.ts";
import { hashTurnstileToken, isStaleTokenOnly, verifyTurnstileToken } from "../_shared/turnstile.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BodySchema = z.object({
  phone: z.string().trim().min(8).max(25),
  channel: z.enum(["whatsapp", "sms"]).optional().default("whatsapp"),
  turnstileToken: z.string().min(10).max(2048),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const parsed = BodySchema.safeParse(payload);
  if (!parsed.success) {
    const missingToken = parsed.error.issues.some((i) => i.path[0] === "turnstileToken");
    return json(
      { error: missingToken ? "Verifica anti-bot mancante. Ricarica la pagina e riprova." : "Numero non valido" },
      missingToken ? 403 : 400,
    );
  }

  const parsedPhone = parsePhoneNumberFromString(parsed.data.phone, "IT");
  if (!parsedPhone || !parsedPhone.isValid()) {
    return json({ error: "Inserisci un numero di telefono reale e valido" }, 400);
  }
  const phone = parsedPhone.number;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null;

  // Limit sends for the same phone, scoped by connection and globally. Never cap
  // all phones on one IP: the hosting platform can present a shared proxy IP for
  // unrelated visitors, so a global IP cap would block innocent users.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const phoneQuery = supabase
    .from("phone_verifications")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", since);
  const { count: scopedPhoneCount } = ip
    ? await phoneQuery.eq("ip", ip)
    : await phoneQuery;

  const { count: globalPhoneCount } = await supabase
    .from("phone_verifications")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", since);

  // Bot check before any paid send. Turnstile tokens are single-use, so a
  // resend may reuse an already-consumed token only when that same token
  // already authorised a send to this phone within the last 30 minutes. Matching
  // on the token keeps strangers from probing or reusing another person's send.
  const tokenHash = await hashTurnstileToken(parsed.data.turnstileToken);
  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    let allowResend = false;
    if (isStaleTokenOnly(turnstile.codes)) {
      const { count: recent } = await supabase
        .from("phone_verifications")
        .select("id", { count: "exact", head: true })
        .eq("phone", phone)
        .eq("turnstile_token_hash", tokenHash)
        .gte("created_at", new Date(Date.now() - 30 * 60 * 1000).toISOString());
      allowResend = (recent ?? 0) > 0;
    }
    if (!allowResend) {
      console.warn("phone-verify-start turnstile rejected", turnstile.codes);
      return json({ error: "Verifica anti-bot non riuscita. Ricarica la pagina e riprova." }, 403);
    }
  }

  if (isPhoneVerificationRateLimited({
    samePhoneConnectionCount: scopedPhoneCount ?? 0,
    samePhoneGlobalCount: globalPhoneCount ?? 0,
  })) {
    return json({ error: "Troppi tentativi. Riprova tra un'ora." }, 429);
  }

  try {
    await startVerification(phone, parsed.data.channel);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("Twilio verification start failed", msg);
    const failure = phoneVerificationError(msg, parsed.data.channel);
    return json(failure, failure.status);
  }

  const { data: row, error } = await supabase
    .from("phone_verifications")
    .insert({ phone, ip, turnstile_token_hash: tokenHash })
    .select("id")
    .single();

  if (error) {
    console.error("phone_verifications insert failed", error);
    return json({ error: "Errore interno. Riprova." }, 500);
  }

  return json({ success: true, verificationId: row.id, phone });
});
