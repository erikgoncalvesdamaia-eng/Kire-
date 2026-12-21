import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, Gauge, Plug } from "lucide-react";
import { dashboardQuery } from "@/lib/queries";
import { PageHeader, StatusBadge, appLabel, timeAgo } from "@/components/ui-kit";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Visão Geral · KIRE Connect" }, { name: "description", content: "Métricas de tráfego e mapa de conexões do KIRE Connect." },
    { property: "og:title", content: "Visão Geral · KIRE Connect" }, { property: "og:description", content: "Métricas de tráfego e mapa de conexões." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Dashboard,
});

const NODES = [
  { key: "kirevent", x: 90, y: 70 }, { key: "kire_business", x: 510, y: 70 },
  { key: "kire_id", x: 90, y: 290 }, { key: "webhook", x: 510, y: 290 },
  { key: "ai", x: 300, y: 30 }, { key: "sheets", x: 300, y: 330 },
];

function Dashboard() {
  const { data } = useSuspenseQuery(dashboardQuery);
  const metrics = [
    { label: "Conexões Ativas", value: data.active, icon: Plug, tone: "text-primary" },
    { label: "Eventos Processados (24h)", value: data.processed.toLocaleString("pt-BR"), icon: Activity, tone: "text-secondary" },
    { label: "Taxa de Sucesso", value: `${data.successRate}%`, icon: CheckCircle2, tone: data.successRate > 90 ? "text-primary" : "text-warning" },
    { label: "Latência Média", value: `${data.avgLatency} ms`, icon: Gauge, tone: "text-secondary" },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Visão Geral" subtitle="Tráfego do barramento de eventos em tempo real" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">{m.label}<m.icon className={`size-4 ${m.tone}`} /></div>
            <div className="mt-3 font-display text-3xl font-bold">{m.value}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display font-semibold">Mapa de Conexões</h2>
          <p className="text-xs text-muted-foreground">Eventos nas últimas 24h por sistema</p>
          <div className="grid-bg mt-4 overflow-hidden rounded-lg border border-border bg-background/60">
            <svg viewBox="0 0 600 360" className="w-full">
              {NODES.map((n) => {
                const n24 = data.flows[n.key] ?? 0;
                return <line key={n.key} x1={300} y1={180} x2={n.x} y2={n.y} className={n24 ? "flow-line" : ""} stroke={n24 ? "var(--primary)" : "var(--border)"} strokeWidth={n24 ? 2 : 1} strokeOpacity={n24 ? 0.8 : 1} />;
              })}
              {NODES.map((n) => {
                const n24 = data.flows[n.key] ?? 0;
                return (
                  <g key={n.key}>
                    <rect x={n.x - 62} y={n.y - 20} width={124} height={40} rx={10} fill="var(--card)" stroke={n24 ? "var(--secondary)" : "var(--border)"} />
                    <text x={n.x} y={n.y - 2} textAnchor="middle" fill="var(--foreground)" fontSize="11" fontWeight="600">{appLabel(n.key).replace(" (ChatGPT/Gemini)", "")}</text>
                    <text x={n.x} y={n.y + 12} textAnchor="middle" fill="var(--muted-foreground)" fontSize="9" fontFamily="var(--font-mono)">{n24} eventos</text>
                  </g>
                );
              })}
              <circle cx={300} cy={180} r={52} fill="var(--primary)" fillOpacity={0.08} />
              <circle cx={300} cy={180} r={38} fill="var(--card)" stroke="var(--primary)" strokeWidth={2} />
              <text x={300} y={177} textAnchor="middle" fill="var(--primary)" fontSize="12" fontWeight="700">KIRE</text>
              <text x={300} y={192} textAnchor="middle" fill="var(--foreground)" fontSize="10">Connect</text>
            </svg>
          </div>
        </section>
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold">Atividade Recente</h2>
            <Link to="/logs" className="text-xs text-secondary hover:underline">Ver logs</Link>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {data.recent.map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs text-foreground">{e.event}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{appLabel(e.source)} → {appLabel(e.destination)} · {timeAgo(e.created_at)}</div>
                </div>
                <StatusBadge code={e.status_code} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
