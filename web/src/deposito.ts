import type { Estado, Gasto } from '../../comum/esquemas'
import { pedir, Recusa, SemSinal } from './api'

type Troca = { chave: string; id: string; gasto: Gasto | null }
type Guardado = { estado: Estado; fila: Troca[] }

const GAVETA = 'pna.viagem'

function ler(): Guardado | null {
  try {
    return JSON.parse(localStorage.getItem(GAVETA) ?? 'null') as Guardado | null
  } catch {
    return null
  }
}

export type Novidade = { estado: Estado; novos: Gasto[] }

export class Deposito {
  private guardado = ler()
  private corrente: Promise<unknown> = Promise.resolve()
  private pedidos = 0
  semSinal = false

  constructor(private avisos: { mudou: (n: Novidade) => void; sinal: () => void; expulso: () => void; recusado: (g: Gasto | null) => void }) {}

  get dentro() {
    return this.guardado !== null
  }

  get esperando() {
    return this.guardado?.fila.length ?? 0
  }

  estaEsperando(id: string) {
    return this.guardado?.fila.some((t) => t.id === id) ?? false
  }

  get estado(): Estado {
    if (!this.guardado) throw new Error('sem viagem')
    const { estado, fila } = this.guardado
    const mudados = new Map(fila.map((t) => [t.id, t.gasto]))
    const base = estado.expenses.filter((g) => !mudados.has(g.id) || mudados.get(g.id)).map((g) => mudados.get(g.id) ?? g)
    const tem = new Set(estado.expenses.map((g) => g.id))
    return { ...estado, expenses: [...base, ...[...mudados.values()].filter((g): g is Gasto => g !== null && !tem.has(g.id))] }
  }

  private gravar(g: Guardado | null) {
    this.guardado = g
    try {
      if (g) localStorage.setItem(GAVETA, JSON.stringify(g))
      else localStorage.removeItem(GAVETA)
    } catch {
      this.semSinal = true
    }
  }

  trocar(id: string, gasto: Gasto | null) {
    if (!this.guardado) return
    this.gravar({ ...this.guardado, fila: [...this.guardado.fila.filter((t) => t.id !== id), { chave: crypto.randomUUID(), id, gasto }] })
    void this.sincronizar()
  }

  emOrdem<T>(fazer: () => Promise<T>): Promise<T> {
    const vez = this.corrente.then(fazer)
    this.corrente = vez.catch(() => null)
    return vez
  }

  sincronizar(): Promise<void> {
    if (this.pedidos > 1) return this.corrente.then(() => undefined)
    this.pedidos++
    return this.emOrdem(() => this.rodada()).finally(() => this.pedidos--)
  }

  private async rodada() {
    const antes = this.semSinal
    try {
      const enviados = await this.enviar()
      const novo = await pedir<Estado>('GET', `/estado${this.guardado ? `?version=${this.guardado.estado.version}` : ''}`)
      this.semSinal = false
      const antigo = this.guardado
      if (novo) {
        const conhecidos = new Set(antigo?.estado.expenses.map((g) => g.id))
        this.gravar({ estado: novo, fila: (antigo?.fila ?? []).filter((t) => !enviados.has(t.chave)) })
        this.avisos.mudou({ estado: novo, novos: antigo ? novo.expenses.filter((g) => !conhecidos.has(g.id) && g.created_by !== novo.me) : [] })
      } else if (antigo && enviados.size) this.gravar({ ...antigo, fila: antigo.fila.filter((t) => !enviados.has(t.chave)) })
    } catch (e) {
      if (e instanceof SemSinal) this.semSinal = true
      else if (e instanceof Recusa && e.status === 401) this.avisos.expulso()
      else throw e
    }
    if (antes !== this.semSinal) this.avisos.sinal()
  }

  private async enviar() {
    const enviados = new Set<string>()
    for (const t of this.guardado?.fila ?? []) {
      try {
        if (t.gasto) {
          const { day, description, payer_id, items } = t.gasto
          await pedir('PUT', `/gastos/${t.id}`, { day, description, payer_id, items })
        } else await pedir('DELETE', `/gastos/${t.id}`)
        enviados.add(t.chave)
      } catch (e) {
        if (!(e instanceof Recusa) || e.status === 401 || e.status === 429) throw e
        const g = this.guardado
        if (g) this.gravar({ ...g, fila: g.fila.filter((x) => x.chave !== t.chave) })
        this.avisos.recusado(t.gasto)
      }
    }
    return enviados
  }

  esvaziar() {
    this.gravar(null)
  }
}
