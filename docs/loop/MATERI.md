# Daftar materi tulisan (tanpa video)

Semua materi NERUVIA tahap ini berupa teks dan latihan interaktif ringan. Tidak ada video, audio, atau gambar buatan yang wajib. Video dibuat terpisah di sesi lain dan bukan bagian loop ini.

## Standar satu pelajaran
Catatan 22 Nov (permintaan Master): kedalaman pelajaran mengikuti bagian "Standar kedalaman" di RUNBOOK.md (5–7 bagian, 700–1.100 kata, contoh berpasangan, latihan tiga tahap, minimal 4 rujukan). Poin 2 dan 3 di bawah adalah batas minimum lama.
Setiap pelajaran memuat urutan berikut, ditulis dalam Bahasa Indonesia yang sederhana (SPOK, kalimat pendek):
1. Tujuan: satu kalimat, "setelah ini kamu bisa ...".
2. Penjelasan inti: 150–300 kata, satu gagasan per paragraf.
3. Contoh: satu contoh nyata dengan data fiktif yang diberi label fiktif.
4. Latihan: satu tugas kecil yang bisa dikerjakan di chatbot AI apa pun.
5. Cek pemahaman: 3 pertanyaan pilihan ganda dengan penjelasan jawaban.
6. Ringkasan: 3 butir.
Istilah dan nada baku ada di `docs/loop/GLOSARIUM.md`. Alat bantu: `node tools/cek-materi.mjs` memeriksa panjang kalimat, struktur, dan klaim yang belum dikonfirmasi pada semua pelajaran (`docs/cek-materi.md`). Setiap draf ditandai `DRAF` sampai Master menyetujui. Tidak boleh memuat klaim yang belum dikonfirmasi (dukungan ChatGPT/Gemini/Claude tertentu, praktik dengan versi gratis, harga, sertifikat), dan tidak boleh menyalin teks dari situs lain.

## Level 1 · Modul 1 · Kenalan dengan AI (lima pelajaran sudah DRAF)
| No | Pelajaran | Jenis | Dikerjakan di |
|---|---|---|---|
| 1 | Apa itu AI, dan kenapa sekarang ramai dipakai | Konsep | Draf selesai (interaktif) |
| 2 | Cara chatbot menyusun jawaban | Konsep | Paket B |
| 3 | Menulis prompt pertama yang jelas | Praktik | Paket B |
| 4 | Memperbaiki hasil yang belum sesuai | Praktik | Paket C |
| 5 | Mengecek jawaban AI sebelum dipakai | Latihan | Paket C |

## Modul tambahan (disetujui sementara lewat pelimpahan Master 21 Nov, boleh diubah)
Dikerjakan di Paket E (Modul 2) dan Paket F (Modul 3); kesepuluh pelajarannya sudah DRAF.
**Modul 2 · Prompt yang efektif**
1. Memberi peran dan konteks
2. Menentukan format hasil
3. Memberi contoh agar hasil konsisten
4. Memecah tugas besar menjadi langkah kecil
5. Menyempurnakan prompt lewat percobaan berulang

**Modul 3 · Memakai AI dengan aman dan bertanggung jawab**
1. Data apa yang tidak boleh ditempel ke chatbot
2. Kenapa AI bisa keliru dengan yakin (halusinasi)
3. Keterbatasan dan bias jawaban AI
4. Etika dasar: menyebut bantuan AI dan menghormati karya orang lain
5. Kebiasaan kerja: tinjau, simpan versi, tanggung jawab tetap pada kamu

Rencana awal menunda Level 2 dan Level 3 sampai Level 1 disetujui. Level 2 kemudian dikerjakan sebagai DRAF lewat Paket G, I, dan J (bagian di bawah; PERLU-KEPUTUSAN butir 5). Level 3 baru berupa usulan riset.

## Level 2 · Modul 1 · AI untuk Kerja (Paket G, usulan Claude)
1. Merangkum dokumen panjang
2. Menulis email yang jelas dan sopan
3. Menyusun laporan singkat dari catatan
4. Mengolah data sederhana (tabel kecil)
5. Mengecek hasil sebelum dikirim ke orang lain


## Level 2 · Modul 2 · Riset dan belajar dengan AI (Paket I, ditambahkan Master 22 Nov)
1. Mencari informasi dan memeriksa sumbernya
2. Merangkum beberapa sumber tanpa mencampur fakta
3. Belajar topik baru lewat pertanyaan bertahap
4. Membuat kartu belajar dan soal latihan dari catatan
5. Mencatat rujukan dan menghindari plagiarisme

## Level 2 · Modul 3 · Menulis dan membuat konten dengan AI (Paket J, ditambahkan Master 22 Nov)
1. Menyunting tulisan sendiri dengan bantuan AI
2. Menyesuaikan tulisan untuk pembaca yang berbeda
3. Dari ide ke kerangka tulisan
4. Menerjemahkan dan menyesuaikan nada
5. Memeriksa orisinalitas dan hak cipta

