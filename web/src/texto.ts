export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export const numero = (c: number) => (Math.abs(c) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
export const reais = (c: number) => `R$ ${numero(c)}`
export const lista = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`)
export const centavosDe = (s: string) => Math.min(99_999_999, Number(s.replace(/\D/g, '')))

export const diaDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function nomeDoDia(dia: string, hoje = new Date()): string {
  const [a = 0, m = 1, d = 1] = dia.split('-').map(Number)
  const data = new Date(a, m - 1, d)
  const falta = Math.round((new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime() - data.getTime()) / 86_400_000)
  if (falta === 0) return 'Hoje'
  if (falta === 1) return 'Ontem'
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')
  const nome = semana.charAt(0).toUpperCase() + semana.slice(1)
  return falta > 1 && falta < 7 ? nome : `${nome}, ${d}/${m}`
}
