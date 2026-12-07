import { createClient } from "npm:@supabase/supabase-js@2";
import { hasActiveTest } from "./test-access-policy.ts";

/** Only a saved, active test or the private monitoring caller may spend audio credits. */
export async function requireTestAccess(req: Request): Promise<boolean> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return false;
  if (req.headers.get("Authorization") === `Bearer ${key}`) return true;
  const token = req.headers.get("x-test-token");
  if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) return false;
  const client = createClient(url, key);
  const { data, error } = await client.from("leads")
    .select("completed,test_access_expires_at").eq("lead_token", token).maybeSingle();
  return !error && hasActiveTest(data);
}