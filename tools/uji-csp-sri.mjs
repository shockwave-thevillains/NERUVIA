#!/usr/bin/env node
/* Uji meta CSP dan SRI aset vendor (kegiatan D1).
   Bagian statis: tiap halaman punya tepat satu meta CSP di awal <head> yang sama dengan keluaran generator dan
   dengan CSP header di vercel.json; pustaka di assets/vendor/ cocok dengan tools/vendor-sri.json; tiap tag yang
   memuatnya membawa integrity yang sama. Lalu uji mandiri dengan salinan yang sengaja dirusak.
   Bagian browser (Playwright): host tanpa header (seperti GitHub Pages), pemblokiran oleh meta CSP, fungsi
   halaman, pustaka vendor yang diubah, dibuka dari disk, dan dibuka lewat alamat jaringan lokal.

   Pakai:
     node tools/uji-csp-sri.mjs            semuanya
     node tools/uji-csp-sri.mjs --cepat    tanpa browser
     node tools/uji-csp-sri.mjs --foto=DIR simpan tangkapan layar (390, 768, 1440) ke DIR
   Kode keluar: 0 lulus, 1 gagal, 2 lulus tetapi Playwright tidak ada (uji browser dilewati). */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync, mkdtempSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { tmpdir, networkInterfaces } from 'node:os';
import { join, dirname, extname, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bangun, cariHtml, sisipMeta, KOMENTAR } from './buat-vercel-json.mjs';
import { atribut } from './buat-seo.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
export const MANIFES = 'tools/vendor-sri.json';
const KUNCI_PUSTAKA = ['berkas', 'nama', 'versi', 'lisensi', 'berkas_lisensi', 'ukuran', 'sha384', 'asal_terverifikasi'];
const sri = (buf) => 'sha384-' + createHash('sha384').update(buf).digest('base64');

/* ---------- pemeriksaan statis ---------- */
function semuaBerkas(akar, rel, out = []) {
  const d = join(akar, rel);
  if (!existsSync(d)) return out;
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) semuaBerkas(akar, r, out); else out.push(r);
  }
  return out;
}

/* Komentar dibuang; isi <script>, <style>, dan sejenisnya dibuang tetapi tag pembukanya dipertahankan. */
function tagSaja(html) {
  return html.replace(/<!--(?:-?>|[\s\S]*?(?:--!?>|$))|(<(script|style|textarea|title|template|noscript)\b(?:"[^"]*"|'[^']*'|[^'">])*>)[\s\S]*?(?=<\/\2\s*>|$)/gi, (_, buka) => buka || ' ');
}