Sebelum menulis, ikuti bagian "Riset rujukan" di RUNBOOK.md dan catat hasilnya di RUJUKAN.md.

## Level 3 · AI Lanjutan (usulan riset K1, 24 Nov 2026, belum dikerjakan)
Usulan tiga modul (Merancang alur kerja otomatis; Membuat asisten AI sendiri tanpa kode; Otomasi yang aman dan bisa dipertanggungjawabkan) beserta lima pelajaran tiap modul ada di `docs/riset/kurikulum-level3.md`, bagian 4. Belum disetujui Master dan belum masuk `kursus.json`. Tiga pertanyaan keputusan ada di bagian 7 dokumen itu.

## Jalur cybersecurity pemula (usulan riset K2, 24 Nov 2026, belum dikerjakan)
Usulan tiga modul (Akun yang sulit dibobol; Mengenali penipuan dan pesan palsu; Perangkat, data, dan privasi) beserta lima pelajaran tiap modul ada di `docs/riset/kurikulum-cybersecurity.md`, bagian 4. Hanya sisi pertahanan; aturan tulis di bagian 5 dokumen itu. Belum disetujui Master dan belum masuk `kursus.json`. Lima pertanyaan keputusan ada di bagian 7 dokumen itu.

Rancangan penempatan jalur ini di `kursus.json` (level `l4`, bidang `rumpun`, batas navigasi per rumpun, 15 id pelajaran) ada di `docs/riset/struktur-jalur.md` (K3, 24 Nov 2026). Belum dipasang.

## Level 3 · Modul 1 · Merancang alur kerja otomatis (cabang `materi-l3`, mulai 4 Des 2026)
Judul dan urutan mengikuti `docs/riset/kurikulum-level3.md` bagian 4. Modul ini sudah masuk `kursus.json`; Level 3 tetap `segera`. Kalimat "belum dikerjakan" pada bagian usulan di atas tidak berlaku lagi untuk Modul 1.

| No | Pelajaran | Jenis | Status |
|---|---|---|---|
| 1 | Memilih tugas berulang yang layak diotomasi | Praktik | DRAF (4 Des 2026) |
| 2 | Memecah tugas menjadi rantai langkah | Praktik | DRAF (4 Des 2026) |
| 3 | Alur tetap atau agen? | Konsep | belum |
| 4 | Menulis kartu rancangan otomasi | Praktik | belum |
| 5 | Menguji dengan contoh lama sebelum dipakai | Latihan | belum |

Catatan untuk audit: l3-m1-p2 menyebut “model Claude terbaru” menurut Claude Platform Docs (klaim cepat basi) dan studi AI Chains dengan 20 peserta (alat penelitian, 2021–2022). Contoh Wati melanjutkan cerita fiktif l3-m1-p1.

4 Des 2026 (slot 1, kerja B): l3-m1-p2 mendapat latihan kasus tambahan di bidang `interaktif` (dua kasus kerja: rekap klaim biaya dan aduan warga; tiga cek tambahan: rumus untuk hitungan, perbaikan di sumber, kapan satu prompt cukup). Dipilih karena latihannya paling pendek di Modul 1 (118 kata, p1 121 kata) dan keduanya belum punya latihan interaktif. Tiga soal `cek` lama tidak diubah karena validator mengunci tepat tiga soal. Id, status, dan isi lain tidak berubah. Klaim untuk diperiksa pada audit: tidak ada klaim produk baru; semua tokoh dan angka karangan.

## Level 3 · Modul 2 · Membuat asisten AI sendiri (tanpa kode) (cabang `materi-l3`, mulai 4 Des 2026)
Judul dan urutan mengikuti `docs/riset/kurikulum-level3.md` bagian 4. Modul ini sudah masuk `kursus.json`; Level 3 tetap `segera`. Jenis dan XP tiap pelajaran adalah tafsiran run, belum disetujui Master.

| No | Pelajaran | Jenis | Status |
|---|---|---|---|
| 1 | Apa itu asisten kustom | Konsep | DRAF (4 Des 2026) |
| 2 | Menulis instruksi tetap | Praktik | DRAF (4 Des 2026) |
| 3 | Menyiapkan bahan acuan | Praktik | belum |
| 4 | Menguji dan memperbaiki asisten | Latihan | belum |
| 5 | Memelihara asisten | Praktik | belum |

Catatan untuk audit: l3-m2-p1 bagian 3 menyebut pengalihan asisten kustom lama di OpenAI (11 Des 2026) dan Google (17 Nov dan 17 Des 2026) per 4 Des 2026. Periksa ulang setelah tanggal-tanggal itu.

Catatan untuk audit l3-m2-p2: saran Anthropic bahwa bahasa terlalu keras bisa membuat aturan diterapkan berlebihan hanya tentang model Claude yang lebih baru (cepat basi). Klaim Google tentang instruksi yang tidak sepenuhnya mencegah pembobolan dan kebocoran, serta contoh uji di Academy, dibaca per 4 Des 2026. Contoh Rudi melanjutkan cerita fiktif l3-m2-p1.

