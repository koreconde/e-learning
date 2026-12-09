import { checkTestAccess } from "../_shared/require-test-access.ts";
import { ALLOWED_LISTENING_TEXTS } from "../_shared/listening-texts.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-test-token",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const access = await checkTestAccess(req, { kind: "tts", maxCalls: 30 });
    if (!access.ok) {
      return new Response(
        JSON.stringify({ error: access.quotaExceeded ? "Limite audio raggiunto per questa sessione di test." : "Accesso al test non valido o scaduto." }),
        { status: access.quotaExceeded ? 429 : 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "Missing LOVABLE_API_KEY" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { text, voice, speed } = await req.json();
    if (!text || typeof text !== "string" || text.length > 3000) {
      return new Response(JSON.stringify({ error: "Invalid text" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const normalizedText = text.trim();
    if (!access.isService && !ALLOWED_LISTENING_TEXTS.has(normalizedText)) {
      return new Response(JSON.stringify({ error: "Testo audio non autorizzato per questo test." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini-tts",
        input: normalizedText,
        voice: access.isService && typeof voice === "string" && voice ? voice : "nova",
        response_format: "mp3",
        speed: access.isService && typeof speed === "number" ? speed : 0.95,
        instructions:
          "Speak as a warm, friendly female native English teacher. Clear, natural pronunciation, calm pace, neutral standard accent.",
      }),
    });

    if (!res.ok) {
      const details = await res.text().catch(() => "");
      console.error(`TTS failed [${res.status}]: ${details}`);
      return new Response(JSON.stringify({ error: "TTS failed", status: res.status, details }), {
        status: res.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const audio = await res.arrayBuffer();
    return new Response(audio, {
      headers: { ...corsHeaders, "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
    });
  } catch (e) {
    console.error("text-to-speech error", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
