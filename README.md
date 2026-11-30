# NERUVIA — Landing dan Ruang Belajar (build dev)

Situs statis (HTML + CSS + JS tanpa build, tanpa dependensi npm di situs). Landing berbasis desain **Variasi 1a** dari Claude Design, dengan tipografi raksasa yang bergerak mengikuti scroll. Branch `dev` juga memuat Ruang Belajar (pratinjau), halaman admin, dan alat uji; branch `main` tayang langsung di GitHub Pages dan hanya berisi landing dan kebijakan privasi (tanpa Ruang Belajar, admin, dan `config.js`). Jangan push atau merge ke `main` tanpa keputusan pemilik proyek (lihat `docs/loop/PERLU-KEPUTUSAN.md`).

Arah produk dan desain ada di `docs/konteks/PRD.md`. Antrean loop terjadwal 21–29 November 2026 sudah habis: ringkasan akhir dan hasil per kegiatan di `docs/loop/PROGRESS.md`, aturan yang dipakai di `docs/loop/RUNBOOK.md`, rincian di `docs/loop/BACKLOG.md`.

## Struktur
- `index.html` — landing (CSS dan JS di dalam file). `terima-kasih.html` dibuka setelah form waitlist berhasil; `kebijakan-privasi.html` memuat draf Kebijakan Privasi. `404.html` tampil untuk alamat yang tidak ada (Vercel dan GitHub Pages mengenalinya dari namanya); semua rujukannya berawalan `/`, CSP-nya hanya lewat meta, dan skrip kecilnya menyisipkan `/<repo>` bila dibuka dari GitHub Pages situs proyek
- `config.js` — konfigurasi publik build dev (endpoint dan kunci publishable proyek `neruvia-dev`); tinjau ulang sebelum merge ke `main` (PERLU-KEPUTUSAN butir 6)
- `belajar/` — Ruang Belajar (pratinjau, `noindex`, ditautkan dari bagian "Intip modul 1" di landing, hanya di `dev`): `index.html` galeri level, `pelajaran.html?id=...` penampil pelajaran, `progress.js` progres/XP/streak/badge/ekspor-impor, `ruang.css` gaya dasar bersama. Rincian di bagian "Ruang Belajar" di bawah
- `content/` — isi kursus: `kursus.json` (level, modul, pelajaran) dan `pelajaran/<id>.json` (satu berkas per pelajaran)
- `supabase/` — SQL: `waitlist.sql` (tabel dan RLS waitlist), `admin/` (tabel admin, ringkasan, draf pelajaran dan video, penutup pendaftaran; sudah diterapkan ke `neruvia-dev`), `draf/` (`waitlist-s2-perketat.sql`: bagian A sampai C sudah diterapkan, bagian D belum; `komentar.sql`: belum diterapkan)
- `docs/` — dokumen proyek; daftar lengkap menurut keperluan ada di bagian "Peta dokumen" di bawah. Folder `snapshot/` (tangkapan layar landing) dan `video/` (arsip video)
- `assets/neru-pixel.png`, `assets/neru-pixel-0.png` — Neru pixel art di hero beserta ruang kerjanya (meja, laptop, lampu, rak tanaman, jendela sakura). `neru-pixel.png` adalah sprite sheet 18 frame (9 pose menoleh x mata terbuka/berkedip, tiap frame 120x124 px); `neru-pixel-0.png` adalah frame diam untuk tanpa JS, gerak dikurangi, dan LCP. Keduanya dibuat oleh `tools/buat-neru-pixel.py`, jangan diedit tangan
- `assets/neru-wave.webp` — Neru versi terbaru berlatar dihapus untuk bagian Cara belajar (pose miring kanan). Varian responsif `neru-wave-512/768/1041.avif` + `neru-wave-512/768.webp` dipilih lewat `<picture>`/`srcset` (AVIF dulu, WebP cadangan; `neru-wave.webp` tetap sebagai varian terbesar)
- `assets/fonts/` — Space Grotesk, Space Mono, Silkscreen (lisensi OFL, disajikan lokal)
- `admin/` — halaman admin (masuk lewat Supabase Auth, ringkasan waitlist, editor draf pelajaran, unggah video), tiga tahap sudah dibuat, hanya build dev; rincian dan langkah menyiapkan akun di `docs/admin.md`, SQL di `supabase/admin/`
- `belajar/komentar-draf.js`, `supabase/draf/komentar.sql` — kerangka komentar dan login, DRAF nonaktif (flag `AKTIF = false`, tidak dimuat halaman mana pun, SQL belum diterapkan); rancangan aman di `docs/security/auth-komentar.md`, uji dengan `tools/uji-komentar-draf.mjs` dan `supabase/draf/uji-komentar-lokal.sql`
- `robots.txt`, `tools/buat-seo.mjs`, `tools/seo-situs.json`, `tools/uji-seo.mjs` — robots.txt, sitemap.xml, canonical, dan meta Open Graph dibuat dari satu pengaturan. `alamat_dasar` masih kosong karena alamat resmi belum diputuskan, jadi `sitemap.xml`, canonical, `og:url`, dan `og:image` belum terbit (PERLU-KEPUTUSAN butir 17; rincian di `docs/loop/LAPORAN-H1.md`). Setelah mengisinya jalankan `node tools/buat-seo.mjs`
- `tools/buat-neru-pixel.py` — menggambar adegan pixel art hero (Neru, meja, laptop, rak, jendela) dengan Pillow dan menulis `assets/neru-pixel.png` serta `assets/neru-pixel-0.png`; ubah warna atau bentuk di skrip ini, lalu jalankan ulang
- `tools/buat-og.mjs` — menyusun kartu pratinjau tautan `assets/brand/neruvia-og-1200x630.jpg` dari logo NV, Neru, dan judul beranda (butuh Playwright)
- `tools/uji-keamanan.mjs` — gerbang keamanan otomatis sebelum commit (rahasia, sink berbahaya, header, konten, payload jahat di browser); rincian di `docs/security/uji-keamanan.md`
- `tools/validasi-kursus.mjs` — validator `kursus.json` dan isi pelajaran (id unik, jenis dan XP sesuai aturan, status dan berkas isi, soal cek pemahaman, bidang latihan interaktif); pemeriksaan HTML, URL, dan karakter berbahaya di konten ada di bagian D `tools/uji-keamanan.mjs`; `tools/impor-draf.mjs` dan `tools/uji-impor-draf.mjs` mengimpor draf dari `admin/` ke `content/` dan mengujinya
- `tools/uji-semua.mjs`, `tools/uji-uji-semua.mjs` — satu perintah yang menjalankan validator, uji impor draf, dan uji keamanan (`--lengkap` menambah lima alat uji lain, `--penuh` menyertakan uji browser) lalu merangkum hasil dengan kode keluar 0/1/2; uji 75 pemeriksaan dan 12 mutan. Rincian di `docs/uji-semua.md`
- `tools/cek-materi.mjs`, `tools/uji-cek-materi.mjs` — pemeriksa gaya dan kepatuhan materi (kalimat panjang, kata media, janji berlebihan, klaim yang belum dikonfirmasi seperti gratis, sertifikat, dukungan produk, nomor pasal, kontak, struktur pelajaran, petunjuk panjang opsi soal, kalimat sama antarpelajaran). Hanya membaca dan mencetak peringatan (P/C); uji 137 pemeriksaan pada salinan sementara. Rincian, kode K01–K17, dan temuan pada 30 pelajaran di `docs/cek-materi.md`
- `tools/uji-impor-progres.mjs`, `tools/uji-latihan-interaktif.mjs`, `tools/uji-lanjut-belajar.mjs` — uji impor progres, latihan interaktif, dan tautan Lanjut/tombol Mulai di galeri (ketiganya diuji dengan data rusak dan payload jahat); `tools/uji-komentar-draf.mjs` menguji kerangka komentar yang nonaktif
- `docs/arsitektur.md` — arsitektur dan alur data: peta sistem, struktur repo, enam alur data (waitlist, katalog dan pelajaran, progres, admin, penulisan, deploy), peran Supabase dan Vercel, daftar alat, batas kepercayaan, keputusan dan risiko
- `docs/loop/GLOSARIUM.md` — glosarium dan aturan nada untuk semua pelajaran (istilah baku, bentuk yang dihindari, pasangan istilah yang mudah tertukar) beserta hasil tinjauan konsistensi L5 dan perintah `grep` pemeriksa
- `docs/panduan-penulis.md` — panduan menulis satu pelajaran: aturan, urutan kerja, riset rujukan, templat JSON (termasuk latihan interaktif), alat yang dijalankan, dan bukti uji panduan (68 pemeriksaan)
- `tools/uji-dokumen.mjs` — uji kecocokan dokumen dengan isi repo (jalur dan perintah yang disebut, tautan, cakupan alat dan halaman, angka yang bisa dihitung, hash commit di PROGRESS, alamat email); hanya membaca, dengan uji mandiri pada repo tiruan. Laporan: `docs/loop/D4-DOKUMEN.md`
- `tools/snapshot.py` — tangkapan layar halaman penuh landing ke `docs/snapshot/<tanggal>/`
- `vercel.json` — header keamanan dan CSP per halaman untuk hosting Vercel. `tools/buat-vercel-json.mjs` membuatnya sekaligus menulis meta CSP di tiap halaman (untuk host tanpa header seperti GitHub Pages); jalankan ulang setiap kali blok inline `<script>`/`<style>`/`style=""` berubah, uji dengan `tools/uji-header-csp.mjs`; rincian di `docs/security/header-csp.md`
- `tools/uji-csp-sri.mjs`, `tools/vendor-sri.json` — uji meta CSP dan SRI pustaka vendor (`--cepat` tanpa browser); laporan `docs/loop/D1-CSP-SRI.md`
- `tools/uji-404.mjs` — uji halaman 404 (pemeriksaan statis dan uji mandiri; browser 390/768/1440 px dengan alamat jahat, peniruan GitHub Pages, tanpa JavaScript, kurangi gerak; `--cepat` tanpa browser, `--ukur` mengukur muat). Laporan di `docs/loop/H2-404.md`
- `tools/uji-tautan-belajar.mjs` — uji tautan landing ke Ruang Belajar (statis dengan 39 kasus negatif; browser lima lebar, keyboard, tanpa JavaScript, subfolder; `--cepat` tanpa browser). Laporan: `docs/loop/H3-TAUTAN-RUANG-BELAJAR.md`
- `tools/uji-tautan.mjs`, `tools/uji-tautan-browser.mjs` — uji semua tautan: berkas tujuan, jangkar, id pelajaran, sumber daya, lalu setiap tautan diklik di browser (390/768/1440 px) dan pendaratan jangkar landing diukur (`--cepat` tanpa browser; `--luar` daftar tautan eksternal). Laporan: `docs/loop/D2-TAUTAN.md`
- `tools/uji-aksesibilitas.mjs` — audit aksesibilitas (struktur judul, nama kontrol, kontras, area ketuk, wilayah live, jarak teks, mode warna paksa, tautan lompat, perilaku galeri) pada halaman publik dan kerangka admin; `--cepat` statis saja, `--halaman <nama>` satu halaman. Bukan pengganti uji dengan pembaca layar dan perangkat asli. Laporan: `docs/loop/D3-AKSESIBILITAS.md`
- `tools/uji-viewport.mjs` — uji lintas viewport tujuh halaman pada 360, 390, 768, 1024, 1440 px (teks keluar, terpotong, menimpa, tertutup, atau hilang di layar sempit; gulir samping; area ketuk; huruf terlalu kecil), tanpa jaringan luar; `--cepat` dua lebar, `--tes` uji mandiri, `--potret` tangkapan layar. Laporan: `docs/loop/H4-VIEWPORT.md`
- `tools/uji-keyboard.mjs` — uji keyboard (Tab dan Shift+Tab, cincin fokus, fokus tertutup, form, menu HP, galeri, soal, impor; 390/768/1440 px dengan kasus negatif; `--cepat` tanpa browser).
- `tools/inventaris-aset.mjs`, `tools/uji-aset.mjs`, `tools/ukur-cls-font.mjs`, `.vercelignore` — inventaris aset (siapa merujuk apa, apa yang benar-benar diminta halaman), uji aset dengan anggaran ukuran per halaman (berkas hilang, rujukan putus, `width`/`height`, preload, format, aset berat tanpa rujukan), ukur pergeseran tata letak akibat font; `.vercelignore` mengecualikan aset berat tanpa rujukan dari deploy (berkas tetap di repo). Fallback font bermetrik hanya dipasang di beranda; alasan dan angka di `docs/loop/PERFORMA.md` bagian B2
- `tools/ukur-muat.mjs`, `tools/uji-muat-neru.mjs`, `docs/loop/PERFORMA.md` — ukur performa muat landing (LCP, CLS, bobot, jaringan dibatasi) dan uji perilaku muat frame animasi Neru (dimuat setelah event load, prioritas rendah, dilewati saat hemat data/2G/reduced-motion)
- `tools/uji-cls-pelajaran.mjs` — uji kestabilan tata letak halaman pelajaran (tombol selesai dan navigasi dipasang setelah isi pelajaran tiba supaya tidak melompat; jalur isi hilang, rusak, besar, dan masukan jahat). `tools/ukur-cls-font.mjs` menerima `--lebar` dan `--halaman`. Halaman yang memakai `scroll-behavior:smooth` mematikannya di bawah `prefers-reduced-motion`. Angka B3 di `docs/loop/PERFORMA.md`
- `tools/uji-gerak.mjs` — uji "kurangi gerak" (tujuh halaman x 390/768/1440 px dengan `prefers-reduced-motion: reduce`): tanpa animasi CSS atau transisi, `scroll-behavior` auto, tautan jangkar berpindah seketika, tanpa rAF/setInterval saat diam, teks tidak hilang, Neru tidak menyala; ada uji mandiri 46 pemeriksaan. Temuan dan angka di `docs/loop/PERFORMA.md` bagian B3 (tambahan)
- `tools/video/` — sumber video Prompt 101 dengan Neru pixel art + meja belajar (portrait dan landscape), lihat `tools/video/README.md`
- `docs/video/` — video jadi untuk arsip (Prompt 101 versi maskot, versi pixel portrait 1080x1920, versi pixel landscape 1920x1080)