4 Des 2026 (slot 2, kerja B): l3-m2-p1 mendapat latihan kasus tambahan di bidang `interaktif` (dua kasus kerja: syarat surat di loket kelurahan dan bahan acuan tanya jawab cuti; tiga cek tambahan: tugas sekali jalan, kode pintu di instruksi, pertanyaan uji di luar bahan). Dipilih karena latihannya paling pendek di Modul 2 (147 kata, p2 162 kata) dan keduanya belum punya latihan interaktif. Tiga cek tambahan ada di `interaktif` karena validator mengunci tepat tiga soal `cek`. Id, status, dan isi lain tidak berubah. Klaim untuk diperiksa pada audit: pada sebagian layanan, isi berkas unggahan bisa muncul dalam jawaban bagi siapa pun yang boleh memakai asisten (dasar: dokumentasi Microsoft Agent Builder, diperbarui 20 Nov 2026). Semua tokoh dan tempat karangan.

## Level 3 · Modul 3 · Otomasi yang aman dan bisa dipertanggungjawabkan (cabang `materi-l3`, mulai 4 Des 2026)
Judul dan urutan mengikuti `docs/riset/kurikulum-level3.md` bagian 4. Modul ini sudah masuk `kursus.json`; Level 3 tetap `segera`. Jenis dan XP tiap pelajaran adalah tafsiran run, belum disetujui Master.

| No | Pelajaran | Jenis | Status |
|---|---|---|---|
| 1 | Izin akses dan data | Praktik | DRAF (4 Des 2026) |
| 2 | Titik tinjau manusia | Praktik | DRAF (4 Des 2026) |
| 3 | Kegagalan umum dan cara memantau | Konsep | belum |
| 4 | Keterbukaan dan aturan pakai di tim atau usaha kecil | Praktik | belum |
| 5 | Proyek akhir: rancang satu otomasi dari awal sampai pemeliharaan | Latihan | belum |

Catatan untuk audit: l3-m3-p1 memuat saran tentang data pelanggan sebagai informasi umum (perlu ditinjau, bukan nasihat hukum). Klaim OWASP merujuk entri LLM03:2026 dan contoh dari LLM06:2025.

Catatan untuk audit l3-m3-p2: (a) perilaku bawaan persetujuan bertahap Microsoft (hasil AI yang gagal memutuskan diteruskan) berasal dari dokumentasi fitur pratinjau, cepat basi; (b) halaman ICO memuat spanduk bahwa panduannya sedang ditinjau; (c) temuan Parasuraman dan Manzey hanya dibaca dari ringkasan abstrak, bukan teks penuh; (d) angka 50 balasan dan setiap balasan kelima adalah karangan untuk contoh; (e) contoh Bima melanjutkan cerita fiktif l3-m3-p1.

4 Des 2026 (slot 3, kerja B): l3-m3-p1 mendapat latihan kasus tambahan di bidang `interaktif` (dua kasus kerja: tawaran alat pencocok bukti transfer yang meminta izin berlebihan dan serah tugas rekap absensi; tiga cek tambahan: folder bersama di akun sekolah, larangan di instruksi dibanding hak lihat, hak lihat dan salinan data pelanggan). Dipilih karena latihannya paling pendek di Modul 3 (115 kata, p2 140 kata) dan keduanya belum punya latihan interaktif. Tiga cek tambahan ada di `interaktif` karena validator mengunci tepat tiga soal `cek`. Id, status, dan isi lain tidak berubah. Klaim untuk diperiksa pada audit: (a) Microsoft: ganti kata sandi tidak mempan terhadap persetujuan aplikasi jahat; (b) Google for Developers: pemutusan karena ganti kata sandi disebut untuk token berizin Gmail; (c) PS-5 dibaca di FedRAMP, belum di situs NIST. Semua tokoh dan tempat karangan.

## Glosarium Level 3 (cabang `materi-l3`)
4 Des 2026: sepuluh istilah dari usulan kurikulum ditambahkan ke `docs/loop/GLOSARIUM.md` bagian 3.6 (rantai langkah, alur tetap, agen, titik berhenti, kartu rancangan, contoh lama, titik tinjau manusia, tinjau sampel, jalur ke orang, catatan versi). Penulis pelajaran Level 3 berikutnya memakai bentuk di tabel itu, dan memperbarui kolom "Pertama" bila pelajarannya sudah ditulis.

