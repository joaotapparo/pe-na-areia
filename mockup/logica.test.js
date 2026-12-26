const { test } = require('node:test')
const assert = require('node:assert/strict')
const Conta = require('./logica.js')

test('os centavos que sobram não somem', () => {
  assert.deepEqual(Conta.dividir(1000, ['a', 'b', 'c']), { a: 334, b: 333, c: 333 })
})

test('o item pessoal de outra pessoa vira dívida só dela', () => {
  const g = { pagou: 'a', itens: [{ valor: 900, quem: ['a', 'b', 'c'] }, { valor: 500, quem: ['b'] }] }
  assert.deepEqual(Conta.saldos(['a', 'b', 'c'], [g], []), { a: 1100, b: -800, c: -300 })
})

test('gasto pessoal pago por quem gastou não mexe no acerto', () => {
  const g = { pagou: 'a', itens: [{ valor: 500, quem: ['a'] }] }
  assert.ok(Conta.soDe(g))
  assert.deepEqual(Conta.saldos(['a', 'b'], [g], []), { a: 0, b: 0 })
})

test('acha o menor número de Pix onde pagar sempre ao maior credor falharia', () => {
  const s = { a: -500, b: -400, c: -300, d: 700, e: 500 }
  assert.equal(Conta.acerto(s).length, 3)
})

test('o acerto zera todo mundo em casos sorteados', () => {
  for (let k = 0; k < 300; k++) {
    const nomes = 'abcdefgh'.slice(0, 2 + (k % 7)).split(''), s = {}
    let soma = 0
    for (const n of nomes.slice(1)) { s[n] = ((k * 7919 + n.charCodeAt(0) * 104729) % 9001) - 4500; soma += s[n] }
    s[nomes[0]] = -soma
    for (const p of Conta.acerto(s)) { assert.ok(p.valor > 0); s[p.de] += p.valor; s[p.para] -= p.valor }
    assert.ok(Object.values(s).every((v) => v === 0))
  }
})
