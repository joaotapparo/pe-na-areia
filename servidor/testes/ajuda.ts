import { env, SELF } from "cloudflare:test";
import type { Estado, GastoNovo } from "../../comum/esquemas";

export const TURMA = ["caio", "ana", "bia", "davi", "lia"];
const personagens = ["caramelo", "piramide", "coracao", "gaviao", "onigiri"];

export async function pedir(metodo: string, caminho: string, dados?: unknown, cookie = "", mais: Record<string, string> = {}) {
  return SELF.fetch(`https://praia.teste/v1${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json", cookie, ...mais },
    ...(dados === undefined ? {} : { body: JSON.stringify(dados) }),
  });
}

export const prepararViagem = (senha = "maresia", segredo = env.SEGREDO) =>
  pedir("POST", "/preparar", { name: "Praia", password: senha, people: TURMA.map((id, i) => ({ id, name: id, nickname: id, character: personagens[i], admin: i === 0 })) }, "", { authorization: `Bearer ${segredo}` });

export async function limpar() {
  await env.DB.batch(["sessions", "attempts", "expenses", "payments", "people", "trip"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  await prepararViagem();
}

export const biscoito = (r: Response) => (r.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

export async function entrar(pessoa: string, pin = "1234") {
  const porta = biscoito(await pedir("POST", "/entrar", { password: "maresia" }));
  const r = await pedir("POST", "/pin", { person_id: pessoa, pin }, porta);
  if (r.status !== 204) throw new Error(`${pessoa}: ${r.status}`);
  return biscoito(r);
}

export const gasto = (payer_id: string, amount_cents: number, people = TURMA, mais: Partial<GastoNovo> = {}): GastoNovo => ({
  day: "2027-01-10",
  description: "Mercado",
  payer_id,
  items: [{ name: "Mercado", amount_cents, personal: false, people }],
  ...mais,
});

export const estado = async (cookie: string) => (await pedir("GET", "/estado", undefined, cookie)).json<Estado>();
export const erro = async (r: Response) => [r.status, (await r.json<{ erro: string }>()).erro];
