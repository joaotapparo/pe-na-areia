import './estilo.css'
import { acerto, type Item } from '../../comum/conta'
import { planilha } from '../../comum/planilha'
import { abasDaViagem } from '../../comum/relatorio'
import { PERSONAGENS, type Gasto, type Personagem, type Sessao } from '../../comum/esquemas'
import { pedir, Recusa, SemSinal } from './api'
import { Deposito } from './deposito'
import { animar, calmo, confete, contar, cortar, crescerDe, pular, tremer, voarMoedas } from './movimento'
import { cara, estado, eu, ficha, fundo, largo, mundo, novoItem, pessoa, saldoDeTodos, todos, verbo, voce, type FichaPessoa, type Tela } from './mundo'
import { cada, folhaDaConta, folhaDaPessoa, folhaDaViagem, folhaDoGasto, folhaDoItem, telas } from './telas'
import { centavosDe, diaDe, esc, reais } from './texto'

const pegar = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null
const app = pegar<HTMLDivElement>('app') as HTMLDivElement
const aviso = pegar<HTMLDivElement>('aviso') as HTMLDivElement
const folha = pegar<HTMLDialogElement>('folha') as HTMLDialogElement
const missao = pegar<HTMLDialogElement>('missao') as HTMLDialogElement

let relogio = 0
let saldoVisto: number | null = null
let editando: number | null = null
let pendente = false
let ocupado = false

const deposito = new Deposito({
  mudou: ({ novos }) => {
    for (const g of novos) mundo.novos.add(g.id)
    atualizar()
    const [g] = novos
    if (g) avisar(novos.length > 1 ? `${novos.length} gastos novos` : `${pessoa(g.created_by).nickname} ${verbo(g.created_by, 'lançou', 'lançaram')} ${g.description}`)
  },
  sinal: () => atualizar(),
  expulso: () => {
    folha.close()
    missao.close()
    mundo.sessao = null
    mostrar('entrar')
    avisar('Entre de novo com a senha da viagem')
  },
  recusado: (g) => {
    atualizar()
    avisar(g ? `${g.description} não foi aceito. Confira o gasto` : 'Esse gasto só pode ser apagado por quem lançou')
  },
})
mundo.esperando = (id) => mundo.semSinal && deposito.estaEsperando(id)

function avisar(texto: string, desfazer?: () => void) {
  clearTimeout(relogio)
  aviso.innerHTML = `<span>${esc(texto)}</span>${desfazer ? '<button>Desfazer</button>' : ''}`
  const b = aviso.querySelector('button')
  if (b && desfazer)
    b.onclick = () => {
      aviso.innerHTML = ''
      desfazer()
    }
  relogio = window.setTimeout(() => (aviso.innerHTML = ''), 6000)
}

function puxar() {
  if (deposito.dentro) mundo.estado = deposito.estado
  mundo.semSinal = deposito.semSinal
}

function atualizar() {
  puxar()
  if (mundo.tela !== 'gastos' && mundo.tela !== 'acerto' && mundo.tela !== 'admin') return
  if (folha.open || missao.open || ocupado) pendente = true
  else mostrar()
}

function mostrar(nova: Tela = mundo.tela, corte = true) {
  if (nova === 'lancar' && !mundo.ficha) nova = 'gastos'
  const mudou = nova !== mundo.tela || !app.childElementCount
  mundo.tela = nova
  pendente = false
  app.innerHTML = telas[nova]()
  app.classList.toggle('chega', mudou)
  if (mudou) {
    scrollTo(0, 0)
    if (corte) cortar()
  }
  const v = app.querySelector<HTMLElement>('[data-saldo]')
  if (v) {
    const valor = Number(v.dataset.saldo)
    contar(v, saldoVisto ?? 0, valor)
    saldoVisto = valor
    mundo.novos.clear()
  }
}

const alvoDoHistorico = (): Tela => ((history.state as { tela?: Tela } | null)?.tela ?? 'gastos')

