# D1 · CSP lewat meta dan SRI aset vendor (Min 29 Nov 2026)

## Ringkasan
Tujuh halaman kini membawa CSP sebagai meta, jadi kebijakan tetap berlaku di host tanpa header seperti GitHub Pages. CSP header di `vercel.json` tidak berubah satu byte pun. Satu-satunya pustaka pihak ketiga (Lenis 1.3.27) dikunci dengan SRI dan manifes. Biayanya terukur: event `load` landing di 390 px pada simulasi 4G lambat naik sekitar 80 ms (lihat Waktu muat). Keaslian berkas Lenis terhadap rilis resmi belum terverifikasi. Semua perubahan ada di `dev`; `main` tidak disentuh.

## Rencana
1. Ukur dasar: gerbang penuh pada salinan `dev` sebelum perubahan, ukuran halaman, dan waktu muat.
2. Perluas generator CSP ke semua halaman, tambah SRI dan manifes vendor.
3. Tulis alat uji dengan kasus negatif, uji di host tanpa header pada 390, 768, 1440 px.
4. Ukur ulang dan bandingkan.

## Keadaan sebelum
- Meta CSP hanya ada di `404.html` (1 dari 7 halaman). Enam halaman lain tidak punya CSP apa pun di host tanpa header.
- Tag Lenis tanpa `integrity`; tidak ada catatan hash berkas vendor.
- `tools/uji-keamanan.mjs` memeriksa pustaka vendor hanya untuk `eval` dan keberadaan lisensi.

## Yang diubah
| Berkas | Perubahan |
|---|---|
| `tools/buat-vercel-json.mjs` | Menulis meta di semua halaman; menolak halaman tanpa meta atau meta yang didahului unsur lain; bisa menerima folder akar lain untuk uji |
| 7 halaman HTML | Meta CSP sesudah `<meta charset>`; `index.html` juga `integrity` pada Lenis |
| `tools/vendor-sri.json` (baru) | Manifes pustaka vendor, diisi tangan |
| `.gitattributes` (baru) | `assets/vendor/** -text` |
| `tools/uji-csp-sri.mjs` (baru) | Uji statis, 62 kasus uji mandiri, dan uji browser |
| `tools/uji-keamanan.mjs` | Gerbang bagian C kini menjalankan pemeriksaan statis D1 |
| `tools/uji-404.mjs`, `tools/uji-seo.mjs` | Penyesuaian kontrak: ambil meta 404 dari daftar; data uji canonical diberi meta. Tidak ada pemeriksaan yang dihapus |

## Keputusan teknis
1. **Meta tanpa `frame-ancestors`.** Browser mengabaikannya lewat meta. Akibatnya GitHub Pages tidak punya perlindungan pembingkaian.
2. **Meta tanpa `upgrade-insecure-requests`**, termasuk di `404.html` yang sebelumnya memuatnya. Percobaan di Chromium: dengan arahan itu, `/belajar/` yang dibuka lewat alamat jaringan lokal (bukan localhost) meminta CSS dan skrip lewat `https://` dan keduanya gagal; tanpa arahan itu 0 permintaan gagal. Semua rujukan situs relatif, dan header Vercel tetap memuatnya. Alat uji mengulang percobaan ini sebagai kontrol.
3. **`integrity` tidak ditulis generator.** Bila ditulis otomatis, berkas vendor yang berubah akan ikut disahkan.
4. **SRI hanya untuk pustaka vendor** (cakupan BACKLOG). `progress.js`, `admin.js`, `materi.js`, dan `config.js` berubah mengikuti pekerjaan dan lingkungan.

## Bukti
### Cakupan, sebelum dan sesudah
| Ukuran | Sebelum | Sesudah |
|---|---|---|
| Halaman dengan CSP di host tanpa header | 1 dari 7 | 7 dari 7 |
| Pustaka vendor dengan `integrity` | 0 dari 1 | 1 dari 1 |
| CSP header di `vercel.json` | acuan | identik (berkas tidak berubah) |
| Pratinjau `/belajar/` lewat alamat LAN dengan meta | tidak berlaku (tanpa meta) | 0 permintaan gagal |
| Tangkapan layar penuh, 7 halaman x 390/768/1440 px, kurangi gerak (dibandingkan pada `dev` sebelum H5) | acuan | 21 dari 21 identik byte |

