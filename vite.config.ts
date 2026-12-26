import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  publicDir: "publico",
  build: { outDir: "../dist", emptyOutDir: true },
  server: { proxy: { "/v1": "http://localhost:8787" } },
});