function ir(tela: Tela) {
  const antes = alvoDoHistorico()
  mostrar(tela)
  if (tela !== 'gastos') {
    if (antes === 'gastos') history.pushState({ tela }, '')
    else history.replaceState({ tela }, '')
  } else if (antes !== 'gastos') history.back()
}

addEventListener('popstate', () => {
  if (!deposito.dentro || ['entrar', 'nome', 'pin'].includes(mundo.tela)) return
  const alvo = alvoDoHistorico()
  if (alvo !== mundo.tela) mostrar(alvo)
})

function erro(texto: string, campo?: string, onde = 'erro') {
  const e = pegar(onde)
  if (!e) return avisar(texto)
  e.textContent = texto
  e.hidden = false
  const c = campo ? pegar(campo) : null
  c?.focus()
  tremer(c?.closest('.casas') ?? c)
  if (!c) e.scrollIntoView({ block: 'nearest' })
}

function explicar(e: unknown): string {
  if (e instanceof SemSinal) return 'Sem sinal agora. Tente de novo daqui a pouco.'
  if (!(e instanceof Recusa)) throw e
  const frases: Record<string, string> = {
    senha_errada: 'Senha errada. Confira a mensagem no grupo.',
    pin_errado: 'PIN errado.',
    limite_excedido: 'Muitas tentativas. Espere 15 minutos.',
    sem_viagem: 'A viagem ainda não foi criada.',
    acerto_mudou: 'O acerto mudou. Confira o valor novo.',
    pessoa_em_uso: 'Essa pessoa está em algum gasto ou Pix. Tire ela de lá antes.',
    viagem_cheia: 'A viagem já tem 12 pessoas.',
    nao_autorizado: 'Entre de novo com a senha da viagem.',
  }
  return frases[e.codigo] ?? 'Não deu certo. Tente de novo.'
}

async function tentar(fazer: () => Promise<void>, falhou: (texto: string, e: unknown) => void) {
  if (ocupado) return
  ocupado = true
  try {
    await fazer()
  } catch (e) {
    falhou(explicar(e), e)
  } finally {
    ocupado = false
    if (pendente && !folha.open && !missao.open) mostrar()
  }
}

const itemAtual = (): Item => {
  const i = ficha().items[editando ?? 0]
  if (!i) throw new Error('sem item')
  return i
}

function abrirItem(k: number) {
  editando = k
  folha.innerHTML = folhaDoItem(k)
  if (!folha.open) folha.showModal()
}

function redesenhar() {
  if (editando === null) mostrar()
  else abrirItem(editando)
}

const marcado = (acao: string, v: string) => pular(document.querySelector(`[data-${acao}="${v}"] .arte`))

function alternar(p: string, el: HTMLElement) {
  const i = itemAtual()
  if (i.people.includes(p)) {
    if (i.people.length === 1) {
      tremer(el)
      return avisar('Alguém precisa ficar na divisão')
    }
    i.people = i.people.filter((x) => x !== p)
  } else i.people = todos().filter((x) => x === p || i.people.includes(x))
  el.setAttribute('aria-checked', String(i.people.includes(p)))
  const c = el.closest('.bloco')?.querySelector('.cada')
  if (c) {
    c.innerHTML = cada(i)
    animar(c.firstElementChild, [{ transform: 'scale(1.35) rotate(-3deg)' }, { transform: 'none' }], 320)
  }
  if (i.people.includes(p)) pular(el.querySelector('.arte'))
}

function trocarGasto(id: string, g: Gasto | null) {
  deposito.trocar(id, g)
  if (g) mundo.novos.add(id)
  atualizar()
}