### Ukuran halaman (byte; dibandingkan pada `dev` sebelum H5, jadi selisih `index.html`, galeri, pelajaran, dan privasi hanya berisi D1)
| Halaman | Sebelum | Sesudah | Selisih | gzip sebelum | gzip sesudah | Selisih gzip | Panjang isi meta |
|---|---|---|---|---|---|---|---|
| `index.html` | 67514 | 68843 | +1329 | 19657 | 20620 | +963 | 1190 |
| `belajar/index.html` | 16811 | 17142 | +331 | 5941 | 6130 | +189 | 276 |
| `belajar/pelajaran.html` | 17249 | 17580 | +331 | 5788 | 5979 | +191 | 276 |
| `admin/index.html` | 8051 | 8374 | +323 | 2765 | 2897 | +132 | 268 |
| `kebijakan-privasi.html` | 13302 | 13642 | +340 | 4856 | 5049 | +193 | 285 |
| `terima-kasih.html` | 4492 | 4823 | +331 | 2061 | 2250 | +189 | 276 |
| `404.html` | 7570 | 7543 | -27 | 3245 | 3227 | -18 | 276 |

### Waktu muat
Alat: `node tools/ukur-muat.mjs` (server lokal tanpa header, 1,6 Mbps, RTT 150 ms, CPU HP 4x lebih lambat). Sebelum: salinan `dev` 948a904. Sesudah: salinan itu ditambah D1. Median 3 putaran, dalam milidetik kecuali disebut; angka dalam kurung adalah rentang. Nol galat halaman.

| Halaman | Lebar | LCP | Event `load` | Neru siap | Permintaan | Bobot (KB) |
|---|---|---|---|---|---|---|
| `/` | 1440 | 708 → 708 | 1466 (1463–1467) → 1642 (1474–1645) | 5757 → 5962 | 30 → 30 | 1020.2 → 1021.5 |
| `/` | 768 | 520 → 508 | 1470 (1468–1472) → 1470 (1469–1470) | 9558 → 9580 | 30 → 30 | 1767.6 → 1768.9 |
| `/` | 390 | 1512 → 1448 | 1467 (1467–1472) → 1525 (1494–1536) | 9546 → 9640 | 30 → 30 | 1767.6 → 1768.9 |
| `/belajar/` | 1440 | 384 → 376 | 815 (803–825) → 810 (803–816) | – | 7 → 7 | 85.4 → 85.7 |
| `/belajar/` | 768 | 412 → 412 | 849 (833–861) → 840 (834–850) | – | 7 → 7 | 85.4 → 85.7 |
| `/belajar/` | 390 | 468 → 468 | 898 (883–914) → 906 (905–917) | – | 7 → 7 | 85.4 → 85.7 |
| `/terima-kasih.html` | 1440 | 200 → 224 | 542 (530–551) → 554 (544–569) | – | 3 → 3 | 43.2 → 43.5 |
| `/terima-kasih.html` | 768 | 232 → 228 | 569 (566–577) → 568 (559–570) | – | 3 → 3 | 43.2 → 43.5 |
| `/terima-kasih.html` | 390 | 264 → 268 | 596 (588–606) → 607 (598–608) | – | 3 → 3 | 43.2 → 43.5 |

CLS tidak berubah. Bobot naik 0,3 KB per halaman (1,3 KB untuk landing), jumlah permintaan sama.

#### Biaya muat di landing (diulang 9 putaran)
Pengukuran 3 putaran memberi angka `load` landing yang melompat, jadi diulang 9 putaran, lalu penyebabnya dipisah di 390 px dengan dua salinan tanpa salah satu perubahan.

| Keadaan (landing) | Lebar | Median LCP | Median `load` | Median Neru siap |
|---|---|---|---|---|
| Sebelum | 1440 | 720 | 1463 | 5754 |
| Sesudah D1 | 1440 | 720 | 1473 (3 dari 9 putaran sekitar 1650) | 5768 |
| Sebelum | 390 | 1448 | 1470 | 9583 |
| Sesudah D1 | 390 | 1496 | 1550 | 9644 |
| D1 tanpa `integrity` | 390 | 1444 | 1484 | 9617 |
| D1 tanpa meta CSP | 390 | 1460 | 1471 | 9614 |

