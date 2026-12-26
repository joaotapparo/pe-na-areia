import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { esquemaPin, esquemaSenha, type PessoaNome, type Sessao } from "../comum/esquemas";
import { agora, corpo, daquiA, falhar, selar, selarPin, selarSenha, type Ambiente, type Contexto } from "./base";

const BISCOITO = "pna";
const VALIDADE = 120 * 24 * 3600;
const ESPERA = 15 * 60;

type LinhaSessao = { token_hash: string; person_id: string | null; is_admin: number | null };

async function sessaoAtual(c: Contexto): Promise<LinhaSessao | null> {
  const token = getCookie(c, BISCOITO);
  if (!token) return null;
  return c.env.DB.prepare("SELECT s.token_hash, s.person_id, p.is_admin FROM sessions s LEFT JOIN people p ON p.id = s.person_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .bind(await selar(c.env.SEGREDO, token), agora())
    .first<LinhaSessao>();
}

async function abrirSessao(c: Contexto, pessoa: string | null, antiga?: string) {
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ? OR expires_at < ?").bind(antiga ?? "", agora()),
    c.env.DB.prepare("INSERT INTO sessions (token_hash, person_id, expires_at) VALUES (?, ?, ?)").bind(await selar(c.env.SEGREDO, token), pessoa, daquiA(VALIDADE)),
  ]);
  setCookie(c, BISCOITO, token, { path: "/", httpOnly: true, sameSite: "Lax", secure: new URL(c.req.url).protocol === "https:", maxAge: VALIDADE });
}

async function contarTentativa(c: Contexto, chave: string, limite: number) {
  const linha = await c.env.DB.prepare(
    `INSERT INTO attempts (key, count, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
     RETURNING count`,
  )
    .bind(chave, daquiA(ESPERA), agora())
    .first<{ count: number }>();
  if ((linha?.count ?? 0) > limite) falhar(429, "limite_excedido");
}

export const esquecerTentativas = (db: D1Database, chave: string) => db.prepare("DELETE FROM attempts WHERE key = ?").bind(chave);

export const autenticar = createMiddleware<Ambiente>(async (c, next) => {
  const s = await sessaoAtual(c);
  if (!s?.person_id) falhar(401, "nao_autorizado");
  c.set("eu", s.person_id);
  c.set("admin", s.is_admin === 1);
  await next();
});

async function verSessao(c: Contexto, pessoa: string | null): Promise<Sessao> {
  const viagem = await c.env.DB.prepare("SELECT name FROM trip WHERE id = 1").first<{ name: string }>();
  const { results } = await c.env.DB.prepare("SELECT id, name, nickname, character, weight, pin_hash IS NOT NULL AS has_pin FROM people ORDER BY position").all<Omit<PessoaNome, "has_pin"> & { has_pin: number }>();
  return { person_id: pessoa, trip: viagem?.name ?? "", people: results.map((p) => ({ ...p, has_pin: p.has_pin === 1 })) };
}

export const acesso = new Hono<Ambiente>()
  .get("/sessao", async (c) => {
    const s = await sessaoAtual(c);
    if (!s) falhar(401, "nao_autorizado");
    return c.json(await verSessao(c, s.person_id));
  })
  .post("/entrar", async (c) => {
    const { password } = await corpo(c, esquemaSenha);
    const chave = await selar(c.env.SEGREDO, `ip:${c.req.header("cf-connecting-ip") ?? "local"}`);
    await contarTentativa(c, chave, 10);
    const viagem = await c.env.DB.prepare("SELECT password_hash FROM trip WHERE id = 1").first<{ password_hash: string }>();
    if (!viagem) falhar(503, "sem_viagem");
    if (viagem.password_hash !== (await selarSenha(c.env.SEGREDO, password))) falhar(401, "senha_errada");
    await esquecerTentativas(c.env.DB, chave).run();
    await abrirSessao(c, null, (await sessaoAtual(c))?.token_hash);
    return c.json(await verSessao(c, null));
  })
  .post("/pin", async (c) => {
    const s = await sessaoAtual(c);
    if (!s) falhar(401, "nao_autorizado");
    const { person_id, pin } = await corpo(c, esquemaPin);
    await contarTentativa(c, `pin:${person_id}`, 5);
    const selo = await selarPin(c.env.SEGREDO, person_id, pin);
    await c.env.DB.prepare("UPDATE people SET pin_hash = ? WHERE id = ? AND pin_hash IS NULL").bind(selo, person_id).run();
    const pessoa = await c.env.DB.prepare("SELECT pin_hash FROM people WHERE id = ?").bind(person_id).first<{ pin_hash: string }>();
    if (!pessoa) falhar(404, "nao_encontrado");
    if (pessoa.pin_hash !== selo) falhar(401, "pin_errado");
    await esquecerTentativas(c.env.DB, `pin:${person_id}`).run();
    await abrirSessao(c, person_id, s.token_hash);
    return c.body(null, 204);
  })
  .post("/sair", async (c) => {
    const s = await sessaoAtual(c);
    if (s) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(s.token_hash).run();
    deleteCookie(c, BISCOITO, { path: "/" });
    return c.body(null, 204);
  });
