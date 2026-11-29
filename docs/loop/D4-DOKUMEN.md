# D4 · Perbarui README dan docs (Min 29 Nov 2026)

## Ringkasan
Dokumen hidup dicocokkan dengan isi repo `dev` lewat alat baru `tools/uji-dokumen.mjs` ditambah pembacaan ulang manual. Yang basi sudah diperbaiki. Tidak ada kode situs, konten pelajaran, SQL, atau pengaturan layanan yang diubah. Snapshot ke Notion **tidak dibuat**: RUNBOOK hanya mengizinkannya bila Master sudah memberi izin di PERLU-KEPUTUSAN, dan izin itu belum ada (butir D4 di berkas tersebut).

## Rencana
1. Ukur dasar: gerbang pada salinan bersih `dev` sebelum perubahan.
2. Tulis alat yang memeriksa hal yang bisa dihitung, jalankan pada dokumen lama.
3. Perbaiki dokumen, termasuk hal yang hanya bisa ditemukan dengan membaca.
4. Uji alat (kasus negatif, mutasi), coba petunjuk "Menjalankan" di browser, ulangi gerbang.

## Temuan alat pada dokumen lama
Dijalankan pada dokumen sebelum diubah (satu-satunya berkas baru saat itu adalah alatnya sendiri). Dari 12 temuan, 2 hanya karena alat baru belum disebut; 10 sisanya sudah ada sebelum D4.

| Temuan lama | Jumlah | Tindakan |
|---|---|---|
| `docs/arsitektur.md` tidak menyebut empat alat uji (`uji-cek-materi`, `uji-komentar-draf`, `uji-tautan-browser`, `uji-uji-semua`) dan satu berkas SQL uji | 5 | Ditambahkan |
| Jumlah berkas di `docs/arsitektur.md` basi (total, akar, `tools/`, `docs/`) | 4 | Dihitung ulang |
| PRD menulis Level 2 Modul 3 "draf 1 dari 5", padahal 5 dari 5 | 1 | Diperbaiki |

## Sesudah hasil D3 masuk
D3 (run lain) selesai saat D4 berjalan dan menambah satu alat serta satu laporan. Alat D4 yang dijalankan lagi menemukan 7 hal: alat `tools/uji-aksesibilitas.mjs` belum ada di README dan arsitektur (2), jumlah berkas basi (4), dan 1 salah deteksi pada alat D4 sendiri: hash commit D3 di antrean ditulis berkutip balik. Dokumen diperbarui; alat diperbaiki agar menerima hash berkutip berpasangan saja (3 uji tambahan: hash berkutip yang tidak ada, kutip tidak berpasangan, dan kontrol hash berkutip yang sah). Daftar berkas akar di arsitektur juga belum memuat `.gitattributes` (ditemukan saat membaca).

## Temuan dari pembacaan manual
Alat tidak bisa menangkap kalimat yang sudah tidak benar. Ini ditemukan dengan membaca:

| Dokumen | Yang basi atau menyesatkan | Perbaikan |
|---|---|---|
| `docs/waitlist-backend.md` | Menyebut SQL S2 "BELUM diterapkan", padahal PERLU-KEPUTUSAN butir 9 mencatat bagian A sampai C diterapkan 22 Nov | Status diperbaiki; bagian D tetap belum |
| `docs/waitlist-backend.md`, README | Menyuruh menambah blok `<script>` berisi endpoint di `index.html`; cara itu bertentangan dengan `config.js` dan akan diblokir CSP | Diarahkan ke `config.js` dan generator CSP |
| `docs/admin.md` | Langkah membuat akun admin menyuruh "Add user" tanpa lebih dulu membuka trigger penutup pendaftaran, sehingga pasti ditolak | Urutan langkah ditulis ulang: buka sementara, buat, tutup lagi |
| README | `admin/` "tahap 1 dari 3"; SQL perketat waitlist disebut belum diterapkan | Diperbaiki |
| README | Status isi kursus berupa satu paragraf sangat panjang | Diganti tabel yang dibuat dari `kursus.json` |
| README | Tidak ada peta dokumen | Bagian "Peta dokumen" |
| PRD bagian 5 | Status per 21 Nov; halaman admin, 404, dan `robots.txt` tidak tercantum | Status per 29 Nov (keputusan produk tidak diubah) |
| `docs/loop/MATERI.md` | "sedang dirancang" dan "Level 2 baru dirancang setelah Level 1 disetujui" | Disesuaikan dengan keadaan |
| `docs/security/auth-komentar.md` | Belum menyebut bahwa pendaftaran sudah ditutup di database | Ditambahkan |
| `docs/loop/RUNBOOK.md` | Jumlah pemeriksaan tiga alat basi: 66 jadi 72, 71 jadi 72, 134 jadi 137 (dibandingkan dengan keluaran alat pada run ini) | Diperbaiki |
| `docs/panduan-penulis.md`, `docs/cek-materi.md` | Angka pelajaran 24 Nov | Diukur ulang dan diberi tanggal |

