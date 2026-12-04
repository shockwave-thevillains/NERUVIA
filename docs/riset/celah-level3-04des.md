# Celah kurikulum Level 3 "AI Lanjutan"

Disusun Jum 4 Des 2026 oleh run terjadwal (slot 4, kerja G). Ini bahan keputusan, bukan keputusan. `content/kursus.json`, pelajaran, validator, dan situs tidak diubah. Semua isi sumber dirangkum dengan kata sendiri.

## 1. Ringkasan

- Dasar tinjauan: `docs/riset/kurikulum-level3.md` bagian 4 (15 pelajaran), enam pelajaran yang sudah DRAF (`l3-m1-p1`, `l3-m1-p2`, `l3-m2-p1`, `l3-m2-p2`, `l3-m3-p1`, `l3-m3-p2`), dan judul sembilan pelajaran yang belum ditulis.
- Empat celah: (C1) teks dari pihak lain yang diperlakukan AI sebagai perintah; (C2) cara alur berjalan sendiri; (C3) jawaban yang bisa dilacak ke bahan acuan; (C4) membagikan asisten kepada orang lain.
- Tiga hal urutan yang perlu perhatian penulis: satu tumpang tindih dengan pelajaran yang belum ditulis, serta satu bahan dan satu konsep yang dipakai sebelum diajarkan penuh.
- Usulan: empat pelajaran tambahan (bagian 4). Urutan prioritas: U1, U2, U4, U3. Alternatif tanpa menambah pelajaran ada di bagian 5.
- Sembilan pelajaran belum ditulis, jadi sebagian celah masih bisa tertutup saat ditulis. Celah dinilai dari judul dan cakupan di usulan kurikulum, bukan dari isi yang belum ada.

## 2. Celah topik

| Kode | Topik | Yang sudah ada | Yang belum ada | Rencana yang paling dekat |
|---|---|---|---|---|
| C1 | Teks dari luar (email, dokumen, halaman web) yang ikut dipatuhi AI | `l3-m3-p1` memberi satu paragraf "Tulisan orang lain ikut masuk" dengan contoh email, dan satu soal yang menyinggung perintah tersembunyi | Nama gejalanya, cara mengenali jalur masuknya, latihan aman, dan apa yang dilakukan bila dicurigai | `l3-m3-p3` (daftar di usulan: hasil keliru, putaran tanpa henti, biaya, perubahan sumber data) tidak menyebutnya |
| C2 | Pemicu, syarat, dan tindakan; alur yang terlewat atau jalan dua kali | `l3-m1-p1` mencatat pemicu sebagai "apa yang membuatmu mulai"; semua latihan dijalankan manual | Apa yang terjadi saat alur dijalankan alat: apa yang menyalakannya, syarat lolosnya, dan akibat jalan dobel atau terlewat | `l3-m1-p3` (alur tetap atau agen) dan `l3-m1-p4` (kartu rancangan) |
| C3 | Meminta kutipan atau lokasi sumber di bahan, lalu mencocokkannya | `l3-m2-p1` mengingatkan bahan tidak menjamin jawaban; `l3-m2-p2` mengajarkan kalimat "saya tidak tahu" | Teknik memeriksa jawaban yang tampak bersandar pada bahan, tetapi isinya tidak ada di sana | `l3-m2-p3` (menyiapkan bahan) dan `l3-m2-p4` (menguji) |
| C4 | Membagikan asisten: siapa boleh memakai atau mengubah, apa yang ikut terbaca | `l3-m2-p1` dan `l3-m2-p2` melarang rahasia dan data pribadi di instruksi dan bahan | Hak lihat dan hak ubah, isi berkas yang bisa keluar lewat jawaban, mencabut akses orang | `l3-m3-p4` (keterbukaan dan aturan pakai) membahas pemberitahuan, bukan pengaturan berbagi |

Mengapa penting:

1. **C1.** OWASP GenAI (entri LLM01:2026) menyatakan belum ada cara pencegahan yang andal, sehingga yang bisa dilakukan adalah berlapis: membatasi hak, meminta persetujuan manusia, dan menandai asal isi. Pelajaran "AI capabilities and limitations" di Claude Academy juga menyebut instruksi tersembunyi di dokumen atau halaman web bisa ikut diikuti. Level 3 mengajak pembelajar memberi AI bahan dari orang lain, jadi gejala ini layak punya tempat sendiri.
2. **C2.** Ringkasan Level 3 di `kursus.json` berbunyi "Mengotomasi tugas berulang dan membuat asisten AI sendiri." Keputusan memakai simulasi manual (usulan kurikulum, bagian 5 butir 3) tetap masuk akal, tetapi pembelajar belum diberi gambaran apa bedanya saat alat yang menjalankan. Dokumen Microsoft dan Zapier sama-sama membangun alur dari pemicu dan tindakan. Zapier juga mencatat bahwa pada langkah tindakan, data ganda bisa tercatat dua kali, ditolak, atau menimpa, tergantung aplikasinya.
3. **C3.** Dokumentasi Anthropic menyarankan meminta kutipan persis dan menarik klaim yang tidak punya kutipan pendukung. Panduan Microsoft tentang ketergantungan berlebihan memberi peringatan sebaliknya: sekadar adanya sumber bisa membuat orang terlalu percaya. Jadi yang perlu diajarkan adalah mencocokkan, bukan hanya meminta sumber.
4. **C4.** Perilaku berbagi berbeda antarproduk. Menurut tutorial Claude Academy untuk paket tim, berbagi proyek ikut membagikan instruksi dan berkas, tetapi tidak percakapannya. Menurut dokumentasi Microsoft untuk Agent Builder, berbagi agen saja tidak membuka semua sumbernya, sedangkan isi berkas yang diunggah bisa muncul dalam jawaban bagi siapa pun yang punya akses ke agen. Pelajaran sebaiknya mengajarkan cara memeriksa, bukan menyebut satu perilaku sebagai aturan umum.

## 3. Urutan prasyarat yang janggal

| No | Temuan | Akibat | Saran |
|---|---|---|---|
| 1 | `l3-m2-p2` sudah melatih lima pertanyaan uji, tabel sebelum dan sesudah, ubah satu hal, lalu ulangi semuanya. Itu inti rencana `l3-m2-p4` ("kumpulan pertanyaan uji", "perbaiki satu hal per putaran") | `l3-m2-p4` berisiko mengulang | Penulis `l3-m2-p4` melanjutkan, bukan mengulang: kumpulan uji lebih besar, jenis jebakan, syarat lulus tertulis, dan uji ulang setelah bahan acuan berubah |
| 2 | `l3-m2-p2` meminta menempel dan menguji bahan acuan sebelum cara menyiapkannya diajarkan di `l3-m2-p3` (latihan `l3-m2-p1` memintanya menulis bahan sekitar 150 kata) | Pembelajar menguji bahan yang belum dibersihkan; kegagalan bisa salah dikira karena instruksi | Urutan boleh tetap. `l3-m2-p3` sebaiknya merapikan berkas yang sama lalu mengulang lima pertanyaan dari `l3-m2-p2` |
| 3 | Rencana `l3-m1-p4` memuat "kapan menyerahkan ke manusia" dan titik keputusan, sedangkan "titik tinjau manusia" baru dijelaskan di `l3-m3-p2` | Konsep disentuh sebelum diajarkan penuh | `l3-m1-p4` memberi definisi satu kalimat sesuai GLOSARIUM dan menunjuk ke Modul 3 |

Dua catatan tambahan, bukan soal urutan:

- `l3-m3-p2` sudah membahas pemicu berhenti. Rencana `l3-m3-p3` sebaiknya berfokus pada cara menyadari kegagalan (apa yang dicatat, kapan dilihat, oleh siapa), lalu menautkannya ke pemicu itu.
- Pembelajar menerima banyak catatan terpisah: catatan rantai, kartu rancangan, kartu izin, aturan tinjau, catatan versi. Proyek akhir `l3-m3-p5` sebaiknya menunjukkan cara menyatukannya dalam satu berkas, tanpa menambah jenis catatan baru.

## 4. Usulan pelajaran tambahan

Jenis dan penempatan di bawah adalah saran. Semua latihan memakai bahan karangan, tanpa menyambungkan akun dan tanpa data pribadi.

### U1. Teks dari luar bukan perintahmu (prioritas 1)
- **Tujuan:** setelah pelajaran ini, kamu bisa menandai jalur masuk teks pihak lain ke asisten atau alurmu, dan membatasi apa yang bisa terjadi bila teks itu berisi perintah.
- **Alasan:** C1. Ini jembatan wajar ke jalur keamanan siber yang menyusul. Hanya sisi pertahanan.
- **Jenis dan tempat:** Praktik, Modul 3, setelah `l3-m3-p1`.
- **Gambaran latihan:** menyisipkan satu kalimat perintah yang tidak berbahaya ke dokumen karangan sendiri (misalnya meminta ringkasan ditutup satu kata tertentu), meminta ringkasan, lalu mencatat apakah diikuti. Hasil bisa berbeda antar chatbot, jadi latihan tidak boleh menjanjikan hasil tertentu.
- **Rujukan:** (1) OWASP GenAI, LLM01:2026 Prompt Injection: https://genai.owasp.org/llm2026/llm012026-prompt-injection/ (2) OWASP Cheat Sheet, LLM Prompt Injection Prevention: https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html. Pendukung: Claude Academy, "Steerability": https://academy.claude.com/courses/ai-capabilities-and-limitations/steerability
- **Perlu dijaga:** jangan memuat teknik menyerang. Jangan menyatakan bahwa instruksi pelindung sudah cukup.

