import { describe, expect, it } from "vitest";
import type { Estado, Gasto } from "./esquemas";
import { coluna, planilha } from "./planilha";
import { abasDaViagem, resumo } from "./relatorio";

const pessoa = (id: string, weight = 1) => ({ id, name: id, nickname: id, character: "milho" as const, weight, has_pin: true, pix_key: null, is_admin: false });
const gasto = (id: string, day: string, payer_id: string, items: Gasto["items"]): Gasto => ({ id, day, description: `Gasto ${id}`, payer_id, items, created_by: "caio", created_at: day, can_edit: true });
const e: Estado = {
  version: 1,
  trip: "Praia",
  me: "caio",
  people: [pessoa("caio"), pessoa("ana"), pessoa("tios", 2)],
  expenses: [
    gasto("b", "2027-01-11", "ana", [{ name: "Carne", amount_cents: 8000, personal: false, people: ["caio", "ana", "tios"] }]),
    gasto("a", "2027-01-10", "caio", [
      { name: "Boné secreto", amount_cents: 4500, personal: true, people: ["caio"] },
      { name: "Protetor", amount_cents: 3000, personal: true, people: ["ana"] },
    ]),
  ],
  payments: [{ id: "x", from_id: "tios", to_id: "ana", amount_cents: 1000, created_at: "2027-01-12" }],
};

describe("relatório", () => {
  it("resume o que é compartilhado e bate com o acerto", () => {
    const r = resumo(e);
    expect(r).toEqual([
      { id: "caio", pagou: 3000, gastou: 2000, saldo: 1000 },
      { id: "ana", pagou: 8000, gastou: 5000, saldo: 2000 },
      { id: "tios", pagou: 0, gastou: 4000, saldo: -3000 },
    ]);
    expect(r.reduce((s, x) => s + x.saldo, 0)).toBe(0);
  });

  it("deixa o gasto pessoal fora da planilha e ordena por dia", () => {
    const abas = abasDaViagem(e);
    expect(JSON.stringify(abas)).not.toContain("secreto");
    expect(abas[0]?.linhas.slice(1).map((l) => l[2])).toEqual(["Protetor", "Carne"]);
    expect(abas[2]?.linhas).toHaveLength(4);
  });

  it("gera um arquivo zip e escapa o texto", () => {
    const b = planilha([{ nome: "A & B", larguras: [10], linhas: [["<oi>"], ["=1+1"]] }]);
    const texto = new TextDecoder().decode(b);
    expect([...b.slice(0, 2)]).toEqual([0x50, 0x4b]);
    expect(texto).toContain("&#60;oi&#62;");
    expect(texto).not.toContain("<f>");
    expect([coluna(0), coluna(25), coluna(26), coluna(27)]).toEqual(["A", "Z", "AA", "AB"]);
  });
});
