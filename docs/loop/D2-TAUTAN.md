# D2 · Cek semua tautan internal dan eksternal (Min 29 Nov 2026)

## Ringkasan
Di `dev` tidak ditemukan tautan internal yang putus: berkas tujuan, jangkar, id pelajaran, dan sumber daya semuanya ada, dan setiap tautan yang tampil diklik sampai tujuan pada 390, 768, dan 1440 px. Satu bug nyata ditemukan dan diperbaiki: tautan jangkar di beranda yang diklik dari posisi lebih bawah mendarat 89 sampai 162 px terlalu jauh, sehingga judul bagian bisa hilang di balik header (18 dari 96 lompatan; sesudahnya 0). **Bug yang sama masih ada di `main`** (tidak diubah). Tautan eksternal hanya sebagian terverifikasi: 66 dari 255 dipastikan ada, 189 belum, karena pengambilan halaman web tidak mendapat izin di run tanpa pengawas.

## Rencana
1. Ukur dasar: gerbang penuh pada salinan `dev` sebelum perubahan.
2. Buat alat uji tautan: pemeriksaan statis, kasus negatif, klik sungguhan di browser, tiruan subfolder GitHub Pages.
3. Periksa tautan eksternal lewat alat yang diizinkan.
4. Perbaiki hanya tautan yang rusak, ukur ulang dengan alat yang sama, jalankan gerbang.

## Bug yang diperbaiki: jangkar beranda mendarat meleset
- **Gejala.** Di dasar halaman, menekan tautan di kolom "Level" pada footer di layar 390 px menampilkan bagian Level dengan judulnya di balik header. Hal serupa terjadi pada tautan header ke semua bagian, di ketiga lebar, selama preferensi "kurangi gerak" mati.
- **Penyebab.** Efek pergantian bagian menggeser bagian yang sudah terlewat ke bawah (`--ty`). Peramban dan Lenis menghitung tujuan gulir dari posisi tergeser itu; sesudah tiba, geseran kembali nol, jadi halaman berhenti terlalu jauh.
- **Perbaikan.** Delapan baris di `index.html` (kode dan komentar): saat tautan `#...` diklik, geseran bagian tujuan dinolkan sebelum gulir dihitung. Tampilan dan efek saat menggulir biasa tidak diubah. `vercel.json` dan meta CSP dibuat ulang karena isi skrip berubah.

| Ukuran (alat dan mesin sama, 3 putaran) | Sebelum | Sesudah |
|---|---|---|
| Lompatan jangkar yang meleset (selisih lebih dari 4 px) | 18 dari 96, sama di 3 putaran | 0 dari 96 di 3 putaran |
| Selisih terbesar | 162 px | 0 sampai 1 px |
| Ukuran `index.html` (mentah / gzip) | 71452 / 21485 byte | 72022 / 21715 byte |

96 lompatan = 3 lebar × 2 preferensi gerak × (5 tujuan × 3 titik awal: dari atas, dari bawah, alamat dibuka langsung; ditambah tautan footer ke Level). Semua yang meleset berasal dari klik dari bawah dengan gerak menyala.

### `main` (hanya dibaca)
Salinan `origin/main` diukur satu putaran dengan mengklik tautan jangkar sesudah menggulir ke dasar halaman, pada tiga lebar: 18 dari 22 klik mendarat 95 sampai 162 px terlalu jauh (tujuan `#jalur-d`, `#modul-d`, `#legal-d`, `#faq-d`, `#waitlist-d`). Pemeriksaan statis `--ref origin/main`: 2 halaman, 44 rujukan, 24 jangkar, 0 temuan. Perbaikan untuk `main` menunggu Master (PERLU-KEPUTUSAN, butir D2).

## Hasil pemeriksaan tautan internal
### Statis (`node tools/uji-tautan.mjs --cepat`)
| Yang dihitung | Jumlah | Temuan |
|---|---|---|
| Berkas HTML (7 halaman situs, 2 templat alat video) | 9 | |
| Rujukan lokal (tautan, sumber daya, `srcset`, CSS, teks jalur di JS) | 133 | 0 |
| Jangkar | 36 | 0 |
| Rujukan `aria-*` dan `for` ke id | 34 | 0 |
| Pelajaran di `kursus.json` terhadap berkas isi | 30 | 0 |
| Tautan Markdown relatif `[teks](jalur)` | tidak ada satu pun di repo | 0 |

Aturan yang diperiksa: berkas hilang, beda huruf besar/kecil, folder tanpa `index.html` atau tanpa garis miring penutup, tujuan yang dikecualikan `.vercelignore`, jangkar hilang atau ganda, id pelajaran, skema berbahaya, alamat protokol-relatif, `http://`, karakter bidi atau kendali, jalur "/" di luar `404.html` (rusak di subfolder), jalur relatif di `404.html`, `vercel.json`, `robots.txt`, dan `sitemap.xml` (belum ada berkas sitemap). Daftar kode E01 sampai E29 ada di kepala alat.

### Browser
| Pengaturan | Tautan ditemukan | Diklik sampai tujuan | Tidak tampil di lebar ini | Langkah antarpelajaran |
|---|---|---|---|---|
| 390 | 97 | 93 | 4 | 58 |
| 768 | 97 | 93 | 4 | 58 |
| 1440 | 97 | 92 | 5 | 58 |
| 390, tiruan subfolder GitHub Pages | 97 | 93 | 4 | 58 |
| 1440, tiruan subfolder GitHub Pages | 97 | 92 | 5 | 58 |

