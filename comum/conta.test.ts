import { describe, expect, it } from "vitest";
import { acerto, dividir, particular, partes, saldos, type Compra, type Item } from "./conta";

const item = (amount_cents: number, people: string[], personal = false): Item => ({ name: "x", amount_cents, people, personal });
const gente = ["caio", "ana", "bia", "davi", "lia"];
const pesos = { caio: 1, ana: 1, bia: 1, davi: 1, lia: 1 };
const comCasal = { ...pesos, tios: 2 };

describe("conta", () => {
  it("divide sem perder centavo", () => {
    expect(dividir(1000, ["caio", "ana", "bia"], {})).toEqual({ caio: 334, ana: 333, bia: 333 });
  });

  it("casal paga duas partes, sem perder centavo", () => {
    expect(dividir(70000, [...gente, "tios"], comCasal)).toEqual({ caio: 10000, ana: 10000, bia: 10000, davi: 10000, lia: 10000, tios: 20000 });
    expect(dividir(1000, ["tios", "caio"], comCasal)).toEqual({ tios: 667, caio: 333 });
    expect(dividir(500, ["tios"], comCasal)).toEqual({ tios: 500 });
  });

  it("separa por item na mesma compra", () => {
    expect(partes({ payer_id: "caio", items: [item(900, ["caio", "ana", "bia"]), item(500, ["ana"], true)] }, {})).toEqual({ caio: 300, ana: 800, bia: 300 });
  });

  it("gasto pessoal de quem pagou não muda o saldo de ninguém", () => {
    const c: Compra = { payer_id: "caio", items: [item(4500, ["caio"], true)] };
    expect(particular(c)).toBe(true);
    expect(Object.values(saldos(pesos, [c], [])).every((v) => v === 0)).toBe(true);
  });

  it("gasto pessoal pago por outro vira dívida", () => {
    const s = saldos(pesos, [{ payer_id: "caio", items: [item(4500, ["ana"], true)] }], []);
    expect(acerto(s)).toEqual([{ from_id: "ana", to_id: "caio", amount_cents: 4500 }]);
  });

  it("junta dívidas que se anulam no menor número de Pix", () => {
    expect(acerto({ a: 500, b: -500, c: 300, d: -200, e: -100 })).toHaveLength(3);
    expect(acerto({ a: 700, b: 300, c: -300, d: -700 })).toHaveLength(2);
  });

  it("o acerto sempre zera todo mundo", () => {
    let semente = 7;
    const sorteio = (n: number) => (semente = (semente * 48271) % 2147483647) % n;
    for (let vez = 0; vez < 300; vez++) {
      const compras = Array.from({ length: 1 + sorteio(9) }, () => {
        const quem = [...gente, "tios"].filter(() => sorteio(2) === 1);
        return { payer_id: gente[sorteio(5)] ?? "caio", items: [item(1 + sorteio(90000), quem.length ? quem : gente)] };
      });
      const pix = acerto(saldos(comCasal, compras, []));
      expect(pix.length).toBeLessThan(6);
      expect(Object.values(saldos(comCasal, compras, pix)).every((v) => v === 0)).toBe(true);
    }
  });
});
