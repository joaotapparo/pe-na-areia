import { pesosDe, saldos, type Item } from '../../comum/conta'
import type { Estado, Gasto, Personagem, Pessoa, Sessao } from '../../comum/esquemas'
import { Arte } from './arte'

export type Tela = 'entrar' | 'nome' | 'pin' | 'gastos' | 'lancar' | 'acerto' | 'admin'
export type FichaPessoa = { id: string; nova: boolean; name: string; nickname: string; character: Personagem; weight: number }
export type Ficha = { id: string | null; original: Gasto | null; day: string; description: string; payer_id: string; items: Item[]; varios: boolean }

export const mundo = {
  tela: 'entrar' as Tela,
  sessao: null as Sessao | null,
  escolhido: '',
  estado: null as Estado | null,
  ficha: null as Ficha | null,
  fichaPessoa: null as FichaPessoa | null,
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
const quemSaiu = (id: string): Pessoa => ({ id, name: 'Quem saiu', nickname: 'Quem saiu', character: 'drinque', weight: 1, has_pin: false, pix_key: null, is_admin: false })
export const pessoa = (id: string): Pessoa => estado().people.find((x) => x.id === id) ?? quemSaiu(id)
export const souAdmin = () => pessoa(eu()).is_admin
export const voce = (id: string, maiuscula = false) => (id === eu() ? (maiuscula ? 'Você' : 'você') : pessoa(id).nickname)
export const pesos = () => pesosDe(estado().people)
export const verbo = (id: string, um: string, varios: string) => (id !== eu() && (pesos()[id] ?? 1) > 1 ? varios : um)
export const saldoDeTodos = () => saldos(pesos(), estado().expenses, estado().payments)
export const cara = (id: string, vivo = false) => Arte.svg(pessoa(id).character, undefined, vivo)
export const fundo = (id: string) => `background:${Arte.fundo(pessoa(id).character)}`
export const novoItem = (name = '', amount_cents = 0): Item => ({ name, amount_cents, personal: false, people: todos() })
