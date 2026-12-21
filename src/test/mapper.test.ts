import { describe, expect, it } from "vitest";
import { applyMapping } from "@/lib/mapper";

describe("Mapeador de campos", () => {
  it("renomeia valor_compra para amount convertendo centavos em reais", () => {
    expect(applyMapping({ valor_compra: 12990 }, [{ from: "valor_compra", to: "amount", transform: "cents_to_reais" }])).toEqual({ amount: 129.9 });
  });
  it("mapeia caminhos aninhados", () => {
    expect(applyMapping({ comprador: { email: "A@B.com" } }, [{ from: "comprador.email", to: "customer.email", transform: "lowercase" }])).toEqual({ customer: { email: "a@b.com" } });
  });
  it("preserva produtor_email, organizer_email e owner_email mesmo sem regra", () => {
    expect(applyMapping({ valor_compra: 100, produtor_email: "p@x.com", organizer_email: "o@x.com", owner_email: "w@x.com" }, [{ from: "valor_compra", to: "amount", transform: "none" }]))
      .toEqual({ amount: 100, produtor_email: "p@x.com", organizer_email: "o@x.com", owner_email: "w@x.com" });
  });
});
