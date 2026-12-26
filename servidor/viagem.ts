import { Hono } from "hono";
import { z } from "zod";
import { acerto, pesosDe, saldos } from "../comum/conta";
import { esquemaEu, esquemaGasto, esquemaPagamento, esquemaSenha, esquemaZerar } from "../comum/esquemas";
import { autenticar, esquecerTentativas } from "./acesso";
import { agora, corpo, falhar, novaVersao, selarSenha, type Ambiente, type Contexto } from "./base";
import { compras, estadoDe, lerTudo, podeMudar, type LinhaGasto } from "./dados";

const idDaRota = (c: Contexto) => {
  const id = z.uuid().safeParse(c.req.param("id"));
  return id.success ? id.data : falhar(400, "corpo_invalido");
};

async function meuGasto(c: Contexto, id: string): Promise<LinhaGasto | null> {
  const g = await c.env.DB.prepare("SELECT id, day, description, payer_id, items, created_by, created_at FROM expenses WHERE id = ?").bind(id).first<LinhaGasto>();
  if (g && !podeMudar(g, c.get("eu"), c.get("admin"))) falhar(403, "nao_permitido");
  return g;
}

async function conferirPessoas(c: Contexto, ids: string[]) {
  const { results } = await c.env.DB.prepare("SELECT id FROM people").all<{ id: string }>();
  const existe = new Set(results.map((p) => p.id));
  if (!ids.every((i) => existe.has(i))) falhar(400, "referencia_invalida");
}

const soAdmin = (c: Contexto) => {
  if (!c.get("admin")) falhar(403, "nao_permitido");
};

export const viagem = new Hono<Ambiente>()
  .use(autenticar)
  .get("/estado", async (c) => {
    const visto = c.req.query("version");
    if (visto !== undefined) {
      const v = await c.env.DB.prepare("SELECT version FROM trip WHERE id = 1").first<{ version: number }>();
      if (String(v?.version) === visto) return c.body(null, 204);
    }
    return c.json(await estadoDe(c.env.DB, c.get("eu"), c.get("admin")));
  })
  .put("/gastos/:id", async (c) => {
    const id = idDaRota(c);
    const g = await corpo(c, esquemaGasto);
    await conferirPessoas(c, [g.payer_id, ...g.items.flatMap((i) => i.people)]);
    await meuGasto(c, id);
    const t = agora();
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO expenses (id, day, description, payer_id, items, created_by, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)
         ON CONFLICT (id) DO UPDATE SET day = ?2, description = ?3, payer_id = ?4, items = ?5, updated_at = ?7, deleted_at = NULL`,
      ).bind(id, g.day, g.description, g.payer_id, JSON.stringify(g.items), c.get("eu"), t),
      novaVersao(c.env.DB),
    ]);
    return c.body(null, 204);
  })
  .delete("/gastos/:id", async (c) => {
    const id = idDaRota(c);
    if (await meuGasto(c, id)) await c.env.DB.batch([c.env.DB.prepare("UPDATE expenses SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL").bind(agora(), id), novaVersao(c.env.DB)]);
    return c.body(null, 204);
  })
  .post("/pagamentos", async (c) => {
    const p = await corpo(c, esquemaPagamento);
    const eu = c.get("eu");
    if (p.from_id !== eu && p.to_id !== eu) falhar(403, "nao_permitido");
    for (let vez = 0; vez < 5; vez++) {
      const t = await lerTudo(c.env.DB);
      if (t.payments.some((x) => x.id === p.id)) return c.body(null, 204);
      const devido = acerto(saldos(pesosDe(t.people), compras(t.expenses), t.payments));
      if (!devido.some((x) => x.from_id === p.from_id && x.to_id === p.to_id && x.amount_cents === p.amount_cents)) falhar(409, "acerto_mudou");
      const [gravou] = await c.env.DB.batch([
        c.env.DB.prepare(
          `INSERT INTO payments (id, from_id, to_id, amount_cents, created_by, created_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT version FROM trip WHERE id = 1) = ?7 ON CONFLICT (id) DO NOTHING`,
        ).bind(p.id, p.from_id, p.to_id, p.amount_cents, eu, agora(), t.version),
        c.env.DB.prepare("UPDATE trip SET version = version + 1 WHERE version = ? AND EXISTS (SELECT 1 FROM payments WHERE id = ?)").bind(t.version, p.id),
      ]);
      if (gravou?.meta.changes) return c.body(null, 204);
    }
    return falhar(409, "acerto_mudou");
  })
  .delete("/pagamentos/:id", async (c) => {
    const id = idDaRota(c);
    const p = await c.env.DB.prepare("SELECT from_id, to_id FROM payments WHERE id = ? AND deleted_at IS NULL").bind(id).first<{ from_id: string; to_id: string }>();
    if (!p) return c.body(null, 204);
    if (p.from_id !== c.get("eu") && p.to_id !== c.get("eu") && !c.get("admin")) falhar(403, "nao_permitido");
    await c.env.DB.batch([c.env.DB.prepare("UPDATE payments SET deleted_at = ? WHERE id = ?").bind(agora(), id), novaVersao(c.env.DB)]);
    return c.body(null, 204);
  })
  .put("/eu", async (c) => {
    const { pix_key } = await corpo(c, esquemaEu);
    await c.env.DB.batch([c.env.DB.prepare("UPDATE people SET pix_key = ? WHERE id = ?").bind(pix_key, c.get("eu")), novaVersao(c.env.DB)]);
    return c.body(null, 204);
  })
  .put("/senha", async (c) => {
    soAdmin(c);
    const { password } = await corpo(c, esquemaSenha);
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE trip SET password_hash = ? WHERE id = 1").bind(await selarSenha(c.env.SEGREDO, password)),
      c.env.DB.prepare("DELETE FROM sessions WHERE person_id IS NULL"),
    ]);
    return c.body(null, 204);
  })
  .post("/zerar-pin", async (c) => {
    soAdmin(c);
    const { person_id } = await corpo(c, esquemaZerar);
    if (person_id === c.get("eu")) falhar(403, "nao_permitido");
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE people SET pin_hash = NULL WHERE id = ?").bind(person_id),
      c.env.DB.prepare("DELETE FROM sessions WHERE person_id = ?").bind(person_id),
      esquecerTentativas(c.env.DB, `pin:${person_id}`),
      novaVersao(c.env.DB),
    ]);
    return c.body(null, 204);
  });