Kesimpulan terukur: D1 menambah sekitar 80 ms pada median event `load` landing di 390 px (sekitar 5%). Tanpa meta, median `load` kembali ke angka dasar, jadi meta adalah penyebab utama; tanpa `integrity` selisihnya tinggal 14 ms, sehingga gabungan keduanya mungkin berperan. Selisih LCP berada di dalam sebaran putaran (1428 sampai 1532). capo.js menyebut meta CSP mematikan preload scanner Chrome karena bug, yang cocok dengan hasil ini; tiket Chromium yang ditautkannya tidak dibuka, dan mekanismenya tidak diuji terpisah. Biaya ini juga dirasakan di Vercel karena meta ikut terkirim di sana. Keputusan dicatat di PERLU-KEPUTUSAN.

### Gerbang
| Alat | Dasar (`dev` 81abc47, sebelum perubahan) | Gabungan (`dev` 948a904 berisi H5, ditambah D1) |
|---|---|---|
| `uji-keamanan.mjs` | 910 lulus | 917 lulus |
| `uji-header-csp.mjs` | 215 lulus, 1 gagal | 216 lulus |
| `uji-csp-sri.mjs` | belum ada | 280 lulus |
| `validasi-kursus.mjs` | OK | OK (3 level, 30 pelajaran, 39 id) |
| `buat-vercel-json.mjs --cek` | OK | OK (dijalankan di dalam uji keamanan) |
| `uji-keyboard.mjs` | belum ada (datang bersama H5) | 437 lulus |
| `uji-404.mjs` | 727 lulus | 727 lulus |
| `uji-seo.mjs` | 357 lulus | 357 lulus |
| `uji-aset.mjs` | 72 lulus | 72 lulus |
| `uji-lanjut-belajar.mjs` | 137 lulus | 137 lulus |
| `uji-latihan-interaktif.mjs` | 140 lulus | 140 lulus |
| `uji-cls-pelajaran.mjs` | 72 lulus | 72 lulus |
| `uji-muat-neru.mjs` | 90 lulus | 90 lulus |
| `uji-impor-progres.mjs` | lulus | lulus |
| `uji-komentar-draf.mjs` | 28 lulus | 28 lulus |
| `uji-impor-draf.mjs` | 19 lulus | 19 lulus |
| `uji-cek-materi.mjs` | 137 lulus | 137 lulus |
| `uji-uji-semua.mjs` | 75 lulus | 75 lulus |
| `uji-gerak.mjs` | lulus (uji mandiri 46) | lulus (uji mandiri 46) |
| `uji-tautan-belajar.mjs` | 340 lulus | 340 lulus |
| `uji-viewport.mjs` | 406 pemuatan, 0 temuan | 406 pemuatan, 0 temuan |

Kegagalan tunggal pada dasar `uji-header-csp.mjs` adalah "390 /belajar/ tampilan berbeda", jenis yang sama dengan PERLU-KEPUTUSAN butir 18. Muncul sebelum ada perubahan apa pun.

### Uji baru `tools/uji-csp-sri.mjs`
280 pemeriksaan: statis repo, 62 kasus uji mandiri (60 harus tertangkap, termasuk skrip tersembunyi di balik `<!-->`, jalur berkode persen dan entitas HTML, nilai `integrity` tambahan, CDN dengan garis miring terbalik, kunci `__proto__`), lalu browser:
- 21 pasangan tata letak (dengan meta vs meta dan `integrity` dibuang) sama; nol pelanggaran CSP dan nol galat.
- 7 halaman: skrip, gaya, atribut gaya, gambar, bingkai, `fetch`, `<base>`, dan kirim form ke host luar diblokir, 0 permintaan keluar. Kontrol positif tanpa meta: lolos.
- Form waitlist, galeri, ekspor progres, pelajaran, masuk admin, dan `media-src` jalan dengan Supabase tiruan.
- SRI: Lenis asli jalan. Disisipi kode, satu byte berubah, CRLF, diganti, kosong, dan hilang: tidak dijalankan, tautan ke form tetap menggulir, form tetap terkirim. Kontrol tanpa `integrity`: kode sisipan berjalan.
- `file://` dan alamat LAN.

