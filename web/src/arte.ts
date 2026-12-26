import type { Personagem } from '../../comum/esquemas'

export type Desenho = Personagem | 'kombi' | 'sol' | 'solTriste' | 'pix'

export const COR = { preto: '#0b070a', rosa: '#ff8598', magenta: '#e8379c', lilas: '#c568b6', azul: '#3a5fba', laranja: '#ffad55', sol: '#fab20f', roxo: '#8d6bea', menta: '#a5e3d8', branco: '#fff8f0', caramelo: '#eb9a3a' }
export const Arte = (() => {
  const f = (d: string, cor: string, l = 2.3) => `<path d="${d}" fill="${cor}"/><path d="${d}" fill="none" stroke="${COR.sol}" stroke-width="${l * 0.62}" transform="translate(1.1 1)"/><path d="${d}" fill="none" stroke="${COR.preto}" stroke-width="${l}"/>`
  const t = (d: string, l = 1.8, cor = COR.preto) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}"/>`
  const c = (d: string, cor: string) => `<path d="${d}" fill="${cor}"/>`
  const bola = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`
  const n = (v: number) => v.toFixed(1)
  const g = (nome: string, x: number, y: number, dentro: string) => `<g class="m ${nome}" style="transform-origin:${x}px ${y}px">${dentro}</g>`
  const faixa = (y: number, h: number, cor: string) => `<rect x="-200" y="${y}" width="500" height="${h}" fill="${cor}"/>`

  function sol(triste: boolean) {
    const raios = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 41 : 47, p = (ang: number, raio: number) => `${n(50 + Math.cos(ang) * raio)} ${n(51 + Math.sin(ang) * raio)}`
      return f(`M${p(a - 0.19, 26)}Q${p(a - 0.2, 35)} ${p(a + 0.05, 37)}T${p(a + 0.12, r)}Q${p(a + 0.3, 36)} ${p(a + 0.2, 26)}Z`, COR.sol, 1.9)
    }).join('')
    const oculos = f('M24 41C31 38 41 39 47 42Q50 40.500 53 42C59 39 69 38 76 41C78 50 73 57 65 57C58 57 54 53 53 47Q50 45 47 47C46 53 42 57 35 57C27 57 22 50 24 41Z', COR.preto, 2) + c('M29 43L35 43 29.500 53 27.500 50ZM38 43.500L40.500 43.700 34 55 32 54.500ZM58 43L64 43 58.500 53 56.500 50ZM67 43L69.500 43 63 55 61 54.500Z', COR.branco)
    const boca = triste
      ? t('M40 71Q50 62 60 71', 2.4) + t('M45 74.500Q50 72 55 74.500', 1.5) + t('M28 36L39 33M72 36L61 33', 2.4) + g('pinga', 78, 58, f('M78 58C74 65 74 71 78.500 71S83 65 78 58Z', COR.menta, 1.8))
      : f('M37 65Q43 62.500 47 64.500Q50 66 53 64.500Q58 62 64 63Q62 74 51 74Q41 74 37 65Z', COR.magenta, 1.9) + c('M40.500 66.200Q51 68.500 61 65L60 68Q51 71 42 69Z', COR.branco) + t('M34 66Q35 63 37.500 63.500M66 60.500Q67 63 64.500 64.500', 1.6)
    return g('gira', 50, 51, raios) + f(bola(50, 51, 28.5), COR.sol, 2.6) + t('M49 55Q45 61 50 61.500Q53 61.500 54 59.500', 1.8) + t('M27 63Q29 66 32 67M73 63Q72 65 70 67M43 30Q50 28 57 30M45 33.500Q50 32 55 33.500', 1.3) + g(triste ? 'escorrega' : 'oculos', 50, 46, oculos) + boca
  }

  const kombi = () => faixa(80, 200, '#8f3f86') + c('M-60 82Q50 74 160 82V90H-60Z', '#ef5f7f') + f('M17 82H31V93Q24 97 17 93ZM69 82H83V93Q76 97 69 93Z', COR.preto, 2) +
    g('sacode', 50, 86, f('M14 13Q50 3 88 10Q90 14 86 16Q50 21 15 18Q11 16 14 13Z', COR.laranja, 2.2) + t('M17 15.500Q50 10 85 13', 1.3, COR.magenta) + t('M30 18V25M70 18V25', 2.6) +
    f('M20 40Q22 24 34 23H66Q78 24 80 40L86 58V82Q86 86 82 86H18Q14 86 14 82V58Z', COR.branco, 2.8) + c('M15.500 59Q33 58 50 82Q67 58 84.500 59V82Q84.500 84.500 82 84.500H18Q15.500 84.500 15.500 82Z', COR.azul) + t('M15 58Q33 57 50 81Q67 57 85 58', 2) +
    f('M25 41Q26 30 34 29H48V47H24Z', COR.menta, 2.1) + f('M52 29H66Q74 30 75 41L76 47H52Z', COR.menta, 2.1) + c('M31 32H36L30 44H27.500ZM58 32H63L57 44H54.500Z', COR.branco) + f(bola(27, 67, 7), COR.sol, 2.2) + f(bola(73, 67, 7), COR.sol, 2.2) + c(bola(25, 65, 2) + bola(71, 65, 2), COR.branco) + f('M50 70Q40 63 43 58.500Q47 55 50 60Q53 55 57 58.500Q60 63 50 70Z', COR.magenta, 1.9) + f('M10 78H90V84Q90 86 88 86H12Q10 86 10 84Z', COR.rosa, 2.2))

  const caramelo = () => g('clarao', 50, 50, c('M-200 -200H300V300H-200Z', '#ff9ed0')) + g('raio', 86, 0, f('M82 3L73 22H81L74 42L98 16H89L96 3Z', COR.sol, 2.6) + t('M83.500 7L78 18', 1.8, COR.branco)) + `<g transform="translate(-4 11) scale(0.9)">${f('M8 260V118Q8 86 34 80H66Q92 86 92 118V260Z', COR.azul, 2.6) + c('M20 100Q26 92 32 100Q26 98 22 106ZM70 104Q77 95 84 103Q77 101 73 110ZM16 114Q22 108 28 114Q22 112 18 119Z', COR.menta) + f('M36 80L50 98 64 80 70 86 56 106H44L30 86Z', '#5b7fd6', 2) +
    g('cabeca', 50, 88, g('orelha', 28, 32, f('M27 30Q10 14 7 33Q6 50 19 58Q27 50 30 40Z', '#b5651d', 2.4)) + g('orelha outra', 72, 32, f('M73 30Q90 14 93 33Q94 50 81 58Q73 50 70 40Z', '#b5651d', 2.4)) + f('M50 13Q75 13 77 40Q79 58 71 71Q63 85 50 85Q37 85 29 71Q21 58 23 40Q25 13 50 13Z', COR.caramelo, 2.6) +
    f('M50 50Q57 50 60 56Q71 58 68 70Q63 82 50 82Q37 82 32 70Q29 58 40 56Q43 50 50 50Z', '#ffe2b8', 2) + g('lingua', 50, 73, f('M43 72Q50 76 57 72L56 86Q50 94 45 86Z', COR.rosa, 2) + t('M50.500 77V86', 1.3)) + t('M36 67Q43 75 50 70Q57 75 64 67M50 70V64', 2.2) + f('M43 56Q50 52 57 56Q57 64 50 65Q43 64 43 56Z', COR.preto, 1.5) + c('M46 57Q49 55.500 51 56.500L49 59Z', COR.branco) +
    g('oculos', 50, 42, f('M20 36Q35 32 47 37Q50 35 53 37Q65 32 80 36L79 41Q77 54 65 54Q55 54 53 43Q50 41 47 43Q45 54 35 54Q23 54 21 41Z', COR.magenta, 2.3) + c('M25 39.500Q35 37 44 40.500Q42 50.500 35 50.500Q27 50.500 25 39.500ZM56 40.500Q65 37 75 39.500Q73 50.500 65 50.500Q58 50.500 56 40.500Z', COR.preto) + c('M29 40L33 39.500 30 47.500 28 45ZM60 40L64 39.500 61 47.500 59 45Z', COR.branco)) +
    t('M38 66L38.200 66.100M41 63L41.200 63.100M62 66L62.200 66.100M59 63L59.200 63.100', 1.9) + g('topete', 40, 24, f('M27 27Q22 8 40 5Q62 -3 74 6Q83 14 73 20Q76 13 68 13Q74 22 64 25Q48 20 27 27Z', '#3a2230', 2.4) + t('M34 20Q38 10 54 9M42 20Q48 14 60 15', 1.6, '#8d5a78'))) + f('M52 88L44 97H49.500L47 105L56 95H50.500Z', COR.sol, 1.6)}</g>`

  const lentes = (x: number, y: number, cor: string) => `<g transform="translate(${x} ${y})">${f('M-30 -7Q-15 -11 -3 -6Q0 -8 3 -6Q15 -11 30 -7L29 -2Q27 11 15 11Q5 11 3 0Q0 -2 -3 0Q-5 11 -15 11Q-27 11 -29 -2Z', cor, 2.3)}${c('M-25 -3.500Q-15 -6 -6 -2.500Q-8 7.500 -15 7.500Q-23 7.500 -25 -3.500ZM6 -2.500Q15 -6 25 -3.500Q23 7.500 15 7.500Q8 7.500 6 -2.500Z', COR.preto)}${c('M-21 -3L-17 -3.500 -20 4.500 -22 2ZM10 -3L14 -3.500 11 4.500 9 2Z', COR.branco)}</g>`

  const piramide = () => c(bola(66, 21, 11), COR.sol) + t('M4 20H22M10 25H30', 2, COR.rosa) + c('M-80 78Q20 60 90 74T220 76V240H-80Z', '#e08a2e') +
    `<g transform="translate(-3 13) scale(0.86)">${g('respira', 50, 90, f('M46 8L94 88H4Z', COR.sol, 2.8) + c('M46 9.500L92 87H62Z', COR.caramelo) + t('M46 8L62 88', 2) + t('M38 22H52M31 34H56M24 46H59M17 58H61M11 71H64M58 34L64 37M62 48L72 50M65 62L79 64M66 75L87 76M42 34V46M31 46V58M50 58V71M26 71V87M46 71V87M36 58V71', 1.3) + t('M34 74Q46 80 57 70', 2.8) + t('M56 67.500Q59 68 59.500 71', 2) + g('desce', 45, 52, lentes(45, 52, COR.magenta)))}</g>` + g('pesca', 70, 80, t('M67 84Q80 52 90 13', 4.6) + t('M67 84Q80 52 90 13', 1.9, COR.magenta) + t('M66 87L72 71', 6.4) + t('M66.500 85.500L71.500 72.500', 3.4, COR.caramelo) + f(bola(76.500, 70, 3.6), COR.branco, 1.8) +
      g('fisgado', 90, 13, t('M90 13V43', 1.3) + f('M90 60L98 72Q90 68 82 72Z', COR.menta, 2) + f('M96 49L101 56 95 57Z', COR.menta, 1.6) + f('M90 38Q101 50 90 64Q79 50 90 38Z', COR.menta, 2.2) + t('M85.500 51.500Q90 54.500 94.500 51.500M88 57.500L90 59.500 92 57.500', 1.4) + f(bola(87.800, 46.500, 2.1), COR.branco, 1.2) + c(bola(88.100, 46.500, 0.9), COR.preto)) +
      f('M61 77Q61 71 67 71L75 74Q78 76 75 79L68 83Q61 83 61 77Z', COR.sol, 2.1) + t('M68 75.500L73 77', 1.3)) + c('M-80 90Q30 80 100 88T220 88V240H-80Z', COR.laranja) + t('M12 95Q22 92 32 95M62 94Q74 91 86 94', 1.6, '#e08a2e')

  const coracao = () => t('M12 18Q8 24 12 30M88 20Q93 26 89 32M8 60Q4 64 7 70', 2.2, COR.branco) + g('bate', 50, 60, f('M50 95Q8 66 7 38Q8 14 30 12Q44 12 50 25Q56 12 70 12Q92 14 93 38Q92 66 50 95Z', COR.magenta, 2.9) + c('M16 36Q17 21 31 19.500Q24 25 22 38Z', '#ff8cc6') +
    f('M50 25L45 33 54 39 47 47 L50 50 58 39 50 33Z', COR.preto, 1.2) + t('M38 77Q50 66 62 77', 2.8) + t('M44 81.500Q50 78.500 56 81.500', 1.6) + `<g transform="rotate(-24 76 68)">${f('M66 64H86V72H66Z', '#ffe2b8', 1.6)}${t('M73 66.500V69.500M76 66.500V69.500M79 66.500V69.500', 1.3)}</g>` + g('oculos', 50, 50, lentes(50, 50, COR.preto))) + g('pinga', 28, 62, f('M28 61C23 70 23 77 28.500 77S34 70 28 61Z', COR.menta, 1.8)) + g('pinga outra', 70, 61, f('M69 61C65 68 65 74 69.500 74S74 68 69 61Z', COR.menta, 1.8))

  const gaviao = () => t('M4 22Q10 18 16 22Q22 18 28 22M74 14Q79 10 84 14Q89 10 94 14', 2.2) + g('asa', 26, 98, f('M30 78Q10 74 -4 92L-10 260H40Z', '#6b3f22', 2.6) + t('M4 92L0 110M14 88L11 108', 1.6)) + g('asa outra', 74, 98, f('M70 78Q90 74 104 92L110 260H60Z', '#6b3f22', 2.6) + t('M96 92L100 110M86 88L89 108', 1.6)) + f('M28 80H72L78 260H22Z', '#ffe2b8', 2.4) + t('M36 90L40 95 44 90M50 90L54 95 58 90M43 99L47 104 51 99', 1.8) +
    g('cabeca', 50, 86, f('M50 14L56 4 58 13 67 5 67 16 78 13Q86 30 82 52Q80 74 66 86L60 82 54 92 50 85 45 92 40 82 34 86Q20 74 18 52Q14 30 24 15L33 18 34 7 42 14 44 5Z', '#8f5530', 2.8) + c('M24 50Q26 74 38 80Q32 64 36 54ZM76 50Q74 74 62 80Q68 64 64 54Z', '#ffe2b8') + t('M42 21Q50 17 58 21M45 26Q50 24 55 26', 1.5) +
    g('bico', 50, 52, f('M36 54Q50 43 64 54Q66 63 57 66Q55 80 47 82Q48 74 43 67Q34 64 36 54Z', COR.sol, 2.4) + t('M37 58Q45 64 57 66M45 54.500L45.400 54.800M55 54.500L55.400 54.800', 1.9)) + g('oculos', 50, 41, lentes(50, 41, COR.azul)) + t('M20 31L42 36M80 31L58 36', 3.4))

  const onigiri = () => g('gira lento', 50, 54, Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832, p = (q: number) => `${n(50 + Math.cos(a + q) * 190)} ${n(54 + Math.sin(a + q) * 190)}`; return c(`M50 54L${p(-0.13)}L${p(0.13)}Z`, '#dd8ccf') }).join('')) +
    g('pula', 50, 92, f('M50 9Q61 9 67 20L91 68Q99 90 76 92H24Q1 90 9 68L33 20Q39 9 50 9Z', COR.branco, 2.9) + t('M44 17L47 18.500M56 20L58 17.500M24 60L27 62M76 57L73 59M20 74L23 73M50 26V29', 1.7, '#d8cbbd') + f('M34 64H66V92H34Z', '#1d3d33', 2.3) + t('M40 70V88M47 70V80M58 72V88', 1.2, '#4d7d6d') + t('M42 57Q50 64 58 57', 2.6) + c(bola(24, 56, 5, 3) + bola(76, 56, 5, 3), COR.rosa) + g('oculos', 50, 43, lentes(50, 43, COR.magenta)) + f('M31 25L69 25 71 32 29 32Z', COR.branco, 2) + c(bola(50, 28.5, 3), '#e2262f') + t('M71 28Q79 26 82 33M71 30Q77 32 77 39', 2))

  const faraos = () => {
    const pele = '#c9803f'
    const colar = (cor: string) => f('M4 128V104Q20 90 50 90T96 104V300H4Z', cor, 2.8) + c('M20 97Q50 120 80 97L74 93Q50 106 26 93Z', COR.sol) + t('M20 97Q50 120 80 97M26 93Q50 106 74 93', 1.8)
    const rosto = f('M29 42Q29 82 50 84Q71 82 71 42Q71 26 50 26T29 42Z', pele, 2.6)
    const rainha = g('cabeca outra', 50, 96, f('M50 6Q12 6 12 48V94Q24 99 34 94V60H66V94Q76 99 88 94V48Q88 6 50 6Z', '#3a2431', 2.8) + rosto + c('M28 44Q30 24 50 24T72 44Q60 33 50 33T28 44Z', '#3a2431') + f('M13 36Q50 20 87 36L88 44Q50 28 12 44Z', COR.sol, 2.2) + f('M50 6Q43 16 50 28Q57 16 50 6Z', COR.menta, 2) + g('desce', 50, 52, lentes(50, 52, COR.azul)) + f('M42 72Q46 68 50 70Q54 68 58 72Q50 80 42 72Z', COR.magenta, 1.8) + f(bola(23, 74, 5), COR.sol, 2) + f(bola(77, 74, 5), COR.sol, 2))
    const farao = g('cabeca', 50, 96, f('M50 4Q18 4 14 40L4 90Q18 100 33 92L31 56H69L67 92Q82 100 96 90L86 40Q82 4 50 4Z', COR.sol, 2.8) + t('M15 46L29 50M12 58L30 62M9 70L31 74M7 82L32 86M85 46L71 50M88 58L70 62M91 70L69 74M93 82L68 86M36 8L40 22M64 8L60 22', 4.6, COR.azul) + rosto + f('M27 38Q50 20 73 38L72 30Q50 12 28 30Z', COR.azul, 2.2) + f('M46 24Q40 12 50 4Q60 12 54 24Z', COR.magenta, 2) + t('M40 73Q51 80 62 71', 2.4) + f('M44 84H56L54 104Q50 108 46 104Z', COR.azul, 2.2) + t('M45 90H55M46 97H54', 1.4) + g('oculos', 50, 50, lentes(50, 50, COR.magenta)))
    return c('M-80 74Q20 60 90 70T220 72V300H-80Z', '#ffad55') + `<g transform="translate(39 8) scale(0.64)">${colar(COR.menta)}${rainha}</g><g transform="translate(-4 3) scale(0.68)">${colar(COR.branco)}${farao}</g>`
  }

  function gelo(x: number, y: number, a: number) { return `<g transform="translate(${x} ${y}) rotate(${a})">${f('M-7 -7H7V7H-7Z', '#e8fbf7', 1.6)}${t('M-3.500 -3.500H1M-3.500 -3.500V0', 1.3, COR.azul)}</g>` }
  function limao(x: number, y: number, r: number) { return f(bola(x, y, r), '#3f9e62', 1.9) + c(bola(x, y, r * 0.8), COR.branco) + Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283, p = (g: number, q: number) => `${n(x + Math.cos(g) * r * q)} ${n(y + Math.sin(g) * r * q)}`; return c(`M${p(a + 0.45, 0.12)}L${p(a + 0.1, 0.7)}Q${p(a + 0.45, 0.8)} ${p(a + 0.8, 0.7)}Z`, '#8fd77f') }).join('') }
  const drinque = () => c('M-40 92Q50 82 140 92V240H-40Z', '#2a4693') + f('M60 60L72 10 76 11 65 60Z', COR.magenta, 1.8) +
    g('balanca', 40, 60, `<g transform="rotate(-24 34 22)">${f('M33 20L35 20 37 62 35 62Z', COR.caramelo, 1.4)}${f('M10 26Q14 6 34 5Q54 6 58 26Q50 22 46 27Q40 21 34 27Q28 21 22 27Q17 22 10 26Z', COR.laranja, 2)}${t('M34 5Q22 12 22 27M34 5Q46 12 46 27M34 5V27', 1.4)}</g>`) +
    f('M22 40H78L72 88Q71 93 66 93H34Q29 93 28 88Z', '#d9f5ef', 2.6) + c('M24.800 51H75.200L70.800 86Q70 90.500 66 90.500H34Q30 90.500 29.200 86Z', COR.menta) + g('boia', 40, 57, gelo(40, 57, 14)) + g('boia outro', 58, 62, gelo(58, 62, -18)) + limao(44, 76, 9.5) + limao(61, 80, 7.5) + t('M27.500 46L31.500 80', 2.2, COR.branco) + limao(79, 40, 12) + t('M22 40H70', 2.6) + g('oculos', 48, 58, `<g transform="translate(48 59) scale(0.72)">${lentes(0, 0, COR.magenta)}</g>`) + t('M40 74Q50 82 59 73', 2.6)

  const milho = () => {
    let graos = ''
    for (let y = 0; y < 12; y++) for (let x = -3; x <= 3; x++) { const m = 14 * Math.sqrt(1 - ((y - 6.4) / 8.2) ** 2) / 3.1; if (y > 1 || Math.abs(x) < 3) graos += f(bola(x * m, -36 + y * 5.6 + Math.abs(x) * 0.5, m * 0.52, 2.9), (x + y) % 5 ? COR.sol : '#ffd45e', 1.1) }
    return `<g transform="translate(51 50) rotate(24)">${f('M-2.500 28H2.500V56H-2.500Z', COR.caramelo, 1.8)}${f('M0 -44Q17 -38 17 0Q17 30 0 34Q-17 30 -17 0Q-17 -38 0 -44Z', '#e8930c', 2.6)}${graos}${f('M-1 38Q-30 34 -27 -4Q-12 6 -1 38Z', '#58b36b', 2.2)}${f('M1 38Q31 36 30 -10Q12 4 1 38Z', '#58b36b', 2.2)}${f('M0 40Q-15 30 -9 8Q8 20 0 40Z', '#8fd77f', 2)}${t('M-22 6Q-10 18 -3 33M25 2Q12 16 4 33', 1.3)}</g>` + g('oculos', 58, 38, `<g transform="translate(58 38) rotate(8) scale(0.66)">${lentes(0, 0, COR.magenta)}</g>`) + t('M46 54Q53 61 60 56', 2.4) + t('M16 22Q12 16 17 11M24 17Q20 11 25 6M85 66Q90 71 87 77', 2, COR.branco)
  }

  const pix = () => g('mao', 40, 100, `<g transform="rotate(10 50 50)">${f('M30 8Q30 3 35 3H67Q72 3 72 8V92Q72 97 67 97H35Q30 97 30 92Z', COR.preto, 2.6)}${f('M34 13H68V84H34Z', COR.menta, 1.8)}${c('M34 13H52L34 46Z', '#d9f5ef')}${t('M46 8H56', 2, COR.branco)}${f(bola(51, 44, 13), COR.sol, 2.2)}${t('M44.500 44.500L49.500 49.500 58 39', 3.6)}${f('M40 66H62V74H40Z', COR.magenta, 1.8)}${t('M47 90.500H55', 2.2, COR.branco)}</g>` + f('M8 96Q6 74 20 64L34 55Q40 53 40 58Q39 62 32 67L36 70Q42 76 37 84L30 104H8Z', COR.caramelo, 2.4) + t('M32 67Q27 71 26 77', 1.8)) + g('pisca', 50, 50, t('M80 20Q88 17 91 9M85 31Q93 32 98 28M20 26Q13 22 11 14M17 37Q9 37 4 32', 2.4, COR.branco))

  const LISTA: Record<Desenho, [() => string, string]> = { pix: [pix, COR.lilas], piramide: [piramide, COR.roxo], coracao: [coracao, COR.azul], gaviao: [gaviao, COR.laranja], onigiri: [onigiri, COR.lilas], faraos: [faraos, COR.rosa], milho: [milho, COR.roxo], drinque: [drinque, COR.azul],  sol: [() => sol(false), COR.lilas], kombi: [kombi, COR.rosa], caramelo: [caramelo, COR.magenta], solTriste: [() => sol(true), COR.magenta] }
  return {
    fundo: (k: Desenho) => LISTA[k][1],
    svg: (k: Desenho, encaixe = 'xMidYMid meet', vivo = false) => `<svg class="arte ${vivo ? 'vivo' : ''}" viewBox="0 0 100 100" preserveAspectRatio="${encaixe}" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" style="overflow:visible">${LISTA[k][0]()}</svg>`,
  }
})()