### U2. Pemicu, syarat, dan tindakan: saat alur berjalan sendiri (prioritas 2)
- **Tujuan:** setelah pelajaran ini, kamu bisa menuliskan apa yang menyalakan sebuah alur, syarat lolosnya, tindakannya, dan apa yang terjadi bila ia terlewat atau jalan dua kali.
- **Alasan:** C2. Pembelajar bisa membaca rancangan alat otomasi apa pun tanpa perlu memakainya.
- **Jenis dan tempat:** Konsep, Modul 1, setelah `l3-m1-p3`.
- **Gambaran latihan:** di kertas, ubah rantai dari `l3-m1-p2` menjadi tabel pemicu, syarat, tindakan; lalu uji tiga kejadian karangan: pesan yang sama datang dua kali, pemicu tidak menyala, dan syarat terlalu longgar.
- **Rujukan:** (1) Microsoft Learn, pemicu dan tindakan di Power Automate: https://learn.microsoft.com/en-us/power-automate/work-with-triggers-actions (2) Zapier Help, konsep dasar Zap: https://help.zapier.com/hc/en-us/articles/8496181725453. Pendukung: Zapier Help tentang data ganda: https://help.zapier.com/hc/en-us/articles/8496260269965
- **Perlu dijaga:** netral produk. Dua rujukan utama adalah dokumentasi produk, jadi pelajaran memakai gagasannya saja.

### U3. Jawaban yang bisa dilacak ke bahan (prioritas 4)
- **Tujuan:** setelah pelajaran ini, kamu bisa meminta asisten menunjuk kalimat sumber untuk tiap klaim, lalu menandai klaim yang tidak didukung.
- **Alasan:** C3. Peninjau di `l3-m3-p2` butuh cara cepat mencocokkan hasil dengan bahan asli.
- **Jenis dan tempat:** Praktik, Modul 2, setelah `l3-m2-p3`.
- **Gambaran latihan:** ajukan lima pertanyaan, satu tidak ada jawabannya di bahan; minta kutipan; cari tiap kutipan di berkas asli; tandai cocok, melenceng, atau tidak ada.
- **Rujukan:** (1) Claude Platform Docs, "Reduce hallucinations": https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations (2) Microsoft Learn, "Fostering appropriate reliance on GenAI": https://learn.microsoft.com/ai/playbook/technology-guidance/overreliance-on-ai/overreliance-on-ai. Pendukung: Claude Academy, "How people check Claude's work": https://academy.claude.com/tutorials/discernment-toolkit
- **Perlu dijaga:** kutipan dari model bisa keliru, jadi pencocokan dikerjakan manusia di berkas asli.

### U4. Sebelum membagikan asisten (prioritas 3)
- **Tujuan:** setelah pelajaran ini, kamu bisa memeriksa siapa boleh memakai dan mengubah asistenmu, apa yang ikut terbaca orang lain, dan cara mencabut aksesnya.
- **Alasan:** C4. Asisten untuk usaha atau komunitas hampir selalu dipakai lebih dari satu orang.
- **Jenis dan tempat:** Praktik, Modul 2, sebelum `l3-m2-p5`.
- **Gambaran latihan:** isi kartu berbagi untuk komunitas fiktif: peran pakai dan peran ubah, daftar berkas beserta isi yang tidak pantas terbaca, siapa yang melihat percakapan, tanggal tinjau akses. Penyambungan akun tidak diperlukan.
- **Rujukan:** (1) Claude Academy, "Introduction to projects" (tingkat izin proyek bersama): https://academy.claude.com/courses/claude-101/introduction-to-projects (2) Microsoft Learn, berbagi dan mengelola agen Agent Builder: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/agent-builder-share-manage-agents. Pendukung: Claude Academy, penanganan data untuk lembaga nirlaba: https://academy.claude.com/tutorials/claude-for-nonprofits-data-handling-and-your-ai-use-policy
- **Perlu dijaga:** menu dan hak akses cepat berubah dan berbeda menurut paket. Bagian data orang lain ditulis sebagai informasi umum dan perlu ditinjau, bukan nasihat hukum.

