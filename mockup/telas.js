const PESSOAS = TURMA.map((t) => t.apelido), P = PESSOAS
const PERSONAGEM = Object.fromEntries(TURMA.map((t) => [t.apelido, t.personagem])), NOME = Object.fromEntries(TURMA.map((t) => [t.apelido, t.nome]))
const VIAGEM = 'Praia de janeiro', SENHA = 'maresia', app = document.getElementById('app'), aviso = document.getElementById('aviso'), folha = document.getElementById('folha'), missao = document.getElementById('missao')
const item = (nome, valor, quem, tipo = 'junto') => ({ nome, valor, quem: [...quem], tipo })
const todos = PESSOAS
let gastos = [
  { id: 1, dia: 'Sexta', oque: 'Casa', pagou: P[1], itens: [item('Casa', 210000, todos)] },
  { id: 2, dia: 'Sexta', oque: 'Gasolina e pedágio', pagou: P[3], itens: [item('Gasolina e pedágio', 31840, [P[0], P[2], P[3], P[4]])] },
  { id: 3, dia: 'Sexta', oque: 'Boné', pagou: P[0], itens: [item('Boné', 4500, [P[0]], 'so')] },
  { id: 6, dia: 'Sexta', oque: 'Jantar', pagou: P[0], itens: [item('Jantar', 48000, todos)] },
  { id: 4, dia: 'Hoje', oque: 'Mercado', pagou: P[0], itens: [item('Carne e carvão', 28690, todos), item('Cerveja', 14380, [P[0], P[1], P[3], P[4]]), item('Protetor solar', 6990, [P[3]], 'so')] },
  { id: 5, dia: 'Hoje', oque: 'Milho e queijo', pagou: P[2], itens: [item('Milho e queijo', 9600, todos)] },
]
let pagamentos = [], eu = P[0], tela = 'entrar', form = null, relogio

const largo = matchMedia('(min-width: 900px)')
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const reais = (c) => 'R$ ' + (Math.abs(c) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const voce = (p, m) => (p === eu ? (m ? 'Você' : 'você') : p)
const lista = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1))
const saldos = () => Conta.saldos(PESSOAS, gastos, pagamentos)
const visivel = (g) => !Conta.soDe(g) || g.pagou === eu
const cara = (p, vivo) => Arte.svg(PERSONAGEM[p], undefined, vivo)
const tam = (p) => (p.length > 10 ? 'g3' : p.length > 6 ? 'g2' : 'g1')
const calmo = matchMedia('(prefers-reduced-motion: reduce)')
const fundo = (p) => `background:${Arte.fundo(PERSONAGEM[p])}`

function dizQuem(i) {
  if (i.quem.length === 1) return i.quem[0] === eu ? 'Só seu' : `Só de ${i.quem[0]}`
  if (i.quem.length === PESSOAS.length) return 'Todos'
  return i.quem.length > 3 ? `${i.quem.length} pessoas` : lista(i.quem.map((p) => voce(p)))
}

function cada(i) {
  const n = i.quem.length, frase = n === 1 ? `tudo para ${voce(i.quem[0])}` : `para cada um dos ${n}`
  return `<strong class="num">${reais(Math.ceil(i.valor / n))}</strong> ${frase}`
}

const turma = (acao, marcado, varios) => `<div class="turma n${PESSOAS.length}" role="group">${PESSOAS.map((p) => `<button data-${acao}="${esc(p)}" ${varios ? `role="checkbox" aria-checked="${marcado(p)}"` : `aria-pressed="${marcado(p)}"`} style="${fundo(p)}">${cara(p)}<span class="nome">${esc(voce(p, true))}</span></button>`).join('')}</div>`

function divisao(i) {
  const so = i.tipo === 'so', dono = i.quem[0]
  const nota = dono === form.pagou ? (dono === eu ? 'Só você vê. Não entra no acerto.' : `Fica só para ${dono}. Não entra no acerto.`) : `${voce(dono, true)} fica devendo para ${voce(form.pagou)}.`
  return `<div class="escolha" role="group" aria-label="De quem é o gasto"><button data-tipo="junto" aria-pressed="${!so}">Compartilhado</button><button data-tipo="so" aria-pressed="${so}">Pessoal</button></div>
    ${so ? `<div class="bloco"><p class="rotulo">De quem é?</p>${turma('dono', (p) => p === dono)}<p class="cada" id="nota">${esc(nota)}</p></div>` : `<div class="bloco"><p class="rotulo">Quem divide? Toque para tirar alguém</p>${turma('gomo', (p) => i.quem.includes(p), true)}<p class="cada" id="cada" aria-live="polite">${cada(i)}</p></div>`}`
}

