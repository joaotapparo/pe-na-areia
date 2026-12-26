import { defineConfig, devices } from "@playwright/test";

const PORTA = 8821;
const banco = "--persist-to .e2e";
const ci = process.env.CI !== undefined;

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  retries: ci ? 1 : 0,
  reporter: "list",
  globalSetup: "./e2e/preparar.ts",
  use: { ...devices["Pixel 7"], baseURL: `http://127.0.0.1:${PORTA}`, locale: "pt-BR", timezoneId: "America/Sao_Paulo", trace: "retain-on-failure", contextOptions: { reducedMotion: "reduce" }, ...(ci ? {} : { channel: "chrome" }) },
  webServer: {
    command: `rm -rf .e2e && pnpm build && pnpm exec wrangler d1 migrations apply pe-na-areia --local ${banco} && pnpm exec wrangler dev --local --port ${PORTA} --inspector-port ${PORTA + 1000} --var SEGREDO:segredo-e2e ${banco}`,
    url: `http://127.0.0.1:${PORTA}/`,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
