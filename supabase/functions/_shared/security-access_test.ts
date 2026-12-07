import { requireTestAccess } from "./require-test-access.ts";

function assert(value: unknown, message: string) {
  if (!value) throw new Error(message);
}

Deno.test("paid audio requires an active saved test or private monitoring credential", async () => {
  const originalFetch = globalThis.fetch;
  const names = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
  const old = names.map((name) => Deno.env.get(name));
  Deno.env.set("SUPABASE_URL", "https://test-access.invalid");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "private-monitor-test-fixture");
  let databaseCalls = 0;
  let record: unknown = { completed: false, test_access_expires_at: new Date(Date.now() + 60000).toISOString() };
  globalThis.fetch = async () => {
    databaseCalls++;
    return new Response(JSON.stringify(record), { headers: { "Content-Type": "application/json" } });
  };
  const request = (headers: Record<string, string> = {}) => new Request("https://app.invalid/audio", { method: "POST", headers });
  try {
    assert(!(await requireTestAccess(request())), "Anonymous audio denied");
    assert(!(await requireTestAccess(request({ Authorization: "Bearer public-key-fixture" }))), "Public app key is not audio authorization");
    assert(!(await requireTestAccess(request({ "x-test-token": "not-a-token" }))), "Malformed token denied");
    assert(databaseCalls === 0, "Missing credentials rejected before any database lookup");
    const headers = { "x-test-token": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" };
    assert(await requireTestAccess(request(headers)), "Valid saved active test allowed");
    record = { completed: true, test_access_expires_at: new Date(Date.now() + 60000).toISOString() };
    assert(!(await requireTestAccess(request(headers))), "Completed test denied");
    record = { completed: false, test_access_expires_at: new Date(Date.now() - 1000).toISOString() };
    assert(!(await requireTestAccess(request(headers))), "Expired test denied");
    record = null;
    assert(!(await requireTestAccess(request(headers))), "Unknown test denied");
    assert(await requireTestAccess(request({ Authorization: "Bearer private-monitor-test-fixture" })), "Private daily monitor allowed");
  } finally {
    globalThis.fetch = originalFetch;
    names.forEach((name, index) => {
      const value = old[index];
      if (value === undefined) Deno.env.delete(name); else Deno.env.set(name, value);
    });
  }
});