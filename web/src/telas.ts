import { acerto, cabecas, particular, partes, total, type Item, type Pix } from '../../comum/conta'
import type { Gasto, Pagamento, PessoaNome } from '../../comum/esquemas'
import { Arte } from './arte'
import { cara, estado, eu, ficha, fundo, largo, mundo, pessoa, pesos, saldoDeTodos, souAdmin, todos, verbo, voce, type Tela } from './mundo'
import { esc, lista, nomeDoDia, numero, reais } from './texto'

const tamanho = (p: string) => (p.length > 10 ? 'g3' : p.length > 6 ? 'g2' : 'g1')
const grande = (v: number) => (Math.abs(v) >= 1e6 ? 'longo' : '')

export function dizQuem(i: Item) {
  const [so] = i.people
  if (i.people.length === 1 && so) return so === eu() ? 'Só seu' : `Só de ${pessoa(so).nickname}`
  if (i.people.length === todos().length) return 'Todos'
  return i.people.length > 3 ? `${cabecas(i.people, pesos())} pessoas` : lista(i.people.map((p) => voce(p)))
}

export function cada(i: Item) {
  const [so] = i.people
  if (i.people.length === 1 && so) return `<strong class="num">${reais(i.amount_cents)}</strong> tudo para ${esc(voce(so))}`
  const n = cabecas(i.people, pesos())
  const casais = i.people.filter((p) => (pesos()[p] ?? 1) > 1).map((p) => `<br><small>${esc(voce(p, true))} ${verbo(p, 'paga', 'pagam')} ${pesos()[p]} partes</small>`)
  return `<strong class="num">${reais(Math.ceil(i.amount_cents / n))}</strong> para cada um dos ${n}${casais.join('')}`
}

const turma = (acao: string, marcado: (p: string) => boolean, varios = false, menor = false) =>
  `<div class="turma ${menor ? 'menor' : ''} n${todos().length}" role="group">${todos()
    .map((p) => `<button data-${acao}="${p}" ${varios ? `role="checkbox" aria-checked="${marcado(p)}"` : `aria-pressed="${marcado(p)}"`} style="${fundo(p)}">${cara(p)}<span class="nome">${esc(voce(p, true))}</span></button>`)
    .join('')}</div>`

export function divisao(i: Item) {
  const dono = i.people[0] ?? ''
  const pagou = ficha().payer_id
  const nota = dono === pagou ? (dono === eu() ? 'Só você vê. Não entra no acerto.' : `Fica só para ${voce(dono)}. Não entra no acerto.`) : `${voce(dono, true)} ${verbo(dono, 'fica', 'ficam')} devendo para ${voce(pagou)}.`
  return `<div class="escolha" role="group" aria-label="De quem é o gasto"><button data-tipo="junto" aria-pressed="${!i.personal}">Compartilhado</button><button data-tipo="so" aria-pressed="${i.personal}">Pessoal</button></div>
    ${
      i.personal
        ? `<div class="bloco"><p class="rotulo">De quem é?</p>${turma('dono', (p) => p === dono)}<p class="cada" id="nota">${esc(nota)}</p></div>`
        : `<div class="bloco"><p class="rotulo">Quem divide? Toque para tirar alguém</p>${turma('gomo', (p) => i.people.includes(p), true)}<p class="cada" id="cada" aria-live="polite">${cada(i)}</p></div>`
    }`
}

const conta = () => esc(pessoa(eu()).nickname)
const sinal = () => (mundo.semSinal ? '<p class="barra-sinal" role="status">Sem sinal. O que você lançar fica guardado aqui e sobe depois.</p>' : '')
const barra = () =>
  `<div class="barra"><p class="letreiro">Pé na Areia</p><p class="pincel">${esc(estado().trip)}</p><button class="texto" data-conta-minha>${conta()}</button>${mundo.tela === 'lancar' ? '' : '<button class="botao" data-novo>Lançar gasto</button>'}</div>`

