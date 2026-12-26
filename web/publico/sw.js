const CAIXA = "pna";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function guardar(pedido, resposta) {
  if (resposta.ok) await (await caches.open(CAIXA)).put(pedido, resposta.clone());
  return resposta;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/v1/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => guardar("/", r)).catch(() => caches.match("/")));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request).then((n) => (url.pathname.startsWith("/assets/") ? guardar(e.request, n) : n))));
});