4 Des 2026 (slot 4, kerja C2): sepuluh istilah dari enam pelajaran `l3-*` ditambahkan ke `docs/loop/GLOSARIUM.md` bagian 3.7 (konektor, akses atas namamu, perintah tersembunyi, kemandirian, kunci akses, data peka, menyamarkan, hasil antara, prompt sekali pakai, galat). Pelajaran tidak diubah. Untuk sunting lintas modul: `l3-m2-p1` dan `l3-m2-p2` menulis “kata sandi atau kunci akses”, padahal `l1-m3-p1` memakai “kunci akses” sebagai nama kelompok yang sudah mencakup kata sandi. Untuk jalur keamanan: lihat PERLU-KEPUTUSAN butir G-KA tentang passkey.

## Perdalaman Level 1 dan 2 (cabang `materi-l3`)
4 Des 2026 (slot 5, E1): `l1-m1-p2` diperdalam. Alasan dipilih: kata paling sedikit di Level 1, 6 bagian, tiga catatan `cek-materi` (opsi benar terpanjang, posisi jawaban sama, frasa kembar dengan `l1-m1-p1`). Id, urutan, dan status tidak berubah. Klaim cepat basi untuk diperiksa pada audit: (a) fitur memori bisa sudah aktif secara bawaan; (b) angka uji Tow Center Maret 2025 (lebih dari 60 persen) hanya untuk uji itu.

18 Des 2026 (slot 5, E1, dijalankan ulang atas permintaan Master setelah run awal berhenti di penjaga waktu): `l1-m3-p4` diperdalam. Alasan dipilih: latihan dan cek paling tipis di Level 1 (cek 229 kata, contoh 108), tiga soal dengan opsi benar paling panjang (K13), dua kalimat 31 dan 33 kata, frasa 16 kata kembar dengan `l1-m3-p5` (K15). Perubahan: kalimat panjang dipecah; bagian 2, 3, 4, dan 7 diperbarui dengan panduan Dikti 2024 (kebijakan tiap kampus, plagiarisme) dan penegasan APA (pernyataan kontribusi opsional kecuali diminta); latihan interaktif 5 pasangan ditambahkan (karang taruna, mahasiswa tanpa aturan AI, pernyataan yang jujur tentang pemeriksaan sebagian, brosur orang lain, pemakaian ringan); panjang opsi cek diseimbangkan dan posisi jawaban benar kini 2, 4, 1 menurut urutan soal. Kata 1.099 menjadi 1.135 (dalam toleransi 50; interaktif tidak dihitung). `cek-materi` 6 C menjadi 2 C (K04 sebutan Academy, K12). Id, urutan, status tidak berubah. Klaim cepat basi untuk diperiksa pada audit: (a) APA: pernyataan kontribusi opsional dan fitur AI bawaan tidak perlu disitasi (tanggal 15 Sep 2026 dan 9 Sep 2025); (b) panduan Dikti 2024 bisa diperbarui atau diganti, dan kebijakan kampus berubah; (c) aturan jurnal dan institusi berubah.

## Celah kurikulum Level 3 (slot 4, kerja G, cabang `materi-l3`)
4 Des 2026: tinjauan celah topik dan urutan prasyarat ada di `docs/riset/celah-level3-04des.md`. Empat usulan pelajaran (U1 sampai U4) menunggu keputusan Master (PERLU-KEPUTUSAN butir G-L3); belum ada yang masuk `kursus.json`.

Untuk penulis pelajaran Level 3 berikutnya (saran, bukan perubahan cakupan): `l3-m2-p4` melanjutkan uji di `l3-m2-p2`, bukan mengulangnya; `l3-m2-p3` merapikan berkas bahan yang sama lalu mengulang lima pertanyaan; `l3-m1-p4` memberi definisi singkat "titik tinjau manusia" dan menunjuk ke Modul 3; `l3-m3-p3` berfokus pada cara menyadari kegagalan dan menautkannya ke pemicu berhenti di `l3-m3-p2`.

4 Des 2026 (slot 5, E2): `l2-m3-p5` diperdalam. Alasan dipilih: contoh paling pendek di Level 2, latihan termasuk paling pendek, tidak ada satu pun sumber Indonesia, empat kalimat di atas 30 kata, dan 19 kata kembar dengan `l2-m2-p5`. Ditambah: bagian hak cipta Indonesia (informasi umum, perlu ditinjau), contoh kasus Indonesia, latihan interaktif lima pasangan, dua soal cek diganti. Id, urutan, dan status tidak berubah. Klaim cepat basi untuk diperiksa pada audit: (a) revisi UU Hak Cipta belum disahkan per 4 Des 2026; (b) pernyataan Menteri Hukum soal karya sepenuhnya AI (Okt 2026) baru rencana pengaturan; (c) laporan U.S. Copyright Office 2025; (d) posisi Oxford dan TEQSA soal detektor.

## Audit klaim cepat basi Level 1 dan 2 (slot 5, D2, 4 Des 2026 malam, cabang `materi-l3`)
Cakupan: 30 pelajaran disaring dengan pencarian kata (nama produk, fitur, tahun, angka, aturan), lalu klaim tentang produk, fitur, panduan resmi, dan regulasi diperiksa ke sumbernya. Sumber web dibaca lewat ringkasan alat. Rincian URL ada di RUJUKAN.