function linhaGasto(g: Gasto, k: number) {
  const parte = partes(g, pesos())[eu()] ?? 0
  const so = particular(g)
  const meio = mundo.esperando(g.id) ? 'Esperando sinal' : so ? (g.payer_id === eu() ? 'Só você vê' : `Só de ${pessoa(g.payer_id).nickname}`) : `${voce(g.payer_id, true)} ${verbo(g.payer_id, 'pagou', 'pagaram')}`
  return `<li class="${so ? 'so' : ''} ${mundo.novos.has(g.id) ? 'novinho' : ''}" style="--i:${Math.min(k, 8)}"><button data-ver="${g.id}"><span class="cara" style="${fundo(g.payer_id)}">${cara(g.payer_id)}</span><span class="meio"><strong>${esc(g.description)}</strong><small>${esc(meio)}</small></span><span class="dir"><span class="preco num">${reais(total(g))}</span><br><small class="num">${so ? 'pessoal' : parte ? `sua parte ${numero(parte)}` : 'fora dessa'}</small></span></button></li>`
}

function linhaPix(p: Pix, k: number) {
  const devo = p.from_id === eu()
  const recebo = p.to_id === eu()
  const chave = `data-de="${p.from_id}" data-para="${p.to_id}" data-valor="${p.amount_cents}"`
  const temPix = pessoa(p.to_id).pix_key !== null
  const nota = temPix ? '' : devo ? `${pessoa(p.to_id).nickname} ainda não ${verbo(p.to_id, 'cadastrou', 'cadastraram')} a chave Pix.` : recebo ? 'Cadastre sua chave para facilitar.' : ''
  const acoes = devo
    ? `<div class="acoes ${temPix ? '' : 'um'}">${temPix ? `<button class="botao outro" data-copiar="${p.to_id}">Copiar Pix</button>` : ''}<button class="botao" data-pago ${chave}>Já paguei</button></div>`
    : recebo
      ? `<div class="acoes ${temPix ? 'um' : ''}">${temPix ? '' : '<button class="botao outro" data-conta-minha>Minha chave</button>'}<button class="botao escuro" data-pago ${chave}>Já recebi</button></div>`
      : ''
  return `<li class="quadro ${devo ? 'meu' : recebo ? 'meu recebe' : ''}" style="--i:${k}"><div class="dupla"><div style="${fundo(p.from_id)}">${cara(p.from_id)}</div><div class="meio"><span class="pincel">paga</span><span class="preco num">${reais(p.amount_cents)}</span></div><div style="${fundo(p.to_id)}">${cara(p.to_id)}</div></div><p class="frase">${esc(voce(p.from_id, true))} ${devo ? 'deve' : verbo(p.from_id, 'paga', 'pagam')} para ${esc(voce(p.to_id))}</p>${nota ? `<p class="nota">${esc(nota)}</p>` : ''}${acoes}</li>`
}

function linhaPago(p: Pagamento) {
  const posso = p.from_id === eu() || p.to_id === eu() || souAdmin()
  return `<li class="foi"><span>${esc(voce(p.from_id, true))} para ${esc(voce(p.to_id))}, <span class="num">${reais(p.amount_cents)}</span></span><div><b>Pago</b>${posso ? `<button class="texto" data-despagar="${p.id}">Desfazer</button>` : ''}</div></li>`
}

