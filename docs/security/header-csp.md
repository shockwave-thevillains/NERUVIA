# Header keamanan dan CSP (S3)

Header berlaku untuk hosting Vercel lewat `vercel.json`. GitHub Pages (`main`) tidak bisa menyetel header respons, jadi berkas itu tidak berpengaruh di sana. Sejak D1 (29 Nov 2026) tiap halaman juga membawa CSP sebagai meta, dan pustaka vendor dikunci dengan SRI (bagian di bawah).

## Isi
Satu aturan `/(.*)` memberi header umum ke semua jalur, lalu satu aturan per halaman HTML memberi CSP khusus halaman itu.

| Header | Nilai | Alasan |
|---|---|---|
| Content-Security-Policy | per halaman, lihat bawah | Batasi sumber skrip, gaya, gambar, font, dan koneksi |
| X-Content-Type-Options | nosniff | Cegah browser menebak jenis berkas |
| Referrer-Policy | strict-origin-when-cross-origin | Jalur lengkap tidak bocor ke host lain (Supabase) |
| Permissions-Policy | kamera, mikrofon, lokasi, pembayaran, USB, dan sensor dimatikan | Situs tidak memakai fitur itu |
| Strict-Transport-Security | max-age=31536000 | Paksa HTTPS satu tahun. Tanpa `includeSubDomains` dan `preload` sampai domain sendiri dipilih |
| X-Frame-Options | DENY | Cadangan `frame-ancestors` untuk browser lama |
| Cross-Origin-Opener-Policy | same-origin | Pisahkan konteks jendela dari situs lain |
| X-Permitted-Cross-Domain-Policies | none | Tolak kebijakan lintas domain Flash/PDF |

## CSP per halaman
`default-src 'none'`, lalu hanya yang dibutuhkan: `script-src 'self'` + hash, `style-src 'self'` + hash, `style-src-attr 'unsafe-hashes'` + hash (atau `'none'`), `img-src 'self'`, `font-src 'self'`, `connect-src 'self'` (+ satu host Supabase hanya di halaman yang memuat `config.js`), `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`. Tidak ada `unsafe-inline`, `unsafe-eval`, atau wildcard.

Situs statis tidak punya server untuk membuat nonce, jadi blok `<script>`, `<style>`, dan atribut `style=""` yang inline diizinkan lewat hash SHA-256 isinya. Skrip, gaya, dan gambar dari luar origin sendiri tidak diizinkan; halaman yang memuatnya akan ditolak oleh generator.

Host Supabase dibaca dari `NERUVIA_WAITLIST_ENDPOINT` di `config.js`. Bila project berganti (produksi), ubah `config.js` lalu jalankan ulang generator.

## Aturan kerja: ubah blok inline, jalankan ulang generator
Setiap perubahan pada isi `<script>`, `<style>`, atau atribut `style=""` mengubah hash. Bila `vercel.json` tidak diperbarui, browser memblokir blok itu di Vercel (halaman tampak rusak) walau lokal normal.

```
node tools/buat-vercel-json.mjs          # tulis ulang vercel.json dan meta CSP di semua halaman
node tools/buat-vercel-json.mjs --cek    # gagal bila vercel.json atau salah satu meta tidak sesuai
node tools/uji-header-csp.mjs            # header + meta bersama, dengan Playwright (butuh Playwright terpasang)
node tools/uji-csp-sri.mjs               # meta saja (tanpa header) dan SRI; --cepat tanpa browser
```

Generator menolak: skrip, gaya, atau gambar dari sumber luar; atribut event inline (`onclick=` dan sejenisnya); atribut `style` tanpa tanda kutip. Satu pengecualian (H1, 28 Nov): `<link>` yang nilai `rel`-nya persis `canonical` boleh beralamat mutlak, karena browser tidak memuat apa pun darinya; CSP tidak berubah dan `tools/uji-seo.mjs` memastikan tautan luar lain tetap ditolak. Halaman HTML baru di root atau `belajar/` ikut dipindai otomatis (folder `assets`, `content`, `docs`, `supabase`, `tools` dilewati).

## Hasil uji (Min 22 Nov 2026)
`node tools/uji-header-csp.mjs`: 116 pemeriksaan lulus, 0 gagal.
- Lima halaman di 1440 dan 390 px, `prefers-reduced-motion`: nol pelanggaran CSP, nol galat skrip, tangkapan layar penuh identik piksel dengan versi tanpa header.
- Form waitlist dengan Supabase tiruan: permintaan terkirim (host Supabase diizinkan) dan berpindah ke `terima-kasih.html`.
- Galeri memuat kartu level, ekspor progres mengunduh berkas, pelajaran 1 tampil.
- Kontrol negatif: skrip inline baru, `fetch` ke host luar, bingkai luar, gambar luar, dan atribut `style` tanpa hash semuanya diblokir.
- Sabotase: mengubah satu hash membuat uji gagal.