Sepuluh alamat per pengaturan: beranda, galeri, pelajaran pertama, pelajaran tanpa id dan id salah, Kebijakan Privasi, terima kasih, admin, dan dua alamat yang tidak ada. Tiap tautan diklik dari muatan halaman baru (menu HP dan akordeon dibuka dulu; tautan lompat lewat Tab). Setiap tautan tampil di sedikitnya satu lebar. Semua 30 pelajaran dilalui maju dan mundur lewat tombolnya, dengan urutan sama seperti `kursus.json`. Tidak ada permintaan ke luar, galat konsol, pelanggaran CSP, atau gambar rusak.

Diketahui, bukan baru: di subfolder GitHub Pages, `404.html` sempat meminta beberapa berkas `/assets/...` (2 sampai 7 permintaan per pengaturan, berbeda antarputaran) sebelum skripnya menambahkan nama repo. Sesudahnya tautan menuju subfolder yang benar.

## Tautan eksternal
Halaman situs tidak memuat tautan ke luar sama sekali. Alat memindai `docs/`, `content/`, dan `README.md` dan menemukan 255 alamat unik, semuanya rujukan di `docs/`; materi pelajaran di `content/` tidak memuat satu pun. Tidak ada yang berbentuk janggal (`http://`, kredensial, alamat IP, host lokal, punycode). Catatan per alamat: `docs/loop/D2-tautan-luar.json`.

| Status | Jumlah | Cara |
|---|---|---|
| Ada | 66 | Katalog Claude Academy lewat konektor (hanya membaca). Isi halaman tidak dibandingkan dengan klaim di dokumen |
| Belum terverifikasi | 181 | Dicoba dibuka dengan WebFetch; semua gagal karena permintaan izin tidak terjawab. Tidak diulang dan tidak dicari jalan lain |
| Belum diperiksa | 8 | Ditambahkan D1 sesudah putaran pemeriksaan |

**Tidak ada kesimpulan bahwa 189 alamat itu hidup atau mati.**

## Alat uji
`tools/uji-tautan.mjs` (statis, uji mandiri, daftar eksternal) dan `tools/uji-tautan-browser.mjs` (klik, pendaratan jangkar). Alat hanya membaca dan tidak membuka alamat di luar mesin.
- Uji mandiri: 75 kasus negatif (termasuk skema `javascript:` tersamar, bidi, traversal tersandi, `<base>`, pihak ketiga), 9 kasus sah, 11 masukan raksasa atau rusak di bawah 5 detik, dan 6 nama ref git berbahaya.
- 13 kontrol negatif browser: tujuan salah, jangkar disembunyikan, tertutup, atau di luar layar, tautan tertutup, klik dibatalkan, gambar dan calon `srcset` hilang, sumber pihak ketiga (dengan dan tanpa CSP), 404 tanpa tulis ulang, tombol pelajaran salah, dan perbaikan jangkar dicabut.
- Salah deteksi yang ditemukan saat pengembangan lalu diperbaiki di alat: alamat pelajaran yang dirakit dengan `+` di JS; judul khusus pembaca layar sebagai tujuan jangkar; tautan lompat di halaman "pelajaran tidak ditemukan"; ketukan yang meleset karena halaman masih bergulir sesudah akordeon dibuka (1 dari 135 pemeriksaan pada satu putaran; sekarang alat menunggu sasaran diam).

## Gerbang
Dasar (salinan `dev` pada `3f0b0e6`, sebelum perubahan): `uji-keamanan` 912 lulus, 0 gagal; `validasi-kursus` OK; `uji-semua --lengkap` 8 dari 8.

Sesudah perubahan (semua kode keluar 0):

| Perintah | Hasil |
|---|---|
| `buat-vercel-json.mjs --cek` | sesuai |
| `uji-header-csp.mjs` | 216 lulus, 0 gagal |
| `uji-keamanan.mjs` (penuh) | 921 lulus, 0 gagal (diulang sesudah dokumen selesai) |
| `validasi-kursus.mjs` | OK: 3 level, 30 pelajaran, 39 id unik |
| `uji-semua.mjs --lengkap` | 8 dari 8 |
| `uji-csp-sri.mjs` | 280 lulus, 0 gagal |
| `uji-gerak.mjs` | lulus (uji mandiri 46 dari 46) |
| `uji-tautan-belajar.mjs` | 340 lulus, 0 gagal |
| `uji-keyboard.mjs` | 437 lulus, 0 gagal |
| `uji-viewport.mjs` | 406 pemuatan, 0 temuan |
| `uji-404.mjs` | 727 lulus, 0 gagal |
| `uji-tautan.mjs` (penuh, 3 putaran, sekitar 6 menit) | 135 lulus, 0 gagal di tiap putaran |

## Yang tidak diperiksa
- 189 tautan eksternal (lihat tabel di atas).
- URL deploy Vercel dev dan URL tayang: konektor Vercel tidak diizinkan untuk run otomatis, dan alamat tayang tidak dibuka.
- Safari, Firefox, dan HP asli. Semua uji browser memakai Chromium.
- Gulir jangkar lewat tombol maju/mundur peramban atau alamat `#...` yang diketik saat halaman sudah tergulir; perbaikan hanya menangani klik dan Enter pada tautan.
- Tautan yang baru muncul sesudah masuk admin atau sesudah form waitlist terkirim: login dan form tidak dijalankan.
- Tautan Markdown ke jalur berkas yang ditulis sebagai teks biasa atau dalam tanda kode di dokumen.
- Ketersediaan endpoint Supabase (tidak dihubungi).