## Peta dokumen
| Keperluan | Dokumen |
|---|---|
| Produk dan desain | `docs/konteks/PRD.md` |
| Susunan repo, alur data, alat | `docs/arsitektur.md` |
| Keputusan yang menunggu pemilik proyek | `docs/loop/PERLU-KEPUTUSAN.md` |
| Aturan, antrean, dan hasil loop | `docs/loop/RUNBOOK.md`, `docs/loop/BACKLOG.md`, `docs/loop/PROGRESS.md` |
| Menulis pelajaran | `docs/panduan-penulis.md`, `docs/loop/MATERI.md`, `docs/loop/GLOSARIUM.md`, `docs/loop/RUJUKAN.md`, `docs/cek-materi.md` |
| Waitlist dan admin | `docs/waitlist-backend.md`, `docs/admin.md` |
| Keamanan | `docs/security/header-csp.md`, `docs/security/uji-keamanan.md`, `docs/security/auth-komentar.md`, `docs/loop/AUDIT-KEAMANAN.md` |
| Gerbang tunggal | `docs/uji-semua.md` |
| Audit tampilan dan kinerja | `docs/loop/AUDIT.md`, `docs/loop/PERFORMA.md` |
| Laporan per kegiatan | `docs/loop/LAPORAN-H1.md`, `docs/loop/H2-404.md`, `docs/loop/H3-TAUTAN-RUANG-BELAJAR.md`, `docs/loop/H4-VIEWPORT.md`, `docs/loop/H5-KEYBOARD.md`, `docs/loop/D1-CSP-SRI.md`, `docs/loop/D2-TAUTAN.md`, `docs/loop/D3-AKSESIBILITAS.md`, `docs/loop/D4-DOKUMEN.md` |
| Riset dan draf (belum diputuskan) | `docs/riset/kurikulum-level3.md`, `docs/riset/kurikulum-cybersecurity.md`, `docs/riset/struktur-jalur.md`, `docs/riset/pembayaran-monetisasi.md`, `docs/draf/harga-akses.md`, `docs/draf/email-waitlist.md` |