function acertar() {
  const { expenses, payments } = estado()
  const pix = acerto(saldoDeTodos())
  const meu = (p: Pix) => Number(p.from_id === eu() || p.to_id === eu())
  pix.sort((a, b) => meu(b) - meu(a))
  const juntos = expenses.filter((g) => !particular(g))
  const manchete = pix.length ? `${pix.length} Pix e<br>acabou` : juntos.length ? 'Todo<br>mundo quite' : 'Nada para<br>acertar'
  const linha = (p: string) => {
    const pagou = juntos.filter((g) => g.payer_id === p).reduce((t, g) => t + g.items.filter((i) => !(i.people.length === 1 && i.people[0] === p)).reduce((s, i) => s + i.amount_cents, 0), 0)
    const gastou = juntos.reduce((t, g) => t + (partes({ ...g, items: g.items.filter((i) => !(i.people.length === 1 && i.people[0] === g.payer_id)) }, pesos())[p] ?? 0), 0)
    return `<tr><td>${esc(voce(p, true))}</td><td class="num">${reais(pagou)}</td><td class="num">${reais(gastou)}</td></tr>`
  }
  return `<header class="quadro manchete">${Arte.svg('pix', undefined, true)}<h1 class="letreiro">${manchete}</h1></header>
    <ul class="pix">${pix.map(linhaPix).join('')}${payments.map(linhaPago).join('')}</ul>
    <section style="padding:0 6px"><h2 class="pincel" style="padding-left:0">Como ficou cada um</h2><table><thead><tr><th>Quem</th><th>Pagou</th><th>Gastou</th></tr></thead><tbody>${todos().map(linha).join('')}</tbody></table><p class="dica" style="margin-top:12px">Gasto pessoal que a própria pessoa pagou fica de fora.</p></section>`
}

function gastos() {
  const e = estado()
  const s = saldoDeTodos()[eu()] ?? 0
  const pagou = e.expenses.filter((g) => g.payer_id === eu()).reduce((t, g) => t + total(g), 0)
  const gastou = e.expenses.reduce((t, g) => t + (partes(g, pesos())[eu()] ?? 0), 0)
  const recentes = [...e.expenses].sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at))
  const dias = [...new Set(recentes.map((g) => g.day))]
  const lado = `<header class="quadro situacao ${s < 0 ? 'deve' : ''}">${Arte.svg(s < 0 ? 'solTriste' : 'sol', undefined, true)}<button class="quem" data-conta-minha>${conta()}</button>
    <div class="baixo"><p class="pincel">${s < 0 ? 'Você deve' : s > 0 ? 'Você recebe' : 'Você está quite'}</p><p class="valor letreiro num ${grande(s)}" data-saldo="${Math.abs(s)}">${reais(s)}</p><p class="conta">Pagou ${reais(pagou)} e gastou ${reais(gastou)}</p></div></header>
    ${dias.map((d) => `<section><h2 class="pincel" style="margin-bottom:8px">${nomeDoDia(d)}</h2><ul class="gastos">${recentes.filter((g) => g.day === d).map(linhaGasto).join('')}</ul></section>`).join('') || `<div class="vazio">${Arte.svg('kombi', undefined, true)}<p>Nenhum gasto ainda. Quem pagou o primeiro?</p></div>`}`
  if (largo.matches) return `${barra()}${sinal()}<main class="dupla"><div class="pagina">${lado}</div><aside class="pagina">${acertar()}</aside></main>`
  return `${sinal()}<main>${lado}</main><footer class="pe abas"><button class="botao" data-novo>Lançar gasto</button><button class="botao outro" data-ir="acerto">Acerto</button></footer>`
}

