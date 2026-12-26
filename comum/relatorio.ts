import { acerto, dividir, pesosDe, saldos, soDeQuemPagou, type Pesos } from "./conta";
import type { Estado } from "./esquemas";
import type { Aba, Celula } from "./planilha";

export type Resumo = { id: string; pagou: number; gastou: number; saldo: number };

export const itensComuns = (e: Estado) =>
  [...e.expenses]
    .sort((a, b) => a.day.localeCompare(b.day) || a.created_at.localeCompare(b.created_at))
    .flatMap((gasto) => gasto.items.filter((i) => !soDeQuemPagou(i, gasto.payer_id)).map((item) => ({ gasto, item })));

export function resumo(e: Estado): Resumo[] {
  const pesos: Pesos = pesosDe(e.people);
  const saldo = saldos(pesos, e.expenses, e.payments);
  const itens = itensComuns(e);
  return e.people.map(({ id }) => ({
    id,
    pagou: itens.filter((x) => x.gasto.payer_id === id).reduce((s, x) => s + x.item.amount_cents, 0),
    gastou: itens.reduce((s, x) => s + (dividir(x.item.amount_cents, x.item.people, pesos)[id] ?? 0), 0),
    saldo: saldo[id] ?? 0,
  }));
}

export function abasDaViagem(e: Estado): Aba[] {
  const pesos = pesosDe(e.people);
  const nome = (id: string) => e.people.find((p) => p.id === id)?.nickname ?? "Quem saiu";
  const r = (reais: number): Celula => ({ reais });
  return [
    {
      nome: "Gastos",
      larguras: [12, 28, 28, 14, 20, 20, ...e.people.map(() => 16)],
      linhas: [
        ["Dia", "Gasto", "Item", "Valor", "Quem pagou", "Quem lançou", ...e.people.map((p) => p.nickname)],
        ...itensComuns(e).map(({ gasto, item }): Celula[] => {
          const partes = dividir(item.amount_cents, item.people, pesos);
          return [{ dia: gasto.day }, gasto.description, item.name, r(item.amount_cents), nome(gasto.payer_id), nome(gasto.created_by), ...e.people.map((p) => r(partes[p.id] ?? 0))];
        }),
      ],
    },
    {
      nome: "Resumo",
      larguras: [24, 16, 16, 16, 16],
      linhas: [["Quem", "Pagou", "Gastou", "Saldo", "Situação"], ...resumo(e).map((x): Celula[] => [nome(x.id), r(x.pagou), r(x.gastou), r(x.saldo), x.saldo > 0 ? "Recebe" : x.saldo < 0 ? "Deve" : "Quite"])],
    },
    {
      nome: "Pix",
      larguras: [24, 24, 16, 14],
      linhas: [
        ["Quem paga", "Quem recebe", "Valor", "Situação"],
        ...acerto(saldos(pesos, e.expenses, e.payments)).map((p): Celula[] => [nome(p.from_id), nome(p.to_id), r(p.amount_cents), "Falta pagar"]),
        ...e.payments.map((p): Celula[] => [nome(p.from_id), nome(p.to_id), r(p.amount_cents), "Pago"]),
      ],
    },
  ];
}
