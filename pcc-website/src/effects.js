// Efek gerak: splash screen, judul mengetik, partikel, tilt 3D, dan efek klik.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

// Pengaturan yang mudah diubah (milidetik)
const SPLASH_DURATION = 4800
const TYPE_SPEED = 85
const DELETE_SPEED = 40
const HOLD_FULL = 2200

// Titik-titik yang bergerak dan saling terhubung
function particles(canvas, count, isActive = () => true) {
  if (!canvas || reduceMotion) return () => {}
  const ctx = canvas.getContext('2d')
  let width = 0, height = 0, frame = 0, visible = true
  const dots = Array.from({ length: count }, () => ({
    x: Math.random(), y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0008, vy: (Math.random() - 0.5) * 0.0008,
  }))
  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  const draw = () => {
    frame = requestAnimationFrame(draw)
    if (!visible || !isActive()) return
    ctx.clearRect(0, 0, width, height)
    dots.forEach((dot, i) => {
      dot.x = (dot.x + dot.vx + 1) % 1
      dot.y = (dot.y + dot.vy + 1) % 1
      ctx.fillStyle = 'rgba(155,208,255,.75)'
      ctx.beginPath()
      ctx.arc(dot.x * width, dot.y * height, 1.6, 0, Math.PI * 2)
      ctx.fill()
      for (let j = i + 1; j < dots.length; j++) {
        const dx = (dot.x - dots[j].x) * width
        const dy = (dot.y - dots[j].y) * height
        const distance = Math.hypot(dx, dy)
        if (distance < 110) {
          ctx.strokeStyle = `rgba(117,186,255,${0.22 * (1 - distance / 110)})`
          ctx.beginPath()
          ctx.moveTo(dot.x * width, dot.y * height)
          ctx.lineTo(dots[j].x * width, dots[j].y * height)
          ctx.stroke()
        }
      }
    })
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe(canvas)
  window.addEventListener('resize', resize)
  resize()
  draw()
  return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize) }
}

function splash(onDone) {
  const element = document.querySelector('#splash')
  if (!element) return onDone()
  const stop = particles(element.querySelector('canvas'), 70)
  const page = document.querySelector('#app')
  document.documentElement.classList.add('splash-open')
  page.inert = true
  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    element.classList.add('is-leaving')
    document.documentElement.classList.remove('splash-open')
    page.inert = false
    window.setTimeout(() => { stop(); element.remove() }, 950)
    window.setTimeout(onDone, 450)
  }
  element.querySelector('#splashSkip').addEventListener('click', close)
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape') close() })
  window.setTimeout(close, reduceMotion ? 1500 : SPLASH_DURATION)
}

function typewriter() {
  const lines = [...document.querySelectorAll('[data-type]')]
  if (!lines.length || reduceMotion) return () => {}
  lines.forEach((line) => { line.textContent = '' })
  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))
  const focus = (line) => lines.forEach((item) => item.classList.toggle('has-caret', item === line))
  return async () => {
    for (;;) {
      for (const line of lines) {
        focus(line)
        for (let i = 1; i <= line.dataset.type.length; i++) {
          line.textContent = line.dataset.type.slice(0, i)
          await wait(TYPE_SPEED)
        }
        await wait(250)
      }
      await wait(HOLD_FULL)
      for (const line of [...lines].reverse()) {
        focus(line)
        for (let i = line.textContent.length - 1; i >= 0; i--) {
          line.textContent = line.dataset.type.slice(0, i)
          await wait(DELETE_SPEED)
        }
      }
      await wait(500)
    }
  }
}

function scrollProgress() {
  const bar = document.createElement('div')
  bar.className = 'scroll-progress'
  document.body.append(bar)
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`
  }
  window.addEventListener('scroll', update, { passive: true })
  update()
}

// Kartu miring mengikuti kursor (hanya perangkat dengan mouse)
function tilt() {
  if (!finePointer || reduceMotion) return
  const attach = (area, target, strength, base = '') => {
    area.addEventListener('pointermove', (event) => {
      const box = area.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width - 0.5
      const y = (event.clientY - box.top) / box.height - 0.5
      target.style.transition = 'transform .12s'
      target.style.transform = `perspective(800px) rotateX(${-y * strength}deg) rotateY(${x * strength}deg) ${base}`
      target.style.setProperty('--mx', `${(x + 0.5) * 100}%`)
      target.style.setProperty('--my', `${(y + 0.5) * 100}%`)
    })
    area.addEventListener('pointerleave', () => {
      target.style.transition = ''
      target.style.transform = ''
    })
  }
  const visual = document.querySelector('.hero-visual')
  if (visual) attach(visual, visual.querySelector('.visual-card'), 22, 'rotate(3deg)')
  document.querySelectorAll('.program-card').forEach((card) => attach(card, card, 12))
}

// Gelombang dan percikan di titik yang diklik
function clickEffects() {
  if (reduceMotion) return
  const targets = 'a, button, .program-card, .activity-row, .member-card, .visual-card, .float-chip'
  document.addEventListener('click', (event) => {
    const hit = event.target.closest(targets)
    if (!hit || (!event.clientX && !event.clientY)) return
    // di dalam lightbox efek ditempel ke dialog agar tidak tertutup
    const layer = hit.closest('dialog[open]') || document.body
    const burst = document.createElement('span')
    burst.className = 'burst'
    burst.style.left = `${event.clientX}px`
    burst.style.top = `${event.clientY}px`
    burst.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('')
    layer.append(burst)
    window.setTimeout(() => burst.remove(), 700)
  })
}

function ticker() {
  const track = document.querySelector('.ticker-track')
  if (!track || reduceMotion) return
  const items = track.innerHTML
  track.innerHTML = `<div class="ticker-group">${items}</div><div class="ticker-group" aria-hidden="true">${items}</div>`
  track.classList.add('is-moving')
}

export function initEffects() {
  const startTyping = typewriter()
  splash(startTyping)

  const hero = document.querySelector('.hero')
  if (hero) {
    const canvas = document.createElement('canvas')
    canvas.className = 'hero-particles'
    canvas.setAttribute('aria-hidden', 'true')
    hero.prepend(canvas)
    particles(canvas, window.innerWidth < 700 ? 30 : 65)
  }

  ticker()
  scrollProgress()
  tilt()
  clickEffects()
}
