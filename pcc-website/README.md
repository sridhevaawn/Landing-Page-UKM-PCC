# PCC — Polytechnic Computer Club Landing Page

Starter website landing page untuk UKM PCC. Dibangun dengan Vite, Tailwind CSS v4, dan JavaScript vanilla.

## Kebutuhan
- Node.js versi 20.19+ atau 22.12+
- npm

## Menjalankan project
1. Ekstrak ZIP.
2. Buka folder `pcc-website` di VS Code.
3. Buka terminal di folder project.
4. Jalankan:

   ```bash
   npm install
   npm run dev
   ```

5. Buka alamat lokal yang muncul di terminal (biasanya `http://localhost:5173`).

## Build untuk production
```bash
npm run build
npm run preview
```
Hasil build ada di folder `dist`.

## Struktur folder
```text
pcc-website/
├── public/
│   └── assets/
│       ├── logo-pcc.webp
│       ├── anggota-*.webp (54 foto profil)
│       ├── galeri/ (foto dokumentasi + thumb/)
│       ├── sekum.webp
│       └── admin.webp
├── src/
│   ├── gallery.js
│   ├── main.js
│   ├── members.js
│   └── style.css
├── index.html
├── package.json
└── README.md
```

## Cara modifikasi
- Ubah teks dan susunan section di `index.html`.
- Ubah warna, layout, ukuran, dan responsive design di `src/style.css`.
- Ubah interaksi menu, animasi reveal, dan galeri di `src/main.js`.
- Ganti logo di `public/assets/logo-pcc.webp` jika ada file logo resolusi lebih tinggi.
- 54 foto profil anggota sudah ditambahkan ke `public/assets/` dan ditampilkan pada direktori anggota dengan fitur pencarian nama. Dua aset tambahan `sekum.webp` dan `admin.webp` ditampilkan terpisah.
- 33 foto dokumentasi ada di `public/assets/galeri/` (thumbnail di `thumb/`). Untuk menambah foto, taruh file di kedua folder tersebut lalu tambahkan satu baris di `src/gallery.js`.

## Efek animasi
- Splash screen: markup dan gaya di `index.html`, logika di `src/effects.js`.
- Kecepatan ketik dan durasi splash: ubah konstanta di bagian atas `src/effects.js`.
- Gerak otomatis dan efek klik: `src/effects.css`.
- Jika perangkat mengaktifkan "reduce motion", sebagian besar animasi otomatis dimatikan.

## Catatan konten
Bagian sejarah, visi-misi, jabatan pengurus, divisi, agenda, kontak, dan tautan media sosial masih perlu diverifikasi atau diisi dengan informasi resmi PCC. Nama anggota diambil dari nama file foto yang disertakan. Verifikasi dan ganti dengan informasi resmi PCC sebelum dipublikasikan. Email `contact@pcc.example` adalah placeholder, bukan alamat kontak sungguhan.
