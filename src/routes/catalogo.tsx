import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, Building2, Fingerprint, Sheet, Ticket, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui-kit";
import { addConnection } from "@/lib/connect.functions";

export const Route = createFileRoute("/catalogo")({
  head: () => ({ meta: [
    { title: "Catálogo de Conectores · KIRE Connect" }, { name: "description", content: "Conectores oficiais KIRE, IA, pagamentos e ferramentas." },
    { property: "og:title", content: "Catálogo de Conectores · KIRE Connect" }, { property: "og:description", content: "Bolsa de aplicativos disponíveis para integração." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Catalog,
});

const CONNECTORS = [
  { key: "kirevent", name: "KIREVENT", cat: "Oficiais KIRE", icon: Ticket, version: "v2.4.0", desc: "Ingressos, check-in e comanda de bar.", events: ["ticket.purchased", "ticket.checked_in", "menu.order_paid"] },
  { key: "kire_business", name: "KIRE Business", cat: "Oficiais KIRE", icon: Building2, version: "v1.9.2", desc: "CRM, vendas de promotores e comissões.", events: ["promoter.commission_earned", "lead.created"] },
  { key: "kire_id", name: "KIRE ID", cat: "Oficiais KIRE", icon: Fingerprint, version: "v1.2.0", desc: "Autenticação e perfil único.", events: ["user.created", "user.updated"] },
  { key: "ai", name: "ChatGPT / Gemini", cat: "IA", icon: Bot, version: "v0.8.0 beta", desc: "Processa e enriquece eventos com IA.", events: ["ai.classified", "ai.summary_ready"] },
  { key: "webhook", name: "Webhook Personalizado", cat: "Ferramentas", icon: Webhook, version: "v1.0.0", desc: "Genérico para qualquer sistema externo via HTTP.", events: ["*"] },
  { key: "sheets", name: "Planilhas / Google Sheets", cat: "Ferramentas", icon: Sheet, version: "v1.1.0", desc: "Exportação automática de eventos em linhas.", events: ["sheet.row_appended"] },
];
const CATS = ["Oficiais KIRE", "Pagamentos", "IA", "Ferramentas"];

function Catalog() {
  const qc = useQueryClient();
  const add = useServerFn(addConnection);
  const m = useMutation({
    mutationFn: (c: (typeof CONNECTORS)[number]) => add({ data: { connector: c.key, name: `${c.name} · Nova conexão` } }),
    onSuccess: () => { toast.success("Conexão criada em Sandbox"); qc.invalidateQueries({ queryKey: ["connections"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Catálogo de Conectores" subtitle="Escolha um aplicativo para conectar ao barramento" />
      {CATS.map((cat) => {
        const list = CONNECTORS.filter((c) => c.cat === cat);
        return (
          <section key={cat} className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{cat}</h2>
            {list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">Conectores de pagamento chegam em breve.</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.map((c) => (
                  <article key={c.key} className="flex flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><c.icon className="size-5" /></div>
                      <span className="font-mono text-[11px] text-muted-foreground">{c.version}</span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold">{c.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {c.events.map((e) => <span key={e} className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-secondary">{e}</span>)}
                    </div>
                    <Button className="mt-5" onClick={() => m.mutate(c)} disabled={m.isPending}>Conectar</Button>
                  </article>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
