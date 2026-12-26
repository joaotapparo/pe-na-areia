import { COR } from './arte'
import { reais } from './texto'

export const calmo = matchMedia('(prefers-reduced-motion: reduce)')

export const animar = (el: Element | null | undefined, quadros: Keyframe[], ms: number, extra: KeyframeAnimationOptions = {}) =>
  calmo.matches || !el ? null : el.animate(quadros, { duration: ms, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)', ...extra })

export const pular = (el: Element | null | undefined) =>
  animar(el, [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-5deg) scale(1.08)', offset: 0.35 }, { transform: 'translateY(3%) rotate(2deg) scale(0.98)', offset: 0.7 }, { transform: 'none' }], 460, { easing: 'ease-out' })

export const tremer = (el: Element | null | undefined) => animar(el, [0, -10, 9, -7, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 340, { easing: 'linear' })

export function contar(el: Element, de: number, ate: number, ms = 750) {
  if (de === ate || calmo.matches) return
  const t0 = performance.now()
  const passo = (t: number) => {
    const u = Math.max(0, Math.min(1, (t - t0) / ms))
    el.textContent = reais(Math.round(de + (ate - de) * (1 - (1 - u) ** 4)))
    if (u < 1 && el.isConnected) requestAnimationFrame(passo)
  }
  el.textContent = reais(de)
  requestAnimationFrame(passo)
  animar(el, [{ transform: 'scale(0.86) rotate(-2deg)' }, { transform: 'none' }], 520)
}

export function cortar() {
  if (calmo.matches) return
  document.getElementById('corte')?.remove()
  const c = document.createElement('div')
  c.id = 'corte'
  c.innerHTML = '<i></i><i></i><i></i><i></i>'
  document.body.append(c)
  setTimeout(() => c.remove(), 900)
}

export function confete(onde: Element | null) {
  if (calmo.matches || !onde) return
  const cores = [COR.rosa, COR.sol, COR.menta, COR.magenta, COR.azul, COR.branco]
  for (let i = 0; i < 46; i++) {
    const e = document.createElement('i')
    const a = Math.random() * Math.PI * 2
    const d = 160 + Math.random() * Math.min(innerWidth, 900) * 0.5
    e.className = 'papel'
    e.style.cssText = `background:${cores[i % 6]};width:${8 + Math.random() * 12}px;height:${8 + Math.random() * 16}px`
    onde.append(e)
    const x = Math.cos(a) * d
    const y = Math.sin(a) * d * 0.8 - 90
    const g = Math.random() * 900 - 450
    e.animate(
      [
        { transform: 'translate(0, 0) scale(0)' },
        { transform: `translate(${x}px, ${y}px) rotate(${g}deg) scale(1)`, offset: 0.4, easing: 'ease-in' },
        { transform: `translate(${x * 1.25}px, ${y + innerHeight * 0.7}px) rotate(${g * 2.4}deg) scale(0.9)`, opacity: 1 },
      ],
      { duration: 1500 + Math.random() * 900, delay: 260, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)', fill: 'both' },
    )
  }
}

export function voarMoedas(li: Element): Promise<void> {
  const de = li.querySelector('.dupla > :first-child')
  const para = li.querySelector('.dupla > :last-child')
  if (calmo.matches || !de || !para) return Promise.resolve()
  const a = de.getBoundingClientRect()
  const b = para.getBoundingClientRect()
  const dx = b.left + b.width / 2 - a.left - a.width / 2
  for (let i = 0; i < 6; i++) {
    const m = document.createElement('b')
    m.className = 'moeda'
    m.textContent = 'R$'
    m.style.cssText = `left:${a.left + a.width / 2 - 19}px;top:${a.top + a.height / 2 - 19}px`
    document.body.append(m)
    m.animate(
      [
        { transform: 'translate(0, 0) scale(0.3)' },
        { transform: `translate(${dx / 2}px, ${-70 - i * 9}px) rotateY(540deg) scale(1.15)`, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { transform: `translate(${dx}px, 0) rotateY(1080deg) scale(0.5)` },
      ],
      { duration: 560, delay: i * 65, easing: 'cubic-bezier(0.1, 0.5, 0.5, 1)', fill: 'both' },
    ).onfinish = () => {
      m.remove()
      if (i % 2) pular(para.firstElementChild)
    }
  }
  animar(de.firstElementChild, [{ transform: 'none' }, { transform: 'scale(0.86) rotate(-6deg)' }, { transform: 'none' }], 400)
  return new Promise((r) => setTimeout(r, 980))
}

export function crescerDe(a: DOMRect, q: Element | null) {
  if (!q) return
  const b = q.getBoundingClientRect()
  animar(q, [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], 520, { easing: 'cubic-bezier(0.2, 1.15, 0.3, 1)' })
}
