import { readFileSync } from "node:fs";

export default async function preparar() {
  const r = await fetch("http://127.0.0.1:8821/v1/preparar", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer segredo-e2e" },
    body: readFileSync("viagem.exemplo.json", "utf8"),
  });
  if (!r.ok) throw new Error(`preparar: ${r.status}`);
}