function lancar() {
  const f = ficha()
  const soma = f.items.reduce((s, i) => s + i.amount_cents, 0)
  const [unico] = f.items
  const quanto = f.varios
    ? `<p class="pincel">Soma dos itens</p><p class="grana num ${grande(soma)}">${reais(soma)}</p>`
    : `<label><span class="pincel">Quanto foi?</span><input id="valor" class="grana num ${grande(soma)}" inputmode="numeric" autocomplete="off" value="${reais(soma)}"></label>`
  const dividir =
    f.varios || !unico
      ? `<div class="bloco"><p class="rotulo">Itens. Toque para dizer de quem é</p><ul class="itens">${f.items.map((i, k) => `<li><button data-item="${k}"><span><strong>${esc(i.name)}</strong><small>${esc(dizQuem(i))}</small></span><span class="num">${reais(i.amount_cents)}</span><span class="seta" aria-hidden="true">›</span></button></li>`).join('')}</ul>
        <form class="novo" data-form="item"><input id="inome" aria-label="Nome do item" placeholder="${f.items.length ? 'Outro item' : 'Primeiro item'}" autocomplete="off" maxlength="80"><input id="ivalor" class="num" aria-label="Valor do item" inputmode="numeric" value="R$ 0,00" autocomplete="off"><button class="botao outro">Adicionar item</button></form></div>`
      : `${divisao(unico)}<div class="bloco"><button class="texto" data-separar>Tem coisa de um e coisa de todos? Separar por item</button></div>`
  return `${largo.matches ? barra() : ''}<div class="topo"><h1 class="pincel">${f.id ? 'Editar gasto' : 'Novo gasto'}</h1><button class="texto" data-ir="gastos">Cancelar</button></div>
    <main class="dupla"><div class="pagina"><div class="quadro quanto">${quanto}</div>
    <div class="bloco"><label class="campo"><span>O que foi?</span><input id="oque" autocomplete="off" maxlength="80" placeholder="Mercado, almoço, Uber" value="${esc(f.description)}"></label></div>
    <div class="bloco"><p class="rotulo">Quem pagou?</p>${turma('pagou', (p) => p === f.payer_id, false, true)}</div>
    <div class="bloco"><label class="campo"><span>Que dia?</span><input id="dia" type="date" value="${f.day}"></label></div></div>
    <div class="pagina">${dividir}
    <p class="erro" id="erro" role="alert" hidden style="padding:0 6px"></p></div></main><footer class="pe"><button class="botao" data-salvar>${f.id ? 'Salvar gasto' : 'Lançar gasto'}</button></footer>`
}

const gente = () => mundo.sessao?.people ?? []
const fundoNome = (p: PessoaNome) => `background:${Arte.fundo(p.character)}`

export const telas: Record<Tela, () => string> = {
  entrar: () => {
    const poster = (['caramelo', 'piramide', 'coracao', 'gaviao', 'onigiri', 'faraos'] as const).map((k, i) => `<div class="quadro" style="--i:${i};background:${Arte.fundo(k)}">${Arte.svg(k, i < 3 ? 'xMidYMin meet' : 'xMidYMax meet', true)}</div>`)
    return `<header class="poster">${poster.join('')}<div class="titulo"><h1 class="letreiro">Pé na<br>Areia</h1><p class="pincel">Bora pra praia</p></div></header>
      <main><form data-form="senha" class="pilha"><label class="campo"><span>Senha da viagem</span><input id="senha" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Está no grupo" maxlength="60"></label><p class="erro" id="erro" role="alert" hidden></p><button class="botao">Entrar</button></form></main>`
  },
  nome: () =>
    `<main class="escolher"><h1 class="letreiro">Quem é <br>você?</h1><div class="elenco n${gente().length}">${gente()
      .map((p, i) => `<button class="quadro" data-sou="${p.id}" style="--i:${i};${fundoNome(p)}">${Arte.svg(p.character, undefined, true)}${p.name === p.nickname ? '' : `<span class="nome-real">${esc(p.name)}</span>`}<span class="letreiro ${tamanho(p.nickname)}">${esc(p.nickname)}</span></button>`)
      .join('')}</div><p class="dica" style="padding:10px 6px">Seu nome não está aqui? Peça para quem mandou o link.</p></main>`,
  pin: () => {
    const p = gente().find((x) => x.id === mundo.escolhido)
    if (!p) return telas.nome()
    return `<main class="oi"><div class="quadro" style="${fundoNome(p)}">${Arte.svg(p.character, undefined, true)}</div><h1 class="letreiro ${tamanho(p.nickname)}">Oi, ${esc(p.nickname)}</h1><div class="pilha"><label class="campo"><span>${p.has_pin ? 'Digite seu PIN' : 'Crie um PIN de 4 números'}</span><span class="casas"><input id="pin" class="pin" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN de 4 números"><i></i><i></i><i></i><i></i></span></label><p class="erro" id="erro" role="alert" hidden></p><p class="dica">${p.has_pin ? 'Esqueceu? Peça para quem criou a viagem zerar.' : 'Assim ninguém lança gasto no seu nome. Este celular vai lembrar de você.'}</p><button class="texto" data-ir="nome">Não sou ${esc(p.nickname)}</button></div></main>`
  },
  gastos,
  lancar,
  acerto: () => (largo.matches ? gastos() : `${sinal()}<div class="topo"><p class="pincel">Acerto</p><button class="texto" data-ir="gastos">Ver gastos</button></div><main>${acertar()}</main>`),
}