const grande = (v) => (Math.abs(v) >= 1e6 ? 'longo' : '')
const POSTER = [...TURMA.map((t) => t.personagem), 'kombi'].map((k, i) => [k, i < 3 ? 'xMidYMin' : 'xMidYMax'])

const telas = {
  entrar: () => `<header class="poster">${POSTER.map(([k, onde], i) => `<div class="quadro" style="--i:${i};background:${Arte.fundo(k)}">${Arte.svg(k, `${onde} meet`, true)}</div>`).join('')}<div class="titulo"><h1 class="letreiro">Pé na<br>Areia</h1><p class="pincel">${VIAGEM}</p></div></header>
    <main><form data-form="senha" class="pilha"><label class="campo"><span>Senha da viagem</span><input id="senha" autocomplete="off" autocapitalize="none" placeholder="Está no grupo"></label><p class="erro" id="erro" role="alert" hidden></p><button class="botao">Entrar</button><p class="dica">No mockup, a senha é “${SENHA}”.</p></form></main>`,
  nome: () => `<main class="escolher"><h1 class="letreiro" >Quem é <br>você?</h1><div class="elenco n${PESSOAS.length}">${PESSOAS.map((p, i) => `<button class="quadro" data-sou="${esc(p)}" style="--i:${i};${fundo(p)}">${cara(p, true)}${NOME[p] === p ? '' : `<span class="nome-real">${esc(NOME[p])}</span>`}<span class="letreiro ${tam(p)}">${esc(p)}</span></button>`).join('')}</div><p class="dica" style="padding:10px 6px">Seu nome não está aqui? Peça para quem mandou o link.</p></main>`,
  pin: () => `<main class="oi"><div class="quadro" style="${fundo(eu)}">${cara(eu, true)}</div><h1 class="letreiro ${tam(eu)}">Oi, ${esc(eu)}</h1><div class="pilha"><label class="campo"><span>Crie um PIN de 4 números</span><span class="casas"><input id="pin" class="pin" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN de 4 números"><i></i><i></i><i></i><i></i></span></label><p class="dica">Assim ninguém lança gasto no seu nome. Este celular vai lembrar de você.</p><button class="texto" data-ir="nome">Não sou ${esc(eu)}</button></div></main>`,

  gastos() {
    const s = saldos()[eu], pagou = gastos.filter((g) => g.pagou === eu && visivel(g)).reduce((t, g) => t + Conta.total(g), 0), gastou = gastos.reduce((t, g) => t + (Conta.partes(g)[eu] ?? 0), 0)
    const vistos = gastos.filter(visivel), dias = [...new Set(vistos.map((g) => g.dia))].reverse()
    const lado = `<header class="quadro situacao ${s < 0 ? 'deve' : ''}">${Arte.svg(s < 0 ? 'solTriste' : 'sol', undefined, true)}<button class="quem" data-ir="nome">${esc(eu)}, sair</button>
      <div class="baixo"><p class="pincel">${s < 0 ? 'Você deve' : s > 0 ? 'Você recebe' : 'Você está quite'}</p><p class="valor letreiro num ${grande(s)}" data-conta="${Math.abs(s)}">${reais(s)}</p><p class="conta">Pagou ${reais(pagou)} e gastou ${reais(gastou)}</p></div></header>
      ${dias.map((d) => `<section><h2 class="pincel" style="margin-bottom:8px">${d}</h2><ul class="gastos">${vistos.filter((g) => g.dia === d).reverse().map(linhaGasto).join('')}</ul></section>`).join('') || '<p style="padding:20px 6px">Nenhum gasto ainda. Quem pagou o primeiro?</p>'}`
    if (largo.matches) return `${barra()}<main class="dupla"><div class="pagina">${lado}</div><aside class="pagina">${acertar()}</aside></main>`
    return `<main>${lado}</main>
      <footer class="pe abas"><button class="botao" data-novo>Lançar gasto</button><button class="botao outro" data-ir="acerto">Acerto</button></footer>`
  },

  lancar() {
    const f = form, varios = f.itens.length > 1 || f.varios, total = f.itens.reduce((s, i) => s + i.valor, 0)
    return `${largo.matches ? barra() : ''}<div class="topo"><h1 class="pincel">${f.id ? 'Editar gasto' : 'Novo gasto'}</h1><button class="texto" data-ir="gastos">Cancelar</button></div>
      <main class="dupla"><div class="pagina"><div class="quadro quanto">${varios ? `<p class="pincel">Soma dos itens</p><p class="grana num ${grande(total)}">${reais(total)}</p>` : `<label><span class="pincel">Quanto foi?</span><input id="valor" class="grana num ${grande(total)}" inputmode="numeric" autocomplete="off" value="${reais(total)}"></label>`}</div>
      <div class="bloco"><label class="campo"><span>O que foi?</span><input id="oque" autocomplete="off" placeholder="Mercado, almoço, Uber" value="${esc(f.oque)}"></label></div>
      <div class="bloco"><p class="rotulo">Quem pagou?</p>${turma('pagou', (p) => p === f.pagou).replace('turma', 'turma menor')}</div></div>
      <div class="pagina">${varios ? `<div class="bloco"><p class="rotulo">Itens. Toque para dizer de quem é</p><ul class="itens">${f.itens.map((i, k) => `<li><button data-item="${k}"><span><strong>${esc(i.nome)}</strong><small>${esc(dizQuem(i))}</small></span><span class="num">${reais(i.valor)}</span><span class="seta" aria-hidden="true">›</span></button></li>`).join('')}</ul>
        <form class="novo" data-form="item"><input id="inome" aria-label="Nome do item" placeholder="Outro item" autocomplete="off"><input id="ivalor" class="num" aria-label="Valor do item" inputmode="numeric" value="R$ 0,00" autocomplete="off"><button class="botao outro">Adicionar item</button></form></div>` : `${divisao(f.itens[0])}<div class="bloco"><button class="texto" data-separar>Tem coisa de um e coisa de todos? Separar por item</button></div>`}
      <p class="erro" id="erro" role="alert" hidden style="padding:0 6px"></p></div></main><footer class="pe"><button class="botao" data-salvar>${f.id ? 'Salvar gasto' : 'Lançar gasto'}</button></footer>`
  },

  acerto: () => (largo.matches ? telas.gastos() : `<div class="topo"><p class="pincel">Acerto</p><button class="texto" data-ir="gastos">Ver gastos</button></div><main>${acertar()}</main>`),
}

