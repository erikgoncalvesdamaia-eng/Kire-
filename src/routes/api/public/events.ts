import { createFileRoute } from "@tanstack/react-router";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

export const Route = createFileRoute("/api/public/events")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { processEvent, sha256 } = await import("@/lib/bridge.server");
        const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
        if (!token.startsWith("kc_") || token.length > 200) return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
        const { data: key } = await supabaseAdmin.from("api_keys").select("id, environment, revoked").eq("key_hash", await sha256(token)).maybeSingle();
        if (!key || key.revoked) return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
        let body: unknown;
        try { body = await request.json(); } catch { return Response.json({ error: "invalid_json" }, { status: 400, headers: cors }); }
        if (body && typeof body === "object" && (body as Record<string, unknown>)["environment"] !== key.environment) {
          return Response.json({ error: "environment_mismatch", message: `Esta chave é do ambiente ${key.environment}` }, { status: 403, headers: cors });
        }
        await supabaseAdmin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", key.id);
        const r = await processEvent(body);
        const safe = { ...r.body }; delete safe["delivered_payload"];
        return Response.json({ ...safe, latency_ms: r.latency_ms }, { status: r.status, headers: cors });
      },
    },
  },
});
