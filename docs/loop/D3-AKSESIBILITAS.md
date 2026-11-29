# D3 · Audit aksesibilitas ulang dan perbandingan dengan AUDIT.md (Min 29 Nov 2026)

## Ringkasan
Audit ulang di `dev` menemukan celah yang belum tertangkap uji sebelumnya, lalu diperbaiki: 399 kejadian temuan pada kode lama menjadi 0 pada kode baru, diukur dengan alat yang sama. Yang paling terasa bagi pengguna: tombol "Ekspor progres" di galeri mengosongkan daftar level, pil XP dan kartu "SEGERA" sulit dibaca, dan di mode kontras tinggi (warna paksa) ikon menu HP serta pilihan yang sedang aktif tidak terlihat. Alat ini bukan pengganti uji dengan pembaca layar atau perangkat asli; keduanya belum dilakukan.

## Rencana
1. Baca `AUDIT.md` (A1) dan standar WCAG 2.2 AA, tentukan apa yang belum diuji alat yang ada.
2. Tulis `tools/uji-aksesibilitas.mjs` dengan kasus negatif, ukur kode lama (salinan `dev` pada `f2bf8a2`).
3. Perbaiki temuan tanpa mengubah teks klaim dan arah visual, ukur ulang dengan alat yang sama.
4. Foto sebelum dan sesudah pada 390, 768, 1440 px, jalankan gerbang, bandingkan dengan `AUDIT.md`.

axe-core tidak dipakai karena RUNBOOK melarang mengunduh dan menjalankan berkas dari sumber luar. Pemeriksaan ditulis sendiri, jadi cakupannya lebih sempit daripada pustaka audit umum.

## Ukuran sebelum dan sesudah
Alat dan mesin sama, 3 putaran untuk tiap keadaan. Satu "kejadian" adalah satu temuan pada satu halaman di satu lebar atau mode; "unik" menggabungkan lebar.

| Kode | Yang diperiksa | Sebelum (kejadian / unik) | Sesudah |
|---|---|---|---|
| A03 | Jumlah `h1` tidak satu | 4 / 1 | 0 |
| A04 | Tingkat judul melompat | 38 / 32 | 0 |
| A13 | Kontras teks di bawah AA | 266 / 63 | 0 |
| A14 | Batas kolom isian di bawah 3:1 | 24 / 6 | 0 |
| A15 | Area ketuk di bawah 44 px | 4 / 1 | 0 |
| A16 | Benar atau salah hanya lewat warna | 20 / 5 | 0 |
| A17 | Wilayah live terlalu luas | 8 / 2 | 0 |
| A19 | Jarak teks diperbesar: teks keluar layar | 6 / 6 | 0 |
| A20 | Dialog modal dengan tombol tutup di luarnya | 3 / 1 | 0 |
| A21 | Keadaan hilang di mode warna paksa | 9 / 5 | 0 |
| A22 | Tanpa tautan lompat | 8 / 2 | 0 |
| A25 | Perilaku galeri (ekspor, pengumuman hasil filter) | 9 / 3 | 0 |
| **Jumlah** | | **399** | **0** |

Kode lain (A01, A02, A05 sampai A12, A18, A23, A24, A26) tidak menemukan apa pun pada kedua keadaan.

Cakupan sekali putar: beranda (termasuk menu HP terbuka dan form dengan galat), galeri (kosong dan dengan progres), semua 30 pelajaran pada 390 px, contoh pelajaran pada empat lebar (belum dan sudah dijawab, latihan interaktif), id pelajaran salah, terima kasih, Kebijakan Privasi, 404, login admin, dan panel admin kosong; lebar 320, 390, 768, 1440 px, ditambah warna paksa pada 390 dan 1440.

