import { z } from "zod";

export const APPS = ["kirevent", "kire_business", "kire_id", "webhook", "ai", "sheets"] as const;
export const APP_LABELS: Record<string, string> = {
  kirevent: "KIREVENT", kire_business: "KIRE Business", kire_id: "KIRE ID",
  webhook: "Webhook", ai: "IA (ChatGPT/Gemini)", sheets: "Google Sheets",
};

export const envelopeSchema = z.object({
  event_id: z.string().min(4).max(120),
  event: z.string().regex(/^[a-z_]+\.[a-z_]+$/, "Formato esperado: dominio.acao").max(80),
  timestamp: z.string().datetime(),
  source: z.enum(APPS),
  destination: z.enum(APPS),
  environment: z.enum(["sandbox", "live"]),
  data: z.record(z.string(), z.unknown()),
});
export type Envelope = z.infer<typeof envelopeSchema>;

export const EVENT_TEMPLATES: Record<string, { source: string; destination: string; data: Record<string, unknown> }> = {
  "ticket.purchased": { source: "kirevent", destination: "kire_business", data: {
    pedido_id: "PED-10871", valor_compra: 12990, lote: "2º lote",
    comprador: { nome: "Mariana Alves", email: "Mariana.Alves@Email.com" }, codigo_promotor: "prm_104", produtor_email: "erikgoncalvesdamaia@gmail.com" } },
  "ticket.checked_in": { source: "kirevent", destination: "kire_business", data: {
    ingresso_id: "TKT-55102", portao: "Portão B", horario: "2026-12-07T22:14:00Z", comprador: { nome: "Mariana Alves" } } },
  "menu.order_paid": { source: "kirevent", destination: "kire_business", data: {
    comanda_id: "CMD-3381", valor_compra: 4600, itens: [{ nome: "Gin tônica", qtd: 2 }], bar: "Bar Central", produtor_email: "erikgoncalvesdamaia@gmail.com" } },
  "promoter.commission_earned": { source: "kire_business", destination: "webhook", data: {
    promotor_id: "prm_104", comissao: 1299, referencia: "PED-10871" } },
  "user.created": { source: "kire_id", destination: "kirevent", data: {
    kire_id: "kid_8f21", nome: "Mariana Alves", email: "mariana.alves@email.com" } },
};

export function buildEnvelope(event: string): Envelope {
  const t = EVENT_TEMPLATES[event] ?? EVENT_TEMPLATES["ticket.purchased"]!;
  return {
    event_id: `evt_${crypto.randomUUID().replace(/-/g, "")}`,
    event, timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    source: t.source as Envelope["source"], destination: t.destination as Envelope["destination"],
    environment: "sandbox", data: t.data,
  };
}