## Efek scroll
- Judul NERUVIA naik per huruf, lalu parallax dengan Neru saat hero digulir
- Marquee raksasa dua baris (putih/cyan dan outline) bergerak berlawanan arah mengikuti scroll. Ganti kata di `index.html`, blok `.marquee` (kelas `r1` dan `r2`)
- Lembaran section bertumpuk dengan sudut membulat, bar progres scroll, navigasi berganti warna di atas section gelap/terang
- Kartu tahap Learn / Practice / Certify bergilir otomatis, bisa dijeda dengan tombol Jeda, berhenti saat kursor atau fokus di area itu dan setelah dipilih
- Carousel jalur belajar dengan scroll-snap, tombol, dan bar progres
- Transisi: judul terbuka per kata dari balik masker, kartu masuk dari blur ke tajam, dan section lama mundur (mengecil, turun pelan, meredup) saat lembar berikutnya naik. Scroll halus memakai Lenis 1.3.27 (`assets/vendor/`, lisensi MIT) hanya untuk mouse/trackpad; layar sentuh tetap native. `prefers-reduced-motion` mematikan semua gerak

## Ruang Belajar (pratinjau)
- Galeri level (`belajar/index.html`): filter Semua/Gratis/Segera, daftar modul dan pelajaran, penanda DRAF pada pelajaran yang isinya sudah ada, tombol Mulai belajar atau Lanjutkan belajar di kartu level yang tersedia
- Pelajaran (`belajar/pelajaran.html?id=<id>`): isi teks, contoh berpasangan, latihan, tiga soal cek pemahaman, tombol Tandai selesai, tautan Lanjut ke pelajaran belum selesai berikutnya (tidak berpindah halaman sendiri). Pelajaran 3 memuat latihan interaktif "pilih prompt yang lebih sesuai"
- Progres, XP, streak, dan badge tersimpan di `localStorage` peramban; bisa diekspor dan diimpor sebagai JSON (impor divalidasi ketat)
- Isi pelajaran saat ini: lihat tabel "Isi kursus" di bawah. Semua materi berupa teks dan latihan ringan, tanpa video
- Menambah pelajaran: tulis `content/pelajaran/<id>.json`, ubah `isi` di `content/kursus.json` menjadi `draf`, lalu jalankan `node tools/validasi-kursus.mjs`. Standar isi di `docs/loop/MATERI.md` dan `docs/loop/RUNBOOK.md`; periksa gaya dengan `node tools/cek-materi.mjs <berkas>`; rujukan riset dicatat di `docs/loop/RUJUKAN.md`
- Data dari JSON, pengguna, atau berkas impor tidak pernah masuk ke `innerHTML`; semua teks lewat `textContent`