function dekode(v) {
  const kode = (n) => (n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '�');
  return v.replace(/&#x([0-9a-f]+);?/gi, (_, h) => kode(parseInt(h, 16))).replace(/&#(\d+);?/g, (_, d) => kode(Number(d)))
    .replace(/&sol;/g, '/').replace(/&period;/g, '.').replace(/&amp;/g, '&');
}

/* Ubah rujukan di halaman menjadi jalur dalam repo, seperti cara browser mengurai URL. */
function tujuan(ref, halaman) {
  const r = dekode(ref).trim();
  if (/&[a-z][a-z0-9]*;/i.test(r)) return { rusak: true };
  let u; try { u = new URL(r, 'https://situs.invalid/' + halaman); } catch { return { rusak: true }; }
  if (u.protocol !== 'https:' || u.host !== 'situs.invalid') return { luar: r };
  try { return { p: decodeURIComponent(u.pathname).replace(/^\/+/, '') }; } catch { return { rusak: true }; }
}

export function periksa(akar = REPO) {
  const temuan = new Map();
  const lapor = (kode, pesan) => { if (!temuan.has(kode)) temuan.set(kode, []); temuan.get(kode).push(pesan); };
  const ada = (f) => existsSync(join(akar, f)) && statSync(join(akar, f)).isFile();
  const baca = (f) => readFileSync(join(akar, f), 'utf8');
  const halaman = cariHtml(akar);
  if (!halaman.length) lapor('C_META', 'tidak ada halaman HTML');

  /* 1. meta CSP */
  let utuh = true;
  const isiMeta = new Map();
  for (const h of halaman) {
    try { isiMeta.set(h, sisipMeta(baca(h), '', h).isi); } catch (e) { utuh = false; lapor('C_META', e.message); }
  }
  for (const [h, isi] of isiMeta) {
    const arahan = isi.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0]);
    const nama = arahan.map((d) => d[0].toLowerCase());
    const wajib = ["default-src 'none'", "base-uri 'none'", "form-action 'self'"];
    for (const w of wajib) if (!arahan.some((d) => d.join(' ') === w)) lapor('C_LONGGAR', h + ': tanpa ' + w);
    if (new Set(nama).size !== nama.length) lapor('C_LONGGAR', h + ': arahan ganda');
    for (const d of arahan) for (const s of d.slice(1)) {
      const sah = ["'none'", "'self'", "'unsafe-hashes'"].includes(s) || /^'sha256-[A-Za-z0-9+/]{43}='$/.test(s) || (['connect-src', 'media-src'].includes(d[0]) && /^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/.test(s));
      if (!sah || (s === "'unsafe-hashes'" && d[0] !== 'style-src-attr')) lapor('C_LONGGAR', h + ': sumber tidak diizinkan di ' + d[0] + ': ' + s.slice(0, 60));
    }
    if (nama.some((n) => n === 'frame-ancestors' || n === 'upgrade-insecure-requests')) lapor('C_HEADERSAJA', h + ': frame-ancestors dan upgrade-insecure-requests hanya untuk header');
  }
  if (utuh && halaman.length) {
    try {
      const { json, metas } = bangun(akar);
      for (const m of metas) if (!m.sesuai) lapor('C_BASI', m.berkas + ': meta CSP tidak sesuai isi halaman (jalankan node tools/buat-vercel-json.mjs)');
      if (!ada('vercel.json') || baca('vercel.json') !== json) lapor('C_VERCEL', 'vercel.json tidak sesuai isi halaman');
    } catch (e) { lapor('C_BANGUN', e.message); }
  }
  if (ada('vercel.json')) {
    let aturan = [];
    try { aturan = JSON.parse(baca('vercel.json')).headers || []; } catch { lapor('C_VERCEL', 'vercel.json bukan JSON'); }
    for (const [h, isi] of isiMeta) {
      const a = aturan.find((x) => x.source === '/' + h) || (h === 'index.html' ? aturan.find((x) => x.source === '/') : null);
      const header = a && a.headers.find((k) => k.key === 'Content-Security-Policy');
      if (!header) { lapor('C_HEADER', h + ': tidak ada CSP header di vercel.json'); continue; }
      const harap = header.value.split('; ').filter((d) => !/^(frame-ancestors|upgrade-insecure-requests)\b/.test(d)).join('; ');
      if (harap !== isi) lapor('C_HEADER', h + ': meta CSP berbeda dari CSP header');
    }
  }

  /* 2. manifes vendor */
  const daftar = new Map();
  const lisensi = new Set();
  let m = null;
  try { m = JSON.parse(baca(MANIFES)); } catch (e) { lapor('S_MANIFES', MANIFES + ' tidak terbaca: ' + e.message.slice(0, 80)); }
  if (m && (!Array.isArray(m.pustaka) || !m.pustaka.length)) lapor('S_MANIFES', 'pustaka harus berupa daftar berisi');
  for (const p of (m && Array.isArray(m.pustaka) ? m.pustaka : [])) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) { lapor('S_MANIFES', 'entri bukan objek'); continue; }
    const asing = Object.keys(p).filter((k) => !KUNCI_PUSTAKA.includes(k)), kurang = KUNCI_PUSTAKA.filter((k) => !Object.hasOwn(p, k));
    if (asing.length || kurang.length) { lapor('S_MANIFES', 'bidang asing [' + asing + '] atau kurang [' + kurang + ']'); continue; }
    const jalurSah = (v, ext) => typeof v === 'string' && new RegExp('^assets/vendor/[A-Za-z0-9_-][A-Za-z0-9._-]*\\.(' + ext + ')$').test(v);
    if (!jalurSah(p.berkas, 'js|mjs|css') || !jalurSah(p.berkas_lisensi, 'txt|md')) { lapor('S_MANIFES', 'jalur di luar assets/vendor atau jenis salah: ' + String(p.berkas).slice(0, 80)); continue; }
    if (typeof p.nama !== 'string' || !p.nama || typeof p.lisensi !== 'string' || !p.lisensi || typeof p.versi !== 'string' || !/^\d+\.\d+\.\d+$/.test(p.versi)
      || !Number.isInteger(p.ukuran) || p.ukuran <= 0 || typeof p.asal_terverifikasi !== 'boolean') { lapor('S_MANIFES', p.berkas + ': nama, versi, lisensi, ukuran, atau asal_terverifikasi tidak sah'); continue; }
    if (typeof p.sha384 !== 'string' || !/^sha384-[A-Za-z0-9+/]{64}$/.test(p.sha384)) { lapor('S_MANIFES', p.berkas + ': sha384 tidak berbentuk sha384-<base64 64 karakter>'); continue; }
    if (daftar.has(p.berkas)) { lapor('S_MANIFES', p.berkas + ': terdaftar dua kali'); continue; }
    daftar.set(p.berkas, p); lisensi.add(p.berkas_lisensi);
    if (!ada(p.berkas)) { lapor('S_HILANG', p.berkas + ' tidak ada'); continue; }
    const buf = readFileSync(join(akar, p.berkas));
    if (sri(buf) !== p.sha384 || buf.length !== p.ukuran) lapor('S_HASH', p.berkas + ': isi berbeda dari manifes (' + buf.length + ' byte, ' + sri(buf).slice(0, 24) + '...)');
    if (!p.berkas.includes(p.versi) || !buf.toString('utf8').includes(p.versi)) lapor('S_VERSI', p.berkas + ': versi ' + p.versi + ' tidak ada di nama atau isi berkas');
    if (!ada(p.berkas_lisensi) || !baca(p.berkas_lisensi).trim()) lapor('S_HILANG', p.berkas_lisensi + ' tidak ada atau kosong');
  }
  for (const f of semuaBerkas(akar, 'assets/vendor')) if (!daftar.has(f) && !lisensi.has(f)) lapor('S_LIAR', f + ' ada di assets/vendor tetapi tidak terdaftar di manifes');
  if (!ada('.gitattributes') || !/^assets\/vendor\/\*\*[ \t]+-text[ \t]*$/m.test(baca('.gitattributes'))) lapor('S_ATRIBUT', '.gitattributes harus memuat "assets/vendor/** -text"');

  /* 3. tag yang memuat kode */
  const dipakai = new Set();
  for (const h of halaman) {
    const mentah = baca(h);
    const tag = [...tagSaja(mentah).matchAll(/<(script|link|base)(?=[\s/>])(?:"[^"]*"|'[^']*'|[^'">])*>/gi)];
    let rujukanVendor = 0;
    for (const t of tag) {
      const jenis = t[1].toLowerCase(), a = atribut(t[0]);
      if (jenis === 'base') { lapor('S_BASE', h + ': <base> mengubah tujuan semua rujukan'); continue; }
      const rel = (a.rel || '').toLowerCase().split(/\s+/);
      const kode = jenis === 'script' ? true : rel.includes('stylesheet') || rel.includes('modulepreload') || (rel.includes('preload') && /^(script|style)$/i.test(a.as || ''));
      const ref = jenis === 'script' ? a.src : a.href;
      if (!kode || ref === undefined) continue;
      const u = tujuan(ref, h);
      if (u.rusak) { lapor('S_URL', h + ': rujukan tidak bisa diurai: ' + ref.slice(0, 80)); continue; }
      if (u.luar !== undefined) { lapor('S_LUAR', h + ': kode atau gaya dari luar situs: ' + u.luar.slice(0, 80)); continue; }
      if (!u.p.toLowerCase().startsWith('assets/vendor/')) continue;
      rujukanVendor++;
      const p = daftar.get(u.p);
      if (!p) { lapor('S_LIAR', h + ': memuat berkas vendor yang tidak terdaftar: ' + u.p); continue; }
      dipakai.add(u.p);
      const nilai = (a.integrity || '').trim();
      if (!nilai) lapor('S_TANPA', h + ': ' + u.p + ' dimuat tanpa integrity');
      else if (nilai !== p.sha384) lapor('S_BEDA', h + ': integrity ' + u.p + ' bukan tepat satu nilai sha384 dari manifes');
    }
    const sebutan = (mentah.replace(KOMENTAR, ' ').match(/vendor\/[A-Za-z0-9._-]+\.(?:m?js|css)\b/gi) || []).length;
    if (sebutan > rujukanVendor) lapor('S_DINAMIS', h + ': berkas vendor disebut di luar tag ber-integrity (pemuatan dinamis tidak terkunci)');
  }
  for (const f of ['belajar', 'admin'].flatMap((d) => semuaBerkas(akar, d)).concat(['config.js'])) {
    if (/\.(?:m?js|css)$/.test(f) && ada(f) && /vendor\/[A-Za-z0-9._-]+\.(?:m?js|css)\b/i.test(baca(f))) lapor('S_DINAMIS', f + ': merujuk berkas vendor tanpa integrity');
  }
  for (const f of daftar.keys()) if (ada(f) && !dipakai.has(f)) lapor('S_NGANGGUR', f + ' terdaftar tetapi tidak dimuat halaman mana pun');
  return temuan;
}

