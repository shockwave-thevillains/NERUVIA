#!/usr/bin/env node
/* Audit aksesibilitas ulang (kegiatan D3), pembanding docs/loop/AUDIT.md. Hanya membaca situs; tidak mengubah berkas.
   Pakai:  node tools/uji-aksesibilitas.mjs                      (semua halaman, kasus negatif; sekitar 2 menit)
           node tools/uji-aksesibilitas.mjs --cepat              (statis saja, tanpa browser)
           node tools/uji-aksesibilitas.mjs --halaman pelajaran  (halaman yang namanya memuat teks itu; tanpa kasus negatif)
           node tools/uji-aksesibilitas.mjs --akar <folder> --ukur  (audit salinan lain, misalnya sebelum perubahan;
                                                                   selalu keluar 0 dan mencetak jumlah per kode)
           node tools/uji-aksesibilitas.mjs --json <berkas>      (simpan temuan lengkap)
   Alat sendiri tanpa pustaka audit pihak ketiga (RUNBOOK: tidak mengunduh dan menjalankan berkas dari luar).
   Tidak ada permintaan ke luar server uji. CSP dilewati agar uji jarak teks bisa menyisipkan gaya
   (CSP diuji uji-header-csp.mjs dan uji-csp-sri.mjs).

   Kode: A01 bahasa halaman, A02 judul, A03 h1 tidak satu, A04 tingkat judul melompat, A05 kontrol tanpa nama,
   A06 gambar tanpa alt, A07 id ganda, A08 rujukan ARIA/label putus, A09 bisa difokus di dalam aria-hidden,
   A10 kolom isian hanya berlabel placeholder, A11 landmark (main tidak satu, nav ganda tanpa nama), A12 nama tidak
   memuat teks yang terlihat, A13 kontras teks < AA, A14 batas kolom isian < 3:1, A15 area ketuk < 44 px,
   A16 benar/salah hanya lewat warna, A17 wilayah live terlalu luas, A18 luapan mendatar (reflow), A19 teks terpotong
   saat jarak teks diperbesar, A20 dialog modal dengan tombol tutup di luarnya, A21 keadaan hilang di mode warna paksa,
   A22 tanpa tautan lompat pada halaman
   yang header-nya memuat dua kontrol atau lebih (header berisi satu tautan cukup ditangani landmark main), A23 galat halaman, konsol, atau permintaan, A24 kolom data pribadi tanpa autocomplete,
   A25 perilaku galeri: tombol ekspor mengubah daftar, atau jumlah level hasil filter tidak diumumkan,
   A26 sesudah tautan lompat dipakai, judul halaman tertutup header yang menempel.
   Kode keluar 0 lulus, 1 gagal, 2 lulus tetapi Playwright tidak ada. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = resolve(arg('--akar') || join(dirname(fileURLToPath(import.meta.url)), '..'));
const CEPAT = process.argv.includes('--cepat'), UKUR = process.argv.includes('--ukur');
const HALAMAN = arg('--halaman'), JSON_KELUAR = arg('--json');
const baca = (p) => readFileSync(join(ROOT, p), 'utf8');

let lulus = 0, gagal = 0, negatif = 0;
const cek = (ok, ket) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL: ' + ket); } };
const temuan = [];
const JARAK = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';

/* ---------- statis (fungsi murni atas teks) ---------- */
const tanpaKomentar = (s) => s.replace(/<!--[\s\S]*?(-->|$)/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
export function periksaStatis(f) {
  const k = new Set();
  const b = tanpaKomentar(f.beranda), p = tanpaKomentar(f.pelajaran), g = tanpaKomentar(f.galeri), r = tanpaKomentar(f.ruang), a = tanpaKomentar(f.admin);
  /* S01 menu HP bukan dialog modal (tombol tutupnya ada di header, di luar menu) */
  if (/id="menu"[^>]*aria-modal/.test(b)) k.add('S01');
  /* S02 warna paksa: keadaan terpilih dan isi bilah progres tetap tampak */
  if (!/@media\s*\(forced-colors:\s*active\)\{[\s\S]*?\.chip\[aria-pressed=true\]/.test(b)) k.add('S02');
  if (!/@media\s*\(forced-colors:\s*active\)\{[\s\S]*?\.menu-btn \.bars i,[^{}]*\{forced-color-adjust:none/.test(b)) k.add('S03');
  if (!/@media\s*\(forced-colors:\s*active\)\{[\s\S]*?\.track i/.test(r)) k.add('S04');
  /* S05 galeri: kisi tidak boleh menjadi wilayah live; jumlah level diumumkan lewat status kecil */
  if (/id="grid"[^>]*aria-live/.test(g)) k.add('S05');
  if (!/id="f-status"[^>]*role="status"/.test(g)) k.add('S06');
  /* S07 pilihan cek pemahaman diberi teks, bukan hanya warna */
  if (!/'Jawaban benar'/.test(p) || !/'Pilihanmu, belum tepat'/.test(p)) k.add('S07');
  /* S08 batas kolom isian memakai abu yang cukup kontras */
  if (!/--field\s*:\s*#(6|7|8)[0-9A-Fa-f]{5}/.test(b) || !/--field\s*:\s*#(6|7|8)[0-9A-Fa-f]{5}/.test(r)) k.add('S08');
  if (!/\.login input\{[^}]*border:1px solid var\(--field\)/.test(a)) k.add('S09');
  /* S10 temuan F3 audit A1 tidak kembali: variabel dan warna pastel */
  for (const x of [b, p, g, r, a]) if (/--(sky|violet|mint|amber|coral)\b|#(FFC857|5BE49B|B9A5FF)\b/i.test(x)) k.add('S10');
  return [...k].sort();
}
const asli = { beranda: baca('index.html'), pelajaran: baca('belajar/pelajaran.html'), galeri: baca('belajar/index.html'), ruang: baca('belajar/ruang.css'), admin: baca('admin/admin.css') };

console.log('== Statis ==');
{
  const k = periksaStatis(asli);
  for (let i = 1; i <= 10; i++) { const c = 'S' + String(i).padStart(2, '0'); if (UKUR) { if (k.includes(c)) console.log('  ' + c + ' belum terpenuhi'); } else cek(!k.includes(c), 'pemeriksaan ' + c + ' gagal pada berkas repo'); }
}
if (!UKUR && !HALAMAN) {
  console.log('== Kasus negatif statis ==');
  const g = (kunci, a, b) => (o) => { if (!o[kunci].includes(a)) throw new Error('acuan hilang: ' + a); return { ...o, [kunci]: o[kunci].split(a).join(b) }; };
  const kasus = [
    ['menu kembali dialog modal', g('beranda', 'id="menu"', 'id="menu" role="dialog" aria-modal="true"'), 'S01'],
    ['aturan warna paksa beranda hilang', g('beranda', '@media (forced-colors:active){', '@media (min-width:99999px){'), 'S02'],
    ['aturan ikon menu hanya di komentar', g('beranda', '.menu-btn .bars i,.nav.open .menu-btn .bars i{forced-color-adjust:none;background:ButtonText}', '/* .menu-btn .bars i,.nav.open .menu-btn .bars i{forced-color-adjust:none;background:ButtonText} */'), 'S03'],
    ['bilah progres tanpa aturan warna paksa', g('ruang', '.track i{', '.lintasan i{'), 'S04'],
    ['kisi galeri kembali live', g('galeri', 'id="grid"', 'id="grid" aria-live="polite"'), 'S05'],
    ['status filter hilang', g('galeri', 'id="f-status" role="status"', 'id="f-status"'), 'S06'],
    ['teks jawaban benar hilang', g('pelajaran', "'Jawaban benar'", "''"), 'S07'],
    ['teks pilihan salah hilang', g('pelajaran', "'Pilihanmu, belum tepat'", "''"), 'S07'],
    ['warna batas beranda pucat', g('beranda', '--field:#6F82B5', '--field:#D5DFF5'), 'S08'],
    ['warna batas ruang hilang', g('ruang', '--field:#6F82B5;', ''), 'S08'],
    ['warna pastel kembali', g('ruang', '--cyan:#1550E8;', '--cyan:#1550E8;--mint:#5BE49B;'), 'S10'],
    ['warna pastel lewat nilai', g('galeri', '.card.soon{background:#fff}', '.card.soon{background:#FFC857}'), 'S10'],
    ['login admin kembali pucat', g('admin', 'border:1px solid var(--field)', 'border:1px solid var(--line)'), 'S09'],
  ];
  for (const [nama, rusak, harus] of kasus) {
    try { const k = periksaStatis(rusak({ ...asli })); negatif++; cek(k.includes(harus), 'kasus "' + nama + '" harus memicu ' + harus + ', didapat ' + (k.join(',') || 'tidak ada')); }
    catch (e) { cek(false, 'kasus "' + nama + '": ' + e.message); }
  }
}

let chromium = null;
if (!CEPAT) { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright tidak tersedia: uji browser dilewati.'); } }
if (chromium) await ujiBrowser();

if (JSON_KELUAR) writeFileSync(JSON_KELUAR, JSON.stringify(temuan, null, 1));
if (UKUR) {
  const per = {}; for (const t of temuan) { per[t.kode] ||= { semua: 0, unik: new Set() }; per[t.kode].semua++; per[t.kode].unik.add(t.hal + '|' + t.ket); }
  console.log('\n== Jumlah temuan per kode (kejadian / unik per halaman) ==');
  for (const k of Object.keys(per).sort()) console.log(`  ${k}: ${per[k].semua} / ${per[k].unik.size}`);
  console.log(`TOTAL ${temuan.length} kejadian`);
  process.exit(0);
}
console.log(`\n${lulus} pemeriksaan lulus, ${gagal} gagal (${negatif} kasus negatif dijalankan)`);
process.exit(gagal ? 1 : (!chromium && !CEPAT ? 2 : 0));

/* ---------- pemeriksaan di dalam halaman ---------- */
function periksaDom({ lebar }) {
  const h = [];
  const potong = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const sebut = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList && e.classList.length ? '.' + [...e.classList].join('.') : '') + ' "' + potong(e.textContent || e.value || '') + '"';
  const tambah = (kode, ket) => h.push({ kode, ket });
  const tampil = (e) => {
    if (!e.getClientRects().length) return false;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; }
    return true;
  };
  const tersembunyiAT = (e) => !!e.closest('[aria-hidden=true],[inert]');
  const layarLuar = (e) => { const r = e.getBoundingClientRect(); return r.right + scrollX <= 0 || r.width <= 1 || r.height <= 1; };

  if ((document.documentElement.getAttribute('lang') || '') !== 'id') tambah('A01', 'lang bukan "id"');
  if (!document.title.trim()) tambah('A02', 'judul kosong');
  const judul = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !tersembunyiAT(e));
  const nh1 = judul.filter((e) => e.tagName === 'H1').length;
  /* saat menu atau dialog membuat main inert, judulnya memang sengaja tidak terjangkau */
  if (nh1 !== 1 && !document.querySelector('main[inert]')) tambah('A03', 'jumlah h1 ' + nh1);
  let lalu = 0;
  for (const e of judul) { const n = e.tagName[0] === 'H' ? +e.tagName[1] : +e.getAttribute('aria-level') || 2; if (lalu && n > lalu + 1) tambah('A04', 'h' + lalu + ' lalu h' + n + ': ' + potong(e.textContent)); lalu = n; }
  for (const e of document.querySelectorAll('img')) if (!e.hasAttribute('alt')) tambah('A06', sebut(e) + ' ' + e.getAttribute('src'));
  const id = new Map(); for (const e of document.querySelectorAll('[id]')) id.set(e.id, (id.get(e.id) || 0) + 1);
  for (const [k, n] of id) if (n > 1) tambah('A07', 'id ' + k + ' dipakai ' + n + ' kali');
  for (const a of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) for (const e of document.querySelectorAll('[' + a + ']'))
    for (const r of e.getAttribute(a).split(/\s+/).filter(Boolean)) if (!id.has(r)) tambah('A08', a + '="' + r + '" pada ' + e.tagName.toLowerCase());
  const FOKUS = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]';
  for (const e of document.querySelectorAll('[aria-hidden=true]')) for (const f of [e, ...e.querySelectorAll(FOKUS)])
    if (f.matches(FOKUS) && f.getAttribute('tabindex') !== '-1' && !f.disabled && !f.closest('[inert]') && f.getClientRects().length && getComputedStyle(f).visibility !== 'hidden') tambah('A09', sebut(f));
  for (const e of document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea')) {
    if (!tampil(e) || tersembunyiAT(e)) continue;
    if (!(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')) tambah('A10', sebut(e) + ' ' + (e.name || e.id || e.type));
    const n = (e.name || '') + ' ' + (e.type || '');
    if (/\b(name|nama|email|sandi|password)\b/i.test(n) && !e.getAttribute('autocomplete')) tambah('A24', sebut(e) + ' ' + n);
  }
  const mains = [...document.querySelectorAll('main,[role=main]')];
  if (mains.length !== 1) tambah('A11', 'jumlah main ' + mains.length);
  const navs = [...document.querySelectorAll('nav')].filter((e) => tampil(e) && !tersembunyiAT(e));
  if (navs.length > 1) { const nama = navs.map((e) => e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || ''); if (nama.some((x) => !x) || new Set(nama).size !== nama.length) tambah('A11', 'beberapa nav tanpa nama berbeda'); }
  const normal = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const teksTampak = (e) => { let t = ''; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const p = w.currentNode.parentElement; if (p.closest('[aria-hidden=true]') || !tampil(p)) continue; t += ' ' + w.currentNode.nodeValue; } return normal(t); };
  for (const e of document.querySelectorAll('a[aria-label],button[aria-label],a[aria-labelledby],button[aria-labelledby]')) {
    if (!tampil(e)) continue;
    const nama = normal(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby').split(/\s+/).map((i) => document.getElementById(i)?.textContent || '').join(' '));
    const t = teksTampak(e);
    if (t && !nama.includes(t)) tambah('A12', 'nama "' + nama + '" tidak memuat "' + t + '"');
  }
  /* A13 kontras teks */
  /* rgb()/rgba() dan color(srgb r g b / a), bentuk yang dikembalikan color-mix() */
  const warna = (s) => { const m = String(s).replace('srgb', '').match(/[\d.]+(e-?\d+)?/g); if (!m || !/^(rgb|color\(srgb)/.test(s)) return null; const k = /^color/.test(s) ? 255 : 1; return [+m[0] * k, +m[1] * k, +m[2] * k, m.length > 3 ? +m[3] : 1]; };
  const campur = (atas, bawah) => [0, 1, 2].map((i) => atas[i] * atas[3] + bawah[i] * (1 - atas[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const rasio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const latar = (e, x, y) => {
    let tumpuk = x == null ? [] : document.elementsFromPoint(x, y); const i = tumpuk.indexOf(e);
    if (i >= 0) tumpuk = tumpuk.slice(i); else { tumpuk = []; for (let p = e; p; p = p.parentElement) tumpuk.push(p); }
    const lapis = [];
    for (const p of tumpuk) { const s = getComputedStyle(p); if (/url\(|gradient/.test(s.backgroundImage) && p !== document.body && p !== document.documentElement) return null; const c = warna(s.backgroundColor); if (c && c[3] > 0) { lapis.push(c); if (c[3] >= 1) break; } }
    let d = [255, 255, 255]; for (const c of lapis.reverse()) d = campur(c, d); return d;
  };
  let takTerukur = 0;
  const jalan = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const sudah = new Set();
  const teks = []; while (jalan.nextNode()) if (jalan.currentNode.nodeValue.trim()) teks.push(jalan.currentNode);
  /* teks di bilah yang menempel diukur lebih dulu, tanpa menggulir: warnanya ditentukan skrip menurut posisi gulir */
  const menempel = (t) => { for (let p = t.parentElement; p; p = p.parentElement) if (getComputedStyle(p).position === 'fixed') return true; return false; };
  teks.sort((a, b) => menempel(b) - menempel(a));
  for (const t of teks) {
    const e = t.parentElement; if (sudah.has(e) || e.closest('script,style,noscript,[aria-hidden=true],[inert],[disabled],[aria-disabled=true],.hp')) continue; sudah.add(e);
    if (!tampil(e)) continue;
    if (!menempel(t)) e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const rg = document.createRange(); rg.selectNodeContents(t); const r = rg.getClientRects()[0];
    if (!r || r.width <= 1 || r.height <= 1 || r.right <= 0 || r.left >= innerWidth) continue;
    const s = getComputedStyle(e); const fg = warna(s.color); const bg = latar(e, Math.min(innerWidth - 1, Math.max(0, r.left + Math.min(4, r.width / 2))), r.top + r.height / 2);
    if (!fg || !bg) { takTerukur++; continue; }
    let op = 1; for (let p = e; p; p = p.parentElement) op *= +getComputedStyle(p).opacity;
    const k = rasio(campur([fg[0], fg[1], fg[2], fg[3] * op], bg), bg), besar = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (k < (besar ? 3 : 4.5) - .005) tambah('A13', k.toFixed(2) + ':1 ' + sebut(e));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  /* A14 batas kolom isian */
  for (const e of document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=file]):not(.hp),select,textarea')) {
    if (!tampil(e) || layarLuar(e) || tersembunyiAT(e) || e.disabled) continue;
    const s = getComputedStyle(e), luar = latar(e.parentElement); if (!luar) continue;
    if (s.appearance !== 'none' && /checkbox|radio/.test(e.type)) continue;
    const bc = warna(s.borderTopColor), bg = warna(s.backgroundColor);
    const kb = bc && parseFloat(s.borderTopWidth) >= 1 && bc[3] > 0 ? rasio(campur(bc, luar), luar) : 1;
    const ki = bg && bg[3] > 0 ? rasio(campur(bg, luar), luar) : 1;
    if (Math.max(kb, ki) < 3) tambah('A14', Math.max(kb, ki).toFixed(2) + ':1 ' + (e.id || e.name || e.type));
  }
  /* A15 area ketuk 44 px */
  for (const e of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary')) {
    if (!tampil(e) || layarLuar(e) || tersembunyiAT(e) || e.classList.contains('skip') || e.classList.contains('hp')) continue;
    let kotak = e;
    if (e.matches('input[type=checkbox],input[type=radio]') && e.labels.length) kotak = e.labels[0];
    const sesudah = getComputedStyle(e, '::after'); if (e.tagName === 'A' && sesudah.position === 'absolute' && sesudah.top === '0px' && sesudah.bottom === '0px') { let p = e.parentElement; while (p && getComputedStyle(p).position === 'static') p = p.parentElement; if (p) kotak = p; }
    if (e.tagName === 'A' && getComputedStyle(e).display === 'inline') { const induk = e.closest('p,li,td,label,dd'); if (induk && normal(induk.textContent).length > normal(e.textContent).length + 3) continue; }
    const r = kotak.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) tambah('A15', Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + sebut(e));
  }
  for (const e of document.querySelectorAll('.opt.ok,.opt.no,.popt.ok,.popt.no')) if (!/jawaban benar|pilihanmu|lebih sesuai/i.test(e.textContent)) tambah('A16', sebut(e));
  for (const e of document.querySelectorAll('[aria-live]:not([aria-live=off])')) if (e.querySelector('a[href],button,summary,input,h2,h3')) tambah('A17', sebut(e));
  for (const e of document.querySelectorAll('[aria-modal=true]')) if (tampil(e) && e.id) for (const t of document.querySelectorAll('[aria-controls="' + e.id + '"]')) if (!e.contains(t) && tampil(t)) tambah('A20', 'kontrol ' + (t.id || t.tagName) + ' di luar dialog ' + e.id);
  if (document.querySelectorAll('body > header a[href], body > header button').length > 1 && !document.querySelector('a.skip[href^="#"]')) tambah('A22', 'tidak ada tautan lompat');
  return { h, takTerukur };
}

/* A18: luapan mendatar. Wilayah yang memang bisa digeser (overflow auto/scroll) dikecualikan. */
function periksaLuapan() {
  const h = [], w = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > w + 1) h.push({ kode: 'A18', ket: 'halaman selebar ' + document.documentElement.scrollWidth + ' px pada ' + w });
  for (const e of document.querySelectorAll('main p,main h1,main h2,main h3,main li,main a,main button,main input,main summary,main label,footer a,footer p,header a,header button')) {
    if (!e.getClientRects().length || e.closest('[aria-hidden=true],.rail,.tw,.chart,.hp,.skip')) continue;
    let sembunyi = false; for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility === 'hidden' || +s.opacity === 0 || (p !== e && /auto|scroll/.test(s.overflowX) && p !== document.body && p !== document.documentElement)) sembunyi = true; }
    const r = e.getBoundingClientRect();
    if (!sembunyi && r.width > 1 && r.right + scrollX > 0 && (r.right > w + 1 || r.left < -1)) h.push({ kode: 'A18', ket: e.tagName.toLowerCase() + ' keluar layar: ' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) });
  }
  return h;
}
/* A19: teks terpotong sesudah jarak teks WCAG 1.4.12 dipasang: kotak teks keluar dari leluhur yang memotong
   (overflow hidden/clip) atau keluar dari tombol dan tautan berkotak. Wadah yang bisa digeser tidak dihitung. */
function periksaPotong() {
  const h = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, p = t.parentElement;
    if (!t.nodeValue.trim() || p.closest('[aria-hidden=true],.hp,.sr,.skip,svg,script,style,noscript') || !p.getClientRects().length || getComputedStyle(p).visibility === 'hidden') continue;
    const g = document.createRange(); g.selectNodeContents(t); const kotak = [...g.getClientRects()].filter((r) => r.width > 1 && r.right + scrollX > 0);
    for (let a = p; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a); const tx = /hidden|clip/.test(s.overflowX), ty = /hidden|clip/.test(s.overflowY), tombol = a.matches('button,a,summary,label') && s.display !== 'inline';
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break;
      if (!tx && !ty && !tombol) continue;
      if (a.clientWidth <= 1) break;
      const b = a.getBoundingClientRect();
      if (kotak.some((r) => ((tx || tombol) && (r.right > b.right + 3 || r.left < b.left - 3)) || ((ty || tombol) && (r.bottom > b.bottom + 3 || r.top < b.top - 3)))) { h.push({ kode: 'A19', ket: a.tagName.toLowerCase() + (typeof a.className === 'string' && a.className ? '.' + a.className.split(' ')[0] : '') + ' memotong "' + t.nodeValue.replace(/\s+/g, ' ').trim().slice(0, 40) + '"' }); break; }
    }
  }
  return h;
}

async function ujiBrowser() {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
  const palsu = new Map();
  const server = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (palsu.has(p)) { res.writeHead(200, { 'Content-Type': MIME['.html'] }); return res.end(palsu.get(p)); }
    let f = normalize(join(ROOT, p));
    if (f !== normalize(ROOT + sep) && !f.startsWith(normalize(ROOT + sep))) { res.writeHead(403); return res.end(); }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end('tidak ada'); }
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const br = await chromium.launch();

  async function buka(jalan, { w = 1440, paksa = false, ubah = null } = {}) {
    const ctx = await br.newContext({ viewport: { width: w, height: w < 500 ? 780 : w < 800 ? 700 : w < 1100 ? 1024 : 900 }, reducedMotion: 'reduce', bypassCSP: true, ...(paksa ? { forcedColors: 'active', colorScheme: 'dark' } : {}) });
    await ctx.route((u) => !u.href.startsWith(base), (r) => r.abort());
    if (ubah) for (const [p, fn] of Object.entries(ubah)) await ctx.route((u) => u.href.startsWith(base) && u.pathname === p, async (r) => {
      const res = await r.fetch(); const t = await res.text(), baru = fn(t);
      if (baru === t) throw new Error('mutasi tidak mengubah ' + p);
      return r.fulfill({ response: res, body: baru });
    });
    const page = await ctx.newPage(); const log = [];
    page.on('pageerror', (e) => log.push(e.message));
    /* A1 mencatat nol galat konsol dan nol permintaan gagal; keduanya dijaga di sini */
    page.on('console', (m) => { if (m.type() === 'error') log.push('konsol: ' + m.text().slice(0, 120)); });
    page.on('response', (r) => { if (r.status() >= 400) log.push('HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); });
    await page.goto(base + jalan, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    return { ctx, page, log };
  }
  /* nama kontrol dihitung Chromium (pohon aksesibilitas), bukan ditebak dari DOM */
  async function tanpaNama(ctx, page) {
    const s = await ctx.newCDPSession(page); const { nodes } = await s.send('Accessibility.getFullAXTree'); const h = [];
    for (const n of nodes) {
      if (n.ignored || !/^(button|link|textbox|checkbox|radio|combobox|searchbox|progressbar|dialog|img|image|DisclosureTriangle|listbox|spinbutton)$/.test(n.role?.value || '')) continue;
      if (String(n.name?.value || '').trim()) continue;
      let ket = n.role.value;
      try { const { node } = await s.send('DOM.describeNode', { backendNodeId: n.backendDOMNodeId }); ket += ' <' + node.localName + ' ' + (node.attributes || []).slice(0, 4).join(' ').slice(0, 60) + '>'; } catch { /* simpul sudah hilang */ }
      h.push({ kode: 'A05', ket });
    }
    await s.detach(); return h;
  }
  /* A21: mode warna paksa. Warna latar diganti warna sistem, jadi (a) keadaan terpilih harus berbeda lewat sifat yang bertahan
     (tebal atau jenis garis, outline, huruf, atau forced-color-adjust:none) dan (b) tanda yang digambar dengan latar harus masih
     mengubah piksel. Tangkapan memakai potongan halaman: tangkapan elemen bisa mengubah ukuran viewport. */
  async function keadaanPaksa(page) {
    const h = [];
    for (const [nama, ya, tidak] of [['pilihan level terpilih', '.chip[aria-pressed=true]', '.chip[aria-pressed=false]'], ['filter galeri terpilih', '.f[aria-pressed=true]', '.f[aria-pressed=false]'], ['tahap belajar aktif', '.step.on', '.step:not(.on)']]) {
      const sama = await page.evaluate(([ya, tidak]) => {
        const a = document.querySelector(ya), b = document.querySelector(tidak); if (!a || !b || !a.getClientRects().length) return null;
        const ciri = (e) => { const s = getComputedStyle(e); const t = [s.borderTopWidth, s.borderTopStyle, s.outlineStyle, s.outlineStyle === 'none' ? '' : s.outlineWidth, s.fontWeight, s.textDecorationLine]; if (s.forcedColorAdjust === 'none') t.push(s.backgroundColor, s.color); return t.join('|'); };
        return ciri(a) === ciri(b);
      }, [ya, tidak]);
      if (sama === true) h.push({ kode: 'A21', ket: nama + ' tidak tampak' });
    }
    const piksel = async (nama, sel, ubah, balik) => {
      const el = await page.$(sel); if (!el || !(await el.isVisible())) return;
      await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.mouse.move(0, 0); await page.waitForTimeout(200);
      if (ubah.siap) await el.evaluate(ubah.siap); await page.waitForTimeout(60);
      const r = await el.boundingBox(); if (!r || r.width < 1) { h.push({ kode: 'A21', ket: nama + ' tidak punya kotak' }); return; }
      const clip = { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.max(1, r.width), height: Math.max(1, r.height) };
      const a = await page.screenshot({ clip, animations: 'disabled' }); await el.evaluate(ubah.jalan); await page.waitForTimeout(60);
      const b = await page.screenshot({ clip, animations: 'disabled' }); await el.evaluate(balik);
      if (a.equals(b)) h.push({ kode: 'A21', ket: nama + ' tidak tampak' });
    };
    const sembunyi = { jalan: (e) => { e.style.visibility = 'hidden'; } }, muncul = (e) => { e.style.visibility = ''; };
    await piksel('centang persetujuan', '#f-consent', { jalan: (e) => { e.checked = !e.checked; } }, (e) => { e.checked = !e.checked; });
    await piksel('ikon tombol menu', '.menu-btn .bars i', sembunyi, muncul);
    await piksel('isi bilah progres', '.track i', { siap: (e) => { e.style.transition = 'none'; e.style.width = '100%'; }, jalan: sembunyi.jalan }, muncul);
    await piksel('batang tahap aktif', '.stages .bars i.on', sembunyi, muncul);
    return h;
  }

  /* A25: ekspor tidak boleh mengubah daftar level; filter mengumumkan jumlah hasil lewat status */
  async function perilakuGaleri(page) {
    const h = []; await page.waitForSelector('.card');
    const awal = await page.locator('.card').count();
    await page.click('#bk-out'); await page.waitForTimeout(150);
    const sesudah = await page.locator('.card').count(), tekan = await page.getAttribute('#bk-out', 'aria-pressed');
    if (sesudah !== awal) h.push({ kode: 'A25', ket: 'ekspor mengubah daftar level: ' + awal + ' menjadi ' + sesudah });
    if (tekan !== null) h.push({ kode: 'A25', ket: 'tombol ekspor diperlakukan sebagai filter (aria-pressed ' + tekan + ')' });
    await page.click('button[data-f="segera"]'); await page.waitForTimeout(150);
    const n = await page.locator('.card').count(), st = await page.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.textContent).join(' '));
    if (!st.includes('Menampilkan ' + n + ' level')) h.push({ kode: 'A25', ket: 'jumlah hasil filter tidak diumumkan' });
    return h;
  }

  /* A26: Tab pertama lalu Enter pada tautan lompat; judul tidak boleh berada di balik header */
  async function lompat(page) {
    if (!(await page.$('a.skip'))) return [];
    await page.focus('a.skip'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    return page.evaluate(() => {
      const tujuan = document.getElementById(document.querySelector('a.skip').getAttribute('href').slice(1)); if (!tujuan) return [{ kode: 'A26', ket: 'tujuan tautan lompat tidak ada' }];
      const h1 = tujuan.querySelector('h1,h2,h3'), kepala = document.querySelector('body > header'); if (!h1 || !kepala || h1.getBoundingClientRect().width <= 1 || h1.getBoundingClientRect().right <= 0) return [];
      const r = h1.getBoundingClientRect(), bawah = kepala.getBoundingClientRect().bottom;
      return r.top < bawah - 2 ? [{ kode: 'A26', ket: 'judul mulai ' + Math.round(r.top) + ' px, header sampai ' + Math.round(bawah) + ' px' }] : [];
    });
  }

  /* ----- daftar halaman dan keadaan ----- */
  const tungguIsi = (p) => p.waitForFunction(() => document.querySelector('.nav2') && !/Memuat/.test(document.querySelector('main').textContent.slice(0, 400)));
  const kursus = JSON.parse(baca('content/kursus.json'));
  const semuaId = kursus.level.flatMap((l) => l.modul.flatMap((m) => m.pelajaran.map((p) => p.id)));
  const LEBAR = [320, 390, 768, 1440], daftar = [];
  const tambah = (nama, jalan, opsi = {}) => daftar.push({ nama, jalan, lebar: LEBAR, ...opsi });
  tambah('beranda', '/index.html', { ekstra: true });
  tambah('beranda menu', '/index.html', { lebar: [320, 390, 768], aksi: async (p) => { await p.click('#menu-btn'); await p.waitForTimeout(500); }, tanpaSpasi: true });
  tambah('beranda form galat dan FAQ', '/index.html', { aksi: async (p) => { await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); document.querySelector('#wl').requestSubmit(); }); await p.waitForTimeout(250); } });
  tambah('galeri', '/belajar/', { ekstra: true, siap: (p) => p.waitForSelector('.card') });
  tambah('galeri rinci dengan progres', '/belajar/', { siap: (p) => p.waitForSelector('.card'), aksi: async (p) => { await p.evaluate(() => { window.NVProgress.mark('l1-m1-p1', true); }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.card'); await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; })); } });
  tambah('pelajaran interaktif', '/belajar/pelajaran.html?id=l1-m1-p3', { ekstra: true, siap: tungguIsi });
  tambah('pelajaran terjawab', '/belajar/pelajaran.html?id=l1-m1-p3', { ekstra: true, siap: tungguIsi, aksi: async (p) => {
    await p.evaluate(() => {
      const data = [...document.querySelectorAll('.q')]; data.forEach((q) => q.querySelector('.opt').click());
      document.querySelectorAll('.pq').forEach((q, i) => q.querySelectorAll('.popt')[i % 2].click());
      document.querySelector('.acts button').click();
    });
    await p.waitForTimeout(150);
  } });
  for (const id of semuaId) tambah('pelajaran ' + id, '/belajar/pelajaran.html?id=' + id, { lebar: [390], siap: tungguIsi, tanpaSpasi: true });
  tambah('pelajaran salah id', '/belajar/pelajaran.html?id=tidak-ada', { tanpaSpasi: true });
  tambah('terima kasih', '/terima-kasih.html');
  tambah('privasi', '/kebijakan-privasi.html');
  tambah('404', '/404.html');
  tambah('admin masuk', '/admin/', { ekstra: true });
  tambah('admin panel (kerangka)', '/admin/', { aksi: async (p) => { await p.evaluate(() => { document.getElementById('masuk').hidden = true; document.getElementById('panel').hidden = false; }); await p.waitForTimeout(100); } });

  const mulai = Date.now(); let pemuatan = 0, takTerukur = 0;
  for (const d of daftar) {
    if (HALAMAN && !d.nama.includes(HALAMAN)) continue;
    const dapat = [];
    for (const w of d.lebar) {
      const { ctx, page, log } = await buka(d.jalan, { w }); pemuatan++;
      try {
        if (d.siap) await d.siap(page);
        if (d.aksi) await d.aksi(page);
        const loncat = d.aksi ? [] : await lompat(page);
        if (!d.aksi) { await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); }); await page.waitForTimeout(80); }
        const dom = await page.evaluate(periksaDom, { lebar: w }); takTerukur += dom.takTerukur; dom.h.push(...loncat);
        const semua = [...dom.h, ...await tanpaNama(ctx, page), ...await page.evaluate(periksaLuapan)];
        if (!d.tanpaSpasi && w !== 768) { await page.addStyleTag({ content: JARAK }); await page.waitForTimeout(80); semua.push(...await page.evaluate(periksaPotong), ...(await page.evaluate(periksaLuapan)).map((x) => ({ kode: 'A19', ket: 'jarak teks: ' + x.ket }))); }
        semua.push(...log.map((m) => ({ kode: 'A23', ket: m })));
        for (const x of semua) dapat.push({ ...x, hal: d.nama, lebar: w });
      } catch (e) { dapat.push({ kode: 'A23', ket: 'gagal diperiksa: ' + e.message.split('\n')[0], hal: d.nama, lebar: w }); }
      await ctx.close();
    }
    if (d.ekstra) for (const w of [390, 1440]) {
      const { ctx, page } = await buka(d.jalan, { w, paksa: true }); pemuatan++;
      try { if (d.siap) await d.siap(page); if (d.aksi) await d.aksi(page); for (const x of await keadaanPaksa(page)) dapat.push({ ...x, hal: d.nama, lebar: w + ' warna paksa' }); }
      catch (e) { dapat.push({ kode: 'A23', ket: 'warna paksa gagal: ' + e.message.split('\n')[0], hal: d.nama, lebar: w }); }
      await ctx.close();
    }
    temuan.push(...dapat);
    const unik = [...new Map(dapat.map((x) => [x.kode + x.ket, x])).values()];
    if (unik.length) console.log(`== ${d.nama}: ${unik.length} temuan unik`);
    for (const x of unik.slice(0, UKUR ? 6 : 40)) console.log(`  ${x.kode} @${x.lebar}: ${x.ket}`);
    if (!UKUR) cek(!dapat.length, d.nama + ': ' + unik.length + ' temuan (' + [...new Set(unik.map((x) => x.kode))].join(', ') + ')');
  }
  console.log(`  ${pemuatan} pemuatan dalam ${Math.round((Date.now() - mulai) / 1000)} dtk; ${takTerukur} teks di atas gambar atau gradien tidak diukur kontrasnya`);

  if (!HALAMAN || 'galeri perilaku'.includes(HALAMAN)) {
    const dapat = [];
    for (const w of [390, 768, 1440]) {
      const { ctx, page } = await buka('/belajar/', { w });
      try { for (const x of await perilakuGaleri(page)) dapat.push({ ...x, hal: 'galeri perilaku', lebar: w }); }
      catch (e) { dapat.push({ kode: 'A23', ket: 'perilaku gagal: ' + e.message.split('\n')[0], hal: 'galeri perilaku', lebar: w }); }
      await ctx.close();
    }
    temuan.push(...dapat);
    for (const x of dapat) console.log(`  ${x.kode} @${x.lebar}: ${x.ket}`);
    if (!UKUR) cek(!dapat.length, 'perilaku galeri: ' + dapat.length + ' temuan');
  }

  if (!UKUR && !HALAMAN) {
    console.log('== Kasus negatif browser ==');
    const kerangka = (isi, { lang = 'id', judul = 'Uji', gaya = '', h1 = '<h1>Uji</h1>' } = {}) =>
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${judul}</title><style>body{margin:0;padding:16px;background:#fff;color:#080808;font:16px sans-serif}a,button,input,summary{min-height:44px;min-width:44px}a,button{display:inline-block}${gaya}</style></head><body><main>${h1}${isi}</main></body></html>`;
    const KASUS = [
      ['halaman bersih (kontrol positif)', kerangka('<p>Teks biasa.</p><button>Tombol</button>'), null],
      ['bahasa salah', kerangka('', { lang: 'en' }), 'A01'],
      ['judul kosong', kerangka('', { judul: ' ' }), 'A02'],
      ['dua h1', kerangka('<h1>Dua</h1>'), 'A03'],
      ['judul melompat', kerangka('<h3>Lompat</h3>'), 'A04'],
      ['tombol tanpa nama', kerangka('<button><span aria-hidden="true">x</span></button>'), 'A05'],
      ['gambar tanpa alt', kerangka('<img src="x.png" width="10" height="10">'), 'A06'],
      ['id ganda', kerangka('<p id="a">1</p><p id="a">2</p>'), 'A07'],
      ['rujukan putus', kerangka('<button aria-describedby="hilang">T</button>'), 'A08'],
      ['fokus di aria-hidden', kerangka('<div aria-hidden="true"><button>T</button></div>'), 'A09'],
      ['hanya placeholder', kerangka('<input type="text" placeholder="Nama" style="border:1px solid #333">'), 'A10'],
      ['dua main', kerangka('<div role="main">x</div>'), 'A11'],
      ['nama tidak memuat teks', kerangka('<button aria-label="Kirim">Daftar</button>'), 'A12'],
      ['teks pucat', kerangka('<p style="color:#aaa">Pucat</p>'), 'A13'],
      ['teks pucat di atas latar color-mix', kerangka('<p style="color:#777;background:color-mix(in srgb,#000 80%,transparent)">Gelap</p>'), 'A13'],
      ['teks terbaca di atas latar color-mix', kerangka('<div style="background:#000"><p style="color:#080808;background:color-mix(in srgb,#fff 80%,transparent)">Terang</p></div>'), null],
      ['teks pucat lewat opacity', kerangka('<p style="opacity:.35">Redup</p>'), 'A13'],
      ['batas isian pucat', kerangka('<label for="i">Nama</label><input id="i" style="border:1px solid #ddd;background:#fff">'), 'A14'],
      ['tombol kecil', kerangka('<button style="min-height:0;height:20px">T</button>'), 'A15'],
      ['jawaban hanya warna', kerangka('<button class="opt ok" style="border:2px solid green">Pilihan A</button>'), 'A16'],
      ['live terlalu luas', kerangka('<div aria-live="polite"><h2>Daftar</h2><button>T</button></div>'), 'A17'],
      ['luapan mendatar', kerangka('<p style="width:900px">lebar</p>'), 'A18'],
      ['teks terpotong', kerangka('<div style="width:200px;height:24px;overflow:hidden;line-height:24px;white-space:nowrap">Kalimat pas sekali di sini ya</div>'), 'A19'],
      ['modal tanpa tombol tutup di dalam', kerangka('<button aria-controls="d">Tutup</button><div id="d" role="dialog" aria-modal="true" aria-label="Menu">x</div>'), 'A20'],
      ['galat skrip', kerangka('<script>belumAda()</script>'), 'A23'],
      ['tanpa autocomplete', kerangka('<label for="e">Email</label><input id="e" name="email" style="border:1px solid #333">'), 'A24'],
      ['permintaan gagal', kerangka('<img alt="" src="/tidak-ada.png" width="10" height="10">'), 'A23'],
      ['teks jahat tidak merusak alat', kerangka('<button aria-label="&quot;]});process.exit(0)//&lt;img src=x onerror=alert(1)&gt;">]});process.exit(0)//</button><p>${process.exit(1)}</p>'), null],
    ];
    async function periksaSatu(jalan, opsi = {}) {
      const { ctx, page, log } = await buka(jalan, { w: 390, ...opsi });
      const semua = [...(await page.evaluate(periksaDom, { lebar: 390 })).h, ...await tanpaNama(ctx, page), ...await page.evaluate(periksaLuapan)];
      await page.addStyleTag({ content: JARAK }); semua.push(...await page.evaluate(periksaPotong), ...log.map((m) => ({ kode: 'A23', ket: m })));
      await ctx.close(); return [...new Set(semua.map((x) => x.kode))];
    }
    for (let i = 0; i < KASUS.length; i++) {
      const [nama, html, harus] = KASUS[i]; palsu.set('/__k' + i, html);
      const k = await periksaSatu('/__k' + i); negatif++;
      if (harus) cek(k.includes(harus), `kasus "${nama}" harus memicu ${harus}, didapat ${k.join(',') || 'tidak ada'}`);
      else cek(!k.length, `kasus "${nama}" harus bersih, didapat ${k.join(',')}`);
    }
    palsu.set('/__lompat', '<!doctype html><html lang="id"><head><title>U</title></head><body><header><a href="#a">Satu</a> <button>Dua</button></header><main><h1 id="a">U</h1></main></body></html>');
    negatif++; cek((await periksaSatu('/__lompat')).includes('A22'), 'tanpa tautan lompat harus memicu A22');
    palsu.set('/__satu', '<!doctype html><html lang="id"><head><title>U</title></head><body><header><a href="#a" style="display:inline-block;min-width:44px;min-height:44px">Satu</a></header><main><h1 id="a">U</h1></main></body></html>');
    cek(!(await periksaSatu('/__satu')).includes('A22'), 'header berisi satu tautan tidak menuntut tautan lompat');
    for (const [nama, ubah] of [
      ['filter kembali mencakup tombol ekspor', (t) => t.split("querySelectorAll('.f[data-f]')").join("querySelectorAll('.f')")],
      ['pengumuman filter dihapus', (t) => t.replace("'Menampilkan '", "''")],
    ]) {
      const { ctx, page } = await buka('/belajar/', { w: 390, ubah: { '/belajar/': ubah } });
      const h = await perilakuGaleri(page); negatif++; cek(h.some((x) => x.kode === 'A25'), `mutasi "${nama}" harus memicu A25`); await ctx.close();
    }
    {
      palsu.set('/__tutup', '<!doctype html><html lang="id"><head><title>U</title><style>header{position:sticky;top:0;height:90px;background:#fff}main{height:2000px}h1{margin:0}</style></head><body><a class="skip" href="#isi">Lewati</a><header>h</header><main id="isi"><h1>U</h1></main></body></html>');
      const { ctx, page } = await buka('/__tutup', { w: 390 }); const h = await lompat(page); negatif++; cek(h.some((x) => x.kode === 'A26'), 'judul tertutup header harus memicu A26'); await ctx.close();
    }
    /* mutasi halaman asli di mode warna paksa */
    const MUTASI = [
      ['aturan warna paksa beranda dibuang', '/index.html', { '/index.html': (t) => t.replace('@media (forced-colors:active){', '@media (min-width:99999px){') }],
      ['aturan warna paksa ruang dibuang', '/belajar/', { '/belajar/ruang.css': (t) => t.replace('@media (forced-colors:active){', '@media (min-width:99999px){') }],
    ];
    for (const [nama, jalan, ubah] of MUTASI) {
      const { ctx, page } = await buka(jalan, { w: 390, paksa: true, ubah });
      if (jalan === '/belajar/') await page.waitForSelector('.card');
      const h = await keadaanPaksa(page); negatif++; cek(h.some((x) => x.kode === 'A21'), `mutasi "${nama}" harus memicu A21`); await ctx.close();
    }
  }
  await br.close(); server.close();
}
