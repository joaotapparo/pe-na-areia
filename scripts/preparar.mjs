import { readFileSync } from "node:fs";

const [endereco = "http://localhost:8787", arquivo = "viagem.local.json"] = process.argv.slice(2);
const segredo = process.env.SEGREDO;
if (!segredo) {
  console.error("Defina SEGREDO com o mesmo valor do servidor.");
  process.exit(1);
}
const r = await fetch(`${endereco}/v1/preparar`, {
  method: "POST",
  headers: { "content-type": "application/json", authorization: `Bearer ${segredo}` },
  body: readFileSync(arquivo, "utf8"),
});
console.log(r.ok ? `Viagem pronta em ${endereco}` : `Falhou: ${r.status} ${(await r.text()).slice(0, 200)}`);
process.exit(r.ok ? 0 : 1);
