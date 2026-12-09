import { createClient } from "npm:@supabase/supabase-js@2";
import { hasActiveTest } from "./test-access-policy.ts";

export interface TestAccessResult {
  ok: boolean;
  isService: boolean;
  quotaExceeded?: boolean;
}

export interface TestAudioQuota {
  kind: "tts" | "stt";
  maxCalls: number;
}

/** Only a saved, active test or the private monitoring caller may spend audio credits. */
export async function checkTestAccess(req: Request, quota?: TestAudioQuota): Promise<TestAccessResult> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return { ok: false, isService: false };
  if (req.headers.get("Authorization") === `Bearer ${key}`) return { ok: true, isService: true };
  const token = req.headers.get("x-test-token");
  if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return { ok: false, isService: false };
  }
  const client = createClient(url, key);
  const { data, error } = await client.from("leads")
    .select("completed,test_access_expires_at").eq("lead_token", token).maybeSingle();
  if (error || !hasActiveTest(data)) {
    return { ok: false, isService: false };
  }
  if (quota) {
    const { data: allowed, error: quotaError } = await client.rpc("consume_test_audio_quota", {
      _lead_token: token,
      _kind: quota.kind,
      _max_calls: quota.maxCalls,
    });
    if (quotaError || allowed !== true) {
      return { ok: false, isService: false, quotaExceeded: true };
    }
  }
  return { ok: true, isService: false };
}

export async function requireTestAccess(req: Request): Promise<boolean> {
  return (await checkTestAccess(req)).ok;
}