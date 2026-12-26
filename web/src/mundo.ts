import { pesosDe, saldos, type Item } from '../../comum/conta'
import type { Estado, Gasto, Pessoa, Sessao } from '../../comum/esquemas'
import { Arte } from './arte'

export type Tela = 'entrar' | 'nome' | 'pin' | 'gastos' | 'lancar' | 'acerto'
export type Ficha = { id: string | null; original: Gasto | null; day: string; description: string; payer_id: string; items: Item[]; varios: boolean }

export const mundo = {
  tela: 'entrar' as Tela,
  sessao: null as Sessao | null,
  escolhido: '',
  estado: null as Estado | null,
  ficha: null as Ficha | null,
  novos: new Set<string>(),
  semSinal: false,
  esperando: (() => false) as (id: string) => boolean,
}

export const largo = matchMedia('(min-width: 900px)')

export function estado(): Estado {
  if (!mundo.estado) throw new Error('sem viagem')
  return mundo.estado
}

export function ficha(): Ficha {
  if (!mundo.ficha) throw new Error('sem ficha')
  return mundo.ficha
}

export const eu = () => estado().me
export const todos = () => estado().people.map((p) => p.id)
export function pessoa(id: string): Pessoa {
  const p = estado().people.find((x) => x.id === id)
  if (!p) throw new Error(`pessoa ${id}`)
  return p
}
export const souAdmin = () => pessoa(eu()).is_admin
export const voce = (id: string, maiuscula = false) => (id === eu() ? (maiuscula ? 'Você' : 'você') : pessoa(id).nickname)
export const pesos = () => pesosDe(estado().people)
export const verbo = (id: string, um: string, varios: string) => (id !== eu() && (pesos()[id] ?? 1) > 1 ? varios : um)
export const saldoDeTodos = () => saldos(pesos(), estado().expenses, estado().payments)
export const cara = (id: string, vivo = false) => Arte.svg(pessoa(id).character, undefined, vivo)
export const fundo = (id: string) => `background:${Arte.fundo(pessoa(id).character)}`
export const novoItem = (name = '', amount_cents = 0): Item => ({ name, amount_cents, personal: false, people: todos() })