/* ---------- penjalan ---------- */
let lulus = 0, gagal = 0;
const cek = (ok, ket) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL: ' + ket); } };

function ujiMandiri() {
  const dir = mkdtempSync(join(tmpdir(), 'ujisri-'));
  const salin = () => {
    rmSync(dir, { recursive: true, force: true }); mkdirSync(join(dir, 'tools'), { recursive: true });
    for (const f of [...cariHtml(REPO), 'config.js', 'vercel.json', '.gitattributes', MANIFES, 'belajar/progress.js', 'belajar/ruang.css', 'admin/admin.js']) cpSync(join(REPO, f), join(dir, f), { recursive: true });
    cpSync(join(REPO, 'assets/vendor'), join(dir, 'assets/vendor'), { recursive: true });
  };
  const baca = (f) => readFileSync(join(dir, f), 'utf8');
  const tulis = (f, isi) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), isi); };
  const ganti = (f, a, b) => () => { const s = baca(f); const n = s.replace(a, b); if (n === s) throw new Error('fixture tidak berubah: ' + f + ' ' + a); tulis(f, n); };
  const manifes = (ubah) => () => { const j = JSON.parse(baca(MANIFES)); ubah(j.pustaka[0], j); tulis(MANIFES, JSON.stringify(j)); };
  let n = 0;
  const kasus = (nama, ubah, harap) => {
    salin(); n++;
    try { ubah(); const t = periksa(dir);
      if (harap === null) cek(t.size === 0, `uji mandiri "${nama}" harus bersih: ${JSON.stringify([...t])}`);
      else cek(t.has(harap), `uji mandiri "${nama}" harus ${harap}, ternyata ${[...t.keys()]}`);
    } catch (e) { cek(false, `uji mandiri "${nama}" melempar galat: ${e.message}`); }
  };
  const V = 'assets/vendor/lenis-1.3.27.min.js';
  const TAG = /<script src="assets\/vendor\/lenis[^>]*><\/script>/;
  const INTEG = / integrity="sha384-[^"]*"/;
  const META = /<meta http-equiv="Content-Security-Policy" content="[^"]*">\n/;
  const isi = (a, b) => ganti('index.html', a, b);
  kasus('salinan asli bersih', () => {}, null);
  kasus('komentar berisi skrip luar diabaikan', isi('<body', '<!-- <script src="https://contoh.invalid/x.js"></script> --><body'), null);
  /* meta */
  kasus('meta hilang', isi(META, ''), 'C_META');
  kasus('meta ganda', isi(META, (m) => m + m), 'C_META');
  kasus('meta hanya di komentar', isi(META, (m) => '<!-- ' + m.trim() + ' -->\n'), 'C_META');
  kasus('meta sesudah skrip', () => { const m = META.exec(baca('terima-kasih.html'))[0]; tulis('terima-kasih.html', baca('terima-kasih.html').replace(m, '').replace('</head>', m + '</head>')); }, 'C_META');
  kasus('jahat: skrip mendahului meta', ganti('terima-kasih.html', '<head>', '<head><script src="x.js"></script>'), 'C_META');
  kasus('jahat: base mendahului meta', ganti('terima-kasih.html', '<head>', '<head><base href="https://contoh.invalid/">'), 'C_META');
  kasus('meta di body', () => { const s = baca('404.html'); const m = META.exec(s)[0]; tulis('404.html', s.replace(m, '').replace('<body>', '<body>' + m)); }, 'C_META');
  kasus('halaman baru tanpa meta', () => tulis('baru.html', '<!DOCTYPE html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n</head><body></body></html>'), 'C_META');
  kasus('jahat: unsafe-inline', isi("script-src 'self'", "script-src 'self' 'unsafe-inline'"), 'C_LONGGAR');
  kasus('jahat: wildcard', isi("img-src 'self'", 'img-src *'), 'C_LONGGAR');
  kasus('jahat: host asing di connect-src', isi("connect-src 'self'", "connect-src 'self' https://contoh.invalid"), 'C_LONGGAR');
  kasus('jahat: Supabase di script-src', isi("script-src 'self'", "script-src 'self' https://abcdefghij.supabase.co"), 'C_LONGGAR');
  kasus('default-src dibuang', isi("default-src 'none'; ", ''), 'C_LONGGAR');
  kasus('arahan ganda', isi("img-src 'self'", "img-src 'self'; img-src 'self'"), 'C_LONGGAR');
  kasus('upgrade-insecure-requests di meta', isi("form-action 'self'", "form-action 'self'; upgrade-insecure-requests"), 'C_HEADERSAJA');
  kasus('hash skrip basi', ganti('terima-kasih.html', '</script>', ';</script>'), 'C_BASI');
  kasus('vercel.json basi', ganti('vercel.json', 'nosniff', 'sniff'), 'C_VERCEL');
  kasus('CSP header berbeda dari meta', ganti('vercel.json', /font-src 'self'/g, "font-src 'none'"), 'C_HEADER');
  kasus('jahat: atribut on*', isi('<body', '<body onload="x()"'), 'C_BANGUN');
  kasus('jahat: skrip tersembunyi di balik <!--> sebelum meta', ganti('terima-kasih.html', '<head>', '<head><!--><script src="x.js"></script><!-- -->'), 'C_META');
  kasus('jahat: skrip tersembunyi di balik --!>', ganti('terima-kasih.html', '<head>', '<head><!-- a --!><script src="x.js"></script><!-- -->'), 'C_META');
  /* manifes dan berkas */
  kasus('manifes hilang', () => rmSync(join(dir, MANIFES)), 'S_MANIFES');
  kasus('manifes bukan JSON', () => tulis(MANIFES, '{'), 'S_MANIFES');
  kasus('daftar kosong', () => tulis(MANIFES, '{"pustaka":[]}'), 'S_MANIFES');
  kasus('entri null', () => tulis(MANIFES, '{"pustaka":[null]}'), 'S_MANIFES');
  kasus('bidang kurang', manifes((p) => { delete p.sha384; }), 'S_MANIFES');
  kasus('jahat: __proto__', () => tulis(MANIFES, baca(MANIFES).replace('"berkas":', '"__proto__": {"x":1}, "berkas":')), 'S_MANIFES');
  kasus('jahat: keluar folder', manifes((p) => { p.berkas = 'assets/vendor/../../config.js'; }), 'S_MANIFES');
  kasus('algoritme lemah', manifes((p) => { p.sha384 = 'sha1-2jmj7l5rSw0yVb/vlWAYkK/YBwk='; }), 'S_MANIFES');
  kasus('ukuran teks', manifes((p) => { p.ukuran = '18815'; }), 'S_MANIFES');
  kasus('terdaftar dua kali', manifes((p, j) => { j.pustaka.push({ ...p }); }), 'S_MANIFES');
  kasus('jahat: kode disisipkan ke vendor', () => tulis(V, baca(V) + ';window.x=1'), 'S_HASH');
  kasus('akhir baris jadi CRLF', () => tulis(V, baca(V).replace(/\n/g, '\r\n')), 'S_HASH');
  kasus('berkas vendor hilang', () => rmSync(join(dir, V)), 'S_HILANG');
  kasus('lisensi hilang', () => rmSync(join(dir, 'assets/vendor/LENIS-LICENSE.txt')), 'S_HILANG');
  kasus('versi manifes beda', manifes((p) => { p.versi = '9.9.9'; }), 'S_VERSI');
  kasus('berkas vendor liar', () => tulis('assets/vendor/liar.js', '1'), 'S_LIAR');
  kasus('berkas liar di subfolder', () => tulis('assets/vendor/sub/liar.wasm', '1'), 'S_LIAR');
  kasus('gitattributes hilang', () => rmSync(join(dir, '.gitattributes')), 'S_ATRIBUT');
  /* tag */
  kasus('tanpa integrity', isi(INTEG, ''), 'S_TANPA');
  kasus('integrity kosong', isi(INTEG, ' integrity=""'), 'S_TANPA');
  kasus('integrity salah', isi(INTEG, ' integrity="sha384-' + 'A'.repeat(64) + '"'), 'S_BEDA');
  kasus('jahat: nilai kedua diselipkan', isi(/(integrity="sha384-[^"]*)"/, '$1 sha384-' + 'B'.repeat(64) + '"'), 'S_BEDA');
  kasus('integrity ganda, yang pertama salah', isi(' integrity=', ' integrity="x" integrity='), 'S_BEDA');
  kasus('jahat: jalur ./ tanpa integrity', isi('<body', '<script src="./assets/x/../vendor/lenis-1.3.27.min.js"></script><body'), 'S_TANPA');
  kasus('jahat: jalur berkode persen', isi('<body', '<script src="assets/%76endor/lenis-1.3.27.min.js"></script><body'), 'S_TANPA');
  kasus('jahat: jalur berentitas HTML', isi('<body', '<script src="assets&#x2F;vendor&#47;lenis-1.3.27.min.js"></script><body'), 'S_TANPA');
  kasus('jahat: huruf besar', isi('<body', '<SCRIPT SRC="Assets/Vendor/lenis-1.3.27.min.js"></SCRIPT><body'), 'S_LIAR');
  kasus('preload vendor tanpa integrity', isi('<style>', '<link rel="preload" as="script" href="assets/vendor/lenis-1.3.27.min.js"><style>'), 'S_TANPA');
  kasus('jahat: skrip CDN', isi('<body', '<script src="https://cdn.contoh.invalid/lenis.js"></script><body'), 'S_LUAR');
  kasus('jahat: CDN di balik <!-->', isi('<body', '<!--><script src="https://cdn.contoh.invalid/a.js"></script><!-- --><body'), 'S_LUAR');
  kasus('jahat: CDN di balik <!--->', isi('<body', '<!---><script src="https://cdn.contoh.invalid/a.js"></script><!-- --><body'), 'S_LUAR');
  kasus('jahat: pemisah garis miring', isi('<body', '<script/src="https://cdn.contoh.invalid/a.js"></script><body'), 'S_LUAR');
  kasus('jahat: protokol relatif', isi('<body', '<script src="//contoh.invalid/x.js"></script><body'), 'S_LUAR');
  kasus('jahat: garis miring terbalik', isi('<body', '<script src="\\\\contoh.invalid\\x.js"></script><body'), 'S_LUAR');
  kasus('jahat: data:', isi('<body', '<script src="data:text/javascript,alert(1)"></script><body'), 'S_LUAR');
  kasus('rujukan tidak terurai', isi('<body', '<script src="assets/%E0%A4%A.js"></script><body'), 'S_URL');
  kasus('elemen base', isi('<style>', '<base href="/x/"><style>'), 'S_BASE');
  kasus('pemuatan dinamis dari JS', () => tulis('belajar/progress.js', baca('belajar/progress.js') + "\n// s.src='../assets/vendor/lenis-1.3.27.min.js'\n"), 'S_DINAMIS');
  kasus('vendor tidak lagi dipakai', isi(TAG, ''), 'S_NGANGGUR');
  rmSync(dir, { recursive: true, force: true });
  return n;
}