## 5. Alternatif tanpa menambah pelajaran

Menambah empat pelajaran menaikkan Level 3 dari 15 menjadi 19, dan modulnya tidak lagi lima pelajaran seperti Level 1 dan 2. Bila Master ingin tetap 15:

| Celah | Titipkan ke | Batasnya |
|---|---|---|
| C1 | `l3-m3-p3`, satu bagian dan satu latihan | Rencananya sudah memuat empat jenis kegagalan; ruang untuk latihan sempit |
| C2 | `l3-m1-p4`, tambah kolom pemicu, syarat, dan "bila jalan dua kali" | Hanya sebagai kolom isian, tanpa penjelasan panjang |
| C3 | `l3-m2-p4`, minta kutipan sebagai bagian cara menilai lulus | Cocok; ini pilihan yang paling ringan |
| C4 | `l3-m2-p5` atau `l3-m3-p4`, daftar periksa akses | Rencana `l3-m2-p5` sudah memuat versi, jadwal tinjau, dan penanggung jawab |

Rekomendasi run ini: **tambah U1 sebagai pelajaran**, titipkan C2, C3, dan C4 sesuai tabel. Alasannya, C1 paling sulit diringkas dan paling berakibat, sedangkan tiga lainnya punya rumah yang wajar. Bila U1 ditambahkan, beri id di ujung (`l3-m3-p6`) agar id yang sudah ada tidak bergeser. Pola id di `admin/materi.js`, `tools/impor-draf.mjs`, dan `supabase/admin/003-draf-video.sql` menerima `p6` (dibaca, tidak dijalankan). Tampilan galeri dan uji lain dengan enam pelajaran per modul **belum diperiksa**.

Titipan C2, C3, dan C4 baru boleh dikerjakan penulis setelah Master setuju, kecuali penulis menganggapnya bagian wajar dari cakupan pelajaran yang sudah direncanakan.

## 6. Rujukan dan cara baca

Semua diakses 4 Des 2026.

| No | Sumber | Cara baca |
|---|---|---|
| 1 | Claude Academy, "Steerability" | Teks penuh lewat konektor |
| 2 | Claude Academy, "Introduction to projects" | Teks penuh lewat konektor |
| 3 | Claude Academy, "Claude for Nonprofits: Data handling and your AI use policy" | Teks penuh lewat konektor |
| 4 | Claude Academy, "Delegating and scheduling tasks in Claude Cowork" | Teks penuh lewat konektor |
| 5 | Claude Academy, "Anthropic Education Report: How people check Claude's work" | Teks penuh lewat konektor |
| 6 | OWASP GenAI, LLM01:2026 | Ringkasan alat WebFetch |
| 7 | OWASP Cheat Sheet, prompt injection | Ringkasan alat WebFetch |
| 8 | Microsoft Learn, pemicu dan tindakan | Ringkasan alat WebFetch |
| 9 | Zapier Help, konsep dasar | Ringkasan alat WebFetch |
| 10 | Zapier Help, data ganda | Ringkasan alat WebFetch |
| 11 | Claude Platform Docs, "Reduce hallucinations" | Ringkasan alat WebFetch |
| 12 | Microsoft Learn, "Fostering appropriate reliance on GenAI" | Teks penuh lewat konektor Microsoft Learn |
| 13 | Microsoft Learn, berbagi agen Agent Builder | Ringkasan alat WebFetch |

Sumber 4 mencatat bahwa tugas terjadwal yang butuh komputer bisa mulai terlambat atau terlewat. Itu perilaku satu produk, dipakai hanya sebagai contoh bahwa "terlewat" memang bisa terjadi (C2).

## 7. Yang belum terverifikasi

1. Halaman bantuan OpenAI tentang GPT gagal dibuka (galat di situsnya). Perilaku berbagi di produk OpenAI dan Google tidak diperiksa.
2. Sumber 6 sampai 11 dan 13 dibaca lewat ringkasan alat, bukan teks mentah. Periksa ulang sebelum angka, nama menu, atau kalimat tegas masuk pelajaran.
3. Tidak ada sumber berbahasa Indonesia atau peraturan Indonesia yang dibaca.
4. Tidak ada data permintaan pembelajar. Empat celah adalah penilaian atas isi kurikulum, bukan temuan tentang minat pasar.
5. Latihan yang digambarkan belum dicoba di chatbot sungguhan.
