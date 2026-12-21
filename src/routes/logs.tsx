import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EnvBadge, JsonBlock, PageHeader, StatusBadge, appLabel, timeAgo } from "@/components/ui-kit";
import { logsQuery } from "@/lib/queries";
import { APPS } from "@/lib/envelope";

export const Route = createFileRoute("/logs")({
  head: () => ({ meta: [
    { title: "Logs e Monitoramento · KIRE Connect" }, { name: "description", content: "Auditoria de requisições do barramento." },
    { property: "og:title", content: "Logs e Monitoramento · KIRE Connect" }, { property: "og:description", content: "Status, latência e payloads." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Logs,
});

function Logs() {
  const { data } = useSuspenseQuery(logsQuery);
  const [q, setQ] = useState(""); const [src, setSrc] = useState("all"); const [st, setSt] = useState("all"); const [env, setEnv] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => data.filter((r) =>
    (src === "all" || r.source === src) && (st === "all" || (st === "ok") === r.success) && (env === "all" || r.environment === env) &&
    (!q || `${r.event} ${r.event_id}`.toLowerCase().includes(q.toLowerCase()))), [data, q, src, st, env]);
  const open = data.find((r) => r.id === openId);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Logs e Monitoramento" subtitle={`${rows.length} de ${data.length} requisições`} />
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
        <Input placeholder="Buscar evento ou event_id…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={src} onValueChange={setSrc}><SelectTrigger aria-label="Origem"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Todas as origens</SelectItem>{APPS.map((a) => <SelectItem key={a} value={a}>{appLabel(a)}</SelectItem>)}</SelectContent></Select>
        <Select value={st} onValueChange={setSt}><SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Todos os status</SelectItem><SelectItem value="ok">Sucesso</SelectItem><SelectItem value="fail">Falha</SelectItem></SelectContent></Select>
        <Select value={env} onValueChange={setEnv}><SelectTrigger aria-label="Ambiente"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Todos os ambientes</SelectItem><SelectItem value="sandbox">Sandbox</SelectItem><SelectItem value="live">Live</SelectItem></SelectContent></Select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr><th className="p-3">Status</th><th className="p-3">Evento</th><th className="p-3">Rota</th><th className="p-3">Ambiente</th><th className="p-3 text-right">Latência</th><th className="p-3 text-right">Quando</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-accent/50">
                <td className="p-3"><StatusBadge code={r.status_code} /></td>
                <td className="p-3"><div className="font-mono text-xs">{r.event}</div><div className="font-mono text-[10px] text-muted-foreground">{r.event_id.slice(0, 22)}…</div></td>
                <td className="p-3 text-xs">{appLabel(r.source)} → {appLabel(r.destination)}</td>
                <td className="p-3"><EnvBadge env={r.environment} /></td>
                <td className={`p-3 text-right font-mono text-xs ${r.latency_ms > 250 ? "text-warning" : ""}`}>{r.latency_ms} ms</td>
                <td className="p-3 text-right text-xs text-muted-foreground">{timeAgo(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Nenhum log com esses filtros.</p>}
      </div>
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open && (<>
            <SheetHeader><SheetTitle className="font-mono text-base">{open.event}</SheetTitle></SheetHeader>
            <div className="grid gap-4 px-4 pb-6">
              <div className="flex items-center gap-3"><StatusBadge code={open.status_code} /><span className="font-mono text-xs text-muted-foreground">{open.latency_ms} ms · {new Date(open.created_at).toLocaleString("pt-BR")}</span></div>
              <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Payload enviado</h3><JsonBlock value={open.payload} /></div>
              <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resposta recebida</h3><JsonBlock value={open.response} /></div>
            </div>
          </>)}
        </SheetContent>
      </Sheet>
    </div>
  );
}
