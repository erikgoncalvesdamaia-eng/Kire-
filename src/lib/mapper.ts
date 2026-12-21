export type Transform = "none" | "cents_to_reais" | "reais_to_cents" | "uppercase" | "lowercase" | "to_string" | "to_number";
export type MappingRule = { from: string; to: string; transform: Transform };

export const TRANSFORMS: { value: Transform; label: string }[] = [
  { value: "none", label: "Sem transformação" },
  { value: "cents_to_reais", label: "Centavos → Reais" },
  { value: "reais_to_cents", label: "Reais → Centavos" },
  { value: "uppercase", label: "MAIÚSCULAS" },
  { value: "lowercase", label: "minúsculas" },
  { value: "to_string", label: "Para texto" },
  { value: "to_number", label: "Para número" },
];

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, k) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[k];
    return undefined;
  }, obj);
}

function setPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split(".");
  let cur = obj;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      if (!cur[k] || typeof cur[k] !== "object") cur[k] = {};
      cur = cur[k] as Record<string, unknown>;
    }
  });
}

export function applyTransform(v: unknown, t: Transform): unknown {
  switch (t) {
    case "cents_to_reais": return typeof v === "number" ? Math.round(v) / 100 : v;
    case "reais_to_cents": return typeof v === "number" ? Math.round(v * 100) : v;
    case "uppercase": return typeof v === "string" ? v.toUpperCase() : v;
    case "lowercase": return typeof v === "string" ? v.toLowerCase() : v;
    case "to_string": return v == null ? v : String(v);
    case "to_number": return typeof v === "string" && v.trim() !== "" && !isNaN(Number(v)) ? Number(v) : v;
    default: return v;
  }
}

export const PRESERVED_FIELDS = ["produtor_email", "organizer_email", "owner_email"] as const;

export function applyMapping(data: unknown, rules: MappingRule[]): Record<string, unknown> {
  if (rules.length === 0) return (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const r of rules) {
    const v = getPath(data, r.from);
    if (v !== undefined) setPath(out, r.to, applyTransform(v, r.transform));
  }
  // Owner identification fields always reach the destination untouched.
  for (const f of PRESERVED_FIELDS) {
    const v = getPath(data, f);
    if (v !== undefined && out[f] === undefined) out[f] = v;
  }
  return out;
}
