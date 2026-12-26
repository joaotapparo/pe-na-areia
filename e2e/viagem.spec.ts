import { readFileSync } from "node:fs";
import { expect, test, type Browser, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const erros: string[] = [];
const PIN: Record<string, string> = { Caio: "1111", Ana: "2222", Bia: "3333" };
let caio: Page;
let ana: Page;

async function celular(browser: Browser, nome: string, opcoes = {}) {
  const c = await browser.newContext(opcoes);
  const p = await c.newPage();
  p.on("pageerror", (e) => erros.push(`${nome}: ${e.message}`));
  await p.goto("/");
  await p.getByLabel("Senha da viagem").fill("maresia");
  await p.getByRole("button", { name: "Entrar" }).click();
  await p.getByRole("button", { name: nome }).click();
  await p.locator("#pin").fill(PIN[nome] ?? "0000");
  await expect(p.locator("[data-saldo]")).toBeVisible();
  return p;
}

async function lancar(p: Page, valor: string, nome: string, antes = async () => {}) {
  await p.locator("[data-novo]").click();
  await p.locator("#valor").pressSequentially(valor);
  await p.getByLabel("O que foi?").fill(nome);
  await antes();
  await p.locator("[data-salvar]").click();
  await expect(p.locator(".gastos").getByText(nome, { exact: true })).toBeVisible();
}

const conferir = (p: Page) => p.evaluate(() => dispatchEvent(new Event("online")));
const saldo = (p: Page) => p.locator("[data-saldo]");

test.afterAll(() => expect(erros).toEqual([]));

test("senha errada não entra", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Senha da viagem").fill("errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert")).toHaveText("Senha errada. Confira a mensagem no grupo.");
});

test("gasto de um aparece no celular do outro sem recarregar", async ({ browser }) => {
  caio = await celular(browser, "Caio");
  ana = await celular(browser, "Ana");
  await lancar(caio, "70000", "Mercado", async () => expect(caio.locator("#cada")).toContainText("R$ 100,00 para cada um dos 7"));
  await expect(saldo(caio)).toHaveText("R$ 600,00");
  await expect(ana.locator(".gastos").getByText("Mercado")).toBeVisible({ timeout: 12_000 });
  await expect(saldo(ana)).toHaveText("R$ 100,00");
  await expect(ana.getByText("Você deve")).toBeVisible();
  await ana.locator("[data-ver]").click();
  await expect(ana.getByText("Só Caio pode editar este gasto.")).toBeVisible();
  await ana.getByRole("button", { name: "Fechar" }).click();
});

test("gasto pessoal não aparece para os outros", async () => {
  await lancar(ana, "4500", "Boné", async () => ana.getByRole("button", { name: "Pessoal" }).click());
  await expect(ana.getByText("Só você vê")).toBeVisible();
  await expect(saldo(ana)).toHaveText("R$ 100,00");
  await caio.reload();
  await expect(caio.locator(".gastos").getByText("Mercado")).toBeVisible();
  await caio.waitForTimeout(500);
  await expect(caio.getByText("Boné")).toHaveCount(0);
});

test("compra com itens divididos de jeitos diferentes", async () => {
  await caio.locator("[data-novo]").click();
  await caio.getByLabel("O que foi?").fill("Feira");
  await caio.locator("[data-separar]").click();
  for (const [n, v] of [["Carne", "14000"], ["Protetor", "3000"]] as const) {
    await caio.getByLabel("Nome do item").fill(n);
    await caio.getByLabel("Valor do item").pressSequentially(v);
    await caio.getByRole("button", { name: "Adicionar item" }).click();
  }
  await caio.getByRole("button", { name: /Protetor/ }).click();
  await caio.locator("#folha").getByRole("button", { name: "Pessoal" }).click();
  await caio.locator('#folha [data-dono="ana"]').click();
  await caio.getByRole("button", { name: "Pronto" }).click();
  await caio.locator("[data-salvar]").click();
  await expect(saldo(caio)).toHaveText("R$ 750,00");
  await conferir(ana);
  await expect(saldo(ana)).toHaveText("R$ 150,00");
});

test("sem sinal o gasto espera, sobrevive a recarregar e sobe depois", async () => {
  await ana.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await ana.context().setOffline(true);
  await lancar(ana, "2500", "Milho");
  await expect(ana.getByText("Esperando sinal")).toBeVisible();
  await ana.reload();
  await expect(ana.getByText("Esperando sinal")).toBeVisible();
  await ana.context().setOffline(false);
  await expect(ana.getByText("Esperando sinal")).toHaveCount(0, { timeout: 12_000 });
  await conferir(caio);
  await expect(caio.locator(".gastos").getByText("Milho")).toBeVisible();
  await expect(ana.locator(".gastos").getByText("Milho")).toHaveCount(1);
});

test("editar, apagar e desfazer", async () => {
  await ana.getByRole("button", { name: /Milho/ }).click();
  await ana.getByRole("button", { name: "Editar" }).click();
  await ana.locator("#valor").focus();
  await ana.waitForTimeout(150);
  await expect(ana.locator("#valor")).toBeFocused();
  await ana.locator("#valor").press("Backspace");
  await expect(ana.locator("#valor")).toHaveValue("R$ 2,50");
  await ana.locator("[data-salvar]").click();
  await expect(ana.getByRole("button", { name: /Milho.*2,50/ })).toBeVisible();
  await ana.getByRole("button", { name: /Milho/ }).click();
  await ana.getByRole("button", { name: "Apagar" }).click();
  await expect(ana.locator(".gastos").getByText("Milho")).toHaveCount(0);
  await ana.getByRole("button", { name: "Desfazer" }).click();
  await expect(ana.locator(".gastos").getByText("Milho")).toHaveCount(1);
});

