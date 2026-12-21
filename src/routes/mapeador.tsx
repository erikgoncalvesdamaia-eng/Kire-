import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { JsonBlock, PageHeader, appLabel } from "@/components/ui-kit";
import { mappingsQuery } from "@/lib/queries";
import { saveMapping } from "@/lib/connect.functions";
import { applyMapping, TRANSFORMS, type MappingRule, type Transform } from "@/lib/mapper";
import { EVENT_TEMPLATES } from "@/lib/envelope";

export const Route = createFileRoute("/mapeador")({
  head: () => ({ meta: [
    { title: "Mapeador de Campos · KIRE Connect" }, { name: "description", content: "Traduza campos de origem para destino." },
    { property: "og:title", content: "Mapeador de Campos · KIRE Connect" }, { property: "og:description", content: "Tradutor visual de dados." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Mapper,
});

function Mapper() {
  const { data } = useSuspenseQuery(mappingsQuery);
  const [event, setEvent] = useState("ticket.purchased");
  const tpl = EVENT_TEMPLATES[event] ?? EVENT_TEMPLATES["ticket.purchased"]!;
  const existing = data.find((m) => m.event === event && m.source === tpl.source && m.destination === tpl.destination);
  return <MapperEditor key={event + (existing?.updated_at ?? "")} event={event} setEvent={setEvent} initial={(existing?.rules ?? []) as MappingRule[]} />;
}

function MapperEditor({ event, setEvent, initial }: { event: string; setEvent: (e: string) => void; initial: MappingRule[] }) {
  const tpl = EVENT_TEMPLATES[event] ?? EVENT_TEMPLATES["ticket.purchased"]!;
  const [rules, setRules] = useState<MappingRule[]>(initial);
  const preview = useMemo(() => applyMapping(tpl.data, rules), [tpl, rules]);
  const qc = useQueryClient();
  const save = useServerFn(saveMapping);
  const m = useMutation({
    mutationFn: () => save({ data: { source: tpl.source, destination: tpl.destination, event, rules: rules.filter((r) => r.from && r.to) } }),
    onSuccess: () => { toast.success("Mapeamento salvo"); qc.invalidateQueries({ queryKey: ["mappings"] }); },
  });
  const update = (i: number, patch: Partial<MappingRule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Mapeador de Campos" subtitle="Traduza a estrutura de dados entre origem e destino"
        actions={<Button onClick={() => m.mutate()} disabled={m.isPending}>Salvar mapeamento</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <Select value={event} onValueChange={setEvent}>
          <SelectTrigger className="w-64 font-mono"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.keys(EVENT_TEMPLATES).map((e) => <SelectItem key={e} value={e} className="font-mono">{e}</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-sm"><span className="text-primary">{appLabel(tpl.source)}</span> <ArrowRight className="inline size-4 text-muted-foreground" /> <span className="text-secondary">{appLabel(tpl.destination)}</span></span>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 grid grid-cols-[1fr_24px_1fr_180px_36px] gap-2 px-1 text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>Origem</span><span /><span>Destino</span><span>Transformação</span><span />
          </div>
          <div className="grid gap-2">
            {rules.map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_24px_1fr_180px_36px] items-center gap-2">
                <Input value={r.from} onChange={(e) => update(i, { from: e.target.value })} className="font-mono text-xs" placeholder="valor_compra" aria-label="Campo de origem" />
                <ArrowRight className="size-4 text-primary" />
                <Input value={r.to} onChange={(e) => update(i, { to: e.target.value })} className="font-mono text-xs" placeholder="amount" aria-label="Campo de destino" />
                <Select value={r.transform} onValueChange={(v) => update(i, { transform: v as Transform })}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{TRANSFORMS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="ghost" size="icon" aria-label="Remover regra" onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
              </div>
            ))}
          </div>
          {rules.length === 0 && <p className="py-4 text-sm text-muted-foreground">Sem regras: o payload é repassado sem alterações.</p>}
          <Button variant="outline" className="mt-3" onClick={() => setRules((rs) => [...rs, { from: "", to: "", transform: "none" }])}><Plus className="size-4" />Adicionar regra</Button>
        </section>
        <section className="grid gap-4">
          <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Exemplo de origem</h3><JsonBlock value={tpl.data} /></div>
          <div><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">Resultado entregue</h3><JsonBlock value={preview} /></div>
        </section>
      </div>
    </div>
  );
}
