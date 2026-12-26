import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: { bindings: { SEGREDO: "segredo-de-teste", MIGRACOES: await readD1Migrations("migrations") } },
    }),
  ],
  test: { include: ["comum/**/*.test.ts", "servidor/**/*.test.ts"], setupFiles: ["./servidor/testes/setup.ts"] },
});
