import { members, units, roleLabel, filterKey } from './members.js'
import { galleryCategories, galleryPhotos } from './gallery.js'
import './style.css'
import './effects.css'
import './visimisi.css'
import { initEffects } from './effects.js'
import { initVisiMisi } from './visimisi.js'

const menuToggle = document.querySelector('#menuToggle')
const navLinks = document.querySelector('#navLinks')

menuToggle?.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('is-open')
  menuToggle.setAttribute('aria-expanded', String(isOpen))
  menuToggle.setAttribute('aria-label', isOpen ? 'Tutup navigasi' : 'Buka navigasi')
  document.body.classList.toggle('menu-open', isOpen)
})

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('is-open')
    menuToggle?.setAttribute('aria-expanded', 'false')
    document.body.classList.remove('menu-open')
  })
})

const header = document.querySelector('.site-header')
window.addEventListener('scroll', () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 24)
}, { passive: true })

const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible')
      observer.unobserve(entry.target)
    }
  })
}, { threshold: 0.12 })

document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element))


// Direktori anggota: jabatan & divisi dibaca dari kartu profil anggota.
const memberGrid = document.querySelector('#memberGrid')
const memberSearch = document.querySelector('#memberSearch')
const memberTotal = document.querySelector('#memberTotal')
const memberTotalLabel = document.querySelector('#memberTotalLabel')
const memberFilters = document.querySelector('#memberFilters')
const spotlight = document.querySelector('#spotlight')

const roleRank = { sekum: 0, admin: 1, sekretaris: 2, bendahara: 3, litbang: 4, kepala: 5, staff: 6 }
const sortMembers = (list) => [...list].sort((a, b) =>
  roleRank[a.role] - roleRank[b.role] || a.name.localeCompare(b.name, 'id'))

const filterDefs = [
  { key: 'all', label: 'Semua' },
  { key: 'sekum', label: 'Sekretaris Umum', title: 'Sekretaris Umum' },
  { key: 'admin', label: 'Administrator', title: 'Administrator' },
  { key: 'sekretaris', label: 'Sekretaris', title: 'Sekretaris' },
  { key: 'bendahara', label: 'Bendahara', title: 'Bendahara' },
  { key: 'litbang', label: 'Litbang', title: 'Litbang' },
  ...Object.entries(units).map(([key, u]) => ({ key, label: `${u.type} ${u.label}`, title: `${u.type === 'Dept.' ? 'Departemen' : 'Divisi'} ${u.label}` })),
]
let activeFilter = 'all'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function renderSpotlight() {
  if (!spotlight) return
  const group = (role, title, kicker) => {
    const people = members.filter((m) => m.role === role)
    return `
      <div class="spotlight-group">
        <div class="spotlight-head"><span>${kicker}</span><h3>${title}</h3></div>
        <div class="spotlight-cards">
          ${people.map((m) => `
            <figure class="spotlight-card">
              <img src="${m.image}" alt="Kartu profil ${esc(m.name)}, ${title}" loading="lazy">
              <figcaption><b>${esc(m.name)}</b><span>${title}</span></figcaption>
            </figure>`).join('')}
        </div>
      </div>`
  }
  spotlight.innerHTML = group('admin', 'Administrator', 'PENGURUS INTI') + group('sekum', 'Sekretaris Umum', 'PENGURUS INTI')
}

function renderFilters() {
  if (!memberFilters) return
  const count = (key) => key === 'all' ? members.length : members.filter((m) => filterKey(m) === key).length
  memberFilters.innerHTML = filterDefs.map((f) => `
    <button type="button" class="member-chip${f.key === activeFilter ? ' is-active' : ''}" data-filter="${f.key}" aria-pressed="${f.key === activeFilter}">
      ${f.label}<small>${count(f.key)}</small>
    </button>`).join('')
}

