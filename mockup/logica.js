const Conta = {
  dividir(centavos, pessoas) {
    const base = Math.floor(centavos / pessoas.length), sobra = centavos - base * pessoas.length
    return Object.fromEntries(pessoas.map((p, i) => [p, base + (i < sobra ? 1 : 0)]))
  },
  total: (gasto) => gasto.itens.reduce((s, i) => s + i.valor, 0),
  partes(gasto) {
    const r = {}
    for (const i of gasto.itens) for (const [p, v] of Object.entries(Conta.dividir(i.valor, i.quem))) r[p] = (r[p] ?? 0) + v
    return r
  },
  soDe: (gasto) => gasto.itens.every((i) => i.quem.length === 1 && i.quem[0] === gasto.pagou),
  saldos(pessoas, gastos, pagamentos) {
    const s = Object.fromEntries(pessoas.map((p) => [p, 0]))
    for (const g of gastos) {
      s[g.pagou] += Conta.total(g)
      for (const [p, v] of Object.entries(Conta.partes(g))) s[p] -= v
    }
    for (const p of pagamentos) {
      s[p.de] += p.valor
      s[p.para] -= p.valor
    }
    return s
  },
  acerto(saldos) {
    const gente = Object.entries(saldos).filter(([, v]) => v !== 0), n = gente.length
    const soma = new Array(1 << n).fill(0), grupos = new Array(1 << n).fill(0), tirar = new Array(1 << n).fill(0)
    for (let m = 1; m < 1 << n; m++) {
      let melhor = -1
      for (let i = 0; i < n; i++) {
        if (!(m & (1 << i))) continue
        const resto = m ^ (1 << i)
        soma[m] = soma[resto] + gente[i][1]
        if (grupos[resto] > melhor) { melhor = grupos[resto]; tirar[m] = i }
      }
      grupos[m] = melhor + (soma[m] === 0 ? 1 : 0)
    }
    const pix = []
    let grupo = []
    for (let m = (1 << n) - 1; m; ) {
      grupo.push([...gente[tirar[m]]])
      m ^= 1 << tirar[m]
      if (soma[m] === 0) { pix.push(...Conta.quitar(grupo)); grupo = [] }
    }
    return pix.sort((a, b) => b.valor - a.valor)
  },
  quitar(grupo) {
    const r = []
    for (;;) {
      grupo.sort((a, b) => a[1] - b[1])
      const deve = grupo[0], recebe = grupo.at(-1), valor = Math.min(-deve[1], recebe[1])
      if (valor <= 0) return r
      r.push({ de: deve[0], para: recebe[0], valor })
      deve[1] += valor
      recebe[1] -= valor
    }
  },
}
if (typeof module !== 'undefined') module.exports = Conta
