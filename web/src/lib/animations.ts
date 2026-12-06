/*
 * Sistema de animaciones del prototipo (PROMPT_CLAUDE_CODE.md §2), con la Web Animations API.
 *
 * Los elementos se marcan con data-anim="tipo", y opcionalmente data-delay="ms", data-dur="ms" y
 * data-dir="rev". Las entradas (reveal, rise, zoom) se crean en pausa con fill "both" y arrancan la
 * primera vez que el elemento entra en pantalla. Las demás corren en bucle desde que se montan.
 * Cada elemento se prepara una sola vez: setupAnimations() se puede llamar después de cada render.
 */

export const EASE = 'cubic-bezier(.2,.7,.2,1)'

const prepared = new WeakSet<Element>()
const entrances = new WeakMap<Element, Animation>()
let observer: IntersectionObserver | null = null

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const anim = entrances.get(e.target)
          if (e.isIntersecting && anim) {
            anim.play()
            observer?.unobserve(e.target)
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
  }
  return observer
}

const infinite = { iterations: Infinity }

function prepare(el: HTMLElement) {
  const type = el.dataset.anim
  const delay = Number(el.dataset.delay ?? 0)
  const dur = Number(el.dataset.dur ?? 0)

  switch (type) {
    case 'reveal':
    case 'rise':
    case 'zoom': {
      const keyframes =
        type === 'zoom'
          ? [
              { opacity: 0, transform: 'scale(1.1)', clipPath: 'inset(10% 8% 10% 8% round 28px)' },
              { opacity: 1, transform: 'scale(1)', clipPath: 'inset(0% 0% 0% 0% round 0px)' },
            ]
          : type === 'rise'
            ? [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }]
            : [
                { opacity: 0, transform: 'translateY(42px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ]
      const duration = type === 'zoom' ? 1400 : type === 'rise' ? 1100 : 950
      const anim = el.animate(keyframes, { duration, delay, easing: EASE, fill: 'both' })
      anim.pause()
      // "rise" empieza escondido debajo del recorte (overflow: hidden) de su contenedor: el
      // observador nunca lo vería entrar, así que se observa al contenedor
      const target = type === 'rise' && el.parentElement ? el.parentElement : el
      entrances.set(target, anim)
      getObserver().observe(target)
      break
    }
    case 'marquee': {
      const anim = el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], {
        duration: dur || 40000,
        ...infinite,
        direction: el.dataset.dir === 'rev' ? 'reverse' : 'normal',
      })
      // Al pasar el mouse, la cinta baja a un cuarto de la velocidad
      el.addEventListener('mouseenter', () => anim.updatePlaybackRate(0.25))
      el.addEventListener('mouseleave', () => anim.updatePlaybackRate(1))
      break
    }
    case 'sheet':
      el.animate(
        [
          { transform: 'translateY(60px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 480, easing: EASE },
      )
      break
    case 'kenburns':
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }], {
        duration: 18000,
        ...infinite,
        direction: 'alternate',
        easing: 'ease-in-out',
      })
      break
    case 'float':
      el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }], {
        duration: dur || 3200,
        ...infinite,
        direction: 'alternate',
        easing: 'ease-in-out',
      })
      break
    case 'shimmer':
      el.animate([{ backgroundPosition: '0% 50%' }, { backgroundPosition: '200% 50%' }], {
        duration: 3200,
        ...infinite,
      })
      break
    case 'pulse':
      el.animate(
        [
          { transform: 'scale(1)', opacity: 0.85 },
          { transform: 'scale(2.6)', opacity: 0 },
        ],
        { duration: 1800, ...infinite, easing: 'ease-out' },
      )
      break
    case 'spin':
      el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 26000,
        ...infinite,
      })
      break
    case 'wiggle':
      el.animate(
        [
          { transform: 'rotate(0)', offset: 0 },
          { transform: 'rotate(-14deg)', offset: 0.06 },
          { transform: 'rotate(12deg)', offset: 0.12 },
          { transform: 'rotate(-6deg)', offset: 0.18 },
          { transform: 'rotate(0)', offset: 0.24 },
          { transform: 'rotate(0)', offset: 1 },
        ],
        { duration: 3200, ...infinite },
      )
      break
  }
}

/** Prepara los [data-anim] nuevos y fuerza la reproducción de los videos (muteados). */
export function setupAnimations(motion: boolean) {
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => {
    if (prepared.has(v)) return
    prepared.add(v)
    v.muted = true
    v.play().catch(() => {})
  })
  if (!motion) return
  document.querySelectorAll<HTMLElement>('[data-anim]').forEach((el) => {
    if (prepared.has(el)) return
    prepared.add(el)
    prepare(el)
  })
}

/** Parallax: translate3d(0, (centro del padre − centro de la pantalla) × factor, 0). */
export function updateParallax() {
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    const parent = el.parentElement
    if (!parent) return
    const r = parent.getBoundingClientRect()
    const factor = Number(el.dataset.parallax)
    el.style.transform = `translate3d(0,${(r.top + r.height / 2 - window.innerHeight / 2) * factor}px,0)`
  })
}
