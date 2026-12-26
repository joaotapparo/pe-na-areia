import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import type { Sessao } from "../../comum/esquemas";
import { biscoito, entrar, erro, estado, limpar, pedir, prepararViagem } from "./ajuda";

beforeEach(limpar);

describe("acesso", () => {
  it("só abre com a senha da viagem, sem ligar para maiúscula", async () => {
    expect(await erro(await pedir("POST", "/entrar", { password: "errada" }))).toEqual([401, "senha_errada"]);
    const r = await pedir("POST", "/entrar", { password: " Maresia " });
    expect(r.headers.get("set-cookie")).toMatch(/HttpOnly.*Secure.*SameSite=Lax/i);
    expect((await r.json<Sessao>()).people).toHaveLength(5);
  });

  it("a senha sozinha não mostra os gastos", async () => {
    const porta = biscoito(await pedir("POST", "/entrar", { password: "maresia" }));
    expect((await pedir("GET", "/estado", undefined, porta)).status).toBe(401);
    expect((await pedir("GET", "/estado")).status).toBe(401);
    expect((await pedir("POST", "/pin", { person_id: "ana", pin: "1234" })).status).toBe(401);
  });

  it("para depois de 10 senhas erradas e deixa outro endereço entrar", async () => {
    const de = (ip: string, password: string) => pedir("POST", "/entrar", { password }, "", { "cf-connecting-ip": ip });
    for (let i = 0; i < 10; i++) expect((await de("1.1.1.1", "errada")).status).toBe(401);
    expect((await de("1.1.1.1", "maresia")).status).toBe(429);
    expect((await de("2.2.2.2", "maresia")).status).toBe(200);
  });

  it("o primeiro PIN vale e os outros são recusados até travar", async () => {
    await entrar("ana", "1111");
    const porta = biscoito(await pedir("POST", "/entrar", { password: "maresia" }));
    for (let i = 0; i < 5; i++) expect(await erro(await pedir("POST", "/pin", { person_id: "ana", pin: "2222" }, porta))).toEqual([401, "pin_errado"]);
    expect((await pedir("POST", "/pin", { person_id: "ana", pin: "1111" }, porta)).status).toBe(429);
    await env.DB.prepare("UPDATE attempts SET reset_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await pedir("POST", "/pin", { person_id: "ana", pin: "1111" }, porta)).status).toBe(204);
  });

  it("sair encerra a sessão no servidor", async () => {
    const ana = await entrar("ana");
    await pedir("POST", "/sair", {}, ana);
    expect((await pedir("GET", "/estado", undefined, ana)).status).toBe(401);
  });

  it("só o administrador troca a senha e zera PIN", async () => {
    const ana = await entrar("ana");
    const caio = await entrar("caio");
    expect((await pedir("PUT", "/senha", { password: "nova1" }, ana)).status).toBe(403);
    expect((await pedir("POST", "/zerar-pin", { person_id: "bia" }, ana)).status).toBe(403);
    expect((await pedir("POST", "/zerar-pin", { person_id: "ana" }, caio)).status).toBe(204);
    expect((await pedir("GET", "/estado", undefined, ana)).status).toBe(401);
    await entrar("ana", "9999");
    expect((await pedir("PUT", "/senha", { password: "nova1" }, caio)).status).toBe(204);
    expect((await pedir("POST", "/entrar", { password: "maresia" })).status).toBe(401);
    expect((await pedir("POST", "/entrar", { password: "nova1" })).status).toBe(200);
    expect((await estado(caio)).me).toBe("caio");
  });

  it("preparar pede o segredo e mantém PIN de quem já entrou", async () => {
    expect((await prepararViagem("maresia", "chute")).status).toBe(401);
    const ana = await entrar("ana");
    expect((await prepararViagem("outra")).status).toBe(204);
    expect((await estado(ana)).people.find((p) => p.id === "ana")?.has_pin).toBe(true);
  });

  it("preparar sem senha mantém a que vale e acrescenta gente", async () => {
    const pessoas = (await estado(await entrar("caio"))).people.map(({ id, name, nickname, character, is_admin }) => ({ id, name, nickname, character, admin: is_admin }));
    const people = [...pessoas, { id: "tios", name: "Tios", nickname: "Tios", character: "faraos", weight: 2 }];
    expect((await pedir("POST", "/preparar", { name: "Praia", people }, "", { authorization: `Bearer ${env.SEGREDO}` })).status).toBe(204);
    expect((await estado(await entrar("tios"))).people.at(-1)).toMatchObject({ id: "tios", weight: 2, is_admin: false });
    expect((await estado(await entrar("caio"))).people).toHaveLength(6);
  });

  it("recusa mudança vinda de outro site", async () => {
    const ana = await entrar("ana");
    expect((await pedir("PUT", "/eu", { pix_key: "x" }, ana, { origin: "https://outro.site" })).status).toBe(403);
    expect((await pedir("PUT", "/eu", { pix_key: "ana@teste" }, ana, { origin: "https://praia.teste" })).status).toBe(204);
  });
});
