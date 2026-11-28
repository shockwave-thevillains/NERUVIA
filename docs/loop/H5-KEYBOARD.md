# H5: uji keyboard menyeluruh (landing, form, galeri, pelajaran)

Min 29 Nov 2026. Hanya branch `dev`.

## Rencana
Jalankan Tab, Shift+Tab, Enter, Spasi, Escape, dan tombol panah di Chromium pada landing, form, galeri, pelajaran, serta tiga halaman pendamping (privasi, terima kasih, 404). Ukur dulu, perbaiki, ukur ulang, lalu simpan pemeriksaannya sebagai `tools/uji-keyboard.mjs`.

## Temuan pada kode lama dan perbaikannya
| No | Temuan (cara terlihat) | Acuan WCAG 2.2 | Perbaikan |
|---|---|---|---|
| K-1 | Shift+Tab menaruh fokus di bawah header tetap atau lembar bagian berikutnya; sebagian tertutup penuh (chip level di 768, centang persetujuan di 1440, tombol filter galeri, pilihan soal, daftar isi privasi). Temuan ini dicatat H3 | 2.4.11 | Landing: sesudah Tab, tunggu gulir diam lalu gulir bila elemen tertutup (`singkap` di `index.html`). Galeri, pelajaran, privasi: `scroll-margin-top` pada elemen isi |
| K-2 | Cincin fokus cyan di header terang dan tautan lompat hampir tidak tampak (cyan di atas putih sekitar 1,6:1) | 1.4.11, 2.4.7 | Cincin tinta untuk header di atas bagian terang dan tautan lompat |
| K-3 | Tombol panah carousel yang tidak aktif tetap bisa difokus tetapi `opacity:.4` ikut memudarkan cincinnya | 2.4.7 | Warna dan garis tombol diredupkan, bukan seluruh tombol (tampilan diam setara) |
| K-4 | Form waitlist: saat mengirim dan sesudah gagal, fokus hilang ke `body` karena tombol `disabled` | 2.4.3 | `aria-disabled`; kirim ganda tetap dicegah variabel `busy` |
| K-5 | Cek pemahaman: menjawab dengan keyboard melepas fokus ke `body` karena semua pilihan `disabled` | 2.4.3 | `aria-disabled` dan penjaga jawab ulang |
| K-6 | Galeri: progres berubah di tab lain (atau daftar digambar ulang) menutup modul yang terbuka dan membuang fokus | 2.4.3 | Modul terbuka dan fokus diingat lalu dipulihkan |
| K-7 | Menu HP terbuka: mengaktifkan logo tidak menutup menu, halaman tetap terkunci | 2.1.1 | Logo menutup menu |

Yang sudah baik pada kode lama: semua elemen interaktif tercapai dengan Tab dan urutannya mengikuti dokumen, tidak ada jebakan fokus, tautan lompat memindahkan titik Tab, menu HP memindah fokus dan Escape mengembalikannya, FAQ dan modul bisa dibuka dengan Enter, ekspor dan impor jalan dengan keyboard.

### Cacat yang tertangkap saat memperbaiki
- Percobaan pertama memakai `scroll-padding-top` pada `html`. Halaman jadi melompat sekitar setengah layar tiap kali tautan di header yang menempel difokuskan (contoh 390 px: posisi gulir 1062 → 624 → 186). Diganti `scroll-margin-top` pada elemen isi; sesudahnya posisi gulir tetap. Pemeriksaan I11 dan S11 menjaga ini.
- Setelah gerbang pertama lulus, pemeriksaan tambahan di layar 280 sampai 340 px menemukan header privasi dan pelajaran turun baris (135 dan 94 px) sehingga masih menutupi fokus (tautan daftar isi privasi tertutup 43 dari 44 px). Ditambah aturan `scroll-margin-top` untuk lebar 360 px ke bawah; sesudahnya 0 elemen tertutup pada 280, 300, 320, 330, 340, 345, 360 px. Pemeriksaan S12 dan dua jalan di 320 px menjaga ini.
- Pemeriksaan "tertutup" versi pertama di landing menganggap pertanyaan FAQ terakhir terlihat padahal tepi bawahnya tertutup. Titik sampelnya dipindah mendekati tepi.

## Sebelum dan sesudah
Alat yang sama (versi 25 jalan, sebelum tambahan layar sempit) dijalankan pada salinan `dev` sesudah H4 tanpa perubahan H5 (commit `096bf1a`; bagian statis, jalan Tab, dan perilaku; kasus negatif dilewati karena acuannya belum ada) dan pada kode sesudah H5.

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| Statis, jalan Tab, perilaku | 316 lulus, 55 gagal | 0 gagal |
| Hasil alat penuh versi akhir (27 jalan, 43 kasus negatif) | tidak dijalankan | 437 lulus, 0 gagal |
| Jalan (dari 25) dengan fokus tertutup (K06) | 16 | 0 |
| Jalan dengan cincin fokus lemah (K05, diukur hanya pada gerak dikurangi) | 3 | 0 |
| Jalan dengan fokus pada elemen transparan (K08) | 8 | 0 |

