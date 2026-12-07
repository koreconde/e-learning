type Handler = (req: Request) => Response | Promise<Response>;

Deno.test("fast form submissions retain spam handling without logging email", async () => {
  const originalServe = Deno.serve;
  const originalLog = console.log;
  const logs: unknown[][] = [];
  let handler: Handler | undefined;
  console.log = (...args) => { logs.push(args); };
  try {
    Object.defineProperty(Deno, "serve", { configurable: true, value: (captured: Handler) => { handler = captured; } });
    await import("./index.ts");
    if (!handler) throw new Error("Lead handler missing");
    const response = await handler(new Request("https://app.invalid/submit-lead", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Mario Rossi", email: "private-contact@example.com", phone: "+393331234567", goal: "lavoro", timeline: "subito", eta: "25-34", occupazione: "Studente", consent: true, turnstileToken: "turnstile-test-fixture", elapsedMs: 1000 }),
    }));
    const result = await response.json();
    if (response.status !== 200 || !result.spam) throw new Error("Spam handling changed");
    if (logs.length !== 1 || JSON.stringify(logs).includes("private-contact@example.com")) throw new Error("Fast submission leaked email");
  } finally {
    console.log = originalLog;
    Object.defineProperty(Deno, "serve", { configurable: true, value: originalServe });
  }
});