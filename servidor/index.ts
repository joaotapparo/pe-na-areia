import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { acesso } from "./acesso";
import { admin } from "./admin";
import { falhar, type Ambiente } from "./base";
import { preparar } from "./preparar";
import { viagem } from "./viagem";

const app = new Hono<Ambiente>().basePath("/v1");

app.use(async (c, next) => {
  const origem = c.req.header("origin");
  if (c.req.method !== "GET" && origem && new URL(origem).host !== new URL(c.req.url).host) falhar(403, "nao_permitido");
  await next();
  c.header("Cache-Control", "no-store");
});
app.route("/", preparar);
app.route("/", acesso);
app.route("/", viagem);
app.route("/", admin);
app.notFound((c) => c.json({ erro: "nao_encontrado" }, 404));
app.onError((e, c) => {
  if (e instanceof HTTPException) return e.getResponse();
  console.error(e);
  return c.json({ erro: "erro_interno" }, 500);
});

export default app;
