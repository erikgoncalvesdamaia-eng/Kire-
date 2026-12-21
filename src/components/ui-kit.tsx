import type { ReactNode } from "react";
import { APP_LABELS } from "@/lib/envelope";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {actions}
    </div>
  );
}

export function StatusBadge({ code }: { code: number }) {
  const ok = code < 300; const warn = code >= 400 && code < 500;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs",
      ok ? "border-primary/30 bg-primary/10 text-primary" : warn ? "border-warning/30 bg-warning/10 text-warning" : "border-destructive/30 bg-destructive/10 text-destructive")}>
      <span className="size-1.5 rounded-full bg-current" />{code}
    </span>
  );
}

export function EnvBadge({ env }: { env: string }) {
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", env === "live" ? "bg-destructive/15 text-destructive" : "bg-secondary/15 text-secondary")}>{env}</span>;
}

export const appLabel = (k: string) => APP_LABELS[k] ?? k;

export function timeAgo(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s atrás`;
  if (s < 3600) return `${Math.round(s / 60)}min atrás`;
  if (s < 86400) return `${Math.round(s / 3600)}h atrás`;
  return `${Math.round(s / 86400)}d atrás`;
}

export function JsonBlock({ value }: { value: unknown }) {
  return <pre className="max-h-96 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-secondary">{JSON.stringify(value, null, 2)}</pre>;
}
