import { Hono } from "hono";
import { esquemaViagem } from "../comum/esquemas";
import { corpo, falhar, selar, selarSenha, type Ambiente } from "./base";

export const preparar = new Hono<Ambiente>().post("/preparar", async (c) => {
  const s = c.env.SEGREDO;
  if (!s || (await selar(s, c.req.header("authorization") ?? "")) !== (await selar(s, `Bearer ${s}`))) falhar(401, "nao_autorizado");
  const v = await corpo(c, esquemaViagem);
  const nome = c.env.DB.prepare("UPDATE trip SET name = ?, version = version + 1 WHERE id = 1").bind(v.name);
  if (v.password === undefined && !(await c.env.DB.prepare("SELECT id FROM trip WHERE id = 1").first())) falhar(400, "corpo_invalido");
  await c.env.DB.batch([
    ...(v.password === undefined
      ? []
      : [c.env.DB.prepare("INSERT INTO trip (id, name, password_hash) VALUES (1, ?1, ?2) ON CONFLICT (id) DO UPDATE SET password_hash = ?2").bind(v.name, await selarSenha(s, v.password))]),
    nome,
    ...v.people.map((p, i) =>
      c.env.DB.prepare(
        `INSERT INTO people (id, name, nickname, character, position, is_admin, weight) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT (id) DO UPDATE SET name = ?2, nickname = ?3, character = ?4, position = ?5, is_admin = ?6, weight = ?7`,
      ).bind(p.id, p.name, p.nickname, p.character, i, p.admin ? 1 : 0, p.weight),
    ),
  ]);
  return c.body(null, 204);
});
