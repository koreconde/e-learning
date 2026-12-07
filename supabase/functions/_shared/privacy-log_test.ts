import { syncLeadToCrm } from "./crm-sync.ts";
import { logAdminNotificationFailure } from "./notification-log.ts";

Deno.test("CRM success and failures preserve delivery without logging contact data", async () => {
  const originalFetch = globalThis.fetch;
  const originalLog = console.log;
  const originalError = console.error;
  const old = Deno.env.get("CRM_INGEST_SECRET");
  Deno.env.set("CRM_INGEST_SECRET", "crm-test-fixture");
  const logs: unknown[][] = [];
  console.log = (...args) => { logs.push(args); };
  console.error = (...args) => { logs.push(args); };
  const email = "private-contact@example.com";
  const payload = { nome: "Mario Rossi", email, telefono: "+393331234567" };
  let sent = 0;
  try {
    for (const status of [200, 500]) {
      globalThis.fetch = async (_input, init) => {
        const body = JSON.parse(String(init?.body));
        if (body.email !== email || body.telefono !== payload.telefono) throw new Error("Contact delivery changed");
        sent++;
        return new Response(email, { status });
      };
      await syncLeadToCrm(payload);
    }
    globalThis.fetch = () => Promise.reject(new Error(email));
    await syncLeadToCrm(payload);
    if (sent !== 2 || logs.length !== 3) throw new Error("Outcome logging or delivery missing");
    const output = JSON.stringify(logs);
    if (output.includes(email) || output.includes(payload.telefono) || output.includes(payload.nome)) throw new Error("Personal data logged");
  } finally {
    globalThis.fetch = originalFetch;
    console.log = originalLog;
    console.error = originalError;
    if (old === undefined) Deno.env.delete("CRM_INGEST_SECRET"); else Deno.env.set("CRM_INGEST_SECRET", old);
  }
});

for (const kind of ["lead", "result"] as const) {
  Deno.test(`${kind} staff notification errors do not expose recipients`, async () => {
    const originalError = console.error;
    const logs: unknown[][] = [];
    console.error = (...args) => { logs.push(args); };
    try {
      await Promise.reject(new Error("private-staff@example.com")).catch(() => logAdminNotificationFailure(kind));
      if (logs.length !== 1 || JSON.stringify(logs).includes("private-staff@example.com")) throw new Error("Staff notification failure leaked recipient");
    } finally {
      console.error = originalError;
    }
  });
}