| Klaim | Pelajaran | Hasil 4 Des 2026 |
|---|---|---|
| Fitur memori bisa sudah aktif sejak awal | l1-m1-p2 | Cocok (bantuan Claude: aktif bawaan pada paket pribadi). Halaman Gemini tidak menyebut bawaannya |
| Model tidak tahu hal sesudah batas pengetahuan kecuali memakai pencarian | l1-m3-p3, l2-m2-p1 | Cocok |
| Tiga sampai lima contoh; contoh beragam; pemisah | l1-m2-p3 | Cocok (dokumen Claude; halaman Google diperbarui 1 Des 2026) |
| Pemecahan eksplisit tetap berguna untuk memeriksa hasil antara; pola draf, tinjau, perbaiki | l1-m2-p4, l1-m2-p5 | Cocok |
| Model penalaran modern makin mampu berpikir bertahap sendiri | l1-m2-p4 | Cocok |
| Sebagian layanan melatih model dari masukan; hapus percakapan dan minta penghapusan | l1-m3-p1 | Cocok (Claude Academy, kantor privasi Kanada) |
| Definisi halusinasi; teknik mengurangi, tidak menghilangkan | l1-m3-p2 | Cocok |
| Pernyataan lima unsur | l1-m3-p4, l2-m2-p5, l2-m3-p5 | Cocok |
| APA: penulis rujukan perusahaan, tanggal percakapan, prompt tidak masuk daftar, AI bukan penulis, unsur pernyataan kontribusi | l1-m3-p4, l2-m2-p5 | Cocok |
| APA: tidak semua pemakaian AI perlu disitasi | l1-m3-p4 | Cocok; dasarnya Bagian 2 (bukan Bagian 1). Kalimat diberi contoh yang tepat |
| Google Docs: versi bisa diberi nama, hapus riwayat permanen | l1-m3-p5 | Cocok (hapus riwayat hanya untuk pemilik berkas dengan akun pribadi) |
| ICO soal automation bias | l1-m3-p5 | Cocok, tetapi panduan berspanduk sedang ditinjau. Diberi keterangan di pelajaran |
| Dokumen panjang di bagian atas | l2-m1-p1 | Cocok |
| “Alat analisis” Anthropic: kode yang dijalankan bisa dilihat | l2-m1-p4 | **Diubah.** Halaman alat analisis tidak ditemukan lewat pencarian; halaman penggantinya menyebut asisten menjalankan kode dan tindakannya bisa ditinjau, tidak tegas menyebut kode bisa dilihat |
| FAQ Copilot di Excel: tinjau dan verifikasi; hindari keputusan bidang sensitif | l2-m1-p4 | Cocok (alamat halaman berganti) |
| Empat sudut menilai hasil; klaim tak terlacak belum terkonfirmasi | l2-m1-p5 | Cocok |
| Sebut bahasa asal dan tujuan; gaya penutur asli; konteks budaya | l2-m3-p4 | Cocok |
| Uji “tunjukkan prompt ke rekan” | l2-m3-p2 | Cocok |
| Revisi UU Hak Cipta belum disahkan | l2-m3-p5 | **Diperbarui.** Masih dibahas; berita menyebut target 12, 15, atau 17 Des 2026. Ditambah “ditargetkan Desember 2026” |
| Menteri Hukum soal karya sepenuhnya AI (rencana) | l2-m3-p5 | Cocok (ANTARA Bali, 7 Okt 2026) |
| U.S. Copyright Office: prompt saja tidak cukup | l2-m3-p5 | Cocok (laporan 29 Jan 2025) |

**Periksa lagi segera:** status RUU Hak Cipta sesudah 12 dan 17 Des 2026. Bila disahkan, bagian hukum l2-m3-p5 (termasuk soal cek pertama) harus ditinjau ulang oleh orang yang paham hukum.

**Belum terkonfirmasi atau tidak diperiksa ulang:** status dan perubahan UU Pelindungan Data Pribadi (halaman resmi gagal dibuka; l1-m3-p1 hanya menyebut aturan itu ada); halaman privasi Anthropic (tidak terbuka); posisi TEQSA dan Oxford (sudah diperiksa pada E2 siang ini); halaman Microsoft Learn dan Google Cloud soal pemecahan tugas; kategori dampak Microsoft; panduan menulis Kanada; Digital.gov; hasil studi bertanggal (ASIC, Tow Center, Breakstone, Dunlosky, Kestin, Bastani, CMU, Drexel, Sharma) yang tidak termasuk klaim cepat basi.

## Audit fakta Level 3 Modul 1 (slot 1, kerja D, 4 Des 2026 malam, cabang `materi-l3`)
Cakupan: `l3-m1-p1` dan `l3-m1-p2` (bagian, contoh, latihan, latihan interaktif, cek, ringkasan). p3 sampai p5 belum ditulis. Sumber di RUJUKAN. Tidak ditemukan klaim yang bertentangan dengan sumbernya.