function salvar() {
  const f = ficha()
  const soma = f.items.reduce((s, i) => s + i.amount_cents, 0)
  const descricao = f.description.trim()
  if (pegar<HTMLInputElement>('inome')?.value.trim()) return erro('Falta adicionar o último item.', 'inome')
  if (!soma) return erro('Falta o valor.', f.varios ? 'inome' : 'valor')
  if (!descricao) return erro('Escreva o que foi.', 'oque')
  if (!f.day) return erro('Falta o dia.', 'dia')
  const id = f.id ?? crypto.randomUUID()
  const antes = f.original
  const g: Gasto = {
    id,
    day: f.day,
    description: descricao,
    payer_id: f.payer_id,
    items: f.items.map((i) => ({ ...i, name: f.varios ? i.name : descricao })),
    created_by: antes?.created_by ?? eu(),
    created_at: antes?.created_at ?? new Date().toISOString(),
    can_edit: true,
  }
  mundo.ficha = null
  deposito.trocar(id, g)
  mundo.novos.add(id)
  puxar()
  ir('gastos')
  avisar(antes ? 'Gasto salvo' : 'Gasto lançado', () => trocarGasto(id, antes))
}

async function copiar(p: string) {
  const { pix_key, nickname } = pessoa(p)
  try {
    await navigator.clipboard.writeText(pix_key ?? '')
    avisar(`Chave Pix de ${nickname} copiada`)
  } catch {
    avisar(`Chave de ${nickname}: ${pix_key ?? ''}`)
  }
}

function festejar(de: string, para: string, valor: number, id: string) {
  const fim = !acerto(saldoDeTodos()).length
  const elenco = fim ? todos() : [de, para]
  missao.innerHTML = `<div class="faixa"><p class="letreiro">${fim ? 'Todo<br>mundo quite' : 'Missão<br>cumprida'}</p></div><p class="pincel">${fim ? 'Bora pra praia' : 'Respeito +'}</p><div class="festa">${elenco.map((q, i) => `<span class="quadro" style="--i:${i};${fundo(q)}">${cara(q, true)}</span>`).join('')}</div><p>${reais(valor)} de ${esc(voce(de))} para ${esc(voce(para))}</p><span class="explode"></span>`
  missao.showModal()
  confete(missao.querySelector('.explode'))
  const fecha = setTimeout(() => missao.close(), fim ? 4200 : 2600)
  missao.addEventListener(
    'close',
    () => {
      clearTimeout(fecha)
      avisar('Pix marcado como pago', () => despagar(id))
    },
    { once: true },
  )
}

const pagar = (el: HTMLElement) =>
  tentar(
    async () => {
      const { de = '', para = '', valor = '0' } = el.dataset
      const id = crypto.randomUUID()
      const li = el.closest('li')
      await deposito.emOrdem(() => pedir('POST', '/pagamentos', { id, from_id: de, to_id: para, amount_cents: Number(valor) }))
      await Promise.all([li ? voarMoedas(li) : null, deposito.sincronizar()])
      puxar()
      mostrar()
      festejar(de, para, Number(valor), id)
    },
    (texto) => {
      avisar(texto)
      void deposito.sincronizar()
    },
  )

const despagar = (id: string) =>
  tentar(
    async () => {
      await deposito.emOrdem(() => pedir('DELETE', `/pagamentos/${id}`))
      await deposito.sincronizar()
      avisar('Pix desmarcado')
    },
    (texto) => avisar(texto),
  )

const entrarComSenha = () =>
  tentar(
    async () => {
      mundo.sessao = await pedir<Sessao>('POST', '/entrar', { password: pegar<HTMLInputElement>('senha')?.value ?? '' })
      mostrar('nome')
    },
    (texto, e) => erro(e instanceof Recusa && e.codigo === 'corpo_invalido' ? 'Senha errada. Confira a mensagem no grupo.' : texto, 'senha'),
  )

const entrarComPin = (c: HTMLInputElement) =>
  tentar(
    async () => {
      pular(app.querySelector('.oi .arte'))
      await Promise.all([pedir('POST', '/pin', { person_id: mundo.escolhido, pin: c.value }), new Promise((r) => setTimeout(r, calmo.matches ? 0 : 420))])
      if (deposito.dentro && deposito.estado.me !== mundo.escolhido) deposito.esvaziar()
      await deposito.sincronizar()
      if (!deposito.dentro) throw new SemSinal()
      puxar()
      saldoVisto = null
      history.replaceState(null, '')
      mostrar('gastos')
    },
    (texto, e) => {
      c.value = ''
      pintarPin(c)
      if (e instanceof Recusa && e.codigo === 'nao_autorizado') {
        mostrar('entrar')
        avisar(texto)
      } else erro(texto, 'pin')
    },
  )

