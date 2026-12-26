export class Recusa extends Error {
  constructor(readonly status: number, readonly codigo: string) {
    super(codigo)
  }
}

export class SemSinal extends Error {}

export async function pedir<T = null>(metodo: string, caminho: string, dados?: unknown): Promise<T | null> {
  let r: Response
  try {
    r = await fetch(`/v1${caminho}`, {
      method: metodo,
      signal: AbortSignal.timeout(12_000),
      ...(dados === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(dados) }),
    })
  } catch {
    throw new SemSinal()
  }
  if (r.status >= 500) throw new SemSinal()
  if (r.status === 204) return null
  const lido: unknown = await r.json().catch(() => null)
  if (r.ok) {
    if (lido === null) throw new SemSinal()
    return lido as T
  }
  throw new Recusa(r.status, (lido as { erro?: string } | null)?.erro ?? 'erro_interno')
}
