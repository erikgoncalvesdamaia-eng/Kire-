import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { JsonBlock, PageHeader, StatusBadge } from "@/components/ui-kit";
import { simulateEvent } from "@/lib/connect.functions";
import { buildEnvelope, EVENT_TEMPLATES } from "@/lib/envelope";

export const Route = createFileRoute("/simulador")({
  head: () => ({ meta: [
    { title: "Simulador de Eventos · KIRE Connect" }, { name: "description", content: "Dispare payloads de teste e veja a resposta em tempo real." },
    { property: "og:title", content: "Simulador de Eventos · KIRE Connect" }, { property: "og:description", content: "Ambiente de testes do barramento." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Simulator,
});

function Simulator() {
  const [event, setEvent] = useState("ticket.purchased");
  const [text, setText] = useState(() => JSON.stringify({ ...buildEnvelope("ticket.purchased"), event_id: "evt_clique_em_gerar_novo_id" }, null, 2));
  const [parseError, setParseError] = useState<string | null>(null);
  const qc = useQueryClient();
  const sim = useServerFn(simulateEvent);
  const m = useMutation({
    mutationFn: (payload: unknown) => sim({ data: { payload } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["logs"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  const load = (e: string) => { setEvent(e); setText(JSON.stringify(buildEnvelope(e), null, 2)); m.reset(); };
  const fire = () => {
    try { const p: unknown = JSON.parse(text); setParseError(null); m.mutate(p); }
    catch { setParseError("JSON inválido — verifique vírgulas e aspas."); }
  };
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Simulador de Eventos" subtitle="Dispare um envelope universal pela Bridge em Sandbox" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Select value={event} onValueChange={load}>
              <SelectTrigger className="w-64 font-mono" aria-label="Evento modelo"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.keys(EVENT_TEMPLATES).map((e) => <SelectItem key={e} value={e} className="font-mono">{e}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" onClick={() => load(event)}><RefreshCw className="size-4" />Gerar novo ID</Button>
          </div>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Payload JSON"
            className="min-h-[440px] bg-background font-mono text-xs leading-relaxed text-secondary" />
          {parseError && <p className="mt-2 text-sm text-destructive">{parseError}</p>}
          <Button className="mt-3 w-full" size="lg" onClick={fire} disabled={m.isPending}><Play className="size-4" />{m.isPending ? "Disparando…" : "Disparar Simulação"}</Button>
        </section>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-display font-semibold">Resposta</h2>
          {m.data ? (
            <div className="mt-3 grid gap-3">
              <div className="flex items-center gap-4">
                <StatusBadge code={m.data.status} />
                <span className="font-mono text-sm text-muted-foreground">{m.data.latency_ms} ms</span>
                {m.data.status < 400 || m.data.status === 422 ? <Link to="/logs" className="ml-auto text-xs text-secondary hover:underline">Registrado nos Logs →</Link> : null}
              </div>
              <JsonBlock value={m.data.body} />
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Edite o envelope e clique em "Disparar Simulação". O mapeamento salvo para o evento é aplicado antes da entrega. Reenviar o mesmo event_id retorna 409 (idempotência).</p>
          )}
          {m.isError && <p className="mt-3 text-sm text-destructive">Não foi possível contatar a Bridge. Tente novamente.</p>}
        </section>
      </div>
    </div>
  );
}