## Batas dan risiko sisa
- Uji memakai server lokal yang meniru aturan header Vercel. Header asli di URL Vercel belum diperiksa (run otomatis tidak boleh memakai konektor Vercel); setelah dev dideploy, periksa dengan `curl -I https://<alamat-preview>/` bahwa header muncul.
- `style-src-attr 'unsafe-hashes'` didukung Chrome/Edge 69+, Firefox 105+, Safari 15.4+. Di browser yang lebih lama atribut `style=""` diabaikan (animasi masuk kehilangan jeda, tata letak utama tetap).
- Toolbar komentar Vercel pada URL preview dimuat dari `vercel.live`, sehingga diperkirakan diblokir CSP ini (belum diuji, butuh deploy nyata). Itu hanya memengaruhi preview; jangan melonggarkan CSP produksi demi toolbar.
- Alat `tools/video/*.html` memakai `innerHTML`, tidak ditautkan dari situs, dan tidak punya aturan CSP; sebaiknya tidak ikut diterbitkan (catatan di S2/AUDIT-KEAMANAN).
- Halaman 404 (H2): `404.html` disajikan di jalur yang tidak ada, sehingga aturan CSP per jalur tidak mengenainya (header umum `/(.*)` tetap menurut aturan). Perlindungannya meta CSP di berkas itu. Aturan `/(.*)` berisi CSP sengaja tidak ditambahkan karena akan bertumpuk dengan CSP per halaman. Diuji `tools/uji-404.mjs`; belum diperiksa di URL Vercel.

## Meta CSP di semua halaman (D1)
Tiap halaman memuat `<meta http-equiv="Content-Security-Policy">` tepat sesudah `<meta charset>`. Isinya ditulis `tools/buat-vercel-json.mjs` dan sama dengan CSP header halaman itu, tanpa dua arahan:

| Arahan yang tidak ada di meta | Alasan | Siapa yang masih melindungi |
|---|---|---|
| `frame-ancestors` | Browser mengabaikannya bila lewat meta (MDN) | Header di Vercel. **Di GitHub Pages halaman tetap bisa dibingkai** |
| `upgrade-insecure-requests` | Semua rujukan situs relatif. Lewat meta, arahan ini membuat pratinjau lokal di alamat LAN kehilangan CSS dan skrip (diuji di Chromium) | Header di Vercel |

Aturan penempatan: sebelum meta hanya boleh ada doctype, `<html>`, `<head>`, `<meta charset>`, dan viewport. Meta CSP hanya berlaku untuk isi sesudahnya, jadi generator menolak halaman yang melanggar. Halaman baru: tambahkan `<meta http-equiv="Content-Security-Policy" content="">` di posisi itu lalu jalankan generator.

Di Vercel header dan meta berlaku bersamaan dan sebuah sumber harus lolos keduanya, jadi meta yang basi bisa merusak halaman walau header benar. `--cek` dan gerbang `uji-keamanan.mjs` menggagalkan keadaan itu. Meta tidak menggantikan header lain: GitHub Pages tetap tanpa `X-Content-Type-Options`, `Permissions-Policy`, `X-Frame-Options`, dan kebijakan HSTS buatan sendiri.

## SRI pustaka vendor (D1)
Satu pustaka pihak ketiga dimuat situs: `assets/vendor/lenis-1.3.27.min.js` (MIT). Tag-nya di `index.html` membawa `integrity="sha384-..."`. Nilai yang sama dikunci di `tools/vendor-sri.json`, yang diisi tangan; generator sengaja tidak menulisnya, supaya berkas vendor yang berubah tidak lolos diam-diam. `.gitattributes` mencegah perubahan akhir baris saat checkout.

Batasnya: pustaka dan halaman berasal dari origin yang sama. SRI menangkap berkas vendor yang rusak, tertukar, atau diubah sendirian (misalnya cache lama atau commit keliru). SRI tidak melindungi dari pihak yang bisa mengubah HTML sekaligus. Bila hash tidak cocok, hanya scroll halus yang mati; form dan tautan tetap jalan.

Dibuka langsung dari disk (`file://`), Chromium menolak skrip ber-`integrity`, jadi scroll halus mati di sana. Gaya, gambar, dan `config.js` tetap termuat.

Memperbarui atau menambah pustaka:
1. Taruh berkas dan lisensinya di `assets/vendor/` (nama memuat versi).
2. Cocokkan berkas dengan rilis resmi paketnya, baru setel `asal_terverifikasi` menjadi `true`.
3. Hitung `openssl dgst -sha384 -binary <berkas> | openssl base64 -A`, isi `tools/vendor-sri.json` (dengan awalan `sha384-`) dan atribut `integrity`.
4. Jalankan `node tools/uji-csp-sri.mjs` dan `node tools/uji-keamanan.mjs`.