Tidak diubah, dengan alasan: komentar kepala `supabase/waitlist.sql` masih menulis "Belum diterapkan" (run terjadwal tidak menyentuh `supabase/`); kalimat "bertanda kuning" soal Kebijakan Privasi menunggu keputusan H4; catatan sejarah (PROGRESS, audit, laporan kegiatan) dibiarkan apa adanya.

## Alat `tools/uji-dokumen.mjs`
| Kode | Pemeriksaan |
|---|---|
| U01 | Jalur berkas dalam tanda kutip balik di dokumen hidup ada |
| U02 | Perintah `node tools/...` menunjuk alat yang ada dan opsinya dikenal |
| U03 | Tautan Markdown relatif tidak putus |
| U04 | Alat, halaman, SQL, dan dokumen tercakup di README atau arsitektur |
| U05 | Jumlah berkas, level, pelajaran, id, aturan header, dan status draf di PRD cocok |
| U06 | Hash commit tiap baris "selesai" di antrean ada di riwayat |
| U07 | Tidak ada alamat email selain contoh (nilainya tidak dicetak) |

Alat hanya membaca, tanpa jaringan dan tanpa shell, tidak mengikuti tautan simbolik, menolak berkas di atas 2 MB, dan membersihkan karakter kendali sebelum mencetak.

**Uji:** 57 pemeriksaan mandiri pada repo git tiruan, sebagian besar kasus negatif, termasuk masukan jahat (jalur keluar dari akar, berkas nyata di luar akar, kode escape terminal, pengecoh arah, tautan simbolik, hash berisi opsi git, baris sangat panjang). Uji mutasi: 20 kerusakan sengaja pada salinan alat; putaran pertama menangkap 18, dua yang lolos (penjaga keluar akar dan opsi asing) karena ujinya terlalu lemah, lalu uji diperkuat dan 20 dari 20 tertangkap. Setelah aturan opsi diperketat dan penanganan hash berkutip ditambahkan, uji mutasi diulang dengan 22 kerusakan: 22 tertangkap, kontrol tanpa perubahan lulus.

**Batas:** pemeriksa pola teks. Tidak menilai kebenaran kalimat, tidak memeriksa angka jumlah pemeriksaan alat lain, tidak memeriksa tautan eksternal atau jangkar dalam dokumen, dan U01 menerima nama berkas tanpa folder bila ada berkas bernama sama di mana pun.

## Bukti pengukuran
Gerbang dijalankan dua kali. **Dasar:** salinan bersih `dev` pada `47578e0`, sebelum perubahan apa pun. **Akhir:** `dev` sesudah D3 (`568b095`) ditambah semua perubahan D4. D4 tidak mengubah kode situs, jadi gerbang browser menjadi pagar regresi, bukan bukti perbaikan. Semua perintah pada kedua putaran keluar dengan kode 0.

