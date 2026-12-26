declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    SEGREDO: string;
    MIGRACOES: import("cloudflare:test").D1Migration[];
  }
}
