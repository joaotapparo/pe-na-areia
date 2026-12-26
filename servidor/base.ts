import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ZodType } from "zod";

export type Ambiente = { Bindings: { DB: D1Database; SEGREDO: string }; Variables: { eu: string; admin: boolean } };
export type Contexto = Context<Ambiente>;

export type CodigoErro =
  | "corpo_invalido"
  | "referencia_invalida"
  | "nao_autorizado"
  | "nao_permitido"
  | "nao_encontrado"
  | "senha_errada"
  | "pin_errado"
  | "limite_excedido"
  | "acerto_mudou"
  | "pessoa_em_uso"
  | "viagem_cheia"
  | "sem_viagem"
  | "erro_interno";

export function falhar(status: 400 | 401 | 403 | 404 | 409 | 429 | 503, erro: CodigoErro): never {
  throw new HTTPException(status, { res: Response.json({ erro }, { status }) });
}

export async function corpo<T>(c: Contexto, esquema: ZodType<T>): Promise<T> {
  const bruto: unknown = await c.req.json().catch(() => undefined);
  const lido = esquema.safeParse(bruto);
  return lido.success ? lido.data : falhar(400, "corpo_invalido");
}

export const agora = (): string => new Date().toISOString();
export const daquiA = (segundos: number): string => new Date(Date.now() + segundos * 1000).toISOString();

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function selar(segredo: string, texto: string): Promise<string> {
  const cod = new TextEncoder();
  const chave = await crypto.subtle.importKey("raw", cod.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", chave, cod.encode(texto)));
}

export const selarSenha = (segredo: string, senha: string) => selar(segredo, `senha:${senha.trim().toLowerCase()}`);
export const selarPin = (segredo: string, pessoa: string, pin: string) => selar(segredo, `pin:${pessoa}:${pin}`);

export const novaVersao = (db: D1Database) => db.prepare("UPDATE trip SET version = version + 1 WHERE id = 1");