export function folhaDoItem(k: number) {
  const i = ficha().items[k]
  if (!i) return ''
  return `<div class="dentro"><div><h2 class="pincel" style="padding:0 0 6px">${esc(i.name)}</h2><p class="grande num">${reais(i.amount_cents)}</p></div>${divisao(i)}<button class="botao" data-fechar>Pronto</button><button class="texto" data-tirar>Tirar este item</button></div>`
}

export function folhaDoGasto(g: Gasto) {
  return `<div class="dentro"><div><h2 class="pincel" style="padding:0 0 6px">${esc(g.description)}</h2><p class="grande num">${reais(total(g))}</p><p style="margin-top:8px">${esc(voce(g.payer_id, true))} ${verbo(g.payer_id, 'pagou', 'pagaram')}, ${nomeDoDia(g.day).toLowerCase()}${g.created_by === g.payer_id ? '' : `. ${esc(voce(g.created_by, true))} ${verbo(g.created_by, 'lançou', 'lançaram')}`}</p></div>
    ${g.items.length > 1 ? `<div><h3>Itens</h3><ul class="partes">${g.items.map((i) => `<li><span>${esc(i.name)}<br><small>${esc(dizQuem(i))}</small></span><span class="num">${reais(i.amount_cents)}</span></li>`).join('')}</ul></div>` : ''}
    <div><h3>Parte de cada um</h3><ul class="partes">${Object.entries(partes(g, pesos())).map(([p, v]) => `<li><span>${esc(voce(p, true))}</span><span class="num">${reais(v)}</span></li>`).join('')}</ul></div>
    ${g.can_edit ? `<div class="duplo"><button class="botao outro" data-editar="${g.id}">Editar</button><button class="botao outro" data-apagar="${g.id}">Apagar</button></div>` : `<p class="dica">Só ${esc(voce(g.created_by))} ${verbo(g.created_by, 'pode', 'podem')} editar este gasto.</p>`}<button class="botao" data-fechar>Fechar</button></div>`
}

export function folhaDaConta() {
  const p = pessoa(eu())
  const outros = estado().people.filter((x) => x.id !== p.id)
  const cuidar = `<div class="ajuste"><h3>Quem esqueceu o PIN?</h3><ul>${outros.map((x) => `<li><span>${esc(x.nickname)}</span>${x.has_pin ? `<button class="texto" data-zerar="${x.id}">Zerar PIN</button>` : '<span class="dica">Ainda não entrou</span>'}</li>`).join('')}</ul></div>
    <form class="ajuste" data-form="novasenha"><label class="campo"><span>Trocar a senha da viagem</span><input id="novasenha" autocomplete="off" autocapitalize="none" placeholder="Senha nova" maxlength="60"></label><button class="botao outro">Trocar senha</button></form>`
  return `<div class="dentro"><h2 class="pincel" style="padding:0">${esc(p.nickname)}</h2>
    <form class="ajuste" data-form="pix"><label class="campo"><span>Sua chave Pix</span><input id="chave" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="77" placeholder="Celular, e-mail, CPF ou aleatória" value="${esc(p.pix_key ?? '')}"></label><p class="dica">Só quem está na viagem vê.</p><button class="botao">Salvar chave</button></form>
    ${p.is_admin ? cuidar : ''}<p class="erro" id="erro-conta" role="alert" hidden></p><div class="duplo"><button class="botao outro" data-sair>Sair</button><button class="botao outro" data-fechar>Fechar</button></div></div>`
}