## Temuan dan perbaikan
| No | Temuan (kode, kriteria WCAG) | Perbaikan |
|---|---|---|
| 1 | Galeri: klik "Ekspor progres" atau "Impor" mengosongkan daftar level dan menandai tombolnya sebagai filter terpilih, karena keduanya berkelas sama dengan tombol filter (A25) | Pendengar klik hanya dipasang pada tombol yang punya `data-f` |
| 2 | Galeri: seluruh kisi dibacakan ulang tiap digambar (A17), jumlah hasil filter tidak diumumkan (A25, 4.1.3) | `aria-live` dilepas dari kisi; status kecil "Menampilkan N level." |
| 3 | Kartu "SEGERA" diredupkan `opacity:.82`, teks 3,56:1 (A13, 1.4.3) | Latar putih polos, tanpa peredupan |
| 4 | Pil XP putih di atas cyan 1,57:1; tautan di halaman pelajaran tak ditemukan cyan di atas terang 1,57:1 (A13) | Teks pil memakai warna tinta; tautan memakai warna biasa |
| 5 | Halaman pelajaran tak ditemukan tanpa `h1` (A03); 30 pelajaran melompat dari `h1` ke `h3` (A04, 1.3.1) | Ditambah `h1`; judul kotak menjadi `h2` dengan tampilan sama |
| 6 | Cek pemahaman: benar dan salah hanya dibedakan warna (A16, 1.4.1) | Teks "Jawaban benar" dan "Pilihanmu, belum tepat" |
| 7 | Batas kolom nama, email, centang persetujuan, dan login admin 1,10 sampai 2,06:1 (A14, 1.4.11) | Variabel `--field` #85857F pada beranda, Ruang Belajar, dan admin |
| 8 | Menu HP ditandai dialog modal padahal tombol tutupnya di luar menu, sehingga pembaca layar dapat memblokir tombol itu (A20) | Peran dialog dan `aria-modal` dilepas; perilaku buka, tutup, Escape, dan `inert` tidak diubah |
| 9 | Warna paksa: ikon menu, pilihan level, tahap aktif, batang tahap, dan filter galeri tidak terlihat (A21) | Blok `@media (forced-colors:active)` di beranda dan `ruang.css`; ditambah garis pada tombol utama dan logo mengikuti warna teks |
| 10 | 320 px dengan jarak teks diperbesar: halaman beranda selebar 339 px, teks dan tombol keluar layar (A19, 1.4.12) | Kolom kisi boleh menyusut, tombol header boleh dua baris, tulisan besar di footer dibatasi lebar layar, judul utama dikecilkan di 340 px ke bawah |
| 11 | Terima kasih dan Kebijakan Privasi tanpa tautan lompat (A22, 2.4.1); satu tautan 19 px tinggi (A15, 2.5.8) | Tautan lompat dan `main id="isi"`; tautan dibuat setinggi 44 px |

### 404 sengaja tanpa tautan lompat
Tautan lompat sempat ditambahkan juga di `404.html`, lalu `uji-404.mjs` gagal (131 pemeriksaan di browser): uji itu mengunci daftar tautan, area ketuk, dan urutan Tab halaman tersebut. Header-nya hanya berisi satu tautan (logo) dan isi sudah ada di `main`, jadi manfaatnya sangat kecil. Perubahan itu dibatalkan penuh dan ujinya tidak diubah. Aturan A22 di alat baru disesuaikan: tautan lompat dituntut bila header memuat dua kontrol atau lebih, dengan kasus negatif dan kontrol positifnya.

## Yang berubah di tampilan
Foto sebelum dan sesudah pada 390, 768, 1440 px diperiksa satu per satu; hero, bagian tahap, dan Kebijakan Privasi tampak sama pada lebar itu; `404.html` tidak berubah.

- Batas kolom isian dan kotak centang kini terlihat abu (sebelumnya hampir tak terlihat).
- Kartu "SEGERA" di galeri putih, tidak lagi pudar. Pembedanya tinggal lencana dan latar.
- Teks pil XP gelap, bukan putih.
- Jawaban cek pemahaman bertambah satu baris teks.
- Halaman pelajaran tak ditemukan bertambah judul.
- Terima kasih: jarak di sekitar tautan Kebijakan Privasi sedikit berubah.
- **Hanya layar sempit:** judul utama beranda turun dari sekitar 62 ke 54 px pada 320 px; tulisan besar "NERUVIA" di footer sedikit lebih kecil di sekitar 376 px ke bawah.

## Perbandingan dengan AUDIT.md (A1, 22 Nov)
| ID | Status A1 sampai sekarang | Hasil audit ulang |
|---|---|---|
| F1 klaim belum dikonfirmasi | Menunggu Master | **Masih ada** (`index.html` 17 baris cocok `gratis`, `sertifikat`, atau `QRIS`). Tidak diubah |
| F2 menu mobile | Dikerjakan A2/A3 | Menu ada; semantik dialognya keliru, diperbaiki (temuan 8) |
| F3 pastel | Selesai A4 | Tidak kembali (pemeriksaan statis S10) |
| F4 rotasi tanpa jeda | Selesai A5 | Perilaku keyboard dijaga `uji-keyboard.mjs`; tidak diubah |
| F5 area ketuk | Dikerjakan A3 | Satu tautan terlewat di halaman terima kasih, diperbaiki |
| F6 tablist tahap | Selesai A5 | Dijaga `uji-keyboard.mjs`; tidak diubah |
| F7 kontras | Selesai A4 | **Ada yang lolos atau muncul sesudahnya:** pil XP, kartu SEGERA, tautan halaman galat, batas kolom isian. Diperbaiki |
| F8 fokus kolom isian | Selesai A5 | Dijaga `uji-keyboard.mjs`; tidak diubah |
| F9 halaman pendukung | Sebagian (Paket H) | Tautan lompat ditambahkan di terima kasih dan Kebijakan Privasi; 404 sengaja tidak (lihat bawah); meta lain tidak diubah |
| F10 font cadangan | Tidak perlu tindakan | Tidak diperiksa ulang |

