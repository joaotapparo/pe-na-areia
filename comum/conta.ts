export type Item = { name: string; amount_cents: number; personal: boolean; people: string[] };
export type Compra = { payer_id: string; items: Item[] };
export type Pix = { from_id: string; to_id: string; amount_cents: number };
export type Saldos = Record<string, number>;

export type Pesos = Record<string, number>;

export const pesosDe = (pessoas: { id: string; weight?: number }[]): Pesos => Object.fromEntries(pessoas.map((p) => [p.id, p.weight ?? 1]));

export const cabecas = (pessoas: string[], pesos: Pesos): number => pessoas.reduce((s, p) => s + (pesos[p] ?? 1), 0);

export function dividir(centavos: number, pessoas: string[], pesos: Pesos): Saldos {
  const n = cabecas(pessoas, pesos);
  const base = Math.floor(centavos / n);
  let sobra = centavos - base * n;
  return Object.fromEntries(
    pessoas.map((p) => {
      const peso = pesos[p] ?? 1;
      const extra = Math.min(peso, sobra);
      sobra -= extra;
      return [p, base * peso + extra];
    }),
  );
}

export const total = (compra: Compra): number => compra.items.reduce((s, i) => s + i.amount_cents, 0);

export function partes(compra: Compra, pesos: Pesos): Saldos {
  const r: Saldos = {};
  for (const i of compra.items) for (const [p, v] of Object.entries(dividir(i.amount_cents, i.people, pesos))) r[p] = (r[p] ?? 0) + v;
  return r;
}

export const soDeQuemPagou = (item: Item, pagou: string): boolean => item.people.length === 1 && item.people[0] === pagou;

export const particular = (compra: Compra): boolean => compra.items.every((i) => soDeQuemPagou(i, compra.payer_id));

export function saldos(pesos: Pesos, compras: Compra[], pagamentos: Pix[]): Saldos {
  const s: Saldos = Object.fromEntries(Object.keys(pesos).map((p) => [p, 0]));
  const somar = (p: string, v: number) => {
    s[p] = (s[p] ?? 0) + v;
  };
  for (const c of compras) {
    somar(c.payer_id, total(c));
    for (const [p, v] of Object.entries(partes(c, pesos))) somar(p, -v);
  }
  for (const p of pagamentos) {
    somar(p.from_id, p.amount_cents);
    somar(p.to_id, -p.amount_cents);
  }
  return s;
}

type Conta = { pessoa: string; valor: number };

function quitar(grupo: Conta[]): Pix[] {
  const r: Pix[] = [];
  for (;;) {
    grupo.sort((a, b) => a.valor - b.valor);
    const deve = grupo[0];
    const recebe = grupo.at(-1);
    if (!deve || !recebe) return r;
    const valor = Math.min(-deve.valor, recebe.valor);
    if (valor <= 0) return r;
    r.push({ from_id: deve.pessoa, to_id: recebe.pessoa, amount_cents: valor });
    deve.valor += valor;
    recebe.valor -= valor;
  }
}

export function acerto(saldo: Saldos): Pix[] {
  const gente = Object.entries(saldo).filter(([, v]) => v !== 0).map(([pessoa, valor]) => ({ pessoa, valor }));
  const n = gente.length;
  const soma = new Array<number>(1 << n).fill(0);
  const grupos = new Array<number>(1 << n).fill(0);
  const tirar = new Array<number>(1 << n).fill(0);
  for (let m = 1; m < 1 << n; m++) {
    let melhor = -1;
    gente.forEach((g, i) => {
      if (!(m & (1 << i))) return;
      const resto = m ^ (1 << i);
      soma[m] = (soma[resto] ?? 0) + g.valor;
      if ((grupos[resto] ?? 0) > melhor) {
        melhor = grupos[resto] ?? 0;
        tirar[m] = i;
      }
    });
    grupos[m] = melhor + (soma[m] === 0 ? 1 : 0);
  }
  const pix: Pix[] = [];
  let grupo: Conta[] = [];
  for (let m = (1 << n) - 1; m > 0; ) {
    const i = tirar[m] ?? 0;
    const g = gente[i];
    if (g) grupo.push({ ...g });
    m ^= 1 << i;
    if (soma[m] === 0) {
      pix.push(...quitar(grupo));
      grupo = [];
    }
  }
  return pix.sort((a, b) => b.amount_cents - a.amount_cents);
}