### Isi kursus

Menurut `content/kursus.json`: 30 pelajaran ditulis, semuanya berstatus DRAF sampai disetujui pemilik proyek.

| Level | Modul | Judul modul | Pelajaran draf |
|---|---|---|---|
| 1. AI dari Nol | 1 | Kenalan dengan AI | 5 dari 5 |
| 1. AI dari Nol | 2 | Prompt yang efektif | 5 dari 5 |
| 1. AI dari Nol | 3 | Memakai AI dengan aman dan bertanggung jawab | 5 dari 5 |
| 2. AI untuk Kerja | 1 | AI untuk Kerja | 5 dari 5 |
| 2. AI untuk Kerja | 2 | Riset dan belajar dengan AI | 5 dari 5 |
| 2. AI untuk Kerja | 3 | Menulis dan membuat konten dengan AI | 5 dari 5 |

Level 2 tetap berstatus "segera" di galeri. Level 3 berstatus "segera" dan belum punya modul; usulannya di `docs/riset/kurikulum-level3.md`.

## Waitlist
Di build dev, form tersambung ke tabel `waitlist` di project Supabase `neruvia-dev` lewat `config.js` (RLS: anon hanya boleh insert). Tanpa `config.js` (misalnya di `main`) form berjalan dalam **mode pratinjau** (data tidak dikirim). Alamat endpoint dan header diatur di `config.js` (`NERUVIA_WAITLIST_ENDPOINT`, `NERUVIA_WAITLIST_HEADERS`), bukan lewat blok skrip baru di `index.html`: setiap blok inline atau host baru harus diikuti `node tools/buat-vercel-json.mjs` agar tidak diblokir CSP. Mengubah endpoint adalah keputusan pemilik proyek.

