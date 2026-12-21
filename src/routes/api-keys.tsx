import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EnvBadge, PageHeader, timeAgo } from "@/components/ui-kit";
import { keysQuery } from "@/lib/queries";
import { createKey, revokeKey } from "@/lib/connect.functions";

export const Route = createFileRoute("/api-keys")({
  head: () => ({ meta: [
    { title: "API Keys e Bridge · KIRE Connect" }, { name: "description", content: "Chaves secretas e endpoint receptor universal." },
    { property: "og:title", content: "API Keys e Bridge · KIRE Connect" }, { property: "og:description", content: "Credenciais e instruções de integração." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Keys,
});

function Keys() {
  const { data } = useSuspenseQuery(keysQuery);
  const [name, setName] = useState(""); const [env, setEnv] = useState<"sandbox" | "live">("sandbox");
  const [secret, setSecret] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://seu-app.lovable.app");
  useEffect(() => setOrigin(window.location.origin), []);
  const qc = useQueryClient();
  const create = useServerFn(createKey); const revoke = useServerFn(revokeKey);
  const cm = useMutation({ mutationFn: () => create({ data: { name, environment: env } }), onSuccess: (r) => { setSecret(r.secret); setName(""); qc.invalidateQueries({ queryKey: ["keys"] }); } });
  const rm = useMutation({ mutationFn: (id: string) => revoke({ data: { id } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["keys"] }) });
  const endpoint = `${origin}/api/public/events`;
  const copy = (t: string) => { void navigator.clipboard.writeText(t); toast.success("Copiado"); };
  const curl = `curl -X POST ${endpoint} \\
  -H "Authorization: Bearer ${secret ?? "kc_test_SUA_CHAVE"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "event_id": "evt_${"a1b2c3d4"}",
    "event": "ticket.purchased",
    "timestamp": "2026-12-07T14:00:00Z",
    "source": "kirevent",
    "destination": "kire_business",
    "environment": "sandbox",
    "data": { "valor_compra": 12990, "comprador": { "email": "ana@email.com" } }
  }'`;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="API Keys e Bridge" subtitle="Credenciais para aplicativos enviarem eventos ao barramento" />
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-display font-semibold">Endpoint receptor universal</h2>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-background p-3">
          <span className="rounded bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">POST</span>
          <code className="min-w-0 flex-1 truncate font-mono text-sm text-secondary">{endpoint}</code>
          <Button variant="ghost" size="icon" aria-label="Copiar endpoint" onClick={() => copy(endpoint)}><Copy className="size-4" /></Button>
        </div>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Gere uma chave abaixo para o ambiente desejado (Sandbox ou Live).</li>
          <li>Envie o envelope universal com o cabeçalho <code className="font-mono text-foreground">Authorization: Bearer &lt;chave&gt;</code>.</li>
          <li>Use um <code className="font-mono text-foreground">event_id</code> único: reenvios retornam 409 e nunca são processados duas vezes.</li>
          <li>Respostas: 200 entregue · 400 envelope inválido · 401 chave inválida · 403 ambiente errado · 422 rejeitado no destino.</li>
        </ol>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs text-secondary">{curl}</pre>
      </section>
      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="font-display font-semibold">Chaves secretas</h2>
        <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2) cm.mutate(); }}>
          <Input placeholder="Nome da chave (ex: KIREVENT produção)" value={name} onChange={(e) => setName(e.target.value)} />
          <Select value={env} onValueChange={(v) => setEnv(v as "sandbox" | "live")}><SelectTrigger className="sm:w-40" aria-label="Ambiente da chave"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="sandbox">Sandbox</SelectItem><SelectItem value="live">Live</SelectItem></SelectContent></Select>
          <Button type="submit" disabled={cm.isPending || name.trim().length < 2}><KeyRound className="size-4" />Gerar chave</Button>
        </form>
        {secret && (
          <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-4">
            <p className="text-sm font-medium text-primary">Copie agora — esta chave não será exibida novamente.</p>
            <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate font-mono text-sm">{secret}</code>
              <Button variant="outline" size="sm" onClick={() => copy(secret)}><Copy className="size-4" />Copiar</Button></div>
          </div>
        )}
        <div className="mt-4 divide-y divide-border">
          {data.map((k) => (
            <div key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><span className="truncate font-medium">{k.name}</span><EnvBadge env={k.environment} />{k.revoked && <span className="text-xs text-destructive">revogada</span>}</div>
                <div className="font-mono text-xs text-muted-foreground">{k.prefix}•••• · criada {timeAgo(k.created_at)}{k.last_used_at ? ` · usada ${timeAgo(k.last_used_at)}` : " · nunca usada"}</div>
              </div>
              {!k.revoked && <Button variant="outline" size="sm" onClick={() => rm.mutate(k.id)}>Revogar</Button>}
            </div>
          ))}
          {data.length === 0 && <p className="py-3 text-sm text-muted-foreground">Nenhuma chave gerada ainda.</p>}
        </div>
      </section>
    </div>
  );
}
