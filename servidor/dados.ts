import { soDeQuemPagou, type Item } from "../comum/conta";
import type { Estado, Gasto, Pagamento, Personagem, Pessoa } from "../comum/esquemas";

export type LinhaGasto = { id: string; day: string; description: string; payer_id: string; items: string; created_by: string; created_at: string };
type LinhaPessoa = { id: string; name: string; nickname: string; character: Personagem; weight: number; pix_key: string | null; is_admin: number; has_pin: number };

const itens = (l: LinhaGasto) => JSON.parse(l.items) as Item[];

export const podeVer = (item: Item, gasto: LinhaGasto, eu: string) => !soDeQuemPagou(item, gasto.payer_id) || eu === gasto.payer_id || eu === gasto.created_by;

export const podeMudar = (gasto: LinhaGasto, eu: string, admin: boolean) => gasto.created_by === eu || (admin && itens(gasto).every((i) => podeVer(i, gasto, eu)));

function mostrarPara(gasto: LinhaGasto, eu: string, admin: boolean): Gasto[] {
  const items = itens(gasto).filter((i) => podeVer(i, gasto, eu));
  return items.length === 0 ? [] : [{ ...gasto, items, can_edit: podeMudar(gasto, eu, admin) }];
}

export async function lerTudo(db: D1Database) {
  const [viagem, pessoas, gastos, pagamentos] = await db.batch([
    db.prepare("SELECT name, version FROM trip WHERE id = 1"),
    db.prepare("SELECT id, name, nickname, character, weight, pix_key, is_admin, pin_hash IS NOT NULL AS has_pin FROM people ORDER BY position"),
    db.prepare("SELECT id, day, description, payer_id, items, created_by, created_at FROM expenses WHERE deleted_at IS NULL ORDER BY created_at, id"),
    db.prepare("SELECT id, from_id, to_id, amount_cents, created_at FROM payments WHERE deleted_at IS NULL ORDER BY created_at, id"),
  ]);
  const v = viagem?.results[0] as { name: string; version: number };
  return {
    version: v.version,
    trip: v.name,
    people: ((pessoas?.results ?? []) as LinhaPessoa[]).map((p): Pessoa => ({ ...p, is_admin: p.is_admin === 1, has_pin: p.has_pin === 1 })),
    expenses: (gastos?.results ?? []) as LinhaGasto[],
    payments: (pagamentos?.results ?? []) as Pagamento[],
  };
}

export const compras = (linhas: LinhaGasto[]) => linhas.map((l) => ({ payer_id: l.payer_id, items: itens(l) }));

export async function estadoDe(db: D1Database, eu: string, admin: boolean): Promise<Estado> {
  const t = await lerTudo(db);
  return { ...t, me: eu, expenses: t.expenses.flatMap((g) => mostrarPara(g, eu, admin)) };
}
