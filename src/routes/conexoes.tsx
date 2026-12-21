import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { EnvBadge, PageHeader, appLabel } from "@/components/ui-kit";
import { connectionsQuery } from "@/lib/queries";
import { deleteConnection, setConnectionStatus } from "@/lib/connect.functions";

export const Route = createFileRoute("/conexoes")({
  head: () => ({ meta: [
    { title: "Minhas Conexões · KIRE Connect" }, { name: "description", content: "Sistemas ativos conectados ao KIRE Connect." },
    { property: "og:title", content: "Minhas Conexões · KIRE Connect" }, { property: "og:description", content: "Sistemas ativos, chaves e credenciais." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Connections,
});

function Connections() {
  const { data } = useSuspenseQuery(connectionsQuery);
  const qc = useQueryClient();
  const setStatus = useServerFn(setConnectionStatus);
  const del = useServerFn(deleteConnection);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["connections"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); };
  const toggle = useMutation({ mutationFn: (v: { id: string; status: "active" | "paused" }) => setStatus({ data: v }), onSuccess: refresh });
  const remove = useMutation({ mutationFn: (id: string) => del({ data: { id } }), onSuccess: refresh });
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Minhas Conexões" subtitle="Sistemas ativos ligados ao barramento" actions={<Button asChild><Link to="/catalogo">Nova conexão</Link></Button>} />
      <div className="grid gap-3">
        {data.map((c) => (
          <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`size-2 shrink-0 rounded-full ${c.status === "active" ? "bg-primary" : "bg-warning"}`} />
                <h3 className="truncate font-semibold">{c.name}</h3>
                <EnvBadge env={c.environment} />
              </div>
              <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{appLabel(c.connector)} · {c.endpoint ?? "sem endpoint de entrega"}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-muted-foreground sm:inline">{c.status === "active" ? "Ativa" : "Pausada"}</span>
              <Switch checked={c.status === "active"} aria-label="Ativar conexão" onCheckedChange={(v) => toggle.mutate({ id: c.id, status: v ? "active" : "paused" })} />
              <Button variant="ghost" size="icon" aria-label="Remover conexão" onClick={() => remove.mutate(c.id)}><Trash2 className="size-4" /></Button>
            </div>
          </div>
        ))}
        {data.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma conexão ainda.</p>}
      </div>
    </div>
  );
}
