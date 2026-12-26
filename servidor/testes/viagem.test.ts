import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { entrar, erro, estado, gasto, limpar, pedir, TURMA } from "./ajuda";

beforeEach(limpar);
const id = () => crypto.randomUUID();
const lancar = async (cookie: string, g = gasto("caio", 50000), i = id()) => {
  expect((await pedir("PUT", `/gastos/${i}`, g, cookie)).status).toBe(204);
  return i;
};

describe("gastos", () => {
  it("aparece para os outros e repetir o envio não duplica", async () => {
    const caio = await entrar("caio");
    const ana = await entrar("ana");
    const i = await lancar(caio);
    await lancar(caio, gasto("caio", 60000), i);
    const e = await estado(ana);
    expect(e.expenses).toHaveLength(1);
    expect(e.expenses[0]).toMatchObject({ created_by: "caio", can_edit: false, items: [{ amount_cents: 60000 }] });
    expect((await pedir("GET", `/estado?version=${e.version}`, undefined, ana)).status).toBe(204);
  });

  it("gasto pessoal só chega para o dono, nem o administrador vê", async () => {
    const [caio, ana] = [await entrar("caio"), await entrar("ana")];
    const so = { name: "Boné", amount_cents: 4500, personal: true, people: ["ana"] };
    await lancar(ana, gasto("ana", 1, TURMA, { description: "Boné", items: [so] }));
    const misto = await lancar(ana, gasto("ana", 1, TURMA, { items: [so, { name: "Carne", amount_cents: 9000, personal: false, people: TURMA }] }));
    expect((await estado(ana)).expenses).toHaveLength(2);
    const visto = await estado(caio);
    expect(JSON.stringify(visto)).not.toContain("Boné");
    expect(visto.expenses).toMatchObject([{ id: misto, can_edit: false, items: [{ name: "Carne" }] }]);
    expect(await erro(await pedir("PUT", `/gastos/${misto}`, gasto("ana", 1), caio))).toEqual([403, "nao_permitido"]);
    expect((await pedir("DELETE", `/gastos/${misto}`, undefined, caio)).status).toBe(403);
  });

  it("só quem lançou edita ou apaga, e o administrador também", async () => {
    const [caio, ana, bia] = [await entrar("caio"), await entrar("ana"), await entrar("bia")];
    const i = await lancar(ana, gasto("bia", 1000));
    expect((await pedir("PUT", `/gastos/${i}`, gasto("ana", 1), bia)).status).toBe(403);
    expect((await pedir("DELETE", `/gastos/${i}`, undefined, bia)).status).toBe(403);
    await lancar(caio, gasto("bia", 2000), i);
    expect((await estado(ana)).expenses[0]).toMatchObject({ created_by: "ana", can_edit: true });
    expect((await pedir("DELETE", `/gastos/${i}`, undefined, ana)).status).toBe(204);
    expect((await estado(caio)).expenses).toHaveLength(0);
    await lancar(ana, gasto("bia", 2000), i);
    expect((await estado(caio)).expenses).toHaveLength(1);
  });

  it("recusa valor, pessoa e dia errados", async () => {
    const caio = await entrar("caio");
    const status = async (g: unknown) => (await pedir("PUT", `/gastos/${id()}`, g, caio)).status;
    expect(await status(gasto("caio", 0))).toBe(400);
    expect(await status(gasto("caio", 10.5))).toBe(400);
    expect(await status(gasto("caio", 10, []))).toBe(400);
    expect(await status(gasto("caio", 10, ["ana", "ana"]))).toBe(400);
    expect(await status(gasto("caio", 10, ["zeca"]))).toBe(400);
    expect(await status(gasto("caio", 10, TURMA, { day: "2027-02-31" }))).toBe(400);
  });

  it("cinco pessoas lançando ao mesmo tempo não perdem nada", async () => {
    const todos = await Promise.all(TURMA.map((p) => entrar(p)));
    await Promise.all(todos.flatMap((c, k) => [1, 2, 3].map(() => lancar(c, gasto(TURMA[k] ?? "", 1000)))));
    expect((await estado(todos[0] ?? "")).expenses).toHaveLength(15);
  });
});

describe("pagamentos", () => {
  const pix = (from_id: string, amount_cents: number, i = id()) => ({ id: i, from_id, to_id: "caio", amount_cents });

  it("marca, desmarca e confere com o acerto", async () => {
    const [caio, ana, bia] = [await entrar("caio"), await entrar("ana"), await entrar("bia")];
    await lancar(caio);
    expect(await erro(await pedir("POST", "/pagamentos", pix("ana", 999), ana))).toEqual([409, "acerto_mudou"]);
    expect((await pedir("POST", "/pagamentos", pix("ana", 10000), bia)).status).toBe(403);
    const p = pix("ana", 10000);
    expect((await pedir("POST", "/pagamentos", p, ana)).status).toBe(204);
    expect((await pedir("POST", "/pagamentos", p, ana)).status).toBe(204);
    expect((await estado(bia)).payments).toHaveLength(1);
    expect((await pedir("DELETE", `/pagamentos/${p.id}`, undefined, bia)).status).toBe(403);
    expect((await pedir("DELETE", `/pagamentos/${p.id}`, undefined, caio)).status).toBe(204);
    expect((await estado(bia)).payments).toHaveLength(0);
  });

  it("casal deve duas partes", async () => {
    await env.DB.prepare("INSERT INTO people (id, name, nickname, character, position, weight) VALUES ('tios', 'Tios', 'Tios', 'faraos', 5, 2)").run();
    const [caio, tios] = [await entrar("caio"), await entrar("tios")];
    await lancar(caio, gasto("caio", 70000, [...TURMA, "tios"]));
    expect((await pedir("POST", "/pagamentos", pix("tios", 10000), tios)).status).toBe(409);
    expect((await pedir("POST", "/pagamentos", pix("tios", 20000), tios)).status).toBe(204);
  });

  it("quem paga e quem recebe marcando juntos conta uma vez só", async () => {
    const [caio, ana] = [await entrar("caio"), await entrar("ana")];
    await lancar(caio);
    const r = await Promise.all([pedir("POST", "/pagamentos", pix("ana", 10000), ana), pedir("POST", "/pagamentos", pix("ana", 10000), caio)]);
    expect(r.map((x) => x.status).sort()).toEqual([204, 409]);
    expect((await estado(ana)).payments).toHaveLength(1);
  });

  it("todos pagando ao mesmo tempo dão certo", async () => {
    const todos = await Promise.all(TURMA.map((p) => entrar(p)));
    await lancar(todos[0] ?? "");
    const r = await Promise.all(TURMA.slice(1).map((p, k) => pedir("POST", "/pagamentos", pix(p, 10000), todos[k + 1])));
    expect(r.map((x) => x.status)).toEqual([204, 204, 204, 204]);
  });
});