| Perintah (`node tools/...`) | Dasar | Akhir |
|---|---|---|
| `uji-keamanan.mjs` (penuh) | 921 lulus, 0 gagal | 925 lulus, 0 gagal (D3 dan D4 menambah berkas yang dipindai) |
| `uji-semua.mjs --penuh --lengkap` | semua langkah lulus (dijalankan sebagai `--penuh` 3 dari 3 dan `--lengkap` 8 dari 8) | 8 dari 8 |
| `uji-uji-semua.mjs` | 75 dari 75 (lihat catatan) | 75 dari 75 |
| `uji-cek-materi.mjs` | 137 | 137 |
| `uji-aset.mjs` | lulus, 72 kasus uji mandiri | sama |
| `uji-seo.mjs` | 357 (163 kasus negatif) | 357 |
| `uji-lanjut-belajar.mjs` | 137 | 137 |
| `uji-latihan-interaktif.mjs` | 140 | 140 |
| `uji-cls-pelajaran.mjs` | 72 | 72 |
| `uji-header-csp.mjs` | 216 | 216 |
| `uji-csp-sri.mjs` | 280 | 280 |
| `uji-gerak.mjs` | 22, uji mandiri 46 | sama |
| `uji-tautan-belajar.mjs` | 340 (39 kasus negatif) | 340 |
| `uji-404.mjs` | 727 | 727 |
| `uji-tautan.mjs` | 135 | 135 |
| `uji-keyboard.mjs` | 437 (43 kasus negatif) | 437 |
| `uji-viewport.mjs` | 406 pemuatan, 0 temuan; uji mandiri 62 dari 62 | sama |
| `uji-aksesibilitas.mjs` | belum ada (alat D3) | 102 lulus (47 kasus negatif) |
| `uji-muat-neru.mjs`, `uji-impor-draf.mjs`, `uji-komentar-draf.mjs`, `uji-impor-progres.mjs` | tidak dijalankan terpisah | 90, 19, 28, dan lulus |
| `validasi-kursus.mjs`, `buat-vercel-json.mjs --cek`, `buat-seo.mjs --cek` | tidak dijalankan terpisah | sesuai |

Catatan: pada run ini `uji-uji-semua.mjs` pernah gagal sekali (74 dari 75) lalu lulus saat diulang, termasuk pada kedua putaran di atas. Dicatat di PERLU-KEPUTUSAN; ujinya tidak diubah.

**Alat dokumen.** Dokumen lama: 12 temuan (15 dokumen, 494 jalur, 91 perintah, 24 opsi, 118 butir cakupan, 29 angka, 59 hash). Dokumen akhir: 0 temuan.

**Petunjuk "Menjalankan" di README.** `python3 -m http.server`, lalu `/`, `/belajar/`, pelajaran `l1-m1-p1`, dan `/admin/` pada 390, 768, 1440 px, diulang sesudah D3 masuk: 12 pemuatan berkode 200, 0 galat konsol, tanpa gulir samping, tanpa permintaan keluar. Foto layar pertama diperiksa. Klaim yang belum dikonfirmasi masih tampil di beranda (temuan F1, menunggu Master).

**Baca ulang.** Diff dokumen dibaca ulang dengan sikap curiga dan klaim baru dicocokkan dengan sumbernya: perintah trigger dengan `supabase/admin/004-tutup-pendaftaran.sql`, status S2 A sampai C dengan PERLU-KEPUTUSAN butir 9, tabel isi kursus dengan `content/kursus.json`, host CSP dengan `tools/buat-vercel-json.mjs`, serta jumlah berkas `main` (75) dan jarak commit (268) dengan git.

## Yang tidak diperiksa
- Keadaan nyata di Supabase (migrasi, trigger, akun) dan di Vercel: konektornya tidak diizinkan untuk run otomatis. Status "sudah diterapkan" disalin dari catatan di repo.
- Urutan baru membuat akun admin di `docs/admin.md` belum dicoba di Supabase.
- Notion: tidak dibuka, snapshot tidak dibuat.
- Kebenaran setiap kalimat di dokumen riset, draf, dan laporan lama; catatan sejarah tidak disunting. Dokumen panjang tidak dibaca ulang kata demi kata.
- Tautan eksternal dan jangkar di dalam dokumen.
- Klaim jumlah pemeriksaan di luar yang disebut di atas (misalnya angka uji mutasi di dokumen lain).
- URL tayang, Safari, Firefox, perangkat asli, dan pembaca layar.