| Klaim | Pelajaran | Hasil 4 Des 2026 |
|---|---|---|
| Claude Academy memulai dari beban kerja, bukan alat; “apakah sebaiknya”, bukan hanya “bisa” | p1 | Cocok |
| Power Platform: dahulukan tugas prosedural dan rawan salah; yang jarang tidak diprioritaskan; umur tugas; alur campuran | p1 | Cocok |
| NIST: catat kerugian akibat kesalahan AI, termasuk non-uang (MAP 3.2) | p1 | Cocok. **Diperjelas:** disebut versi 1.0; dua contoh kerugian diberi tanda buatan sendiri, bukan dari NIST |
| Pola rantai untuk subtugas tetap; waktu tunggu ditukar ketepatan; istilah “gate” | p2 | Cocok |
| Google Cloud: bagian yang tidak saling menunggu dikerjakan terpisah lalu digabung | p2 | Cocok (alamat halaman berganti) |
| Microsoft Learn: tetapkan bentuk masukan dan keluaran; cek bentuk lalu isi | p2 | Cocok |
| Claude Academy: pekerjaan tanpa model boleh disisipkan; buat lalu revisi terarah | p2 | Cocok |
| AI Chains: 20 peserta; hasil dan rasa kendali membaik | p2 | Cocok. **Diperjelas:** tahun 2022 dicantumkan |
| Model Claude terbaru menangani sebagian besar penalaran bertahap | p2 | Cocok (alamat halaman berganti). **Diperjelas:** diberi “Per Desember 2026” |
| Hitungan contoh dan soal (330, 160, 1,5, 27.000) | p1, p2 | Dihitung ulang, cocok |
| Rujukan ke pelajaran Level 1 (data; memecah tugas) | p1, p2 | Judul tujuan ada di `kursus.json` |

Kalimat lain di p2 dipendekkan sedikit agar jumlah kata tetap di batas 1.100. Id, status, dan `kursus.json` tidak berubah.

**Periksa lagi:** (a) NIST menyatakan AI RMF 1.0 sedang direvisi, tanpa tanggal terbit pengganti; (b) saran Claude Platform Docs soal rantai prompt cepat basi; (c) halaman Anthropic 2024 memberi catatan bahwa banyak alatnya sudah berubah.

**Tidak diperiksa:** halaman bantuan Google SUMIF dan SUMIFS (latihan tidak menyebut fungsi itu); sumber di luar Claude Academy dan Microsoft Learn hanya dibaca lewat ringkasan alat; contoh dan latihan tidak dijalankan di chatbot sungguhan.

## Audit fakta Level 3 Modul 2 (slot 2, kerja D, 4 Des 2026 malam, cabang `materi-l3`)
Cakupan: `l3-m2-p1` dan `l3-m2-p2` (bagian, contoh, latihan, latihan interaktif p1, cek, ringkasan). p3 sampai p5 belum ditulis. Sumber di RUJUKAN. Empat kalimat diperbaiki.

| Klaim | Pelajaran | Hasil 4 Des 2026 |
|---|---|---|
| Instruksi proyek berlaku di tiap percakapan; kapan proyek layak dipakai | p1, p2 | Cocok |
| Proyek menyimpan pengetahuan, skill menyimpan cara mengerjakan | p1 | Cocok |
| Microsoft: pisahkan instruksi dan sumber pengetahuan | p1 | Cocok |
| “Microsoft: instruksi tidak menjamin perilaku” | p1 | **Diubah.** Halaman praktik terbaik tidak menyatakan itu secara umum. Yang tertulis: menambah sumber tidak otomatis menghentikan pengetahuan bawaan, dan pengaturan khusus untuk membatasinya bukan jaminan |
| Isi berkas unggahan bisa sampai ke pengguna asisten (Agent Builder, ada pengecualian label sensitivitas) | p1 interaktif | Cocok |
| Pengalihan GPT kustom (11 Des 2026, rincian tanggal untuk Enterprise, bisa berubah) dan Gems (17 Nov dan 17 Des 2026, akun pribadi 18 tahun ke atas); tindakan khusus dan sebagian jenis berkas tidak pindah | p1 | Cocok |
| OWASP: rahasia tidak ditaruh di instruksi tersembunyi; instruksi bukan pengaman | p1 | Cocok |
| Peran satu kalimat memengaruhi fokus dan nada; sebut alasan; uji rekan | p2 | Cocok. **Diperjelas:** uji rekan di sumber menyebut Claude, bukan model apa pun |
| “Anthropic dan Microsoft: utamakan yang harus dilakukan” | p2 | **Dipersempit.** Saran Anthropic ada di bagian bentuk jawaban; Microsoft menyatakannya umum |
| “Bahasa terlalu keras membuat aturan diterapkan berlebihan pada model Claude yang lebih baru” | p2 | **Dipersempit.** Sumber menyebut Claude Opus 4.5 dan 4.6, dan pemicuan alat atau skill yang berlebihan |
| Izinkan mengaku tidak tahu; teknik mengurangi, tidak menghilangkan | p2 | Cocok |
| OpenAI (5 Sep 2025): pelatihan dan penilaian menghargai tebakan | p2 | Cocok |
| Contoh uji Academy: isian kosong diizinkan tanpa syarat | p2 | Cocok |
| Arahan pendek dan bisa dicek lebih terkendali; nyatakan tujuan | p2 | Cocok |
| Google Cloud (diperbarui 1 Des 2026): instruksi tidak sepenuhnya mencegah pembobolan dan kebocoran | p2 | Cocok |
| Microsoft dan Google menempatkan nada dan aturan di instruksi | p2 | Cocok |