Bagian "Yang sudah baik": galat konsol dan permintaan gagal (A23), luapan mendatar pada 320 sampai 1440 px (A18), bahasa halaman (A01), `alt` (A06), dan `id` ganda (A07) tetap 0 temuan. Dua klaim A1 tidak lagi berlaku penuh saat diperiksa pada cakupan lebih luas: "satu `h1` per halaman" (gagal pada halaman pelajaran tak ditemukan) dan "urutan judul logis" (gagal pada 30 pelajaran); keduanya sudah diperbaiki. Cincin fokus dan kurangi gerak dijaga `uji-keyboard.mjs` dan `uji-gerak.mjs`. Teks identitas tidak diubah.

## `main` (hanya dibaca)
`origin/main` tidak diukur dengan alat browser. Dari pencarian teks pada berkasnya: `index.html` masih memakai batas kolom isian transparan dan kotak centang #B5B5B2, tidak punya aturan warna paksa, dan `kebijakan-privasi.html` tidak punya tautan lompat. Tidak ada yang diubah di `main`.

## Alat uji
`node tools/uji-aksesibilitas.mjs` (`--cepat` statis saja; `--halaman <nama>`; `--akar <folder> --ukur` untuk salinan lain; `--json <berkas>`). Alat hanya membaca. Kode A01 sampai A26 dan S01 sampai S10 dijelaskan di kepala berkas dan fungsi `periksaStatis`. Ada 47 kasus negatif, termasuk mutasi CSS dan skrip yang membatalkan perbaikan.

Salah deteksi yang ditemukan saat pengembangan dan diperbaiki di alat: `h1` yang tak terjangkau saat menu membuat `main` inert; navigasi tetap yang diukur sesudah halaman digulir; latar berformat `color(srgb ...)`; judul di luar layar dan bagian hiasan pada uji jarak teks; tautan lompat beranda yang menuju formulir, bukan judul; foto elemen yang tidak ikut mode warna paksa.

Batas alat: kontras teks di atas gambar atau gradasi tidak bisa dihitung (pada putaran akhir tidak ada teks semacam itu yang terlewat); nama aksesibel diambil dari pohon aksesibilitas Chromium; warna paksa hanya tiruan Chromium.

## Gerbang
Dasar (salinan `dev` pada `f2bf8a2`, sebelum perubahan; semua lulus): `uji-keamanan` penuh 921, `validasi-kursus` OK, `uji-semua` jalan pintas 3 dari 3, `uji-header-csp` 216, `uji-keyboard` 437.

Sesudah perubahan (semua kode keluar 0):

| Perintah | Hasil |
|---|---|
| `buat-vercel-json.mjs --cek` | sesuai |
| `uji-keamanan.mjs` (penuh) | 923 lulus, 0 gagal |
| `validasi-kursus.mjs` | OK: 3 level, 30 pelajaran, 39 id unik |
| `uji-semua.mjs --lengkap` | 8 dari 8 |
| `uji-header-csp.mjs` | 216 lulus |
| `uji-csp-sri.mjs` | 280 lulus |
| `uji-404.mjs` | 727 lulus |
| `uji-viewport.mjs` | 406 pemuatan, 0 temuan |
| `uji-gerak.mjs` | 22 lulus; uji mandiri 46 dari 46 |
| `uji-keyboard.mjs` | 437 lulus |
| `uji-tautan.mjs` | 135 lulus |
| `uji-seo.mjs` | 357 lulus |
| `uji-aset.mjs` | lulus (72 kasus uji mandiri) |
| `uji-latihan-interaktif.mjs` | 140 lulus* |
| `uji-lanjut-belajar.mjs` | 137 lulus* |
| `uji-cls-pelajaran.mjs` | 72 lulus* |
| `uji-muat-neru.mjs` | 90 lulus* |
| `uji-tautan-belajar.mjs` | 340 lulus* |
| `uji-impor-progres.mjs` | lulus* |
| `uji-aksesibilitas.mjs` (3 putaran) | 102 lulus, 0 gagal, 47 kasus negatif di tiap putaran |

\* Dijalankan pada putaran gerbang pertama, sebelum pembatalan di `404.html`; sesudah itu hanya `404.html`, `vercel.json`, aturan A22 di alat baru, dan dokumen yang berubah. Pada putaran pertama itu `uji-404.mjs` gagal (lihat bagian 404); semua gerbang lain lulus.

## Yang tidak diperiksa
- Pembaca layar apa pun (NVDA, VoiceOver, TalkBack).
- Safari, Firefox, perangkat sentuh asli, mode kontras tinggi Windows yang asli, dan zoom peramban asli (hanya ditiru dengan lebar 320 px).
- URL deploy Vercel dev dan URL tayang: konektor Vercel tidak diizinkan untuk run otomatis.
- Panel admin berisi data dan editor materi (hanya kerangka kosong, tanpa login).
- Keadaan sesudah form waitlist terkirim ke server (tidak dikirim).
- Isi bahasa pelajaran (keterbacaan, istilah) dan kriteria WCAG yang butuh penilaian manusia, misalnya mutu teks alternatif.
- Branch `main` di browser.
