import { Hono } from "hono";
import { esquemaViagem } from "../comum/esquemas";
import { corpo, falhar, selar, selarSenha, type Ambiente } from "./base";

export const preparar = new Hono<Ambiente>().post("/preparar", async (c) => {
  const s = c.env.SEGREDO;
  if (!s || (await selar(s, c.req.header("authorization") ?? "")) !== (await selar(s, `Bearer ${s}`))) falhar(401, "nao_autorizado");
  const v = await corpo(c, esquemaViagem);
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO trip (id, name, password_hash) VALUES (1, ?1, ?2) ON CONFLICT (id) DO UPDATE SET name = ?1, password_hash = ?2, version = version + 1").bind(v.name, await selarSenha(s, v.password)),
    ...v.people.map((p, i) =>
      c.env.DB.prepare(
        `INSERT INTO people (id, name, nickname, character, position, is_admin) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT (id) DO UPDATE SET name = ?2, nickname = ?3, character = ?4, position = ?5, is_admin = ?6`,
      ).bind(p.id, p.name, p.nickname, p.character, i, p.admin ? 1 : 0),
    ),
  ]);
  return c.body(null, 204);
});
