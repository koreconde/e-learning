type Handler = (req: Request) => Response | Promise<Response>;

Deno.test("verified attacker phone cannot overwrite another email's saved contact", async () => {
  const originalFetch = globalThis.fetch;
  const originalServe = Deno.serve;
  const names = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TURNSTILE_SECRET_KEY"];
  const old = names.map((name) => Deno.env.get(name));
  Deno.env.set("SUPABASE_URL", "https://lead-security.invalid");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "lead-test-fixture");
  Deno.env.set("TURNSTILE_SECRET_KEY", "turnstile-test-fixture");
  let handler: Handler | undefined;
  let writes = 0;
  let backgroundCalls = 0;
  globalThis.fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    if (url.includes("/rest/v1/phone_verifications")) return new Response(JSON.stringify({ id: "verification", phone: "+393339876543", verified: true, expires_at: new Date(Date.now() + 60000).toISOString() }), { headers: { "Content-Type": "application/json" } });
    if (url.includes("/siteverify")) return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
    if (url.includes("/rest/v1/leads") && method === "GET") return new Response(JSON.stringify({ id: "victim", phone: "+393331234567" }), { headers: { "Content-Type": "application/json" } });
    if (url.includes("/rest/v1/leads")) writes++; else backgroundCalls++;
    throw new Error("Unexpected side effect in denied submission");
  };
  try {
    Object.defineProperty(Deno, "serve", { configurable: true, value: (captured: Handler) => { handler = captured; } });
    await import("./index.ts");
    if (!handler) throw new Error("Lead handler missing");
    const response = await handler(new Request("https://app.invalid/submit-lead", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Mario Rossi", email: "victim@example.com", phone: "+393339876543", goal: "lavoro", timeline: "subito", eta: "25-34", occupazione: "Studente", consent: true, turnstileToken: "turnstile-test-fixture", phoneVerificationToken: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", elapsedMs: 10000 }),
    }));
    if (response.status !== 409) throw new Error(`Expected ownership denial, received ${response.status}`);
    if (writes !== 0 || backgroundCalls !== 0) throw new Error("Denied takeover attempted a write or notification");
  } finally {
    globalThis.fetch = originalFetch;
    Object.defineProperty(Deno, "serve", { configurable: true, value: originalServe });
    names.forEach((name, index) => {
      const value = old[index];
      if (value === undefined) Deno.env.delete(name); else Deno.env.set(name, value);
    });
  }
});