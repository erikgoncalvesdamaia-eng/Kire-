import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireAccess } from "./access-middleware";

const loadAdmin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

export const getDashboard = createServerFn({ method: "GET" }).middleware([requireAccess]).handler(async () => {
  const db = await loadAdmin();
  const since = new Date(Date.now() - 86400000).toISOString();
  const [{ data: logs }, { count: active }, { data: recent }] = await Promise.all([
    db.from("event_logs").select("success, latency_ms, source, destination").gte("created_at", since),
    db.from("connections").select("id", { count: "exact", head: true }).eq("status", "active"),
    db.from("event_logs").select("id, event, source, destination, status_code, success, latency_ms, created_at").order("created_at", { ascending: false }).limit(12),
  ]);
  const l = logs ?? [];
  const ok = l.filter((x) => x.success).length;
  const flows: Record<string, number> = {};
  l.forEach((x) => { flows[x.source] = (flows[x.source] ?? 0) + 1; flows[x.destination] = (flows[x.destination] ?? 0) + 1; });
  return {
    active: active ?? 0, processed: l.length,
    successRate: l.length ? Math.round((ok / l.length) * 1000) / 10 : 100,
    avgLatency: l.length ? Math.round(l.reduce((s, x) => s + x.latency_ms, 0) / l.length) : 0,
    flows, recent: recent ?? [],
  };
});

export const listLogs = createServerFn({ method: "GET" }).middleware([requireAccess]).handler(async () => {
  const db = await loadAdmin();
  const { data, error } = await db.from("event_logs").select("*").order("created_at", { ascending: false }).limit(300);
  if (error) throw new Error("Falha ao carregar logs");
  return data;
});

export const simulateEvent = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ payload: z.unknown() }).parse(d))
  .handler(async ({ data }) => {
    const { processEvent } = await import("./bridge.server");
    return processEvent(data.payload);
  });

export const listConnections = createServerFn({ method: "GET" }).middleware([requireAccess]).handler(async () => {
  const db = await loadAdmin();
  const { data } = await db.from("connections").select("*").order("created_at");
  return data ?? [];
});

export const addConnection = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ connector: z.string().max(40), name: z.string().min(2).max(100), endpoint: z.string().url().max(300).optional() }).parse(d))
  .handler(async ({ data }) => {
    const db = await loadAdmin();
    await db.from("connections").insert({ connector: data.connector, name: data.name, endpoint: data.endpoint ?? null });
    return { ok: true };
  });

export const setConnectionStatus = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["active", "paused"]) }).parse(d))
  .handler(async ({ data }) => {
    const db = await loadAdmin();
    await db.from("connections").update({ status: data.status }).eq("id", data.id);
    return { ok: true };
  });

export const deleteConnection = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const db = await loadAdmin();
    await db.from("connections").delete().eq("id", data.id);
    return { ok: true };
  });

export const listMappings = createServerFn({ method: "GET" }).middleware([requireAccess]).handler(async () => {
  const db = await loadAdmin();
  const { data } = await db.from("field_mappings").select("*").order("updated_at", { ascending: false });
  return (data ?? []).map((m) => ({ ...m, rules: m.rules as { from: string; to: string; transform: string }[] }));
});

const ruleSchema = z.object({ from: z.string().min(1).max(100), to: z.string().min(1).max(100),
  transform: z.enum(["none", "cents_to_reais", "reais_to_cents", "uppercase", "lowercase", "to_string", "to_number"]) });

export const saveMapping = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ source: z.string().max(40), destination: z.string().max(40), event: z.string().max(80), rules: z.array(ruleSchema).max(50) }).parse(d))
  .handler(async ({ data }) => {
    const db = await loadAdmin();
    const { error } = await db.from("field_mappings").upsert({ ...data, updated_at: new Date().toISOString() }, { onConflict: "source,destination,event" });
    if (error) throw new Error("Falha ao salvar mapeamento");
    return { ok: true };
  });

export const listKeys = createServerFn({ method: "GET" }).middleware([requireAccess]).handler(async () => {
  const db = await loadAdmin();
  const { data } = await db.from("api_keys").select("id, name, prefix, environment, revoked, last_used_at, created_at").order("created_at", { ascending: false });
  return data ?? [];
});

export const createKey = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ name: z.string().min(2).max(80), environment: z.enum(["sandbox", "live"]) }).parse(d))
  .handler(async ({ data }) => {
    const { sha256 } = await import("./bridge.server");
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const secret = `kc_${data.environment === "live" ? "live" : "test"}_${Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
    const db = await loadAdmin();
    await db.from("api_keys").insert({ name: data.name, environment: data.environment, prefix: secret.slice(0, 14), key_hash: await sha256(secret) });
    return { secret };
  });

export const revokeKey = createServerFn({ method: "POST" }).middleware([requireAccess])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const db = await loadAdmin();
    await db.from("api_keys").update({ revoked: true }).eq("id", data.id);
    return { ok: true };
  });

export const getMyAccess = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
  return { roles: (data ?? []).map((r) => r.role) };
});