Payload POST JSON: `name`, `email`, `jalur`, `consent`, `consent_text`, `client_ts`. Persetujuan UU PDP No. 27/2022 terpisah dan tidak dicentang otomatis. Skema, kebijakan, dan cara menguji ada di `docs/waitlist-backend.md`. Kebijakan privasi masih memuat placeholder identitas pengendali data; form tidak boleh menerima data nyata dari publik sebelum itu diisi (PERLU-KEPUTUSAN butir 2).

## Menjalankan
Buka `index.html` di browser, atau jalankan `python3 -m http.server` lalu buka `/`, `/belajar/`, dan `/admin/`. Produksi direncanakan di Vercel (`vercel.json` memuat header keamanan dan CSP); `main` saat ini masih tayang di GitHub Pages (Settings → Pages → branch `main`, folder `/ (root)`). Bila `index.html` dibuka langsung dari disk, scroll halus mati karena browser menolak pustaka ber-SRI dari berkas lokal; jalankan server lokal untuk melihatnya.

## Sebelum commit
Jalankan gerbang di `docs/loop/RUNBOOK.md` (bagian "Gerbang keamanan"). Minimum untuk perubahan kode atau konten: `node tools/validasi-kursus.mjs` dan `node tools/uji-keamanan.mjs` (penuh sekitar 45 detik; `--cepat` hanya untuk perubahan dokumen). Alat lain dipakai sesuai yang diubah: `tools/buat-vercel-json.mjs` bila blok inline berubah, `tools/uji-aset.mjs` untuk aset, `tools/uji-cls-pelajaran.mjs`, `tools/uji-gerak.mjs`, `tools/uji-latihan-interaktif.mjs`, dan `tools/uji-lanjut-belajar.mjs` untuk bagian terkait, `tools/uji-aksesibilitas.mjs` untuk tampilan, teks, kontrol, atau atribut ARIA, serta `tools/uji-dokumen.mjs` bila dokumen, alat, halaman, atau struktur repo berubah. Alat berjalan dengan Node.js tanpa paket npm (diuji di Node 22); uji browser memerlukan Playwright.