Sabotase gerbang pada salinan sementara: satu baris ditambahkan ke berkas Lenis, lalu `img-src *` di satu meta; keduanya menggagalkan `uji-keamanan.mjs --cepat`.

## Tinjauan mandiri dua tahap
Tahap pertama (temuan dari uji dan percobaan):
- `upgrade-insecure-requests` di meta merusak pratinjau lewat LAN; dikeluarkan dari meta.
- `uji-seo.mjs` gagal 4 pemeriksaan karena data ujinya halaman tanpa meta; data uji diberi meta, pemeriksaan tidak diubah.
- Mock masuk admin di uji baru salah bentuk token; diperbaiki.

Tahap kedua (baca ulang diff sebagai peninjau skeptis):
- Pola komentar naif menelan skrip sesudah `<!-->`, sehingga skrip sebelum meta atau skrip CDN lolos dari pemeriksaan. Diganti pola yang menutup komentar seperti browser, ditambah 4 kasus uji.
- Uji LAN membuka server ke `0.0.0.0`; kini hanya ke alamat yang diuji, dan jalur berawalan titik (misalnya `.git`) dijawab 404.
- `docs/arsitektur.md` menyebut 11 rute untuk 6 halaman; dikoreksi menjadi 12 rute untuk 7 halaman.

## Yang tidak diperiksa
Selain daftar "Belum terverifikasi" di bawah: pola komentar lama di `analisis()` (penghitung hash) tidak diubah; `<script>` di dalam SVG; browser lama tanpa `style-src-attr`.

## Rujukan (diakses 29 Nov 2026)
| Sumber | Dipakai untuk | Catatan keterbacaan |
|---|---|---|
| https://content-security-policy.com/examples/meta | Arahan yang tidak didukung lewat meta; penempatan di `<head>`; hanya berlaku untuk isi sesudahnya | Terbaca |
| https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors | `frame-ancestors` tidak didukung di meta | Sebagian halaman hanya sebagai ringkasan alat |
| https://www.w3.org/TR/sri-2/ | Algoritme sha256/384/512; ketidakcocokan menolak sumber | Sebagian halaman hanya sebagai ringkasan alat |
| https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity | Perilaku SRI dan syarat CORS lintas origin | Terbaca |
| https://security.snyk.io/package/npm/lenis/versions?page=1 | Baris 1.3.27 tanpa kerentanan tercatat | Keterangan basis data pihak ketiga, bukan jaminan |
| https://rviscomi.github.io/capo.js/user/validation | Dampak meta CSP pada preload scanner Chrome | Dibaca lewat agen pembaca halaman; tiket Chromium 1458493 yang ditautkan tidak dibuka |
| https://raw.githubusercontent.com/jsdelivr/data.jsdelivr.com/HEAD/README.md dan https://data.jsdelivr.com/v1/spec.yaml | Cara meminta daftar hash berkas paket | Spesifikasi terbaca sebagian |

Keempat sumber CSP/SRI pertama tidak menjawab dua hal: bagaimana kebijakan header dan meta digabung, dan perilaku SRI pada `file://`. Perilaku `file://` diuji langsung di Chromium. Gabungan header dan meta diuji lewat `uji-header-csp.mjs` (kedua kebijakan aktif).

## Belum terverifikasi
1. **Kecocokan Lenis dengan rilis resmi.** Daftar hash paket di jsDelivr tidak bisa dibuka (izin pengambilan halaman tidak dijawab) dan run tidak mencoba jalur lain. Hash di manifes membuktikan berkas tidak berubah sejak D1, bukan bahwa berkas itu asli.
2. Browser selain Chromium (Safari, Firefox), termasuk perilaku SRI pada `file://`.
3. URL deploy Vercel dan GitHub Pages yang sebenarnya (konektor Vercel dilarang, `main` tidak disentuh).
4. Berkas vendor memuat komentar `sourceMappingURL` ke `lenis.min.js.map` yang tidak ada di repo; hanya berpengaruh saat alat pengembang dibuka. Tidak diubah.