test("chave Pix, pagar, festa e desfazer", async () => {
  await caio.locator("[data-conta-minha]").first().click();
  await caio.getByLabel("Sua chave Pix").fill("caio@exemplo.com");
  await caio.getByRole("button", { name: "Salvar chave" }).click();
  await expect(caio.locator("#folha")).toBeHidden();
  await ana.locator('[data-ir="acerto"]').click();
  await conferir(ana);
  await expect(ana.getByRole("button", { name: "Copiar Pix" })).toBeVisible();
  await ana.getByRole("button", { name: "Já paguei" }).click();
  await expect(ana.locator("#missao")).toContainText("cumprida");
  await ana.locator("#missao").click();
  await expect(ana.locator(".foi")).toHaveCount(1);
  await caio.locator('[data-ir="acerto"]').click();
  await conferir(caio);
  await expect(caio.locator(".foi")).toHaveCount(1);
  await ana.locator("[data-despagar]").click();
  await expect(ana.locator(".foi")).toHaveCount(0);
});

test("o botão voltar do celular volta para os gastos", async () => {
  await ana.goBack();
  await expect(saldo(ana)).toBeVisible();
  await ana.locator("[data-novo]").click();
  await ana.goBack();
  await expect(saldo(ana)).toBeVisible();
});

test("administrador zera o PIN e a pessoa cria outro", async () => {
  await caio.goBack();
  await caio.getByRole("button", { name: "Admin" }).click();
  await expect(caio.locator(".manchete.adm")).toContainText("2 de 6");
  await caio.locator('[data-pessoa="ana"]').click();
  await caio.locator('[data-zerar="ana"]').click();
  await expect(caio.locator("#folha")).toBeHidden();
  await conferir(ana);
  await expect(ana.getByLabel("Senha da viagem")).toBeVisible();
  await ana.getByLabel("Senha da viagem").fill("maresia");
  await ana.getByRole("button", { name: "Entrar" }).click();
  await ana.getByRole("button", { name: "Ana" }).click();
  await expect(ana.getByText("Crie um PIN de 4 números")).toBeVisible();
  await ana.locator("#pin").fill("4444");
  await expect(saldo(ana)).toBeVisible();
});

test("administrador cria, muda e tira pessoa", async () => {
  await caio.getByRole("button", { name: "Adicionar pessoa" }).click();
  await caio.getByLabel("Apelido").fill("Zecão");
  await caio.locator('[data-peso="2"]').click();
  await caio.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(caio.getByRole("button", { name: /Zecão.*Vale por 2/ })).toBeVisible();
  await caio.getByRole("button", { name: /Zecão/ }).click();
  await caio.getByLabel("Apelido").fill("Zé");
  await caio.locator('[data-personagem="drinque"]').click();
  await caio.getByRole("button", { name: "Salvar" }).click();
  await caio.getByRole("button", { name: /^Zé/ }).click();
  await caio.getByRole("button", { name: "Tirar" }).click();
  await caio.getByRole("button", { name: "Tirar mesmo?" }).click();
  await expect(caio.getByRole("button", { name: /^Zé/ })).toHaveCount(0);
  await caio.locator('[data-pessoa="ana"]').click();
  await caio.getByRole("button", { name: "Tirar" }).click();
  await caio.getByRole("button", { name: "Tirar mesmo?" }).click();
  await expect(caio.getByRole("alert")).toContainText("está em algum gasto");
  await caio.locator("#folha [data-fechar]").click();
});

test("exporta a planilha sem o gasto pessoal, e só o administrador vê a tela", async () => {
  await caio.evaluate(() => Object.defineProperty(navigator, "canShare", { value: () => false }));
  const baixando = caio.waitForEvent("download");
  await caio.getByRole("button", { name: "Exportar para o Excel" }).click();
  const d = await baixando;
  expect(d.suggestedFilename()).toMatch(/^Praia de janeiro \d{4}-\d\d-\d\d\.xlsx$/);
  await d.saveAs("test-results/planilha.xlsx");
  const texto = readFileSync("test-results/planilha.xlsx", "utf8");
  expect(texto).toContain("Mercado");
  expect(texto).not.toContain("Boné");
  await expect(ana.getByRole("button", { name: "Admin" })).toHaveCount(0);
});

test("PIN errado avisa e outra pessoa não vê o que era pessoal", async ({ browser }) => {
  await ana.locator("[data-conta-minha]").first().click();
  await ana.locator("[data-sair]").click();
  await ana.getByLabel("Senha da viagem").fill("maresia");
  await ana.getByRole("button", { name: "Entrar" }).click();
  await ana.getByRole("button", { name: "Caio" }).click();
  await ana.locator("#pin").fill("0000");
  await expect(ana.getByRole("alert")).toHaveText("PIN errado.");
  const bia = await celular(browser, "Bia", { viewport: { width: 1280, height: 800 }, isMobile: false });
  await expect(bia.locator(".manchete")).toBeVisible();
  await expect(bia.getByText("Boné")).toHaveCount(0);
  await expect(bia.locator(".gastos").getByText("Mercado")).toBeVisible();
});