Id, status, struktur, dan `kursus.json` tidak berubah. Kedua pelajaran 1.098 kata.

**Periksa lagi:** (a) pengalihan GPT kustom dan Gems sesudah 11 dan 17 Des 2026 (kalimat “Per 4 Desember 2026” di p1 bagian 3); (b) saran Anthropic tentang Opus 4.5 dan 4.6 cepat basi; pertimbangkan membuang kalimat itu saat sunting karena terlalu khusus untuk pemula.

**Tidak diperiksa:** halaman Gemini “Get started with Gems” dan Microsoft “Declarative agents overview” (tidak ada klaim yang hanya bergantung pada keduanya); halaman web selain Claude Academy dan Microsoft Learn dibaca lewat ringkasan alat; contoh dan latihan tidak dijalankan di chatbot sungguhan.

## Audit fakta Level 3 Modul 3 (slot 3, kerja D, 4 Des 2026 malam, cabang `materi-l3`)
Cakupan: `l3-m3-p1` dan `l3-m3-p2` (bagian, contoh, latihan, latihan interaktif p1, cek, ringkasan). p3 sampai p5 belum ditulis. Sumber di RUJUKAN. Tiga temuan disunting; tidak ada angka atau nama fitur yang keliru.

| Klaim | Pelajaran | Hasil 4 Des 2026 |
|---|---|---|
| Konektor bisa mencari, membaca, dan pada sebagian sambungan bertindak atas namamu; jangkauan mengikuti hak akun | p1 | Cocok |
| Microsoft Graph: akses aplikasi tanpa pengguna jauh lebih luas dan perlu persetujuan admin | p1 | Cocok |
| Bantuan akun Google: hak lihat dan salin atau ubah dan hapus; jangan beri kata sandi; mencabut akses tidak otomatis menghapus data yang sudah diambil | p1 | Cocok (kini dibaca ulang, melengkapi catatan slot 3 kerja B) |
| “Periksa nama pembuat aplikasinya” | p1 bagian 2 | **Diubah.** Dokumentasi Microsoft memperingatkan nama dan domain aplikasi bisa ditiru. Kini: periksa siapa pembuatnya, sebab nama aplikasi bisa ditiru |
| NIST: izin minimum; OWASP: fungsi, izin, kemandirian berlebihan; otorisasi tidak diserahkan ke model | p1 | Cocok |
| OWASP LLM06:2025: contoh email berisi perintah tersembunyi, hak baca saja, kirim manual | p1 | Cocok. Daftar 2026 sudah ada (LLM03:2026); teks pelajaran tidak menyebut nomor |
| Folder kerja tersendiri, uji pada salinan, cadangan | p1 | Cocok |
| Ganti kata sandi tidak mempan terhadap persetujuan aplikasi jahat; Google: pemutusan karena ganti kata sandi hanya disebut untuk token berizin Gmail | p1 interaktif | Cocok (halaman Google bertanggal 19 Nov 2026) |
| PS-5 meminta peninjauan akses saat pindah tugas | p1 interaktif | Cocok, kini dibaca di publikasi NIST SP 800-53 Rev. 5 (sebelumnya hanya salinan FedRAMP) |
| Masukan sama bisa beda hasil; draf rapi belum tentu benar; AI menyarankan pembayaran, pemilik memutuskan; kemandirian sebanding keandalan | p2 | Cocok |
| OWASP: tindakan berdampak besar disetujui manusia sebelum dijalankan | p2 | Cocok |
| Parasuraman dan Manzey (2010): pada pemula maupun ahli | p2 | Cocok menurut abstrak di TRID |
| Goddard dkk.: “bukti manfaat pelatihan masih campuran” | p2 | **Diubah.** Simpulan tinjauan itu menyatakan pelatihan memperbaiki ketergantungan yang pantas, sementara bagian pembahasan mencatat studi tanpa pengaruh. Kini kedua sisi disebut |
| ICO: beban peninjau masuk akal; pembatalan dicatat beserta alasan | p2 | Cocok. **Ditambah:** panduan itu sedang ditinjau (spanduk di halaman) |
| NIST AI RMF, MANAGE 2.4 | p2 | Cocok (versi 1.0) |
| Microsoft: tahap AI yang gagal memutuskan secara bawaan diteruskan; fitur pratinjau | p2 | Cocok, masih pratinjau |
| Rujukan silang: lima kelompok data (l1-m3-p1), cek antarlangkah, tokoh Bima | p1, p2 | Cocok |