/* ---------- browser ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webm': 'video/webm', '.txt': 'text/plain' };
const HALAMAN = ['/', '/belajar/', '/belajar/pelajaran.html?id=l1-m1-p1', '/kebijakan-privasi.html', '/terima-kasih.html', '/admin/', '/404.html'];
const LEBAR = [390, 768, 1440];
const V_URL = '/assets/vendor/lenis-1.3.27.min.js';

/* Host statis tanpa header keamanan, seperti GitHub Pages. `ubah` boleh mengganti isi berkas. */
function layani(ubah, alamat = '127.0.0.1') {
  return new Promise((ok) => {
    const s = createServer((req, res) => {
      let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
      let f = normalize(join(REPO, p));
      if (f !== normalize(REPO + sep) && !f.startsWith(resolve(REPO) + sep)) { res.writeHead(403); return res.end(); }
      if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
      if (!existsSync(f) || relative(REPO, f).startsWith('.')) { res.writeHead(404); return res.end('tidak ada'); }
      let isi = readFileSync(f);
      if (ubah) { const r = ubah(p, isi, f); if (r === null) { res.writeHead(404); return res.end(); } if (r !== undefined) isi = r; }
      res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(isi);
    }).listen(0, alamat, () => ok({ s, port: s.address().port, base: 'http://127.0.0.1:' + s.address().port }));
  });
}
const tanpaKunci = (p, isi, f) => (f.endsWith('.html') ? isi.toString('utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '').replace(/ integrity="[^"]*"/g, '') : undefined);

async function pantau(page) {
  const log = { csp: [], galat: [], konsol: [], gagal: [] };
  await page.exposeFunction('__lapor', (x) => log.csp.push(x));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => window.__lapor(e.effectiveDirective + ' ' + String(e.blockedURI).slice(0, 80))));
  page.on('pageerror', (e) => log.galat.push(e.message.slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') log.konsol.push(m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => log.gagal.push(r.url().slice(0, 100)));
  return log;
}
async function tenang(page) {
  await page.evaluate(async () => { await document.fonts.ready; for (const i of document.images) { i.loading = 'eager'; try { await i.decode(); } catch { /* gambar tersembunyi */ } } });
  await page.waitForTimeout(350);
}
/* Sidik tata letak: lebih stabil daripada membandingkan byte tangkapan layar. */
const sidik = (page) => page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !/^(SCRIPT|STYLE)$/.test(e.tagName) && !e.closest('svg g')).map((e) => {
  const r = e.getBoundingClientRect(), c = getComputedStyle(e);
  return [e.tagName, Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height), c.color, c.backgroundColor, c.fontFamily, c.fontSize, c.display, c.opacity].join('|');
}).join('\n'));