function renderMembers() {
  if (!memberGrid) return
  const q = (memberSearch?.value || '').trim().toLocaleLowerCase('id')
  const list = sortMembers(members.filter((m) =>
    (activeFilter === 'all' || filterKey(m) === activeFilter) &&
    (m.name.toLocaleLowerCase('id').includes(q) || roleLabel(m).toLocaleLowerCase('id').includes(q))
  ))

  memberGrid.innerHTML = list.map((m) => `
    <article class="member-card">
      <div class="member-photo-wrap">
        <img src="${m.image}" alt="Foto profil ${esc(m.name)}" loading="lazy" class="member-photo">
        <span class="member-photo-tag${m.role === 'kepala' || m.role === 'admin' || m.role === 'sekum' ? ' is-lead' : ''}">${esc(roleLabel(m)).toUpperCase()}</span>
      </div>
      <div class="member-card-info">
        <span class="member-card-label">${esc(roleLabel(m))}</span>
        <h3>${esc(m.name)}</h3>
      </div>
    </article>
  `).join('')

  memberTotal.textContent = String(list.length)
  const active = filterDefs.find((f) => f.key === activeFilter)
  memberTotalLabel.textContent = activeFilter === 'all' ? 'PROFIL ANGGOTA' : `ANGGOTA ${active.title.toUpperCase()}`
  if (list.length === 0) {
    memberGrid.innerHTML = '<p class="member-empty">Anggota tidak ditemukan. Coba kata kunci atau filter lain.</p>'
  }
}

memberFilters?.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-filter]')
  if (!btn) return
  activeFilter = btn.dataset.filter
  renderFilters()
  renderMembers()
})

renderSpotlight()
renderFilters()
renderMembers()
memberSearch?.addEventListener('input', renderMembers)


document.querySelector('#year').textContent = new Date().getFullYear()

// Galeri dokumentasi: filter kategori, tombol tampilkan semua, dan lightbox.
const galleryGrid = document.querySelector('#galleryGrid')
const galleryFilters = document.querySelector('#galleryFilters')
const galleryMore = document.querySelector('#galleryMore')
const lightbox = document.querySelector('#lightbox')
const lightboxImage = document.querySelector('#lightboxImage')
const PAGE_SIZE = 9
let activeCategory = 'semua'
let expanded = false
let visiblePhotos = []
let currentIndex = 0

function renderGallery() {
  visiblePhotos = galleryPhotos.filter((photo) =>
    activeCategory === 'semua' || photo.category === activeCategory
  )
  const shown = expanded ? visiblePhotos : visiblePhotos.slice(0, PAGE_SIZE)

  galleryGrid.innerHTML = shown.map((photo, index) => `
    <button type="button" class="gallery-tile" data-index="${index}">
      <img src="/assets/galeri/thumb/${photo.file}" alt="${photo.caption}" loading="lazy">
      <span class="gallery-caption">${photo.caption} <b>↗</b></span>
    </button>
  `).join('')

  galleryMore.hidden = visiblePhotos.length <= PAGE_SIZE
  galleryMore.textContent = expanded ? 'Tampilkan lebih sedikit' : `Lihat semua foto (${visiblePhotos.length})`
}

galleryFilters.innerHTML = galleryCategories.map((category) => `
  <button type="button" data-category="${category.id}" aria-pressed="${category.id === activeCategory}">${category.label}</button>
`).join('')

galleryFilters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]')
  if (!button) return
  activeCategory = button.dataset.category
  expanded = false
  galleryFilters.querySelectorAll('button').forEach((item) =>
    item.setAttribute('aria-pressed', String(item === button))
  )
  renderGallery()
})

galleryMore.addEventListener('click', () => {
  expanded = !expanded
  renderGallery()
  if (!expanded) document.querySelector('#gallery').scrollIntoView()
})

function showPhoto(index) {
  currentIndex = (index + visiblePhotos.length) % visiblePhotos.length
  const photo = visiblePhotos[currentIndex]
  lightboxImage.src = `/assets/galeri/${photo.file}`
  lightboxImage.alt = photo.caption
  document.querySelector('#lightboxCaption').textContent = photo.caption
  document.querySelector('#lightboxCount').textContent = `${currentIndex + 1} / ${visiblePhotos.length}`
}

galleryGrid.addEventListener('click', (event) => {
  const tile = event.target.closest('[data-index]')
  if (!tile) return
  showPhoto(Number(tile.dataset.index))
  lightbox.showModal()
  document.body.style.overflow = 'hidden'
})

lightbox.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action
  if (action === 'prev') showPhoto(currentIndex - 1)
  else if (action === 'next') showPhoto(currentIndex + 1)
  else if (action === 'close' || event.target === lightbox) lightbox.close()
})

lightbox.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showPhoto(currentIndex - 1)
  if (event.key === 'ArrowRight') showPhoto(currentIndex + 1)
})

lightbox.addEventListener('close', () => { document.body.style.overflow = '' })

renderGallery()

initEffects()
initVisiMisi()