const barra = () => `<div class="barra"><p class="letreiro">Pé na Areia</p><p class="pincel">${VIAGEM}</p><button class="texto" data-ir="nome">${esc(eu)}, sair</button>${tela === 'lancar' ? '' : '<button class="botao" data-novo>Lançar gasto</button>'}</div>`

function acertar() {
  const pix = Conta.acerto(saldos()), n = pix.length, da = gastos.filter((g) => !Conta.soDe(g))
  pix.sort((a, b) => (b.de === eu || b.para === eu) - (a.de === eu || a.para === eu))
  return `<header class="quadro manchete">${Arte.svg('pix', undefined, true)}<h1 class="letreiro">${n ? `${n} Pix e<br>acabou` : 'Todo<br>mundo quite'}</h1></header>
    <ul class="pix">${pix.map(linhaPix).join('')}${pagamentos.map((p) => `<li class="foi"><span>${esc(voce(p.de, true))} para ${esc(voce(p.para))}, <span class="num">${reais(p.valor)}</span></span><b>Pago</b></li>`).join('')}</ul>
    <section style="padding:0 6px"><h2 class="pincel" style="padding-left:0">Como ficou cada um</h2><table><thead><tr><th>Quem</th><th>Pagou</th><th>Gastou</th></tr></thead><tbody>${PESSOAS.map((p) => `<tr><td>${esc(voce(p, true))}</td><td class="num">${reais(da.filter((g) => g.pagou === p).reduce((t, g) => t + Conta.total(g), 0))}</td><td class="num">${reais(da.reduce((t, g) => t + (Conta.partes(g)[p] ?? 0), 0))}</td></tr>`).join('')}</tbody></table><p class="dica" style="margin-top:12px">Gasto pessoal que a própria pessoa pagou fica de fora.</p></section>`
}

