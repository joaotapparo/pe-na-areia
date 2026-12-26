import { beforeEach, describe, expect, it } from "vitest";
import { entrar, erro, estado, gasto, limpar, pedir, TURMA } from "./ajuda";

beforeEach(limpar);
const nova = (mais = {}) => ({ name: "Zeca", nickname: "Zecão", character: "milho", weight: 1, ...mais });

describe("admin", () => {
  it("ninguém além do administrador mexe na turma", async () => {
    const ana = await entrar("ana");
    for (const [m, u, d] of [["PUT", "/pessoas/zeca", nova()], ["DELETE", "/pessoas/bia", undefined], ["PUT", "/viagem", { name: "x" }]] as const) expect((await pedir(m, u, d, ana)).status).toBe(403);
    expect((await pedir("PUT", "/pessoas/zeca", nova())).status).toBe(401);
  });

  it("cria, edita sem apagar PIN nem Pix, e tira", async () => {
    const caio = await entrar("caio");
    expect((await pedir("PUT", "/pessoas/zeca", nova(), caio)).status).toBe(204);
    const zeca = await entrar("zeca");
    await pedir("PUT", "/eu", { pix_key: "zeca@teste" }, zeca);
    expect((await pedir("PUT", "/pessoas/zeca", nova({ nickname: "Zé", weight: 2 }), caio)).status).toBe(204);
    expect((await estado(caio)).people.at(-1)).toMatchObject({ id: "zeca", nickname: "Zé", weight: 2, has_pin: true, pix_key: "zeca@teste", is_admin: false });
    expect((await pedir("DELETE", "/pessoas/zeca", undefined, caio)).status).toBe(204);
    expect((await pedir("GET", "/estado", undefined, zeca)).status).toBe(401);
    expect((await estado(caio)).people).toHaveLength(5);
  });

  it("editar a si mesmo não tira o administrador, e ele não se apaga", async () => {
    const caio = await entrar("caio");
    await pedir("PUT", "/pessoas/caio", nova({ nickname: "Caião" }), caio);
    expect((await estado(caio)).people[0]).toMatchObject({ nickname: "Caião", is_admin: true });
    expect((await pedir("DELETE", "/pessoas/caio", undefined, caio)).status).toBe(403);
  });

  it("não tira quem está em gasto, mas tira depois que o gasto some", async () => {
    const [caio, ana] = [await entrar("caio"), await entrar("ana")];
    const naDivisao = crypto.randomUUID();
    const pagou = crypto.randomUUID();
    await pedir("PUT", `/gastos/${naDivisao}`, gasto("caio", 1000, ["caio", "ana"]), caio);
    await pedir("PUT", `/gastos/${pagou}`, gasto("ana", 1000, ["caio"]), ana);
    expect(await erro(await pedir("DELETE", "/pessoas/ana", undefined, caio))).toEqual([409, "pessoa_em_uso"]);
    expect((await pedir("GET", "/estado", undefined, ana)).status).toBe(200);
    await pedir("DELETE", `/gastos/${naDivisao}`, undefined, caio);
    expect((await pedir("DELETE", "/pessoas/ana", undefined, caio)).status).toBe(409);
    await pedir("DELETE", `/gastos/${pagou}`, undefined, ana);
    expect((await pedir("DELETE", "/pessoas/ana", undefined, caio)).status).toBe(204);
    expect((await pedir("PUT", `/gastos/${naDivisao}`, gasto("caio", 1000, TURMA), caio)).status).toBe(400);
  });

  it("para em 12 pessoas e recusa dados errados", async () => {
    const caio = await entrar("caio");
    for (let i = 0; i < 7; i++) expect((await pedir("PUT", `/pessoas/extra-${i}`, nova(), caio)).status).toBe(204);
    expect(await erro(await pedir("PUT", "/pessoas/sobra", nova(), caio))).toEqual([409, "viagem_cheia"]);
    expect((await pedir("PUT", "/pessoas/extra-1", nova({ weight: 3 }), caio)).status).toBe(204);
    for (const d of [nova({ weight: 0 }), nova({ character: "kombi" }), nova({ nickname: " " }), { ...nova(), is_admin: true }]) expect((await pedir("PUT", "/pessoas/extra-1", d, caio)).status).toBe(400);
  });

  it("muda o nome da viagem", async () => {
    const caio = await entrar("caio");
    await pedir("PUT", "/viagem", { name: "Carnaval" }, caio);
    expect((await estado(caio)).trip).toBe("Carnaval");
  });
});
