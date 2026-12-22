import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";
import { syncLeadToCrm, deriveSource } from "../_shared/crm-sync.ts";
import { sendAuditedEmail } from "../_shared/send-audited-email.ts";
import { ADMIN_NOTIFICATION_RECIPIENTS } from "../_shared/admin-recipients.ts";
import { logAdminNotificationFailure } from "../_shared/notification-log.ts";
import { canCompleteTest } from "../_shared/test-access-policy.ts";
import { gradeSubmittedAnswers, sanitizeEmailFirstName } from "../_shared/adaptive-scoring.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const AnswerItemSchema = z.object({
  id: z.number().int().min(1).max(10000),
  answer: z.union([z.number().int().min(0).max(10), z.string().max(100), z.null()]).default(null),
});

const BodySchema = z.object({
  leadToken: z.string().uuid(),
  answers: z.array(AnswerItemSchema).min(0).max(30),
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const parsed = BodySchema.safeParse(payload);
  if (!parsed.success) {
    return jsonResponse({ error: "Validation failed", details: parsed.error.flatten().fieldErrors }, 400);
  }
  const { leadToken, answers } = parsed.data;
  const { level, score, total, errors } = gradeSubmittedAnswers(answers);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Look up lead by token
  const { data: lead, error: lookupError } = await supabase
    .from("leads")
    .select("id, name, email, phone, completed, goal, timeline, lead_score, lead_quality, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid, referrer, landing_url, created_at, test_access_expires_at")
    .eq("lead_token", leadToken)
    .maybeSingle();

  if (lookupError || !lead) {
    console.warn("Lead token lookup failed", { reason: lookupError ? "lookup_error" : "not_found", code: lookupError?.code ?? null });
    // Silent success — likely a honeypot/spam pseudo-token
    return jsonResponse({ success: true });
  }

  // Prevent overwriting an already-completed test
  if (lead.completed) {
    return jsonResponse({ success: true, alreadyCompleted: true });
  }

  if (!canCompleteTest(lead)) {
    console.warn("Test completion rejected: access expired");
    return jsonResponse({ error: "Il tempo per completare il test è scaduto." }, 403);
  }

  const { error: updateError } = await supabase
    .from("leads")
    .update({
      completed: true,
      level,
      score,
      total,
      errors,
      completed_at: new Date().toISOString(),
    })
    .eq("id", lead.id);

  if (updateError) {
    console.error("Lead update failed", updateError);
    return jsonResponse({ error: "Errore nel salvataggio" }, 500);
  }

  const idemBase = leadToken;
  const safeFirstName = sanitizeEmailFirstName(lead.name);
  const emailPayload = {
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    level,
    score,
    total,
    errors,
  };
  const leadEmailPayload = {
    name: safeFirstName,
    level,
    score,
    total,
    errors,
  };

  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const invokeHeaders = { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey };

  // Aggiorna il CRM esterno con TUTTE le informazioni del lead
  {
    const attribution = {
      utm_source: lead.utm_source ?? null,
      utm_medium: lead.utm_medium ?? null,
      utm_campaign: lead.utm_campaign ?? null,
      utm_content: lead.utm_content ?? null,
      utm_term: lead.utm_term ?? null,
      fbclid: lead.fbclid ?? null,
      referrer: lead.referrer ?? null,
      landing_url: lead.landing_url ?? null,
      landing_page: lead.landing_url ?? null,
    };
    const fonte = deriveSource(attribution);
    await syncLeadToCrm({
      nome: lead.name,
      email: lead.email,
      telefono: lead.phone,
      obiettivo: lead.goal ?? null,
      tempistica: lead.timeline ?? null,
      qualita: lead.lead_quality ?? null,
      score: lead.lead_score ?? null,
      livello: level,
      test_score: score,
      test_total: total,
      completato: true,
      fonte,
      ...attribution,
      data_ingresso: lead.created_at ?? null,
      note: `Fonte: ${fonte} | Livello: ${level} | Test: ${score}/${total} | Qualità: ${lead.lead_quality ?? "-"} (${lead.lead_score ?? "-"}/100) | Obiettivo: ${lead.goal ?? "-"} | Tempistica: ${lead.timeline ?? "-"}`,
    });
  }

  // Send result to lead
  const leadEmailPromise = sendAuditedEmail(supabase, "test-result-lead", lead.email, {
      idempotencyKey: `test-result-lead-${idemBase}`,
      templateData: leadEmailPayload,
    })
    .catch((e) => console.error("lead email exception", e));

  // Keep the lead's send alive after returning the test result.
  // @ts-ignore EdgeRuntime is supplied by the hosted runtime
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(leadEmailPromise);

  const admins = [...ADMIN_NOTIFICATION_RECIPIENTS];
  await Promise.all(
    admins.map((addr) =>
      sendAuditedEmail(supabase, "test-result-admin", addr, {
          idempotencyKey: `test-result-admin-${addr}-${idemBase}`,
          templateData: emailPayload,
        })
        .catch(() => logAdminNotificationFailure("result")),
    ),
  );

  // Fire-and-forget Mailchimp sync (uses MAILCHIMP_DEFAULT_LIST_ID if set)
  supabase.functions
    .invoke("mailchimp-sync-lead", {
      headers: invokeHeaders,
      body: {
        email: lead.email,
        name: lead.name,
        phone: lead.phone,
        level,
        score,
        total,
        completed: true,
      },
    })
    .then((res) => { if (res.error) console.error("mailchimp sync error", res.error); })
    .catch((e) => console.error("mailchimp sync exception", e));

  return jsonResponse({ success: true });
});