function linhaGasto(g, k) {
  const parte = Conta.partes(g)[eu] ?? 0, so = Conta.soDe(g)
  return `<li class="${so ? 'so' : ''} ${g.id === recente ? 'novinho' : ''}" style="--i:${k}"><button data-ver="${g.id}"><span class="cara" style="${fundo(g.pagou)}">${cara(g.pagou)}</span><span class="meio"><strong>${esc(g.oque)}</strong><small>${so ? 'Só você vê' : `${esc(voce(g.pagou, true))} pagou`}</small></span><span class="dir"><span class="preco num">${reais(Conta.total(g))}</span><br><small class="num">${so ? 'pessoal' : parte ? `sua parte ${(parte / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'fora dessa'}</small></span></button></li>`
}

function linhaPix(p, k) {
  const devo = p.de === eu, recebo = p.para === eu, chave = `data-de="${esc(p.de)}" data-para="${esc(p.para)}" data-valor="${p.valor}"`
  const acoes = devo ? `<div class="acoes"><button class="botao outro" data-copiar="${esc(p.para)}">Copiar Pix</button><button class="botao" data-pago ${chave}>Já paguei</button></div>` : recebo ? `<div class="acoes um"><button class="botao escuro" data-pago ${chave}>Já recebi</button></div>` : ''
  return `<li class="quadro ${devo ? 'meu' : recebo ? 'meu recebe' : ''}" style="--i:${k}"><div class="dupla"><div style="${fundo(p.de)}">${cara(p.de)}</div><div class="meio"><span class="pincel">paga</span><span class="preco num">${reais(p.valor)}</span></div><div style="${fundo(p.para)}">${cara(p.para)}</div></div><p class="frase">${esc(voce(p.de, true))} ${devo ? 'deve' : 'paga'} para ${esc(voce(p.para))}</p>${acoes}</li>`
}

function avisar(texto, desfazer) {
  clearTimeout(relogio)
  aviso.innerHTML = `<span>${esc(texto)}</span>${desfazer ? '<button>Desfazer</button>' : ''}`
  if (desfazer) aviso.querySelector('button').onclick = () => { aviso.innerHTML = ''; desfazer(); mostrar() }
  relogio = setTimeout(() => { aviso.innerHTML = '' }, 6000)
}

let saldoVisto = null, recente = null

function mostrar(nova = tela, corte = true) {
  const mudou = nova !== tela
  tela = nova
  app.innerHTML = telas[tela]()
  app.classList.toggle('chega', mudou)
  if (mudou) { scrollTo(0, 0); if (corte) cortar() }
  const v = app.querySelector('[data-conta]')
  if (v) { contar(v, saldoVisto ?? 0, +v.dataset.conta); saldoVisto = +v.dataset.conta }
  recente = null
}

const animar = (el, quadros, ms, extra = {}) => (calmo.matches || !el ? null : el.animate(quadros, { duration: ms, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)', ...extra }))
const pular = (el) => animar(el, [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-5deg) scale(1.08)', offset: 0.35 }, { transform: 'translateY(3%) rotate(2deg) scale(0.98)', offset: 0.7 }, { transform: 'none' }], 460, { easing: 'ease-out' })
const tremer = (el) => animar(el, [0, -10, 9, -7, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 340, { easing: 'linear' })

function contar(el, de, ate, ms = 750) {
  if (de === ate || calmo.matches) return
  const t0 = performance.now()
  const passo = (t) => {
    const u = Math.max(0, Math.min(1, (t - t0) / ms))
    el.textContent = reais(Math.round(de + (ate - de) * (1 - (1 - u) ** 4)))
    if (u < 1 && el.isConnected) requestAnimationFrame(passo)
  }
  el.textContent = reais(de)
  requestAnimationFrame(passo)
  animar(el, [{ transform: 'scale(0.86) rotate(-2deg)' }, { transform: 'none' }], 520)
}

function cortar() {
  if (calmo.matches) return
  document.getElementById('corte')?.remove()
  const c = document.createElement('div')
  c.id = 'corte'
  c.innerHTML = '<i></i><i></i><i></i><i></i>'
  document.body.append(c)
  setTimeout(() => c.remove(), 900)
}

function confete(onde) {
  if (calmo.matches) return
  const cores = [COR.rosa, COR.sol, COR.menta, COR.magenta, COR.azul, COR.branco]
  for (let i = 0; i < 46; i++) {
    const e = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 160 + Math.random() * Math.min(innerWidth, 900) * 0.5
    e.className = 'papel'
    e.style.cssText = `background:${cores[i % 6]};width:${8 + Math.random() * 12}px;height:${8 + Math.random() * 16}px`
    onde.append(e)
    const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8 - 90, g = Math.random() * 900 - 450
    e.animate([{ transform: 'translate(0, 0) scale(0)' }, { transform: `translate(${x}px, ${y}px) rotate(${g}deg) scale(1)`, offset: 0.4, easing: 'ease-in' }, { transform: `translate(${x * 1.25}px, ${y + innerHeight * 0.7}px) rotate(${g * 2.4}deg) scale(0.9)`, opacity: 1 }], { duration: 1500 + Math.random() * 900, delay: 260, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)', fill: 'both' })
  }
}

function voarMoedas(li) {
  const de = li.querySelector('.dupla > :first-child'), para = li.querySelector('.dupla > :last-child')
  if (calmo.matches) return 0
  const a = de.getBoundingClientRect(), b = para.getBoundingClientRect(), dx = b.left + b.width / 2 - a.left - a.width / 2
  for (let i = 0; i < 6; i++) {
    const m = document.createElement('b')
    m.className = 'moeda'
    m.textContent = 'R$'
    m.style.cssText = `left:${a.left + a.width / 2 - 19}px;top:${a.top + a.height / 2 - 19}px`
    document.body.append(m)
    m.animate([{ transform: 'translate(0, 0) scale(0.3)' }, { transform: `translate(${dx / 2}px, ${-70 - i * 9}px) rotateY(540deg) scale(1.15)`, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' }, { transform: `translate(${dx}px, 0) rotateY(1080deg) scale(0.5)` }], { duration: 560, delay: i * 65, easing: 'cubic-bezier(0.1, 0.5, 0.5, 1)', fill: 'both' }).onfinish = () => { m.remove(); if (i % 2) pular(para.firstElementChild) }
  }
  animar(de.firstElementChild, [{ transform: 'none' }, { transform: 'scale(0.86) rotate(-6deg)' }, { transform: 'none' }], 400)
  return 980
}

function erro(texto, campo) {
  const e = document.getElementById('erro')
  e.textContent = texto
  e.hidden = false
  document.getElementById(campo)?.focus()
  tremer(document.getElementById(campo))
}

const novoForm = () => ({ id: null, oque: '', pagou: eu, itens: [item('', 0, todos)] })
let editando = null
const itemAtual = () => (editando === null ? form.itens[0] : form.itens[editando])

function abrirItem(k) {
  editando = k
  folha.innerHTML = `<div class="dentro"><div><h2 class="pincel" style="padding:0 0 6px">${esc(form.itens[k].nome)}</h2><p class="grande num">${reais(form.itens[k].valor)}</p></div>${divisao(form.itens[k])}<button class="botao" data-fechar>Pronto</button><button class="texto" data-tirar>Tirar este item</button></div>`
  if (!folha.open) folha.showModal()
}

function verGasto(id) {
  const g = gastos.find((x) => x.id === id), meu = g.pagou === eu, partes = Object.entries(Conta.partes(g))
  folha.innerHTML = `<div class="dentro"><div><h2 class="pincel" style="padding:0 0 6px">${esc(g.oque)}</h2><p class="grande num">${reais(Conta.total(g))}</p><p style="margin-top:8px">${esc(voce(g.pagou, true))} pagou, ${g.dia.toLowerCase()}</p></div>
    ${g.itens.length > 1 ? `<div><h3>Itens</h3><ul class="partes">${g.itens.map((i) => `<li><span>${esc(i.nome)}<br><small>${esc(dizQuem(i))}</small></span><span class="num">${reais(i.valor)}</span></li>`).join('')}</ul></div>` : ''}
    <div><h3>Parte de cada um</h3><ul class="partes">${partes.map(([p, v]) => `<li><span>${esc(voce(p, true))}</span><span class="num">${reais(v)}</span></li>`).join('')}</ul></div>
    ${meu ? `<div class="duplo"><button class="botao outro" data-editar="${id}">Editar</button><button class="botao outro" data-apagar="${id}">Apagar</button></div>` : `<p class="dica">Só ${esc(g.pagou)} pode editar este gasto.</p>`}<button class="botao" data-fechar>Fechar</button></div>`
  folha.showModal()
}

function redesenhar() {
  if (editando === null) mostrar()
  else abrirItem(editando)
}

function alternar(el) {
  const i = itemAtual(), p = el.dataset.gomo
  if (i.quem.includes(p)) {
    if (i.quem.length === 1) { tremer(el); return avisar('Alguém precisa ficar na divisão') }
    i.quem = i.quem.filter((x) => x !== p)
  } else i.quem = PESSOAS.filter((x) => x === p || i.quem.includes(x))
  el.setAttribute('aria-checked', i.quem.includes(p))
  const c = el.closest('.bloco').querySelector('.cada')
  c.innerHTML = cada(i)
  animar(c.firstElementChild, [{ transform: 'scale(1.35) rotate(-3deg)' }, { transform: 'none' }], 320)
  if (i.quem.includes(p)) pular(el.querySelector('.arte'))
}

const marcado = (acao, v) => pular([...document.querySelectorAll(`[data-${acao}]`)].find((e) => e.dataset[acao] === v)?.querySelector('.arte'))

const acoes = {
  ir: (v) => mostrar(v),
  sou(v, el) {
    const a = el.getBoundingClientRect()
    eu = v
    saldoVisto = null
    mostrar('pin', false)
    document.getElementById('pin').focus({ preventScroll: true })
    const q = app.querySelector('.oi .quadro'), b = q.getBoundingClientRect()
    animar(q, [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], 520, { easing: 'cubic-bezier(0.2, 1.15, 0.3, 1)' })
  },
  novo: () => { form = novoForm(); mostrar('lancar'); document.getElementById('valor').focus() },
  ver: (v) => verGasto(+v),
  gomo: (_, el) => alternar(el),
  tipo: (v) => { const i = itemAtual(); if (v !== i.tipo) { i.tipo = v; i.quem = v === 'so' ? [eu] : [...todos] } redesenhar(); (folha.open ? folha : app).querySelectorAll('.escolha + .bloco .turma > *').forEach((e, k) => animar(e, [{ transform: 'scale(0.5) rotate(-8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, { delay: k * 45, fill: 'backwards' })) },
  dono: (v) => { itemAtual().quem = [v]; redesenhar(); marcado('dono', v) },
  pagou: (v) => { form.pagou = v; mostrar(); marcado('pagou', v) },
  separar: () => { form.varios = true; const i = form.itens[0]; if (i.valor) i.nome = form.oque || 'Primeiro item'; else form.itens = []; mostrar(); document.getElementById('inome').focus() },
  item: (v) => abrirItem(+v),
  fechar: () => folha.close(),
  tirar: () => { const k = editando, i = form.itens.splice(k, 1)[0]; form.varios = true; folha.close(); avisar(`${i.nome} saiu da compra`, () => form.itens.splice(k, 0, i)) },
  editar: (v) => { folha.close(); form = structuredClone(gastos.find((g) => g.id === +v)); mostrar('lancar') },
  apagar: (v) => { const antes = gastos; gastos = gastos.filter((g) => g.id !== +v); folha.close(); mostrar(); avisar('Gasto apagado', () => { gastos = antes }) },
  salvar() {
    const total = form.itens.reduce((s, i) => s + i.valor, 0)
    if (!total) return erro('Falta o valor.', form.varios ? 'inome' : 'valor')
    if (!form.oque.trim()) return erro('Escreva o que foi.', 'oque')
    const antes = gastos, g = { id: form.id ?? Date.now(), dia: form.dia ?? 'Hoje', oque: form.oque.trim(), pagou: form.pagou, itens: form.itens.map((i) => ({ ...i, nome: i.nome || form.oque.trim() })) }
    gastos = form.id ? gastos.map((x) => (x.id === g.id ? g : x)) : [...gastos, g]
    recente = g.id
    mostrar('gastos')
    avisar(form.id ? 'Gasto salvo' : 'Gasto lançado', () => { gastos = antes })
  },
  copiar: (v) => avisar(`Chave Pix de ${v} copiada`),
  pago(_, el) {
    const p = { de: el.dataset.de, para: el.dataset.para, valor: +el.dataset.valor }, antes = pagamentos, li = el.closest('li')
    if (li.dataset.voando) return
    li.dataset.voando = 1
    setTimeout(() => {
      pagamentos = [...pagamentos, p]
      mostrar()
      const fim = !Conta.acerto(saldos()).length, elenco = fim ? PESSOAS : [p.de, p.para]
      missao.innerHTML = `<div class="faixa"><p class="letreiro">${fim ? 'Todo<br>mundo quite' : 'Missão<br>cumprida'}</p></div><p class="pincel">${fim ? 'Bora pra praia' : 'Respeito +'}</p><div class="festa">${elenco.map((q, i) => `<span class="quadro" style="--i:${i};${fundo(q)}">${cara(q, true)}</span>`).join('')}</div><p>${reais(p.valor)} de ${esc(voce(p.de))} para ${esc(voce(p.para))}</p><span class="explode"></span>`
      missao.showModal()
      confete(missao.querySelector('.explode'))
      const relogio = setTimeout(() => missao.close(), fim ? 4200 : 2600)
      missao.addEventListener('close', () => { clearTimeout(relogio); avisar('Pix marcado como pago', () => { pagamentos = antes }) }, { once: true })
    }, voarMoedas(li))
  },
}

missao.addEventListener('click', () => missao.close())
document.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  for (const [k, v] of Object.entries(el?.dataset ?? {})) if (acoes[k]) return acoes[k](v, el)
})
largo.addEventListener('change', () => mostrar())
folha.addEventListener('close', () => { editando = null; if (tela === 'lancar') mostrar() })
document.addEventListener('input', (e) => {
  const c = e.target
  if (c.id === 'valor' || c.id === 'ivalor') {
    const v = Math.min(99999999, +c.value.replace(/\D/g, ''))
    c.value = reais(v)
    c.setSelectionRange(c.value.length, c.value.length)
    if (c.id === 'valor') { c.classList.toggle('longo', v >= 1e6); form.itens[0].valor = v; const s = document.getElementById('cada'); if (s) s.innerHTML = cada(form.itens[0]) }
  }
  if (c.id === 'oque') form.oque = c.value
  if (c.id === 'pin') { c.value = c.value.replace(/\D/g, ''); 
    document.querySelectorAll('.casas i').forEach((e, k) => { const cheia = k < c.value.length; if (cheia && !e.className) animar(e, [{ transform: 'scale(0.4) rotate(20deg)' }, { transform: 'none' }], 300); e.className = cheia ? 'cheia' : '' })
    if (c.value.length === 4) { pular(app.querySelector('.oi .arte')); setTimeout(() => { if (tela === 'pin') mostrar('gastos') }, calmo.matches ? 0 : 420) }
  }
})
function cursorNoFim() {
  const c = document.activeElement
  if ((c?.id === 'valor' || c?.id === 'ivalor') && c.selectionStart !== c.value.length) c.setSelectionRange(c.value.length, c.value.length)
}
for (const tipo of ['focusin', 'selectionchange', 'keydown', 'beforeinput']) document.addEventListener(tipo, cursorNoFim)
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.dataset.form === 'senha') {
    if (document.getElementById('senha').value.trim().toLowerCase() === SENHA) mostrar('nome')
    else erro('Senha errada. Confira a mensagem no grupo.', 'senha')
    return
  }
  const nome = document.getElementById('inome').value.trim(), valor = +document.getElementById('ivalor').value.replace(/\D/g, '')
  if (!nome || !valor) return erro('O item precisa de nome e valor.', nome ? 'ivalor' : 'inome')
  form.itens.push(item(nome, valor, todos))
  mostrar()
  document.getElementById('inome').focus()
})

const inicio = {
  deve: () => { eu = P[3]; mostrar('gastos') },
  acertodeve: () => { eu = P[3]; mostrar('acerto') },
  lancar: () => { form = { ...novoForm(), oque: 'Almoço no quiosque', itens: [item('', 23800, todos.filter((p) => p !== P[4]))] }; mostrar('lancar') },
  itens: () => { form = structuredClone(gastos.find((g) => g.id === 4)); form.id = null; mostrar('lancar') },
}
const pedido = location.hash.slice(1)
if (inicio[pedido]) inicio[pedido]()
else { const t = telas[pedido] && pedido !== 'lancar' ? pedido : 'entrar'; tela = ''; mostrar(t, false) }

app.addEventListener('pointermove', (e) => {
  const q = e.pointerType === 'mouse' && e.target.closest('.poster, .situacao, .manchete')
  if (!q || calmo.matches) return
  const b = q.getBoundingClientRect()
  q.style.setProperty('--mx', ((e.clientX - b.left) / b.width - 0.5).toFixed(3))
  q.style.setProperty('--my', ((e.clientY - b.top) / b.height - 0.5).toFixed(3))
})
