#!/usr/bin/env node
/* Membuat vercel.json (header keamanan + CSP ketat) dan meta CSP tiap halaman dari isi halaman HTML.
   Situs statis tidak bisa memakai nonce, jadi blok <script>, <style>, dan atribut style="" yang
   inline diizinkan lewat hash SHA-256 per halaman. Setiap kali blok inline diubah, hash berubah:
   jalankan ulang skrip ini.

   Pakai:
     node tools/buat-vercel-json.mjs          tulis vercel.json dan meta CSP di semua halaman
     node tools/buat-vercel-json.mjs --cek    gagal (kode 1) bila vercel.json atau salah satu meta CSP tidak sesuai isi halaman

   GitHub Pages tidak bisa menyetel header respons, dan 404.html disajikan di jalur yang tidak ada sehingga
   aturan header per jalur tidak mengenainya. Karena itu tiap halaman juga membawa CSP sebagai <meta> (D1).
   Isinya sama dengan CSP header halaman itu tanpa dua arahan:
     - frame-ancestors: diabaikan browser bila lewat meta (di Vercel bingkai tetap dicegah header);
     - upgrade-insecure-requests: semua rujukan situs relatif sehingga tidak berguna di host HTTPS, tetapi
       membuat pratinjau lokal lewat alamat LAN (http://192.168.x.x) kehilangan CSS dan skrip.
   Halaman baru wajib memuat <meta http-equiv="Content-Security-Policy" content=""> tepat sesudah <meta charset>.
*/
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { atribut } from './buat-seo.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HANYA_HEADER = /^(frame-ancestors|upgrade-insecure-requests)\b/;
/* Komentar seperti cara browser menutupnya: "<!-->" dan "<!--->" sudah komentar utuh, dan "--!>" juga menutup.
   Pola naif akan menelan skrip sesudah "<!-->" sehingga lolos dari pemeriksaan. */
export const KOMENTAR = /<!--(?:-?>|[\s\S]*?--!?>)/g;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tools', 'docs', 'supabase', 'assets', 'content']);

const sha = (s) => "'sha256-" + createHash('sha256').update(s, 'utf8').digest('base64') + "'";
const uniq = (a) => [...new Set(a)];

export function cariHtml(akar = ROOT, dir = akar, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) cariHtml(akar, join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(relative(akar, join(dir, e.name)).split(sep).join('/'));
  }
  return out.sort();
}

