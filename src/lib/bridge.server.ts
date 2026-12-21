import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { applyMapping, type MappingRule } from "./mapper";
import { envelopeSchema } from "./envelope";
import type { Json } from "@/integrations/supabase/types";

const KIRE_BUSINESS_WEBHOOK = "https://project--e88e62bf-2c09-4e46-9789-b141e00f888e-dev.lovable.app/api/public/webhooks/kire-connect";

export type ProcessResult = { status: number; latency_ms: number; body: { [k: string]: Json } };

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function processEvent(raw: unknown): Promise<ProcessResult> {
  const started = Date.now();
  const parsed = envelopeSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: 400, latency_ms: Date.now() - started, body: { error: "invalid_envelope", issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) } };
  }
  const env = parsed.data;
  const { data: dup } = await supabaseAdmin.from("event_logs").select("id").eq("event_id", env.event_id).maybeSingle();
  if (dup) return { status: 409, latency_ms: Date.now() - started, body: { error: "duplicate_event", message: "event_id já processado (idempotência)" } };

  const { data: mapRow } = await supabaseAdmin.from("field_mappings").select("rules")
    .eq("source", env.source).eq("destination", env.destination).eq("event", env.event).maybeSingle();
  const rules = (mapRow?.rules ?? []) as MappingRule[];
  const mapped = applyMapping(env.data, rules);

  let latency: number; let status: number; let fail: boolean; let body: { [k: string]: Json };
  if (env.destination === "kire_business") {
    const outgoing = { event_id: env.event_id, event: env.event, timestamp: env.timestamp, source: env.source,
      destination: "kire_business", environment: env.environment, data: mapped };
    const t0 = Date.now();
    try {
      const res = await fetch(KIRE_BUSINESS_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (process.env["KIRE_CONNECT_WEBHOOK_SECRET"] || "") },
        body: JSON.stringify(outgoing),
        signal: AbortSignal.timeout(15000),
      });
      latency = Date.now() - t0; status = res.status; fail = !res.ok;
      const text = await res.text();
      let parsedRes: Json = text.slice(0, 4000);
      try { parsedRes = JSON.parse(text) as Json; } catch { /* keep text */ }
      body = { ok: res.ok, delivered: res.ok, destination: env.destination, mapped_rules: rules.length,
        destination_response: parsedRes, delivered_payload: mapped as Json };
    } catch (e) {
      latency = Date.now() - t0; status = 502; fail = true;
      body = { error: "delivery_failed", message: e instanceof Error ? e.message : "Falha ao contatar o KIRE Business" };
    }
  } else {
    // Sandbox delivery simulation
    latency = 35 + Math.floor(Math.random() * 180) + (Date.now() - started);
    const email = (mapped["customer"] as Record<string, unknown> | undefined)?.["email"];
    fail = typeof email === "string" && !email.includes("@");
    status = fail ? 422 : 200;
    body = fail
      ? { error: "validation_failed", message: "customer.email inválido no destino" }
      : { ok: true, delivered: true, destination: env.destination, mapped_rules: rules.length, delivered_payload: mapped as Json };
  }

  await supabaseAdmin.from("event_logs").insert({
    event_id: env.event_id, event: env.event, source: env.source, destination: env.destination,
    environment: env.environment, status_code: status, success: !fail, latency_ms: latency,
    payload: env as never, response: body as never,
  });
  return { status, latency_ms: latency, body };
}