Beberapa kalimat p2 dipendekkan agar tetap 1.100 kata (p1 1.060). Id, status, struktur, soal, dan `kursus.json` tidak berubah.

**Periksa lagi:** (a) persetujuan bertahap Microsoft masih pratinjau, perilaku bawaannya cepat basi; (b) panduan ICO bisa berubah karena Data (Use and Access) Act; (c) NIST menyatakan AI RMF 1.0 sedang direvisi (catatan audit l3-m1, tidak dibaca ulang di sini).

**Belum terkonfirmasi atau tidak diperiksa:** abstrak PubMed Parasuraman dan Manzey tidak terbuka dan teks penuhnya tidak dibaca; tidak ada sumber atau peraturan Indonesia yang dibaca, jadi bagian data pelanggan dan keputusan berisiko tinggi tetap informasi umum dan perlu ditinjau; contoh dan latihan tidak dijalankan di chatbot sungguhan.

## Sunting lintas modul Level 3 (slot 4, kerja F, cabang `materi-l3`)
5 Des 2026: enam pelajaran `l3-*` yang sudah ada disunting. Id, status, struktur, jawaban benar, dan `kursus.json` tidak berubah.

- Istilah disamakan dengan GLOSARIUM: “arahan” menjadi “instruksi”; “kata sandi atau kunci akses” menjadi “kunci akses seperti kata sandi”; “pemicu” di `l3-m3-p2` dibedakan dari “pemicu berhenti”; “pemicu penghentian” menjadi “pemicu berhenti”.
- Di latihan interaktif `l3-m1-p2` dan `l3-m2-p1`: kata kerja “karang” menjadi “buat” atau “susun”, dan “rekaan” diganti, sesuai GLOSARIUM.
- Definisi singkat pada pemakaian pertama: konektor, kemandirian, perintah tersembunyi (`l3-m3-p1`), galat (`l3-m3-p2`), jalur ke orang (`l3-m2-p1`).
- Rujukan silang antar modul berupa teks (skema tidak punya bidang tautan): Modul 1 ke Modul 3 (`l3-m1-p1` dua tempat, `l3-m1-p2`), Modul 2 ke Modul 3 (`l3-m2-p1`, `l3-m2-p2`), Modul 3 ke Modul 1 dan 2 (`l3-m3-p1`, `l3-m3-p2`).
- Kalimat saran Anthropic tentang Claude Opus 4.5 dan 4.6 di `l3-m2-p2` dibuang (saran audit fakta Modul 2: cepat basi dan terlalu khusus). Butir periksa ulang (b) pada audit itu tidak berlaku lagi.

Untuk penulis p3 sampai p5: pakai “instruksi”, bukan “arahan”. Jumlah kata keenam pelajaran kini 1.097 sampai 1.100, jadi tambahan baru perlu diimbangi pemangkasan.

## Sunting keterbacaan dan tautan Level 3 Modul 1 (slot 1, kerja F, cabang `materi-l3`)
5 Des 2026: `l3-m1-p1` dan `l3-m1-p2` disunting. Id, status, struktur, jawaban benar, latihan interaktif, dan `kursus.json` tidak berubah. p3 sampai p5 belum ditulis.

- Kalimat: subjek dan acuan diperjelas (kata ganti “ia” untuk kesalahan, “menit sekarang”, “calon” menjadi “calon otomasi”, “tanyakan ke orangnya” menjadi “tanyakan kepada pengirimnya”). Tiga penjelasan jawaban di p2 dipadatkan.
- Istilah: contoh p2 memakai “menyamarkan” dan penjelasan titik tinjau manusia disamakan dengan GLOSARIUM.
- Rujukan silang berupa teks: judul pelajaran Level 1 tentang data (p1) dan tentang memecah tugas (p2), judul pelajaran Level 2 tentang mengecek hasil (p2), lanjutan ke rantai langkah (p1) dan ke kartu rancangan serta pengujian (p2).
- “Alur campuran” di p1 diberi keterangan “otomatis dan manual”, dicocokkan dengan halaman Microsoft.
- Panjang: p1 1.113 kata (13 di atas 1.100, dalam toleransi 50), p2 1.100 kata. Tambahan baru di p1 perlu diimbangi pemangkasan.

Untuk penulis p3: p2 sudah menyebut bahwa pelajaran berikutnya membahas alur tetap dan agen. Untuk p4 dan p5: p2 meminta pembaca menyimpan catatan rantai untuk dipakai di sana.
