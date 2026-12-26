import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { esquemaNome, esquemaPessoa, esquemaSenha, esquemaZerar, idPessoa, MAXIMO_DE_PESSOAS } from "../comum/esquemas";
import { autenticar, esquecerTentativas } from "./acesso";
import { corpo, falhar, novaVersao, selarSenha, type Ambiente, type Contexto } from "./base";

const soAdmin = createMiddleware<Ambiente>(async (c, next) => {
  if (!c.get("admin")) falhar(403, "nao_permitido");
  await next();
});

const idDaRota = (c: Contexto) => {
  const id = idPessoa.safeParse(c.req.param("id"));
  return id.success ? id.data : falhar(400, "corpo_invalido");
};

const EM_USO = `EXISTS (SELECT 1 FROM expenses e WHERE e.deleted_at IS NULL AND (e.payer_id = ?1 OR e.created_by = ?1
    OR EXISTS (SELECT 1 FROM json_each(e.items) i, json_each(i.value, '$.people') p WHERE p.value = ?1)))
  OR EXISTS (SELECT 1 FROM payments WHERE deleted_at IS NULL AND (from_id = ?1 OR to_id = ?1 OR created_by = ?1))`;

export const admin = new Hono<Ambiente>()
  .use(autenticar, soAdmin)
  .put("/pessoas/:id", async (c) => {
    const id = idDaRota(c);
    const p = await corpo(c, esquemaPessoa);
    const [gravou] = await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO people (id, name, nickname, character, weight, position)
         SELECT ?1, ?2, ?3, ?4, ?5, (SELECT coalesce(max(position), 0) + 1 FROM people)
         WHERE (SELECT count(*) FROM people WHERE id <> ?1) < ?6
         ON CONFLICT (id) DO UPDATE SET name = ?2, nickname = ?3, character = ?4, weight = ?5`,
      ).bind(id, p.name, p.nickname, p.character, p.weight, MAXIMO_DE_PESSOAS),
      novaVersao(c.env.DB),
    ]);
    if (!gravou?.meta.changes) falhar(409, "viagem_cheia");
    return c.body(null, 204);
  })
  .delete("/pessoas/:id", async (c) => {
    const id = idDaRota(c);
    if (id === c.get("eu")) falhar(403, "nao_permitido");
    const db = c.env.DB;
    const livre = `NOT (${EM_USO})`;
    await db.batch([
      db.prepare(`DELETE FROM sessions WHERE person_id = ?1 AND ${livre}`).bind(id),
      db.prepare(`DELETE FROM expenses WHERE deleted_at IS NOT NULL AND (payer_id = ?1 OR created_by = ?1) AND ${livre}`).bind(id),
      db.prepare(`DELETE FROM payments WHERE deleted_at IS NOT NULL AND (from_id = ?1 OR to_id = ?1 OR created_by = ?1) AND ${livre}`).bind(id),
      db.prepare(`DELETE FROM people WHERE id = ?1 AND ${livre}`).bind(id),
      esquecerTentativas(db, `pin:${id}`),
      novaVersao(db),
    ]);
    if (await db.prepare("SELECT id FROM people WHERE id = ?").bind(id).first()) falhar(409, "pessoa_em_uso");
    return c.body(null, 204);
  })
  .put("/viagem", async (c) => {
    const { name } = await corpo(c, esquemaNome);
    await c.env.DB.prepare("UPDATE trip SET name = ?, version = version + 1 WHERE id = 1").bind(name).run();
    return c.body(null, 204);
  })
  .put("/senha", async (c) => {
    const { password } = await corpo(c, esquemaSenha);
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE trip SET password_hash = ? WHERE id = 1").bind(await selarSenha(c.env.SEGREDO, password)),
      c.env.DB.prepare("DELETE FROM sessions WHERE person_id IS NULL"),
    ]);
    return c.body(null, 204);
  })
  .post("/zerar-pin", async (c) => {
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