function pintarPin(c: HTMLInputElement) {
  document.querySelectorAll('.casas i').forEach((e, k) => {
    const cheia = k < c.value.length
    if (cheia && !e.className) animar(e, [{ transform: 'scale(0.4) rotate(20deg)' }, { transform: 'none' }], 300)
    e.className = cheia ? 'cheia' : ''
  })
}

const ajustar = (caminho: string, metodo: string, dados: unknown, pronto: string, invalido = 'Use de 4 a 60 letras ou números.') =>
  tentar(
    async () => {
      await deposito.emOrdem(() => pedir(metodo, caminho, dados))
      await deposito.sincronizar()
      folha.close()
      avisar(pronto)
    },
    (texto, e) => erro(e instanceof Recusa && e.codigo === 'corpo_invalido' ? invalido : texto, undefined, 'erro-conta'),
  )

function abrirPessoa(f: FichaPessoa) {
  mundo.fichaPessoa = f
  folha.innerHTML = folhaDaPessoa(f)
  if (!folha.open) folha.showModal()
}

function escolher(el: HTMLElement) {
  for (const b of el.parentElement?.children ?? []) b.setAttribute('aria-pressed', String(b === el))
  pular(el.querySelector('.arte'))
}

function salvarPessoa() {
  const f = mundo.fichaPessoa
  if (!f) return
  const nickname = pegar<HTMLInputElement>('papelido')?.value.trim() ?? ''
  const name = pegar<HTMLInputElement>('pnome')?.value.trim() || nickname
  if (!nickname) return erro('Falta o apelido.', 'papelido', 'erro-conta')
  void ajustar(`/pessoas/${f.id}`, 'PUT', { name, nickname, character: f.character, weight: f.weight }, f.nova ? `${nickname} entrou na viagem` : 'Pessoa salva', 'Confira os dados.')
}