Dari 55 kegagalan "sebelum", 8 adalah pemeriksaan statis yang mencari bentuk perbaikan itu sendiri; tabel temuan di atas hanya memuat yang terbukti dari perilaku.

### Muat beranda (`tools/ukur-muat.mjs --runs 3`, median, jaringan dibatasi)
| Profil | LCP sebelum / sesudah (ms) | CLS | Neru bergerak (ms) | Permintaan | Bobot total (KB) |
|---|---|---|---|---|---|
| 390 | 1448 / 1440 | 0 / 0 | 9554 / 9600 | 30 / 30 | 1765,0 / 1767,6 |
| 768 | 496 / 500 | 0 / 0 | 9555 / 9542 | 30 / 30 | 1765,0 / 1767,6 |
| 1440 | 696 / 716 | 0 / 0 | 5743 / 5752 | 30 / 30 | 1017,6 / 1020,2 |

`index.html` bertambah dari 67.514 ke 70.123 byte. Selisih waktu berada dalam kisaran antar putaran, kecuali LCP 1440 yang naik sekitar 20 ms (putaran sebelum 696 sampai 720, sesudah 708 sampai 720).

### Gerbang pada kode akhir (sesudah digabung dengan H4)
Semua kode keluar 0. Baris bertanda * dijalankan sebelum tambahan aturan layar sempit (yang hanya menyentuh `belajar/ruang.css`, `kebijakan-privasi.html`, `vercel.json`, dan alat uji keyboard); baris lain dijalankan ulang sesudahnya.

| Alat | Hasil |
|---|---|
| `uji-keyboard.mjs` | 437 lulus, 0 gagal |
| `uji-viewport.mjs` | uji mandiri 62/62; 406 pemuatan, 0 temuan |
| `uji-keamanan.mjs` (penuh) | 912 lulus, 0 gagal |
| `validasi-kursus.mjs` | 3 level, 30 pelajaran, OK |
| `uji-semua.mjs --lengkap` | 8/8 |
| `buat-vercel-json.mjs --cek`, `uji-header-csp.mjs` | OK; 216/0 |
| `uji-latihan-interaktif`, `uji-lanjut-belajar`, `uji-cls-pelajaran` | 140/0; 137/137; 72/0 |
| `uji-aset` | lulus |
| `uji-seo`*, `buat-seo --cek`* | 357/0; OK (peringatan `alamat_dasar` kosong, sudah diketahui) |
| `uji-gerak`*, `uji-tautan-belajar`*, `uji-404`* | 22/0 dan 46/0; 340/0; 727/0 |

Gerbang "sebelum" pada awal run (kode sebelum H4): keamanan penuh 908/0, validasi, `uji-semua --lengkap` 8/8, `vercel.json --cek` lulus; alat lain tidak dijalankan pada kode lama.

Satu balapan ada di alat baru ini sendiri: dialog impor kadang tidak tertangkap karena penyadapannya baru aktif sesudah tombol ditekan (4 dari 12 percobaan terpisah gagal tanpa pendengar tetap, 0 dari 12 dengan pendengar tetap). Pemeriksaannya tidak diubah.

## Alat `tools/uji-keyboard.mjs`
- `--cepat`: 12 pemeriksaan statis (S01–S12) dan 17 kasus negatif, tanpa browser.
- Penuh (sekitar 5 menit): 27 jalan Tab dan Shift+Tab (enam halaman pada 390, 768, 1440; landing dengan gerak pada 360–1440; pelajaran dengan gerak; pelajaran dan privasi pada 320) dengan kode K01–K09; skenario perilaku I01–I11; 15 halaman buatan (13 cacat yang harus tertangkap, 2 yang harus bersih, termasuk nama elemen jahat); 13 kasus yang membatalkan perbaikan H5 satu per satu.
- Masukan jahat: isi pelajaran berisi HTML dengan `autofocus`, `tabindex`, dan `onerror`; berkas impor berisi HTML, `__proto__`, dan `javascript:`.
- Tidak ada permintaan ke luar server uji. `config.js` build dev menunjuk endpoint waitlist nyata, jadi alamat itu dijawab tiruan di dalam browser uji.
- Cincin fokus diukur dari piksel: tangkapan dengan dan tanpa `outline`, hitung piksel yang berubah dengan kontras minimal 3:1. "Tertutup" diukur dengan 15 titik `elementFromPoint`, lulus bila minimal 90% terlihat.

## Yang tidak diperiksa
- URL deploy Vercel (run otomatis tidak memakai konektor Vercel dan alamatnya tidak tercatat di repo).
- Safari (secara bawaan tidak memindah Tab ke tautan), Firefox, perangkat fisik, pembaca layar, zoom 200% dan 400%, mode kontras paksa.
- Halaman admin.
- Lebar di bawah 390 px hanya diperiksa untuk beranda (360), pelajaran dan privasi (320), ditambah pemeriksaan sekali pakai 280–360 px untuk galeri, pelajaran, privasi.
- Tautan lompat beranda menuju form waitlist; tidak ada tautan lompat ke isi utama. Tidak diubah.
- Untuk D3: pada cek pemahaman, pilihan yang benar hanya ditandai warna (teks umpan balik menyebut benar atau belum tepat, tetapi pilihannya tidak diberi label teks).
