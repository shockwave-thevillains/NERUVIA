# H4: uji lintas viewport (360, 390, 768, 1024, 1440)

Min 29 Nov 2026. Hanya branch `dev`.

## Rencana
Buat satu alat yang memeriksa semua halaman pada lima lebar, ukur keadaan sebelum perubahan, perbaiki cacat yang nyata, ukur ulang dengan alat yang sama, lalu jalankan gerbang penuh sebelum dan sesudah.

## Cara mengukur
`node tools/uji-viewport.mjs` (alat baru). Tujuh halaman (beranda, galeri, 30 pelajaran, privasi, terima kasih, 404, dashboard admin) dalam 82 keadaan (menu HP, FAQ terbuka, form galat dan selesai, latihan dijawab, impor ditolak, id jahat, panel admin dengan data fiktif panjang), total 406 pemuatan. Server lokal; semua permintaan ke luar diputus, `config.js` diganti tiruan, jawaban Supabase dibuat di alat. Tidak ada data asli.

Yang dicari: halaman bergeser ke samping, teks keluar layar, terpotong, saling menimpa, tertutup elemen lain, atau hilang di layar sempit; kata terbelah; label tombol dua baris; judul menempel pada kotak; huruf terlalu kecil (HTML di bawah 11 px, di dalam SVG di bawah 9 px); gambar rusak atau gepeng; area ketuk di bawah 44 px; daerah gulir samping tanpa fokus keyboard; galat konsol; permintaan ke luar.

Uji mandiri pendeteksi: 62 dari 62 lulus (termasuk argumen dan jalur jahat, teks berisi karakter bidi dan kontrol, dan permintaan keluar).

## Sebelum dan sesudah
Alat yang sama, tiga putaran. "Sebelum" adalah salinan `dev` pada commit `b38803d` (sesudah H3, sebelum H4).

| Putaran | Sebelum: temuan (kelompok) | Sesudah: temuan (kelompok) |
|---|---|---|
| 1 | 485 (60) | 0 (0) |
| 2 | 485 (60) | 0 (0) |
| 3 | 485 (60) | 0 (0) |

Ketiga putaran "sebelum" mencetak kelompok temuan yang persis sama. Putaran sesudah yang pertama dijalankan lengkap dengan uji mandiri (kode keluar 0).

| Jenis temuan | Sebelum | Sesudah |
|---|---|---|
| RAPAT (judul menempel pada kotak, hanya halaman pelajaran) | 300 | 0 |
| TIMPA (teks saling menimpa) | 65 | 0 |
| FONT (huruf grafik terlalu kecil) | 56 | 0 |
| TERTUTUP | 21 | 0 |
| LUAR (keluar layar) | 10 | 0 |
| POTONG | 10 | 0 |
| HILANG (isi tidak tampil di layar sempit) | 10 | 0 |
| KECIL (area ketuk) | 5 | 0 |
| GULIR (tanpa fokus keyboard) | 5 | 0 |
| GESER (halaman bergeser ke samping) | 2 | 0 |
| BUNGKUS | 1 | 0 |

Angka mentah dihitung per pemuatan, jadi satu cacat bisa muncul ratusan kali (RAPAT adalah satu cacat pada 30 pelajaran).

## Cacat yang ditemukan dan diperbaiki
| # | Halaman, lebar | Cacat | Perbaikan |
|---|---|---|---|
| 1 | Kebijakan Privasi, 640 px ke bawah | Kolom "Keterangan" pada tabel data **disembunyikan seluruhnya**, jadi pembaca di HP tidak melihat mana yang wajib dan untuk apa dipakai | Kolom ditampilkan lagi; huruf dan jarak tabel dikecilkan |
| 2 | Kebijakan Privasi, 360 | Tombol "Kembali ke waitlist" membungkus dua baris | Bilah atas boleh turun baris, tombol satu baris |
| 3 | Beranda, 768 sampai 1440 | Judul kecil "// Cara belajar" tertutup huruf raksasa berjalan | Judul dinaikkan di atas lapisan (`z-index`) |
| 4 | Beranda, semua lebar | Tombol "Daftarkan email lain" setinggi 19 px | Area ketuk minimal 44 px |
| 5 | Admin, 360 dan 390 | Halaman bergeser ke samping (583 px) karena email dan nama level panjang | Teks panjang boleh membungkus, kolom bisa menyempit |
| 6 | Admin, semua lebar | Angka di atas batang grafik saling menimpa dan terpotong untuk angka besar | Angka 10.000 ke atas disingkat (`99k`, `12jt`); angka utuh ada di judul batang |
| 7 | Admin, 360 dan 390 | Huruf grafik mengecil sampai 7,8 px | Grafik selebar minimal 480 px di dalam daerah gulir yang bisa difokus keyboard, langsung bergulir ke hari ini |
| 8 | Admin, semua lebar | Tabel pendaftar bergulir ke samping tanpa bisa dijangkau keyboard | `tabindex`, `role="region"`, label, dan garis fokus |
| 9 | Admin, 768 ke atas | Nama level panjang tertutup batang | Kolom nama membungkus di dalam lebarnya |
| 10 | Pelajaran, semua lebar | Judul bagian pertama menempel pada kotak "Tujuan" (jarak 0 px) | Pengecualian margin hanya untuk judul yang benar-benar anak pertama |
| 11 | Galeri, 420 px ke bawah | Teks di baris filter mendesak tombol filter (terlihat di tangkapan layar) | Teks keterangan memakai satu baris penuh |
| 12 | Galeri, 320 | Halaman bergeser ke samping (339 > 320 px); cacat lama, di luar lima lebar wajib | Kolom kisi boleh menyempit; jarak dalam kartu dikecilkan di 340 px ke bawah |
| 13 | Galeri, pelajaran | Judul menyisakan satu kata sendirian ("nol.") | `text-wrap: balance` pada `h1` Ruang Belajar |

