// Section Visi & Misi
// - Kartu awalnya tertutup, lalu otomatis terbuka (flip 3D + efek boom) saat di-scroll ke tampilan
// - Klik / Enter / Spasi pada kartu untuk membalik lagi
// - Background: foto berparalaks, aurora, grid yang menyala mengikuti kursor, dan jaringan titik interaktif
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const twoColumns = window.matchMedia('(min-width: 861px)')

// Pengaturan yang mudah diubah (milidetik)
const FLIP_MS = 1150          // harus sama dengan durasi transition .vmx-flip di visimisi.css
const BOOM_AT = 0.4           // boom muncul di % durasi flip (saat kartu "menghantam" terbuka)
const STAGGER = 480           // jeda antara kartu Visi dan Misi (hanya tampilan 2 kolom)

const COLORS = ['#ffffff', '#d6ecff', '#9bd0ff', '#64b5ff', '#3a9bf0', '#ffd36b']
const rand = (min, max) => min + Math.random() * (max - min)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function initVisiMisi() {
  const section = document.querySelector('#visi-misi')
  if (!section) return

  const stage = section.querySelector('#vmxStage')
  const bg = section.querySelector('.vmx-bg')
  const cards = [...section.querySelectorAll('.vmx-card')]

  // Jika pengguna meminta gerak dikurangi: kartu langsung terbuka, tanpa animasi.
  if (reduceMotion) return

  section.classList.add('is-armed')
  cards.forEach((card) => {
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.setAttribute('aria-expanded', 'false')
  })

  const fx = createCanvasEngine(section, bg)
  const states = new Map(cards.map((card) => [card, { open: false, manualClosed: false, timers: [] }]))

  const later = (state, ms, fn) => {
    const id = window.setTimeout(fn, ms)
    state.timers.push(id)
  }
  const clearTimers = (state) => { state.timers.forEach(window.clearTimeout); state.timers = [] }

  // ---------- Buka / tutup kartu ----------
  function openCard(card, delay = 0, { boom = true } = {}) {
    const state = states.get(card)
    clearTimers(state)
    state.open = true
    state.manualClosed = false
    later(state, delay, () => {
      card.classList.add('is-open', 'is-flipping')
      card.setAttribute('aria-expanded', 'true')
      if (boom) {
        later(state, FLIP_MS * BOOM_AT, () => {
          const cardBox = card.getBoundingClientRect()
          const sectionBox = section.getBoundingClientRect()
          fx.boom(
            cardBox.left - sectionBox.left + cardBox.width / 2,
            cardBox.top - sectionBox.top + cardBox.height / 2,
            Math.min(1.35, 0.55 + cardBox.width / 560)
          )
          card.classList.add('is-boom')
          stage.classList.remove('is-shake')
          void stage.offsetWidth // mulai ulang animasi getar
          stage.classList.add('is-shake')
          later(state, 520, () => stage.classList.remove('is-shake'))
          later(state, 1000, () => card.classList.remove('is-boom'))
        })
      }
      later(state, FLIP_MS, () => card.classList.remove('is-flipping'))
    })
  }

  function closeCard(card, { manual = false } = {}) {
    const state = states.get(card)
    clearTimers(state)
    state.open = false
    state.manualClosed = manual
    card.classList.remove('is-boom')
    card.classList.remove('is-open')
    card.setAttribute('aria-expanded', 'false')
    if (manual) {
      card.classList.add('is-flipping')
      later(state, FLIP_MS, () => card.classList.remove('is-flipping'))
    } else {
      card.classList.remove('is-flipping')
    }
  }

  const toggle = (card) => {
    const state = states.get(card)
    if (state.open) closeCard(card, { manual: true })
    else openCard(card, 0)
  }

  cards.forEach((card) => {
    card.addEventListener('click', () => toggle(card))
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        toggle(card)
      }
    })
  })

  // ---------- Otomatis terbuka saat kartu masuk layar ----------
  // Jika splash screen masih tampil (mis. membuka #visi-misi langsung), tunggu dulu.
  const whenReady = (fn) => {
    if (!document.documentElement.classList.contains('splash-open')) return fn()
    window.setTimeout(() => whenReady(fn), 300)
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const card = entry.target
      const state = states.get(card)
      if (!entry.isIntersecting) {
        // Sudah keluar layar: tutup lagi diam-diam agar animasi muncul lagi saat di-scroll kembali.
        if (state.open || state.manualClosed || state.timers.length) closeCard(card)
        state.manualClosed = false
        return
      }
      const enough = entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= window.innerHeight * 0.55
      if (enough && !state.open && !state.manualClosed) {
        const delay = twoColumns.matches ? cards.indexOf(card) * STAGGER : 0
        state.open = true // tandai agar tidak dijadwalkan dua kali
        whenReady(() => { if (state.open) openCard(card, delay) })
      }
    })
  }, { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: '0px 0px -6% 0px' })
  cards.forEach((card) => observer.observe(card))

  // ---------- Kartu miring mengikuti kursor ----------
  if (finePointer) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const box = card.getBoundingClientRect()
        const x = (event.clientX - box.left) / box.width - 0.5
        const y = (event.clientY - box.top) / box.height - 0.5
        card.classList.add('is-hovering')
        card.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`)
        card.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`)
        card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`)
        card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`)
      })
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-hovering')
        card.style.removeProperty('--rx')
        card.style.removeProperty('--ry')
      })
    })
  }
}