async function ujiBrowser(chromium, dirFoto) {
  const br = await chromium.launch({ args: ['--no-proxy-server'] });
  const a = await layani(), b = await layani(tanpaKunci);
  const angka = { tampilan: 0, kontrol: 0 };

  console.log('== Browser: host tanpa header, tampilan sama dan nol pelanggaran ==');
  for (const lebar of LEBAR) {
    const ctx = await br.newContext({ viewport: { width: lebar, height: 900 }, reducedMotion: 'reduce' });
    for (const h of HALAMAN) {
      const hasil = {};
      for (const [nama, s] of [['kunci', a], ['polos', b]]) {
        const page = await ctx.newPage(); const log = await pantau(page);
        await page.goto(s.base + h, { waitUntil: 'networkidle' }); await tenang(page);
        hasil[nama] = await sidik(page);
        if (nama === 'kunci') {
          cek(log.csp.length === 0, `${lebar} ${h}: pelanggaran CSP ${log.csp.join(' | ')}`);
          cek(log.galat.length === 0 && log.konsol.length === 0, `${lebar} ${h}: galat ${log.galat.concat(log.konsol).join(' | ')}`);
          cek((await page.locator('head > meta[http-equiv="Content-Security-Policy"]').count()) === 1, `${lebar} ${h}: meta CSP tidak ada di head`);
          if (dirFoto) await page.screenshot({ path: join(dirFoto, (h.replace(/\?.*$/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'beranda') + '-' + lebar + '.png'), fullPage: true });
        }
        await page.close();
      }
      angka.tampilan++;
      const x = hasil.kunci.split('\n'), y = hasil.polos.split('\n'); const i = x.findIndex((v, k) => v !== y[k]);
      cek(hasil.kunci.length > 0 && hasil.kunci === hasil.polos, `${lebar} ${h}: tata letak berbeda dari versi tanpa meta (${x.length}/${y.length} elemen; pertama: ${x[i]} vs ${y[i]})`);
    }
    await ctx.close();
  }

  console.log('== Browser: kontrol negatif (dengan dan tanpa meta) ==');
  for (const h of HALAMAN) {
    for (const [nama, s] of [['kunci', a], ['polos', b]]) {
      const ctx = await br.newContext(); let keluar = 0;
      await ctx.route(/^https?:\/\/contoh\.invalid\//, (r) => { keluar++; r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.__luar=1' }); });
      const page = await ctx.newPage(); const log = await pantau(page);
      await page.goto(s.base + h, { waitUntil: 'networkidle' });
      const o = await page.evaluate(async () => {
        const o = {}, tambah = (t, atr) => { const e = document.createElement(t); for (const k in atr) e.setAttribute(k, atr[k]); document.body.appendChild(e); return e; };
        const s = document.createElement('script'); s.textContent = 'window.__inline=1'; document.body.appendChild(s); o.inline = window.__inline === 1;
        const g = document.createElement('style'); g.textContent = 'body{outline:7px solid red}'; document.head.appendChild(g); o.gaya = getComputedStyle(document.body).outlineWidth === '7px';
        o.attr = getComputedStyle(tambah('div', { style: 'width:7px' })).width === '7px';
        tambah('script', { src: 'https://contoh.invalid/a.js' }); tambah('img', { src: 'https://contoh.invalid/a.png' }); tambah('iframe', { src: 'https://contoh.invalid/f' });
        o.fetch = await fetch('https://contoh.invalid/d').then(() => true, () => false);
        const b = document.createElement('base'); b.href = 'https://contoh.invalid/'; document.head.appendChild(b); o.base = document.baseURI.startsWith('https://contoh.invalid'); b.remove();
        await new Promise((r) => setTimeout(r, 500)); o.luar = window.__luar === 1;
        const f = tambah('form', { action: 'https://contoh.invalid/kirim', method: 'post' }); f.submit(); await new Promise((r) => setTimeout(r, 400));
        return o;
      }).catch((e) => ({ pindah: e.message.slice(0, 80) }));
      await page.waitForTimeout(300);
      if (nama === 'kunci') {
        angka.kontrol++;
        cek(!o.pindah && !o.inline && !o.gaya && !o.attr && !o.fetch && !o.base && !o.luar, `${h}: meta CSP meloloskan ${JSON.stringify(o)}`);
        cek(keluar === 0, `${h}: ${keluar} permintaan ke host luar lolos`);
        for (const d of ['script-src', 'style-src', 'img-src', 'frame-src', 'connect-src', 'base-uri', 'form-action']) cek(log.csp.some((v) => v.startsWith(d)), `${h}: pelanggaran ${d} tidak tercatat (${log.csp.join('|')})`);
      } else cek(keluar > 0 && (o.pindah || (o.inline && o.gaya && o.attr && o.base)), `${h}: kontrol positif gagal, tanpa meta seharusnya lolos ${JSON.stringify(o)} keluar=${keluar}`);
      await ctx.close();
    }
  }

  console.log('== Browser: fungsi halaman dengan meta saja ==');
  {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    let terkirim = 0;
    await ctx.route('https://*.supabase.co/**', (r) => {
      const u = new URL(r.request().url());
      if (u.pathname === '/auth/v1/token') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: [{ alg: 'HS256', typ: 'JWT' }, { email: 'admin@example.com', sub: 'u1', exp: 9999999999 }].map((o) => Buffer.from(JSON.stringify(o)).toString('base64url')).join('.') + '.tanda-tangan-tiruan-untuk-uji', expires_in: 3600, user: { email: 'admin@example.com' } }) });
      if (u.pathname === '/rest/v1/admins') return r.fulfill({ status: 200, contentType: 'application/json', body: '[{"user_id":"u1"}]' });
      if (u.pathname === '/rest/v1/waitlist' && r.request().method() === 'POST') { terkirim++; return r.fulfill({ status: 201, body: '' }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    const page = await ctx.newPage(); const log = await pantau(page);
    await page.goto(a.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#f-name', 'Uji Meta'); await page.fill('#f-email', 'uji.meta@example.com'); await page.check('#f-consent');
    await page.waitForTimeout(1400); await page.click('#wl button[type=submit]');
    await page.waitForURL('**/terima-kasih.html', { timeout: 6000 }).catch(() => {});
    cek(terkirim === 1 && page.url().endsWith('/terima-kasih.html'), 'form: kirim ke Supabase tiruan lalu pindah ke terima kasih');
    await page.goto(a.base + '/belajar/', { waitUntil: 'networkidle' });
    cek((await page.locator('#grid > *').count()) >= 3, 'galeri: kartu level tampil');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 4000 }).catch(() => null), page.click('#bk-out')]);
    cek(!!dl && /^neruvia-progres-/.test(dl.suggestedFilename()), 'galeri: ekspor progres mengunduh berkas');
    await page.goto(a.base + '/belajar/pelajaran.html?id=l1-m1-p1', { waitUntil: 'networkidle' });
    cek((await page.locator('main').innerText()).length > 500, 'pelajaran: isi tampil');
    await page.goto(a.base + '/admin/', { waitUntil: 'networkidle' });
    await page.fill('#a-email', 'admin@example.com'); await page.fill('#a-sandi', 'x-uji'); await page.click('#a-kirim'); await page.waitForTimeout(800);
    cek(await page.locator('#panel').isVisible(), 'admin: masuk dengan Supabase tiruan');
    /* media-src lewat meta: pemutar boleh memuat dari host Supabase proyek, tidak dari host lain */
    const host = await page.evaluate(() => new URL(window.NERUVIA_WAITLIST_ENDPOINT).origin);
    const sebelum = log.csp.length;
    await page.evaluate((src) => { const v = document.createElement('video'); v.src = src; document.body.appendChild(v); v.load(); }, host + '/storage/v1/object/sign/video-materi/uji.mp4');
    await page.waitForTimeout(500);
    cek(log.csp.length === sebelum, 'admin: media dari Supabase proyek diblokir meta CSP ' + log.csp.join('|'));
    await page.evaluate(() => { const v = document.createElement('video'); v.src = 'https://contoh.invalid/x.mp4'; document.body.appendChild(v); v.load(); });
    await page.waitForTimeout(500);
    cek(log.csp.length === sebelum + 1 && /^media-src/.test(log.csp[sebelum]), 'admin: media dari host lain harus diblokir ' + log.csp.join('|'));
    log.csp.length = 0;
    cek(log.csp.length === 0 && log.galat.length === 0, 'fungsi: CSP atau galat ' + log.csp.concat(log.galat).join(' | '));
    await ctx.close();
  }

  console.log('== Browser: SRI pustaka vendor ==');
  const asli = readFileSync(join(REPO, V_URL.slice(1)), 'utf8');
  const tanda = '\nglobalThis.__tersusup=1;';
  const skenario = [
    ['asli', null, false, { lenis: true, susup: false }],
    ['disisipi kode', asli + tanda, false, { lenis: false, susup: false }],
    ['satu byte berubah', asli.replace('1.3.27', '1.3.28'), false, { lenis: false, susup: false }],
    ['akhir baris CRLF', asli.replace(/\n/g, '\r\n'), false, { lenis: false, susup: false }],
    ['diganti seluruhnya', 'window.Lenis=function(){};' + tanda, false, { lenis: false, susup: false }],
    ['kosong', '', false, { lenis: false, susup: false }],
    ['hilang (404)', 404, false, { lenis: false, susup: false }],
    ['kontrol: disisipi TANPA integrity', asli + tanda, true, { lenis: true, susup: true }],
  ];
  for (const [nama, ganti, lepas, harap] of skenario) {
    const s = await layani((p, isi, f) => {
      if (p === V_URL) return ganti === 404 ? null : ganti === null ? undefined : ganti;
      return lepas ? tanpaKunci(p, isi, f) : undefined;
    });
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); let terkirim = 0;
    await ctx.route('https://*.supabase.co/**', (r) => { terkirim++; r.fulfill({ status: 201, body: '' }); });
    const page = await ctx.newPage(); const log = await pantau(page);
    await page.goto(s.base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ lenis: typeof window.Lenis === 'function', kelas: document.documentElement.classList.contains('lenis'), susup: window.__tersusup === 1 }));
    cek(r.lenis === harap.lenis && r.susup === harap.susup, `SRI ${nama}: ${JSON.stringify(r)}`);
    if (nama === 'asli') cek(r.kelas && log.konsol.length === 0, 'SRI asli: scroll halus aktif tanpa galat ' + log.konsol.join('|'));
    else if (!lepas) {
      cek(!r.kelas, `SRI ${nama}: scroll halus seharusnya mati`);
      if (ganti !== 404) cek(log.konsol.some((t) => /integrity/i.test(t)), `SRI ${nama}: konsol tidak menyebut integrity (${log.konsol.join('|')})`);
    }
    cek(log.galat.length === 0, `SRI ${nama}: galat skrip ${log.galat.join('|')}`);
    /* halaman tetap bisa dipakai: tautan jangkar menggulir dan form terkirim */
    await page.evaluate(() => document.querySelector('a[href="#waitlist-d"]').click()); await page.waitForTimeout(1800);
    cek((await page.evaluate(() => scrollY)) > 500, `SRI ${nama}: tautan ke form tidak menggulir`);
    await page.fill('#f-name', 'Uji SRI'); await page.fill('#f-email', 'uji.sri@example.com'); await page.check('#f-consent');
    await page.waitForTimeout(1400); await page.click('#wl button[type=submit]');
    await page.waitForURL('**/terima-kasih.html', { timeout: 6000 }).catch(() => {});
    cek(terkirim === 1 && page.url().endsWith('/terima-kasih.html'), `SRI ${nama}: form tetap terkirim`);
    await ctx.close(); s.s.close();
  }

  console.log('== Browser: dibuka langsung dari disk (file://) ==');
  {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
    for (const h of cariHtml(REPO)) {
      const page = await ctx.newPage(); const log = await pantau(page);
      await page.goto(pathToFileURL(join(REPO, h)).href, { waitUntil: 'load' }); await page.waitForTimeout(500);
      cek(log.csp.length === 0 && log.galat.length === 0, `file ${h}: CSP atau galat ${log.csp.concat(log.galat).join('|')}`);
      if (h === 'index.html') {
        const r = await page.evaluate(() => ({ lenis: !!window.Lenis, cfg: typeof window.NERUVIA_WAITLIST_ENDPOINT, bg: getComputedStyle(document.body).backgroundColor, img: [...document.images].every((i) => i.complete && i.naturalWidth > 0) }));
        cek(r.cfg === 'string' && r.img && r.bg === 'rgb(8, 8, 8)', 'file index: gaya, gambar, dan config.js tetap termuat ' + JSON.stringify(r));
        cek(!r.lenis, 'file index: Chromium diperkirakan menolak SRI dari disk (bila berubah, perbarui dokumen)');
      }
      await page.close();
    }
    await ctx.close();
  }

  console.log('== Browser: alamat jaringan lokal (bukan localhost) ==');
  const ip = Object.values(networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal);
  if (!ip) console.log('  dilewati: tidak ada alamat IPv4 selain loopback.');
  else {
    for (const [nama, ubah, harap] of [
      ['meta repo', null, true],
      ['kontrol: dengan upgrade-insecure-requests', (p, isi, f) => (f.endsWith('.html') ? isi.toString('utf8').replace("form-action 'self'", "form-action 'self'; upgrade-insecure-requests") : undefined), false],
    ]) {
      const s = await layani(ubah, ip.address); const ctx = await br.newContext();
      const page = await ctx.newPage(); const log = await pantau(page);
      await page.goto(`http://${ip.address}:${s.port}/belajar/`, { waitUntil: 'load' }); await page.waitForTimeout(700);
      const jalan = await page.evaluate(() => !!window.NVProgress && document.querySelectorAll('#grid > *').length >= 3);
      cek(jalan === harap && (harap ? log.gagal.length === 0 : log.gagal.some((u) => u.startsWith('https://'))), `LAN ${nama}: jalan=${jalan} gagal=${log.gagal.join('|')}`);
      await ctx.close(); s.s.close();
    }
  }
  a.s.close(); b.s.close(); await br.close();
  console.log(`  ${angka.tampilan} pasangan tampilan dibandingkan, ${angka.kontrol} halaman diuji kontrol negatif.`);
}

const langsung = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (langsung) {
  console.log('== Statis: repo ==');
  const t = periksa(REPO);
  cek(t.size === 0, [...t].map(([k, p]) => k + ' ' + p.join('; ')).join(' | '));
  console.log(`  ${cariHtml(REPO).length} halaman diperiksa.`);
  console.log('== Uji mandiri pemeriksa ==');
  console.log(`  ${ujiMandiri()} kasus.`);
  let dilewati = false;
  if (!process.argv.includes('--cepat')) {
    let chromium = null;
    try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { dilewati = true; console.log('Playwright tidak tersedia: uji browser dilewati.'); }
    if (chromium) {
      const f = process.argv.find((x) => x.startsWith('--foto='));
      const dirFoto = f ? resolve(f.slice(7)) : null; if (dirFoto) mkdirSync(dirFoto, { recursive: true });
      await ujiBrowser(chromium, dirFoto);
    }
  }
  console.log(`\n${gagal ? 'GAGAL' : 'LULUS'}: ${lulus} pemeriksaan lulus, ${gagal} gagal.`);
  process.exit(gagal ? 1 : dilewati ? 2 : 0);
}