Nomor 5, 6, dan 9 muncul dengan data fiktif yang sengaja ekstrem (angka lima digit ke atas, nama tanpa spasi); apakah data nyata memicunya tidak diperiksa. Nomor 11 dan 13 temuan mata dari tangkapan layar, bukan dari pendeteksi. `vercel.json` dibuat ulang karena blok gaya berubah.

## Gerbang
| Alat | Sebelum | Sesudah |
|---|---|---|
| `uji-semua.mjs --lengkap` | 8 dari 8 langkah | 8 dari 8 (lihat catatan) |
| `uji-keamanan.mjs` (penuh) | 908 lulus, 0 gagal | 910 lulus, 0 gagal (lihat catatan) |
| `validasi-kursus.mjs` | termasuk di uji-semua | 3 level, 30 pelajaran |
| `buat-vercel-json.mjs --cek` | sesuai | sesuai |
| `uji-header-csp.mjs` | 216 lulus | 216 lulus |
| `uji-cls-pelajaran.mjs` | 72 lulus | 72 lulus |
| `uji-latihan-interaktif.mjs` | 140 lulus | 140 lulus |
| `uji-lanjut-belajar.mjs` | 137 lulus | 137 lulus |
| `uji-tautan-belajar.mjs` | 340 lulus | 340 lulus |
| `uji-404.mjs` | 727 lulus | 727 lulus |
| `uji-seo.mjs` | 357 lulus | 357 lulus |
| `uji-gerak.mjs` | 22 lulus, 46 uji mandiri | 22 lulus, 46 uji mandiri |
| `uji-viewport.mjs` | belum ada | 62 uji mandiri lulus, 0 temuan |

CLS dengan font ditunda (`ukur-cls-font.mjs`, 360, 390, 600, 720, 768, 820, 1024, 1440; maksimum tiap halaman):

| Halaman | Sebelum | Sesudah |
|---|---|---|
| `/` | 0,0019 | 0,0019 |
| `/belajar/` | 0,0022 | 0,0016 |
| `/belajar/pelajaran.html?id=l1-m1-p3` | 0,0007 | 0,0007 |
| `/kebijakan-privasi.html` | 0,0007 | 0,0007 |

Catatan: putaran gerbang sesudah yang pertama gagal pada satu pemeriksaan `uji-keamanan.mjs` (dan karena itu `uji-semua`): nilai kunci palsu di alat baru terbaca sebagai sandi tertulis. Nilai palsunya diganti menjadi `tiruan` (pemindai tidak diubah), lalu kedua uji itu, `buat-vercel-json --cek`, `uji-aset`, `buat-seo --cek`, dan `uji-viewport --halaman admin` diulang dan lulus.

## Terlihat tetapi sengaja tidak diubah
- Halaman pelajaran saat id tidak ditemukan: tautan "Kembali ke daftar level" berwarna cyan di atas putih (kontras gagal). Untuk D3.
- Kebijakan Privasi menulis "Bagian bertanda kuning", padahal tandanya cyan. Kalimat yang sama ada di `README.md` dan `docs/waitlist-backend.md`. Perubahan teks kebijakan menunggu Master.
- Galeri di 768 dan 1024 px menampilkan dua kolom sehingga kartu ketiga sendirian.
- Beranda di 768 px: kartu harga punya ruang kosong besar di dalamnya.

## Tidak diperiksa
- URL Vercel (konektor Vercel tidak boleh dipakai run loop) dan CSP: alat ini melewati CSP; CSP diperiksa terpisah oleh `uji-header-csp.mjs`.
- Safari, Firefox, perangkat fisik, zoom 200%, ukuran huruf sistem diperbesar, orientasi lanskap HP.
- Pembaca layar.
- Dashboard admin dengan data asli (hanya data fiktif). Formulir editor draf diperiksa sekali lewat salinan sementara alat (lima lebar, 0 temuan) dan tidak masuk daftar keadaan tetap; daftar video berisi data dan pemutar video tidak diperiksa.
- Lebar di antara lima lebar wajib hanya dicek sebagian (320, 641, 720, 901 saat perbaikan).
- Keadaan gerak menyala di beranda tidak diperiksa untuk teks tertutup (elemen sedang berpindah).
