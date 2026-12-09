type Handler = (req: Request) => Response | Promise<Response>;
function assert(value: unknown, message: string) {
  if (!value) throw new Error(message);
}

Deno.test("audio handlers deny public spending and serve authorized listening and speaking", async () => {
  const originalFetch = globalThis.fetch;
  const originalServe = Deno.serve;
  const names = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "LOVABLE_API_KEY"];
  const old = names.map((name) => Deno.env.get(name));
  Deno.env.set("SUPABASE_URL", "https://test-access.invalid");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "private-monitor-test-fixture");
  Deno.env.set("LOVABLE_API_KEY", "audio-test-fixture");
  let speech: Handler | undefined;
  let transcription: Handler | undefined;
  let paidCalls = 0;
  let expires = new Date(Date.now() + 60000).toISOString();
  let quotaAllowed = true;
  globalThis.fetch = async (input) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("/rest/v1/rpc/consume_test_audio_quota")) {
      return new Response(JSON.stringify(quotaAllowed), { headers: { "Content-Type": "application/json" } });
    }
    if (url.startsWith("https://test-access.invalid/rest/")) return new Response(JSON.stringify({ completed: false, test_access_expires_at: expires }), { headers: { "Content-Type": "application/json" } });
    if (url.endsWith("/audio/speech")) {
      paidCalls++;
      return new Response(new Uint8Array([73, 68, 51, 4]), { headers: { "Content-Type": "audio/mpeg" } });
    }
    if (url.endsWith("/audio/transcriptions")) {
      paidCalls++;
      return new Response(JSON.stringify({ text: "My name is Alex." }), { headers: { "Content-Type": "application/json" } });
    }
    throw new Error("Unexpected network call in isolated endpoint test");
  };
  const request = (payload: unknown, headers: Record<string, string> = {}) => new Request("https://app.invalid/audio", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(payload),
  });
  try {
    Object.defineProperty(Deno, "serve", { configurable: true, value: (handler: Handler) => { speech = handler; } });
    await import("../text-to-speech/index.ts");
    Object.defineProperty(Deno, "serve", { configurable: true, value: (handler: Handler) => { transcription = handler; } });
    await import("../transcribe-audio/index.ts");
    if (!speech || !transcription) throw new Error("Handlers missing");
    const audio = { audio: btoa("recording-test-fixture"), mimeType: "audio/mp4" };
    const validScript = "My name is Sarah and I am from London.";
    assert((await speech(request({ text: "Hello" }))).status === 403, "Public speech denied");
    assert((await transcription(request(audio))).status === 403, "Public transcription denied");
    assert(paidCalls === 0, "Denied requests never reach paid service");
    const headers = { "x-test-token": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" };
    assert((await speech(request({ text: "Arbitrary text outside bank" }, headers))).status === 403, "Arbitrary visitor speech denied");
    assert(paidCalls === 0, "Arbitrary speech never reaches paid service");
    const listening = await speech(request({ text: validScript }, headers));
    assert(listening.status === 200, "Authorized listening succeeds");
    assert(listening.headers.get("Content-Type") === "audio/mpeg", "Listening retains binary audio");
    assert((await listening.arrayBuffer()).byteLength === 4, "Listening bytes preserved");
    const speaking = await transcription(request(audio, headers));
    assert(speaking.status === 200 && (await speaking.json()).text === "My name is Alex.", "Authorized speaking returns transcript");
    assert(paidCalls === 2, "Only authorized operations spend credits");
    quotaAllowed = false;
    assert((await speech(request({ text: validScript }, headers))).status === 429, "Quota-exceeded speech denied");
    assert((await transcription(request(audio, headers))).status === 429, "Quota-exceeded transcription denied");
    assert(paidCalls === 2, "Quota-exceeded operations never spend credits");
    quotaAllowed = true;
    expires = new Date(Date.now() - 1000).toISOString();
    assert((await speech(request({ text: validScript }, headers))).status === 403, "Expired speech denied");
    assert((await transcription(request(audio, headers))).status === 403, "Expired transcription denied");
    assert(paidCalls === 2, "Expired operations never spend credits");
  } finally {
    globalThis.fetch = originalFetch;
    Object.defineProperty(Deno, "serve", { configurable: true, value: originalServe });
    names.forEach((name, index) => {
      const value = old[index];
      if (value === undefined) Deno.env.delete(name); else Deno.env.set(name, value);
    });
  }
});