async function exportar() {
  const nome = `${estado().trip.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'viagem'} ${diaDe(new Date())}.xlsx`
  const arquivo = new File([planilha(abasDaViagem(estado()))], nome, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
    try {
      return await navigator.share({ files: [arquivo] })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(arquivo)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  avisar('Planilha baixada')
}

const acoes: Record<string, (v: string, el: HTMLElement) => void> = {
  ir: (v) => {
    if (v === 'gastos') mundo.ficha = null
    ir(v as Tela)
  },
  sou: (v, el) => {
    const a = el.getBoundingClientRect()
    mundo.escolhido = v
    mostrar('pin', false)
    pegar('pin')?.focus({ preventScroll: true })
    crescerDe(a, app.querySelector('.oi .quadro'))
  },
  contaMinha: () => {
    folha.innerHTML = folhaDaConta()
    folha.showModal()
  },
  novo: () => {
    mundo.ficha = { id: null, original: null, day: diaDe(new Date()), description: '', payer_id: eu(), items: [novoItem()], varios: false }
    ir('lancar')
    pegar('valor')?.focus()
  },
  ver: (v) => {
    const g = estado().expenses.find((x) => x.id === v)
    if (!g) return
    folha.innerHTML = folhaDoGasto(g)
    folha.showModal()
  },
  gomo: alternar,
  tipo: (v) => {
    const i = itemAtual()
    const pessoal = v === 'so'
    if (pessoal === i.personal) return
    i.personal = pessoal
    i.people = pessoal ? [eu()] : todos()
    redesenhar()
    ;(folha.open ? folha : app).querySelectorAll('.escolha + .bloco .turma > *').forEach((e, k) => animar(e, [{ transform: 'scale(0.5) rotate(-8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, { delay: k * 45, fill: 'backwards' }))
  },
  dono: (v) => {
    itemAtual().people = [v]
    redesenhar()
    marcado('dono', v)
  },
  pagou: (v) => {
    ficha().payer_id = v
    mostrar()
    marcado('pagou', v)
  },
  separar: () => {
    const f = ficha()
    const [i] = f.items
    f.varios = true
    if (i?.amount_cents) i.name = f.description.trim() || 'Primeiro item'
    else f.items = []
    mostrar()
    pegar('inome')?.focus()
  },
  item: (v) => abrirItem(Number(v)),
  fechar: () => folha.close(),
  tirar: () => {
    const f = ficha()
    const k = editando ?? 0
    const [i] = f.items.splice(k, 1)
    folha.close()
    if (i)
      avisar(`${i.name} saiu da compra`, () => {
        if (mundo.ficha !== f) return
        f.items.splice(k, 0, i)
        mostrar()
      })
  },
  editar: (v) => {
    const g = estado().expenses.find((x) => x.id === v)
    if (!g) return
    folha.close()
    const { day, description, payer_id, items } = structuredClone(g)
    mundo.ficha = { id: g.id, original: g, day, description, payer_id, items, varios: items.length > 1 || items[0]?.name !== description }
    ir('lancar')
  },
  apagar: (v) => {
    const g = estado().expenses.find((x) => x.id === v)
    folha.close()
    trocarGasto(v, null)
    avisar('Gasto apagado', () => trocarGasto(v, g ?? null))
  },
  salvar,
  copiar: (v) => void copiar(v),
  pago: (_, el) => void pagar(el),
  despagar: (v) => void despagar(v),
  zerar: (v) => void ajustar('/zerar-pin', 'POST', { person_id: v }, `PIN de ${pessoa(v).nickname} zerado`),
  pessoa: (v) => {
    const { id, name, nickname, character, weight } = pessoa(v)
    abrirPessoa({ id, nova: false, name, nickname, character, weight })
  },
  novaPessoa: () => {
    const usados = new Set(estado().people.map((p) => p.character))
    abrirPessoa({ id: `p-${crypto.randomUUID()}`, nova: true, name: '', nickname: '', character: PERSONAGENS.find((k) => !usados.has(k)) ?? 'milho', weight: 1 })
  },
  personagem: (v, el) => {
    if (mundo.fichaPessoa) mundo.fichaPessoa.character = v as Personagem
    escolher(el)
  },
  peso: (v, el) => {
    if (mundo.fichaPessoa) mundo.fichaPessoa.weight = Number(v)
    escolher(el)
  },
  tirarPessoa: (v, el) => {
    if (!el.dataset.certeza) {
      el.dataset.certeza = 'sim'
      el.textContent = 'Tirar mesmo?'
      return tremer(el)
    }
    void ajustar(`/pessoas/${v}`, 'DELETE', undefined, `${pessoa(v).nickname} saiu da viagem`)
  },
  viagem: () => {
    folha.innerHTML = folhaDaViagem()
    folha.showModal()
  },
  exportar: () => void exportar(),
  sair: () => {
    if (deposito.esperando) return erro('Tem gasto esperando sinal. Saia depois que ele subir.', undefined, 'erro-conta')
    void tentar(
      async () => {
        await pedir('POST', '/sair', {})
        deposito.esvaziar()
        mundo.estado = null
        mundo.sessao = null
        pendente = false
        mundo.tela = 'entrar'
        folha.close()
        history.replaceState(null, '')
        app.innerHTML = ''
        mostrar('entrar')
      },
      (texto) => erro(texto, undefined, 'erro-conta'),
    )
  },
}

document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest('button')
  for (const [k, v] of Object.entries(el?.dataset ?? {})) {
    const acao = acoes[k]
    if (acao && el) return acao(v ?? '', el)
  }
})
missao.addEventListener('click', () => missao.close())
for (const d of [folha, missao])
  d.addEventListener('close', () => {
    const mexeuNoItem = editando !== null
    editando = null
    if (mundo.tela === 'lancar' ? mexeuNoItem : pendente && !ocupado) mostrar()
  })
largo.addEventListener('change', () => mostrar())

document.addEventListener('input', (e) => {
  const c = e.target as HTMLInputElement
  if (c.id === 'valor' || c.id === 'ivalor') {
    const v = centavosDe(c.value)
    c.value = reais(v)
    c.setSelectionRange(c.value.length, c.value.length)
    if (c.id === 'valor') {
      c.classList.toggle('longo', v >= 1e6)
      const i = itemAtual()
      i.amount_cents = v
      const s = pegar('cada')
      if (s) s.innerHTML = cada(i)
    }
  }
  if (c.id === 'oque') ficha().description = c.value
  if (c.id === 'dia') ficha().day = c.value
  if (c.id === 'pin') {
    c.value = c.value.replace(/\D/g, '')
    pintarPin(c)
    if (c.value.length === 4) void entrarComPin(c)
  }
})

function cursorNoFim() {
  const c = document.activeElement
  if (c instanceof HTMLInputElement && (c.id === 'valor' || c.id === 'ivalor') && c.selectionStart !== c.value.length) c.setSelectionRange(c.value.length, c.value.length)
}
for (const tipo of ['focusin', 'selectionchange', 'keydown', 'beforeinput']) document.addEventListener(tipo, cursorNoFim)

function adicionarItem() {
  const nome = pegar<HTMLInputElement>('inome')?.value.trim() ?? ''
  const valor = centavosDe(pegar<HTMLInputElement>('ivalor')?.value ?? '')
  if (!nome || !valor) return erro('O item precisa de nome e valor.', nome ? 'ivalor' : 'inome')
  ficha().items.push(novoItem(nome, valor))
  mostrar()
  pegar('inome')?.focus()
}

document.addEventListener('submit', (e) => {
  e.preventDefault()
  const envios: Record<string, () => void> = {
    senha: () => void entrarComSenha(),
    item: adicionarItem,
    pix: () => void ajustar('/eu', 'PUT', { pix_key: pegar<HTMLInputElement>('chave')?.value.trim() || null }, 'Chave Pix salva'),
    pessoa: salvarPessoa,
    nomeviagem: () => void ajustar('/viagem', 'PUT', { name: pegar<HTMLInputElement>('nomeviagem')?.value ?? '' }, 'Nome salvo', 'Escreva o nome da viagem.'),
    novasenha: () => void ajustar('/senha', 'PUT', { password: pegar<HTMLInputElement>('novasenha')?.value ?? '' }, 'Senha trocada. Avise o grupo'),
  }
  envios[(e.target as HTMLFormElement).dataset.form ?? '']?.()
})

app.addEventListener('pointermove', (e) => {
  const q = e.pointerType === 'mouse' ? (e.target as Element).closest<HTMLElement>('.poster, .situacao, .manchete') : null
  if (!q || calmo.matches) return
  const b = q.getBoundingClientRect()
  q.style.setProperty('--mx', ((e.clientX - b.left) / b.width - 0.5).toFixed(3))
  q.style.setProperty('--my', ((e.clientY - b.top) / b.height - 0.5).toFixed(3))
})

const conferir = () => {
  if (deposito.dentro && mundo.estado && !document.hidden && !['entrar', 'nome', 'pin'].includes(mundo.tela)) void deposito.sincronizar()
}
setInterval(conferir, 8000)
addEventListener('online', conferir)
document.addEventListener('visibilitychange', conferir)

async function comecar() {
  history.replaceState(null, '')
  if (deposito.dentro) {
    puxar()
    mostrar('gastos', false)
    return deposito.sincronizar()
  }
  try {
    mundo.sessao = await pedir<Sessao>('GET', '/sessao')
    if (mundo.sessao?.person_id) await deposito.sincronizar()
  } catch (e) {
    if (!(e instanceof Recusa) && !(e instanceof SemSinal)) throw e
  }
  puxar()
  mostrar(deposito.dentro ? 'gastos' : mundo.sessao ? 'nome' : 'entrar', false)
}

void comecar()

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
    const partes = performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/'))
    void caches.open('pna').then((c) => c.addAll(['/', ...new Set(partes.map((u) => u.pathname))])).catch(() => undefined)
  })