## Catatan konten
Harga, nama jalur, dan teks legal masih placeholder dan perlu ditinjau sebelum rilis publik. Klaim yang belum dikonfirmasi pemilik proyek (Level 1 gratis, dukungan chatbot tertentu, praktik dengan versi gratis, sertifikat, harga) tidak boleh ditambah; daftar keputusan yang menunggu ada di `docs/loop/PERLU-KEPUTUSAN.md`.

## Brand
- Logo NV dipakai inline (SVG `currentColor`) di navbar dan footer, ikon tab dari `assets/brand/`
- `assets/brand/` — logo NV dan wordmark NERUVIA (SVG dan PNG) berwarna cyan `#38E1FF` dan hitam `#080808`
- `assets/brand/maskot/` — tiga gambar maskot Neru terbaru (18 Nov 2026): miring kanan, depan, miring kiri
- `assets/maskot-animasi/` — animasi Neru menoleh (dibuat dari video Gemini, 18 Nov 2026), latar transparan: `neru-menoleh.webm` (0,7 MB, paling ringan), `neru-menoleh-web.webp` (5,5 MB, cadangan untuk browser tanpa WebM alpha), dan `neru-menoleh-sumber.mp4` (video asli berlatar hitam, bahan untuk membuat ulang). Folder `frames/` berisi 21 frame (f00–f20, 547 px, urut dari menoleh paling kiri ke paling kanan) dan `frames-2x/` berisi frame yang sama hasil upscale Real-ESRGAN (model anime_6B, 1094 px, 19 Nov 2026). Folder `frames-m/` (820 px, hasil perkecil dari `frames-2x/`, WebP q80, 22 Nov 2026) melayani HP dan tablet. Hero memakai `frames/` bila kotak Neru butuh sampai 700 px fisik, `frames-m/` untuk 701–900 px (HP, tablet), dan `frames-2x/` di atas 900 px (layar retina desktop); frame baru diminta setelah halaman selesai dimuat dan browser menganggur (prioritas rendah, dilewati bila hemat data atau jaringan 2G): Sejak hero memakai pixel art (29 Nov 2026) folder ini tidak dimuat halaman mana pun lagi dan tetap disimpan sebagai bahan. Neru di bagian Cara belajar tidak diubah.
- Bagian landing (19 Nov 2026): Intip modul 1 (tab tiga jalur, berlabel rancangan, plus ilustrasi lab) dan FAQ. `kebijakan-privasi.html` berisi draf Kebijakan Privasi waitlist mengikuti UU PDP; bagian bertanda kuning wajib diisi sebelum form dihubungkan ke backend. Pengelola NERUVIA sengaja tidak ditampilkan di landing.