function dekodeAtribut(v, berkas) {
  const r = v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  if (/&#?\w+;/.test(r)) throw new Error(berkas + ': atribut style memuat entitas HTML yang belum didukung: ' + v);
  return r;
}

/* Baca satu halaman: hash blok inline, dan tolak hal yang CSP akan blokir atau yang menarik sumber luar. */
function analisis(akar, berkas) {
  const html = readFileSync(join(akar, berkas), 'utf8').replace(/\r\n/g, '\n');
  const skripSrc = [], hashSkrip = [], hashGaya = [], hashAttr = [];
  let sisa = html.replace(/<!--[\s\S]*?-->/g, '');

  sisa = sisa.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attr, isi) => {
    const src = /\bsrc\s*=\s*["']([^"']*)["']/i.exec(attr);
    if (src) {
      if (/^(https?:)?\/\//i.test(src[1])) throw new Error(berkas + ': skrip dari sumber luar: ' + src[1]);
      skripSrc.push(src[1]);
    } else {
      const tipe = /\btype\s*=\s*["']([^"']*)["']/i.exec(attr);
      const js = !tipe || /^(module|(text|application)\/(x-)?(javascript|ecmascript))$/i.test(tipe[1]);
      if (js && isi.trim() !== '') hashSkrip.push(sha(isi));
    }
    return '';
  });
  sisa = sisa.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, isi) => { if (isi.trim() !== '') hashGaya.push(sha(isi)); return ''; });

  for (const m of sisa.matchAll(/<link\b[^>]*>/gi)) {
    const h = /\bhref\s*=\s*["']([^"']*)["']/i.exec(m[0]);
    /* rel="canonical" hanya menyebut alamat resmi halaman; browser tidak memuat apa pun darinya, jadi CSP tidak
       terkait. Hanya nilai yang persis "canonical": gabungan seperti "canonical stylesheet" tetap ditolak. */
    if ((atribut(m[0]).rel || '').trim().toLowerCase() === 'canonical') continue;
    if (h && /^(https?:)?\/\//i.test(h[1])) throw new Error(berkas + ': <link> ke sumber luar: ' + h[1]);
  }
  for (const m of sisa.matchAll(/<(img|iframe|source|video|audio|embed|object|form)\b[^>]*>/gi)) {
    const s = /\b(src|data|action)\s*=\s*["']([^"']*)["']/i.exec(m[0]);
    if (s && /^(https?:)?\/\//i.test(s[2])) throw new Error(berkas + ': <' + m[1] + '> ke sumber luar: ' + s[2]);
  }
  const ev = /<[a-z][^>]*?\s(on[a-z]+)\s*=/i.exec(sisa);
  if (ev) throw new Error(berkas + ': atribut event inline ditemukan (' + ev[1] + '); CSP akan memblokirnya');
  if (/\sstyle\s*=\s*[^"'\s]/i.test(sisa)) throw new Error(berkas + ': atribut style tanpa tanda kutip tidak didukung');
  let nAttr = 0;
  for (const m of sisa.matchAll(/<[a-z][^>]*?\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    hashAttr.push(sha(dekodeAtribut(m[1] ?? m[2], berkas))); nAttr++;
  }
  const semua = (sisa.match(/\sstyle\s*=/gi) || []).length;
  if (semua !== nAttr) throw new Error(berkas + ': ' + semua + ' atribut style ditemukan tetapi hanya ' + nAttr + ' terbaca; periksa tanda > di dalam atribut');
  return { skripSrc, hashSkrip: uniq(hashSkrip), hashGaya: uniq(hashGaya), hashAttr: uniq(hashAttr) };
}

function originSupabase(akar) {
  const p = join(akar, 'config.js');
  if (!existsSync(p)) return null;
  const m = /NERUVIA_WAITLIST_ENDPOINT\s*=\s*['"](https:\/\/[a-z0-9]{10,40}\.supabase\.co)(?:\/[^'"]*)?['"]/.exec(readFileSync(p, 'utf8'));
  return m ? m[1] : null;
}

/* Meta CSP: harus ada tepat satu, di dalam <head>, dan hanya boleh didahului doctype, <html>, <head>,
   <meta charset>, dan <meta name="viewport">. Meta CSP hanya berlaku untuk isi sesudahnya, jadi apa pun
   yang mendahuluinya (skrip, gaya, tautan, <base>) lolos dari kebijakan. */
const SEBELUM_META = /^\uFEFF?\s*<!doctype html>\s*<html\b[^<>]*>\s*<head>\s*(?:<meta charset="[^"<>]*">\s*)?(?:<meta name="viewport" content="[^"<>]*">\s*)?$/i;
export function sisipMeta(html, csp, berkas = '404.html') {
  const tanpaKomentar = html.replace(KOMENTAR, (k) => ' '.repeat(k.length));
  const pola = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/g;
  const semua = [...tanpaKomentar.matchAll(pola)];
  const jumlah = (tanpaKomentar.match(/http-equiv\s*=\s*["']?content-security-policy/gi) || []).length;
  if (semua.length !== 1 || jumlah !== 1) throw new Error(berkas + ': harus memuat tepat satu <meta http-equiv="Content-Security-Policy" content="..."> (ditemukan ' + jumlah + ', berbentuk baku ' + semua.length + ')');
  const m = semua[0];
  /* Komentar diganti spasi, jadi komentar sebelum meta tidak mengganggu pemeriksaan urutan. */
  if (!SEBELUM_META.test(tanpaKomentar.slice(0, m.index))) throw new Error(berkas + ': meta CSP harus berada di awal <head>, sebelum <style>, <script>, <link>, dan isi halaman (hanya doctype, <meta charset>, dan viewport yang boleh mendahului)');
  const awal = m.index + m[0].indexOf('content="') + 'content="'.length;
  return { isi: m[1], html: html.slice(0, awal) + csp + html.slice(awal + m[1].length) };
}

function jalurHalaman(berkas) {
  if (berkas === 'index.html') return ['/', '/index.html'];
  if (berkas.endsWith('/index.html')) { const d = '/' + berkas.slice(0, -'/index.html'.length); return [d, d + '/', '/' + berkas]; }
  return ['/' + berkas];
}

export function bangun(akar = ROOT) {
  const supa = originSupabase(akar);
  const umum = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'accelerometer=(), autoplay=(), bluetooth=(), browsing-topics=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), serial=(), usb=(), xr-spatial-tracking=()' },
    { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' }
  ];
  const headers = [{ source: '/(.*)', headers: umum }];
  const ringkasan = [];
  const metas = [];
  for (const berkas of cariHtml(akar)) {
    const a = analisis(akar, berkas);
    const pakaiConfig = a.skripSrc.some((s) => /(^|\/)config\.js$/.test(s));
    if (pakaiConfig && !supa) throw new Error(berkas + ': memuat config.js tetapi origin Supabase tidak terbaca dari config.js');
    const csp = [
      "default-src 'none'",
      "script-src 'self'" + a.hashSkrip.map((h) => ' ' + h).join(''),
      "style-src 'self'" + a.hashGaya.map((h) => ' ' + h).join(''),
      "style-src-attr " + (a.hashAttr.length ? "'unsafe-hashes'" + a.hashAttr.map((h) => ' ' + h).join('') : "'none'"),
      "img-src 'self'",
      "font-src 'self'",
      ...(pakaiConfig && berkas.startsWith('admin/') ? ["media-src 'self' " + supa] : []),   /* pemutar video privat (tautan bertanda tangan) hanya di halaman admin */
      "connect-src 'self'" + (pakaiConfig ? ' ' + supa : ''),
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests'
    ].join('; ');
    for (const source of jalurHalaman(berkas)) headers.push({ source, headers: [{ key: 'Content-Security-Policy', value: csp }] });
    const isiMeta = csp.split('; ').filter((d) => !HANYA_HEADER.test(d)).join('; ');
    const asli = readFileSync(join(akar, berkas), 'utf8');
    const hasil = sisipMeta(asli, isiMeta, berkas);
    metas.push({ berkas, asli, html: hasil.html, sesuai: hasil.isi === isiMeta, csp: isiMeta });
    ringkasan.push({ berkas, skrip: a.hashSkrip.length, gaya: a.hashGaya.length, attr: a.hashAttr.length, supabase: pakaiConfig });
  }
  /* Halaman berindeks folder (belajar/, admin/) memakai tautan relatif (ruang.css, ../content/...). Tanpa garis miring penutup, "/belajar" memuat berkas dari akar situs dan halaman tampil tanpa gaya. Karena itu "/folder" dialihkan ke "/folder/". */
  const redirects = cariHtml(akar).filter((b) => /^[^/]+\/index\.html$/.test(b)).map((b) => ({ source: '/' + b.split('/')[0], destination: '/' + b.split('/')[0] + '/', permanent: false }));
  return { json: JSON.stringify({ redirects, headers }, null, 2) + '\n', ringkasan, metas };
}

const langsung = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (langsung) {
  try {
    const { json, ringkasan, metas } = bangun();
    const target = join(ROOT, 'vercel.json');
    if (process.argv.includes('--cek')) {
      const ada = existsSync(target) ? readFileSync(target, 'utf8') : '';
      if (ada !== json) { console.error('GAGAL: vercel.json tidak sesuai isi halaman. Jalankan: node tools/buat-vercel-json.mjs'); process.exit(1); }
      const basi = metas.filter((m) => !m.sesuai).map((m) => m.berkas);
      if (basi.length) { console.error('GAGAL: meta CSP di ' + basi.join(', ') + ' tidak sesuai isi halaman. Jalankan: node tools/buat-vercel-json.mjs'); process.exit(1); }
      console.log('OK: vercel.json dan meta CSP sesuai isi ' + ringkasan.length + ' halaman.');
    } else {
      writeFileSync(target, json);
      console.log('vercel.json ditulis.');
      for (const m of metas) if (m.html !== m.asli) { writeFileSync(join(ROOT, m.berkas), m.html); console.log('meta CSP di ' + m.berkas + ' diperbarui.'); }
    }
    for (const r of ringkasan) console.log('  ' + r.berkas.padEnd(24) + ' skrip ' + r.skrip + ', gaya ' + r.gaya + ', atribut ' + r.attr + (r.supabase ? ', connect Supabase' : ''));
  } catch (e) { console.error('GAGAL: ' + e.message); process.exit(1); }
}