// ======================================================================
// Mesin canvas: jaringan titik di background + partikel boom di atas kartu
// ======================================================================
function createCanvasEngine(section, bg) {
  const net = section.querySelector('.vmx-canvas')
  const fxCanvas = section.querySelector('.vmx-fx')
  const netCtx = net.getContext('2d')
  const fxCtx = fxCanvas.getContext('2d')

  let width = 0
  let height = 0
  let frame = 0
  let running = false
  let dots = []
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: false }
  const sparks = []
  const rings = []
  const flashes = []
  let fxDirty = false

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = section.clientWidth
    height = section.clientHeight
    for (const canvas of [net, fxCanvas]) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    const count = width < 700 ? 28 : 58
    dots = Array.from({ length: count }, (_, i) => dots[i] ?? {
      x: Math.random() * width, y: Math.random() * height,
      vx: rand(-0.28, 0.28), vy: rand(-0.28, 0.28), r: rand(1, 2.2),
    })
  }

  // Pointer: spotlight, grid menyala, dan parallax aurora
  if (finePointer) {
    section.addEventListener('pointermove', (event) => {
      const box = section.getBoundingClientRect()
      pointer.tx = event.clientX - box.left
      pointer.ty = event.clientY - box.top
      if (!pointer.on) { pointer.x = pointer.tx; pointer.y = pointer.ty }
      pointer.on = true
      bg.style.setProperty('--on', '1')
    })
    section.addEventListener('pointerleave', () => {
      pointer.on = false
      bg.style.setProperty('--on', '0')
    })
  }

  function drawNet(k) {
    netCtx.clearRect(0, 0, width, height)
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i]
      dot.x += dot.vx * k
      dot.y += dot.vy * k
      if (dot.x < -10) dot.x = width + 10
      if (dot.x > width + 10) dot.x = -10
      if (dot.y < -10) dot.y = height + 10
      if (dot.y > height + 10) dot.y = -10

      if (pointer.on) {
        const dx = dot.x - pointer.x
        const dy = dot.y - pointer.y
        const distance = Math.hypot(dx, dy)
        if (distance < 90 && distance > 0) { // titik menghindar pelan dari kursor
          dot.x += (dx / distance) * 1.4 * k
          dot.y += (dy / distance) * 1.4 * k
        }
        if (distance < 190) {
          netCtx.strokeStyle = `rgba(190,226,255,${0.55 * (1 - distance / 190)})`
          netCtx.beginPath()
          netCtx.moveTo(dot.x, dot.y)
          netCtx.lineTo(pointer.x, pointer.y)
          netCtx.stroke()
        }
      }

      netCtx.fillStyle = 'rgba(170,215,255,.8)'
      netCtx.beginPath()
      netCtx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2)
      netCtx.fill()

      for (let j = i + 1; j < dots.length; j++) {
        const other = dots[j]
        const distance = Math.hypot(dot.x - other.x, dot.y - other.y)
        if (distance < 125) {
          netCtx.strokeStyle = `rgba(117,186,255,${0.2 * (1 - distance / 125)})`
          netCtx.beginPath()
          netCtx.moveTo(dot.x, dot.y)
          netCtx.lineTo(other.x, other.y)
          netCtx.stroke()
        }
      }
    }
  }

  function drawFx(k) {
    if (!fxDirty) return
    fxCtx.clearRect(0, 0, width, height)
    fxCtx.globalCompositeOperation = 'lighter'

    for (let i = flashes.length - 1; i >= 0; i--) {
      const flash = flashes[i]
      const gradient = fxCtx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.r)
      gradient.addColorStop(0, `rgba(190,226,255,${0.6 * flash.a})`)
      gradient.addColorStop(1, 'rgba(60,140,240,0)')
      fxCtx.fillStyle = gradient
      fxCtx.fillRect(flash.x - flash.r, flash.y - flash.r, flash.r * 2, flash.r * 2)
      flash.a *= Math.pow(0.88, k)
      if (flash.a < 0.02) flashes.splice(i, 1)
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i]
      ring.r += ring.v * k
      ring.v *= Math.pow(0.95, k)
      ring.a *= Math.pow(0.945, k)
      fxCtx.strokeStyle = ring.color
      fxCtx.globalAlpha = Math.min(1, ring.a)
      fxCtx.lineWidth = ring.w * Math.max(0.3, ring.a)
      fxCtx.beginPath()
      fxCtx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2)
      fxCtx.stroke()
      if (ring.a < 0.03) rings.splice(i, 1)
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i]
      spark.px = spark.x
      spark.py = spark.y
      const drag = Math.pow(0.965, k)
      spark.vx *= drag
      spark.vy = spark.vy * drag + 0.13 * k
      spark.x += spark.vx * k
      spark.y += spark.vy * k
      spark.rot += spark.vr * k
      spark.life -= spark.decay * k
      if (spark.life <= 0) { sparks.splice(i, 1); continue }
      fxCtx.globalAlpha = Math.min(1, spark.life * 1.4)
      if (spark.chip) {
        fxCtx.save()
        fxCtx.translate(spark.x, spark.y)
        fxCtx.rotate(spark.rot)
        fxCtx.fillStyle = spark.color
        fxCtx.fillRect(-spark.size, -spark.size * 0.45, spark.size * 2, spark.size * 0.9)
        fxCtx.restore()
      } else {
        fxCtx.strokeStyle = spark.color
        fxCtx.lineWidth = spark.size
        fxCtx.lineCap = 'round'
        fxCtx.beginPath()
        fxCtx.moveTo(spark.px, spark.py)
        fxCtx.lineTo(spark.x, spark.y)
        fxCtx.stroke()
      }
    }

    fxCtx.globalAlpha = 1
    fxCtx.globalCompositeOperation = 'source-over'
    if (!flashes.length && !rings.length && !sparks.length) {
      fxCtx.clearRect(0, 0, width, height)
      fxDirty = false
    }
  }

  function updateBackground(k) {
    // paralaks foto: bergeser berlawanan dengan arah scroll
    const box = section.getBoundingClientRect()
    const progress = (box.top + box.height / 2 - window.innerHeight / 2) / window.innerHeight
    bg.style.setProperty('--py', (progress * -90).toFixed(1))

    // spotlight dihaluskan agar mengikuti kursor dengan lembut
    const ease = 1 - Math.pow(0.86, k)
    pointer.x += (pointer.tx - pointer.x) * ease
    pointer.y += (pointer.ty - pointer.y) * ease
    bg.style.setProperty('--mx', `${pointer.x.toFixed(1)}px`)
    bg.style.setProperty('--my', `${pointer.y.toFixed(1)}px`)
    bg.style.setProperty('--ax', ((pointer.x / (width || 1)) - 0.5).toFixed(3))
    bg.style.setProperty('--ay', ((pointer.y / (height || 1)) - 0.5).toFixed(3))
  }

  let last = 0
  function tick(now) {
    frame = requestAnimationFrame(tick)
    // k = jumlah "frame 60fps" yang berlalu, supaya kecepatan sama di layar 60/120/144Hz
    const k = Math.min(3, Math.max(0.2, (now - (last || now - 16.7)) / 16.7))
    last = now
    updateBackground(k)
    drawNet(k)
    drawFx(k)
  }

  function boom(x, y, power = 1) {
    rings.push({ x, y, r: 24, v: 17 * power, a: 1, w: 6, color: '#cfe9ff' })
    rings.push({ x, y, r: 6, v: 11 * power, a: 0.9, w: 4, color: '#5aaeff' })
    rings.push({ x, y, r: 0, v: 26 * power, a: 0.7, w: 2, color: '#ffffff' })
    flashes.push({ x, y, a: 1, r: 360 * power })
    const total = width < 700 ? 80 : 150
    for (let i = 0; i < total; i++) {
      const angle = rand(0, Math.PI * 2)
      const speed = (2 + Math.pow(Math.random(), 1.6) * 15) * power
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 1, decay: rand(0.009, 0.024),
        size: rand(1.2, 3.2), color: pick(COLORS),
        chip: Math.random() < 0.28, rot: rand(0, 6.28), vr: rand(-0.4, 0.4),
      })
    }
    fxDirty = true
  }

  // Jalankan animasi hanya saat section terlihat agar hemat baterai
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) { running = true; last = 0; frame = requestAnimationFrame(tick) }
    else if (!entry.isIntersecting && running) { running = false; cancelAnimationFrame(frame) }
  }, { rootMargin: '120px' }).observe(section)

  new ResizeObserver(resize).observe(section)
  resize()

  return { boom }
}
