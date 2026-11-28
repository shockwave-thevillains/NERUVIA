#!/usr/bin/env node
/* Uji lintas viewport seluruh halaman (kegiatan H4).
   Pakai: node tools/uji-viewport.mjs [--ukur] [--tes] [--cepat] [--lebar 360,390] [--halaman beranda,admin] [--akar <folder>] [--potret <folder>] [--json <berkas>]
     (bawaan)   uji mandiri pendeteksi, lalu semua halaman pada 360, 390, 768, 1024, 1440 px
     --tes      hanya uji mandiri (fixture buatan, termasuk masukan jahat)
     --cepat    halaman pada 360 dan 1440 px saja, pelajaran hanya tiga contoh
     --ukur     hanya mencetak temuan (kode keluar 0), tanpa uji mandiri; untuk perbandingan sebelum/sesudah
     --akar     periksa salinan repo lain (mis. worktree sebelum perubahan)
     --potret   simpan tangkapan layar halaman penuh tiap halaman, keadaan, dan lebar ke folder itu
   Keluar 0 lulus, 1 ada temuan atau uji gagal, 2 Playwright tidak ada atau argumen salah.
   Tidak ada permintaan ke luar mesin ini: semua alamat selain server lokal diputus, config.js diganti tiruan,
   dan jawaban "Supabase" untuk dashboard admin dibuat di sini dengan data fiktif. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEBAR = [360, 390, 768, 1024, 1440];
const TINGGI = { 360: 740, 390: 844, 768: 1024, 1024: 768, 1440: 900 };
const NAMA_HALAMAN = ['beranda', 'galeri', 'pelajaran', 'privasi', 'terima-kasih', '404', 'admin'];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

/* ---------- argumen ---------- */
export function bacaArgumen(argv) {
  const o = { ukur: false, tes: false, cepat: false, lebar: null, halaman: null, akar: REPO, potret: null, json: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--ukur') o.ukur = true;
    else if (a === '--tes') o.tes = true;
    else if (a === '--cepat') o.cepat = true;
    else if (['--lebar', '--halaman', '--akar', '--potret', '--json'].includes(a)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error('nilai kosong untuk ' + a);
      if (a === '--lebar') {
        const d = v.split(',').map((x) => (/^\d{3,4}$/.test(x) ? Number(x) : NaN));
        if (!d.length || d.some((x) => !(x >= 280 && x <= 3840))) throw new Error('lebar harus bilangan 280 sampai 3840, dipisah koma');
        o.lebar = [...new Set(d)];
      } else if (a === '--halaman') {
        const d = v.split(',');
        if (d.some((x) => !NAMA_HALAMAN.includes(x))) throw new Error('halaman harus dari: ' + NAMA_HALAMAN.join(', '));
        o.halaman = d;
      } else if (a === '--akar') {
        const p = resolve(v);
        if (!existsSync(join(p, 'index.html'))) throw new Error('--akar tidak memuat index.html');
        o.akar = p;
      } else o[a.slice(2)] = resolve(v);
    } else throw new Error('argumen tidak dikenal: ' + a.slice(0, 60));
  }
  if (o.tes && o.ukur) throw new Error('--tes dan --ukur tidak bisa dipakai bersama');
  return o;
}

/* ---------- pendeteksi (dijalankan di dalam halaman) ---------- */
async function periksaDiHalaman(opsi) {
  const akar = document.querySelector(opsi.akar || 'body') || document.body;
  const vw = document.documentElement.clientWidth;
  const temuan = [];
  const bersih = (s) => String(s || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, 60);
  const jalur = (el) => {
    const bagian = [];
    for (let e = el; e && e !== document.body && e.nodeType === 1 && bagian.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { bagian.unshift(s + '#' + e.id); break; }
      const k = [...e.classList].filter((c) => !['rv', 'in'].includes(c)).slice(0, 2).join('.');
      bagian.unshift(s + (k ? '.' + k : ''));
    }
    return bersih(bagian.join(' > ')) || el.tagName.toLowerCase();
  };
  const catat = (jenis, el, teks, angka) => temuan.push({ jenis, di: jalur(el), teks: bersih(teks), angka: angka || '' });
  /* Dekorasi sengaja: baris huruf raksasa berjalan (aria-hidden) yang memang melebihi layar. */
  const DEKOR = '.marquee';
  const gaya = new Map();
  const cs = (e) => { let g = gaya.get(e); if (!g) { g = getComputedStyle(e); gaya.set(e, g); } return g; };
  const terlihat = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    if (el.closest(DEKOR)) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const g = cs(e);
      if (g.clip === 'rect(0px, 0px, 0px, 0px)') return false;                      /* teks khusus pembaca layar */
      if ((g.position === 'absolute' || g.position === 'fixed') && parseFloat(g.left) <= -900) return false; /* disembunyikan ke luar layar */
      if (Number(g.opacity) < 0.05) return false;
    }
    return true;
  };
  const gulirX = (e) => /auto|scroll/.test(cs(e).overflowX) && e.scrollWidth > e.clientWidth + 1;
  const lapisan = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(cs(e).position)) return e; return null; };

  /* tunggu font dan gambar */
  if (document.fonts) await document.fonts.ready;

  /* 1. halaman bergeser ke samping */
  if (!opsi.tanpaGeser) {
    const lebarIsi = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const bodyPotong = /hidden|clip/.test(cs(document.body).overflowX);
    if (lebarIsi > vw + 1 && !bodyPotong) catat('GESER', document.body, 'halaman bisa digeser ke samping', lebarIsi + ' > ' + vw);
  }

  /* kumpulkan baris teks */
  const baris = [];
  const jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
  for (let n = jalan.nextNode(); n; n = jalan.nextNode()) {
    const p = n.parentElement;
    if (!p || !n.data.trim() || p.closest('script,style,noscript,option,svg title,template') || !terlihat(p)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const k of r.getClientRects()) if (k.width > 1 && k.height > 1) baris.push({ n, p, x: k.left, y: k.top + scrollY, w: k.width, h: k.height, k });
  }

  const isiTeks = [...new Set(baris.map((b) => bersih(b.n.data.replace(/\s+/g, ' ')).toLowerCase()).filter((x) => x.length > 1))];

  /* teks tombol atau pil yang membungkus menjadi dua baris */
  for (const e of akar.querySelectorAll('header .back,header .cta,.chip,.f,.badge,.tags span,.dr')) {
    if (!terlihat(e)) continue;
    const atas = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.data.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const k of r.getClientRects()) if (k.width > 1) atas.push(k.top);
    }
    if (atas.length > 1 && Math.max(...atas) - Math.min(...atas) > 8) catat('BUNGKUS', e, e.textContent, 'label tombol dua baris');
  }

  /* judul menempel pada kotak di atasnya (tanpa jarak) */
  for (const e of akar.querySelectorAll('h1,h2,h3')) {
    const s = e.previousElementSibling;
    if (!s || !terlihat(e) || !terlihat(s)) continue;
    const g = cs(s), berkotak = parseFloat(g.borderBottomWidth) > 0 || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(g.backgroundColor);
    if (!berkotak) continue;
    const a = s.getBoundingClientRect(), b = e.getBoundingClientRect();
    const jarak = b.top - a.bottom;
    if (a.height > 20 && jarak > -1 && jarak < 6 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 20 && parseFloat(cs(e).paddingTop) < 6) catat('RAPAT', e, e.textContent, 'jarak ' + jarak.toFixed(0) + ' px');
  }

  /* 2. teks keluar layar atau terpotong */
  for (const b of baris) {
    let diGulir = false, dipotong = null;
    for (let e = b.p; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const g = cs(e);
      if (/auto|scroll/.test(g.overflowX) || /auto|scroll/.test(g.overflowY)) { diGulir = gulirX(e) || diGulir; break; }
      const px = /hidden|clip/.test(g.overflowX), py = /hidden|clip/.test(g.overflowY);
      if (!px && !py) continue;
      const kotak = e.getBoundingClientRect(), k = b.k;
      const luarX = px ? Math.max(k.right - kotak.right, kotak.left - k.left) : 0;
      const luarY = py ? Math.max(k.bottom - kotak.bottom, kotak.top - k.top) : 0;
      if (luarX > 1.5 || luarY > Math.max(3, k.height * 0.18)) { dipotong = { e, luarX, luarY }; break; }
    }
    if (dipotong) catat('POTONG', b.p, b.n.data, 'x ' + dipotong.luarX.toFixed(1) + ' y ' + dipotong.luarY.toFixed(1));
    else if (!diGulir && (b.k.right > vw + 1 || b.k.left < -1)) catat('LUAR', b.p, b.n.data, Math.round(b.k.left) + '..' + Math.round(b.k.right) + ' / ' + vw);
  }

  /* 3. dua teks saling menimpa */
  baris.forEach((b) => { b.lap = lapisan(b.p); });
  for (let i = 0; i < baris.length; i++) {
    const a = baris[i];
    for (let j = i + 1; j < baris.length; j++) {
      const b = baris[j];
      if (a.n === b.n || a.lap !== b.lap) continue;
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > 2 && iy > Math.min(a.h, b.h) * 0.35) { catat('TIMPA', a.p, a.n.data + ' | ' + b.n.data, Math.round(ix) + 'x' + Math.round(iy) + ' dengan ' + jalur(b.p)); }
    }
  }

  /* 4. kata terbelah di tengah */
  const dicek = new Set();
  for (const b of baris) {
    if (dicek.has(b.n)) continue; dicek.add(b.n);
    const re = /\S+/g; let m;
    while ((m = re.exec(b.n.data))) {
      if (m[0].length < 2 || m[0].length > 30 || /[-\u2010-\u2014\/@_.:?=&]/.test(m[0])) continue;   /* tanda hubung, alamat, surel, dan rangkaian di atas 30 huruf (pasti tidak muat) boleh patah */
      const r = document.createRange(); r.setStart(b.n, m.index); r.setEnd(b.n, m.index + m[0].length);
      const atas = [...r.getClientRects()].filter((k) => k.width > 1).map((k) => k.top);
      if (atas.length > 1 && Math.max(...atas) - Math.min(...atas) > 4) catat('PATAH', b.p, m[0], atas.length + ' baris');
    }
    const ukuran = parseFloat(cs(b.p).fontSize);
    if (ukuran < 11 && !b.p.closest('svg')) catat('FONT', b.p, b.n.data, ukuran + ' px');
  }
  /* huruf di dalam SVG diukur sesudah diskalakan */
  for (const t of akar.querySelectorAll('svg text')) {
    if (!terlihat(t)) continue;
    const m = t.getScreenCTM(); if (!m) continue;
    const ukuran = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b);
    if (ukuran < 9) catat('FONT', t.closest('svg').parentElement, t.textContent, ukuran.toFixed(1) + ' px (di dalam SVG)');
  }

  /* 5. gambar, kontrol, dan kotak yang melewati layar */
  for (const img of akar.querySelectorAll('img')) {
    if (!terlihat(img)) continue;
    if (img.complete && img.naturalWidth === 0) { catat('GAMBAR', img, img.getAttribute('src'), 'gagal dimuat'); continue; }
    const k = img.getBoundingClientRect();
    if (img.naturalWidth && k.width > 8 && k.height > 8 && cs(img).objectFit === 'fill') {
      const beda = Math.abs((k.width / k.height) / (img.naturalWidth / img.naturalHeight) - 1);
      if (beda > 0.03) catat('GAMBAR', img, img.getAttribute('src'), 'gepeng ' + (beda * 100).toFixed(0) + '%');
    }
  }
  const KONTROL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,label.lbl,[role=button]';
  for (const e of akar.querySelectorAll(KONTROL)) {
    if (!terlihat(e) || e.closest('[aria-hidden=true]')) continue;
    let k = e.getBoundingClientRect();
    if (k.width <= 1 || k.height <= 1) continue;
    let dalamGulir = false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (gulirX(p)) dalamGulir = true;
    if (!dalamGulir && (k.right > vw + 1 || k.left < -1)) catat('LUAR', e, e.textContent || e.getAttribute('aria-label'), Math.round(k.left) + '..' + Math.round(k.right) + ' / ' + vw);
    if (/^(INPUT|TEXTAREA)$/.test(e.tagName) && e.placeholder && !e.value) {
      const kanvas = document.createElement('canvas').getContext('2d'), g = cs(e);
      kanvas.font = g.fontWeight + ' ' + g.fontSize + ' ' + g.fontFamily;
      const ruang = e.clientWidth - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight);
      if (e.tagName === 'INPUT' && kanvas.measureText(e.placeholder).width > ruang + 1) catat('POTONG', e, e.placeholder, 'placeholder lebih lebar dari kolom');
    }
    /* ukuran area ketuk, minimal 44 px (kebijakan A3) */
    if (e.matches('input[type=checkbox],input[type=radio]')) { const l = e.closest('label'); if (l) k = l.getBoundingClientRect(); }
    const setelah = getComputedStyle(e, '::after');
    if (e.tagName === 'A' && setelah.position === 'absolute' && setelah.content !== 'none') continue;   /* tautan yang membentang seluruh kartu */
    const teksSekitar = [...(e.parentElement ? e.parentElement.childNodes : [])].some((n) => n.nodeType === 3 && n.data.trim().length > 1);
    if (e.tagName === 'A' && cs(e).display === 'inline' && (teksSekitar || e.closest('p,li,label,td,figcaption'))) continue; /* tautan di dalam kalimat dikecualikan */
    if (k.height < 43.5 || k.width < 43.5) catat('KECIL', e, e.textContent || e.getAttribute('aria-label') || e.getAttribute('type'), Math.round(k.width) + 'x' + Math.round(k.height));
  }
  /* teks di dalam tombol atau kontrol lebih lebar dari kotaknya */
  for (const e of akar.querySelectorAll('button,.cta,.f,.chip,.badge,.step,.card,.stat,summary,td,th,li')) {
    if (!terlihat(e) || /auto|scroll/.test(cs(e).overflowX)) continue;
    const kotak = e.getBoundingClientRect(); if (kotak.width <= 1) continue;
    const r = document.createRange(); r.selectNodeContents(e);
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.data.trim() || !terlihat(n.parentElement)) continue;
      r.selectNodeContents(n);
      const keluar = Math.max(0, ...[...r.getClientRects()].map((q) => Math.max(q.right - kotak.right, kotak.left - q.left)));
      if (keluar > 1.5) { catat('MELUBER', e, n.data, keluar.toFixed(1) + ' px keluar kotak'); break; }
    }
  }
  /* 6. daerah gulir ke samping yang tidak bisa dijangkau keyboard */
  for (const e of akar.querySelectorAll('*')) {
    if (!terlihat(e) || !gulirX(e)) continue;
    if (e.tabIndex >= 0 || e.querySelector('a[href],button,input,select,textarea,[tabindex="0"]') || e.matches('textarea,input,pre')) continue;
    catat('GULIR', e, 'gulir samping tanpa fokus keyboard', e.scrollWidth + ' > ' + e.clientWidth);
  }

  /* 7. teks tertutup elemen lain (mis. gambar atau lembaran berikutnya menutupi kalimat) */
  if (!opsi.tanpaTutup) {
    const paksa = document.createElement('style'); paksa.textContent = '*{pointer-events:auto!important;scroll-behavior:auto!important}';
    let dipakai = false;
    try { document.head.appendChild(paksa); dipakai = !!paksa.sheet; } catch (x) { dipakai = false; }
    const awal = scrollY, sudah = new Set();
    for (const b of baris) {
      if (sudah.has(b.p)) continue; sudah.add(b.p);
      scrollTo(0, Math.max(0, b.y - innerHeight / 2));
      const r = document.createRange(); r.selectNodeContents(b.n);
      const k = [...r.getClientRects()].find((q) => q.width > 1 && q.height > 1); if (!k) continue;
      let tertutup = 0, oleh = null, titik = 0;
      for (const f of [0.12, 0.5, 0.88]) {
        const x = k.left + k.width * f, y = k.top + k.height * 0.55;
        if (x < 0 || x >= vw || y < 0 || y >= innerHeight) continue;
        titik++;
        const a = document.elementFromPoint(x, y);
        if (!a || a === b.p || b.p.contains(a) || a.contains(b.p)) continue;
        const s = getComputedStyle(a, '::after');
        if (a.tagName === 'A' && s.position === 'absolute' && s.content !== 'none' && a.closest('li') && a.closest('li').contains(b.p)) continue;
        const la = lapisan(a); if (la && la !== lapisan(b.p) && !opsi.akar) continue;   /* bilah atas menempel: bergerak saat digulir */
        tertutup++; oleh = a;
      }
      if (titik && tertutup >= Math.min(2, titik)) catat('TERTUTUP', b.p, b.n.data, 'oleh ' + jalur(oleh));
    }
    scrollTo(0, awal); paksa.remove();
    if (!dipakai) temuan.push({ jenis: 'CATATAN', di: 'halaman', teks: 'gaya uji ditolak CSP', angka: '' });
  }
  return { temuan, isiTeks };
}

/* ---------- kesetaraan isi antar lebar ---------- */
/* Teks yang sengaja tidak tampil di layar sempit. Tiap pengecualian wajib punya alasan. */
export const BOLEH_HILANG = [
  { halaman: 'beranda', maksLebar: 900, teks: ['cara belajar', 'level', 'modul 1', 'faq'], alasan: 'tautan header diganti tombol menu (A2); isinya ada di panel menu' }
];
export function bandingkanIsi(catatan) {
  const hasil = [], kelompok = new Map();
  for (const c of catatan) {
    const k = c.halaman + '\u0000' + c.keadaan;
    if (!kelompok.has(k)) kelompok.set(k, []);
    kelompok.get(k).push(c);
  }
  for (const daftar of kelompok.values()) {
    if (daftar.length < 2) continue;
    const acuan = daftar.reduce((a, b) => (b.lebar > a.lebar ? b : a));
    for (const c of daftar) {
      if (c === acuan) continue;
      const ada = new Set(c.isiTeks), gabung = c.isiTeks.join(' ');
      for (const t of acuan.isiTeks) {
        if (ada.has(t) || gabung.includes(t)) continue;
        if (BOLEH_HILANG.some((b) => b.halaman === c.halaman && c.lebar <= b.maksLebar && b.teks.includes(t))) continue;
        hasil.push({ halaman: c.halaman, keadaan: c.keadaan, lebar: c.lebar, jenis: 'HILANG', di: 'isi halaman', teks: t, angka: 'tampil di ' + acuan.lebar + ' px' });
      }
    }
  }
  return hasil;
}

/* ---------- server lokal dan konteks tanpa jaringan luar ---------- */
export function berkasUntuk(akar, url) {
  let p;
  try { p = decodeURIComponent(String(url).split('?')[0].split('#')[0]); } catch { return null; }
  if (p.includes('\0') || !p.startsWith('/')) return null;
  if (p.endsWith('/')) p += 'index.html';
  const f = resolve(akar, '.' + p);
  if (!f.startsWith(resolve(akar) + sep) || !existsSync(f) || !statSync(f).isFile()) return null;
  return f;
}
async function mulaiServer(akar, tambahan = {}) {
  return new Promise((res) => {
    const s = createServer((q, r) => {
      const jalurMinta = String(q.url).split('?')[0];
      if (Object.prototype.hasOwnProperty.call(tambahan, jalurMinta)) { r.writeHead(200, { 'content-type': MIME['.html'] }); return r.end(tambahan[jalurMinta]); }
      const f = berkasUntuk(akar, q.url);
      if (!f) {
        const e = join(akar, '404.html');
        r.writeHead(404, { 'content-type': MIME['.html'] }); return r.end(existsSync(e) ? readFileSync(e) : 'tidak ada');
      }
      r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
    }).listen(0, '127.0.0.1', () => res(s));
  });
}

const ASAL_TIRUAN = 'https://contohfiktifsaja.supabase.co';
const CONFIG_TIRUAN = `window.NERUVIA_WAITLIST_ENDPOINT='${ASAL_TIRUAN}/rest/v1/waitlist';window.NERUVIA_WAITLIST_HEADERS={apikey:'tiruan'};`;
const TOKEN_TIRUAN = 'tiruanbagiansatu.eyJlbWFpbCI6InBlbmdlbG9sYS5maWt0aWYuZGVuZ2FuLm5hbWEueWFuZy5zYW5nYXQucGFuamFuZ0Bjb250b2gtZG9tYWluLXBhbmphbmcuZXhhbXBsZSJ9.tiruanbagiantiga';
const WAKTU = Date.now();
function jawabTiruan(url, metode) {
  const u = new URL(url), p = u.pathname, q = u.search;
  const hari = (m) => new Date(WAKTU + 7 * 3600000 - m * 86400000).toISOString().slice(0, 10);
  const kepala = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  const j = (body, extra = {}) => ({ status: 200, contentType: 'application/json', headers: { ...kepala, ...extra }, body: JSON.stringify(body) });
  if (metode === 'OPTIONS') return { status: 204, headers: kepala, body: '' };
  if (p === '/auth/v1/token') return j({ access_token: TOKEN_TIRUAN, expires_in: 3600 });
  if (p === '/rest/v1/admins') return j([{ user_id: 'fiktif' }]);
  if (p === '/rest/v1/waitlist' && q.includes('select=id')) return j([{ id: 1 }], { 'content-range': '0-0/123456789' });
  if (p === '/rest/v1/waitlist_per_hari') return j(Array.from({ length: 14 }, (_, i) => ({ hari: hari(i), jumlah: 99999 - i })));
  if (p === '/rest/v1/waitlist_per_jalur') return j([{ jalur: 'AI untuk Kerja', jumlah: 99999999 }, { jalur: 'NamaLevelSangatPanjangTanpaSpasiSamaSekaliUntukMengujiPembungkusan', jumlah: 1 }]);
  if (p === '/rest/v1/waitlist') return j(Array.from({ length: 10 }, (_, i) => ({ created_at: new Date(WAKTU - i * 3600000).toISOString(), name: i ? 'Nama Fiktif ' + i : 'NamaFiktifSangatPanjangTanpaSpasi'.repeat(2).slice(0, 60), email: 'orang@domain-fiktif-yang-panjang-sekali.example', jalur: 'Masih bingung' })));
  if (u.search.includes('select=') || p.startsWith('/rest/v1/')) return j([]);
  return j({});
}
async function konteksBaru(browser, lebar, { tinggi, gerak = false, progres, dasar, tiruan = false } = {}) {
  const c = await browser.newContext({ viewport: { width: lebar, height: tinggi || TINGGI[lebar] || 900 }, reducedMotion: gerak ? 'no-preference' : 'reduce', hasTouch: lebar <= 1024, bypassCSP: true });
  const luar = [];
  await c.route('**/*', (r) => {
    const url = r.request().url();
    if (url.startsWith(dasar + '/')) {
      if (new URL(url).pathname === '/config.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: tiruan ? CONFIG_TIRUAN : '/* tanpa endpoint: mode pratinjau */' });
      return r.continue();
    }
    if (tiruan && url.startsWith(ASAL_TIRUAN + '/')) return r.fulfill(jawabTiruan(url, r.request().method()));
    if (!url.startsWith('data:') && !url.startsWith('blob:')) luar.push(url.slice(0, 120));
    return r.abort();
  });
  if (progres) await c.addInitScript((p) => { try { localStorage.setItem('neruvia.progress.v1', JSON.stringify(p)); } catch { /* abaikan */ } }, progres);
  const pg = await c.newPage(); const galat = [];
  pg.on('pageerror', (e) => galat.push(String(e).slice(0, 160)));
  pg.on('console', (m) => { if (m.type() === 'error') galat.push(m.text().slice(0, 160)); });
  return { c, pg, galat, luar };
}
async function gulirSeluruh(pg) {
  await pg.evaluate(async () => {
    const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.max(200, innerHeight * 0.8)) { scrollTo({ top: y, behavior: 'instant' }); await tidur(25); }
    scrollTo({ top: 0, behavior: 'instant' });
    await Promise.race([Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))), tidur(3000)]);
    await tidur(60);
  });
}

/* ---------- daftar keadaan tiap halaman ---------- */
function daftarKeadaan(akar, cepat) {
  const kursus = JSON.parse(readFileSync(join(akar, 'content', 'kursus.json'), 'utf8'));
  const id = []; kursus.level.forEach((l) => l.modul.forEach((m) => m.pelajaran.forEach((p) => id.push(p.id))));
  const penuh = { done: Object.fromEntries(id.map((x, i) => [x, new Date(Date.now() - (i % 3) * 86400000).toISOString()])) };
  const contoh = cepat ? [id[0], id[2], id[id.length - 1]] : id;
  const K = [];
  const tambah = (halaman, nama, url, o = {}) => K.push({ halaman, nama, url, ...o });
  const bukaSemua = async (pg) => { await pg.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; })); };
  tambah('beranda', 'awal', '/index.html');
  tambah('beranda', 'faq-terbuka', '/index.html', { aksi: bukaSemua });
  tambah('beranda', 'rail-ujung', '/index.html', { aksi: async (pg) => { await pg.evaluate(() => { const r = document.getElementById('rail'); if (r) r.scrollLeft = r.scrollWidth; }); } });
  tambah('beranda', 'tahap-3', '/index.html', { aksi: async (pg) => { await pg.locator('.step').nth(2).click(); } });
  tambah('beranda', 'form-galat', '/index.html', { aksi: async (pg) => { await pg.locator('#f-email').fill('salah@'); await pg.locator('#wl-btn').click(); await pg.waitForTimeout(80); } });
  tambah('beranda', 'form-selesai', '/index.html', { aksi: async (pg) => { await pg.evaluate(() => document.getElementById('wl').classList.add('sent')); } });
  tambah('beranda', 'gerak-menyala', '/index.html', { gerak: true, tanpaTutup: true, aksi: async (pg) => { await pg.waitForTimeout(1800); await gulirSeluruh(pg); await pg.waitForTimeout(1800); } });
  const menu = async (pg) => { await pg.locator('#menu-btn').click(); await pg.waitForTimeout(80); };
  tambah('beranda', 'menu', '/index.html', { aksi: menu, akar: '#menu', maksLebar: 900 });
  tambah('beranda', 'menu-layar-pendek', '/index.html', { aksi: menu, akar: '#menu', maksLebar: 900, tinggi: 420 });
  tambah('galeri', 'awal', '/belajar/', { tunggu: '.card .go, .card h2' });
  tambah('galeri', 'semua-terbuka', '/belajar/', { tunggu: '.card h2', aksi: bukaSemua });
  tambah('galeri', 'filter-segera', '/belajar/', { tunggu: '.card h2', aksi: async (pg) => { await pg.locator('.tools .f').last().click(); await bukaSemua(pg); } });
  tambah('galeri', 'progres-penuh', '/belajar/', { tunggu: '.card h2', progres: penuh, aksi: bukaSemua });
  tambah('galeri', 'impor-ditolak', '/belajar/', { tunggu: '.card h2', aksi: async (pg) => { await pg.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('bukan json') }); await pg.waitForTimeout(150); } });
  for (const x of contoh) {
    tambah('pelajaran', x, '/belajar/pelajaran.html?id=' + x, { tunggu: '.pq, .opt, .lesson, h1' });
    tambah('pelajaran', x + ' dijawab', '/belajar/pelajaran.html?id=' + x, { tunggu: '.opt', aksi: async (pg) => {
      await pg.evaluate(() => {
        document.querySelectorAll('.opts').forEach((o, i) => { const b = o.querySelectorAll('.opt'); if (b.length) b[i % b.length].click(); });
        document.querySelectorAll('.pq').forEach((q) => { const b = q.querySelector('.popt'); if (b) b.click(); });
        document.querySelectorAll('button').forEach((b) => { if (/^Tandai selesai/.test(b.textContent)) b.click(); });
      });
      await pg.waitForTimeout(80);
    } });
  }
  tambah('pelajaran', 'tanpa-id', '/belajar/pelajaran.html');
  tambah('pelajaran', 'id-asing', '/belajar/pelajaran.html?id=' + encodeURIComponent('<img src=x onerror=alert(1)>' + 'A'.repeat(300)));
  tambah('privasi', 'awal', '/kebijakan-privasi.html');
  tambah('terima-kasih', 'awal', '/terima-kasih.html');
  tambah('404', 'awal', '/alamat/yang/tidak/ada/' + 'x'.repeat(200), { harap404: true });
  tambah('admin', 'masuk', '/admin/', { tiruan: true });
  tambah('admin', 'masuk-galat', '/admin/', { tiruan: true, aksi: async (pg) => { await pg.locator('#a-kirim').click(); await pg.waitForTimeout(80); } });
  tambah('admin', 'panel', '/admin/', { tiruan: true, aksi: async (pg) => {
    await pg.locator('#a-email').fill('pengelola@contoh.example'); await pg.locator('#a-sandi').fill('sandi-fiktif');
    await pg.locator('#a-kirim').click(); await pg.waitForSelector('#t-baru tbody tr'); await pg.waitForSelector('#c-hari svg'); await pg.waitForTimeout(400);
  } });
  return K;
}

async function jalankan(chromium, o) {
  const srv = await mulaiServer(o.akar), dasar = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const lebar = o.lebar || (o.cepat ? [360, 1440] : LEBAR);
  const keadaan = daftarKeadaan(o.akar, o.cepat).filter((k) => !o.halaman || o.halaman.includes(k.halaman));
  const hasil = [], isi = []; let pemeriksaan = 0;
  if (o.potret) mkdirSync(o.potret, { recursive: true });
  for (const w of lebar) {
    for (const k of keadaan) {
      if (k.maksLebar && w > k.maksLebar) continue;
      const t = await konteksBaru(browser, w, { dasar, tinggi: k.tinggi, gerak: k.gerak, progres: k.progres, tiruan: k.tiruan });
      let temuan = [];
      try {
        await t.pg.goto(dasar + k.url, { waitUntil: 'load' });
        if (k.tunggu) await t.pg.waitForSelector(k.tunggu, { timeout: 5000 });
        await t.pg.waitForTimeout(60);
        if (!k.akar) await gulirSeluruh(t.pg);
        if (k.aksi) { await k.aksi(t.pg); await t.pg.waitForTimeout(60); }
        const periksa = await t.pg.evaluate(periksaDiHalaman, { akar: k.akar, tanpaTutup: k.tanpaTutup });
        temuan = periksa.temuan;
        if (!k.gerak) isi.push({ halaman: k.halaman, keadaan: k.nama, lebar: w, isiTeks: periksa.isiTeks });
        if (o.potret) {
          const nama = `${k.halaman}_${k.nama.replace(/[^a-z0-9-]+/gi, '-')}_${w}.png`;
          await t.pg.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
          await t.pg.screenshot({ path: join(o.potret, nama), fullPage: !k.akar });
        }
      } catch (e) {
        temuan.push({ jenis: 'GAGAL-JALAN', di: k.url.slice(0, 80), teks: String(e.message || e).split('\n')[0].slice(0, 160), angka: '' });
      }
      const galat = t.galat.filter((g) => !(k.harap404 && /404/.test(g)));
      for (const g of galat) temuan.push({ jenis: 'GALAT', di: 'konsol', teks: g, angka: '' });
      for (const u of t.luar) temuan.push({ jenis: 'LUAR-JARINGAN', di: 'jaringan', teks: u, angka: '' });
      pemeriksaan++;
      for (const x of temuan) hasil.push({ halaman: k.halaman, keadaan: k.nama, lebar: w, ...x });
      await t.c.close();
    }
  }
  await browser.close(); srv.close();
  hasil.push(...bandingkanIsi(isi));
  return { hasil, pemeriksaan, lebar, keadaan: keadaan.length };
}

export function ringkas(hasil) {
  const g = new Map();
  for (const x of hasil) {
    const kunci = [x.halaman, x.jenis, x.di, x.halaman === 'pelajaran' ? '' : x.teks].join(' | ');
    if (!g.has(kunci)) g.set(kunci, { ...x, lebarSemua: new Set(), keadaanSemua: new Set(), n: 0 });
    const v = g.get(kunci); v.lebarSemua.add(x.lebar); v.keadaanSemua.add(x.keadaan); v.n++;
  }
  return [...g.values()].map((v) => `${v.jenis.padEnd(9)} ${v.halaman} [${[...v.lebarSemua].join(',')}] {${[...v.keadaanSemua].slice(0, 3).join('; ')}${v.keadaanSemua.size > 3 ? '; +' + (v.keadaanSemua.size - 3) : ''}} ${v.di} :: "${v.teks}" ${v.angka} (x${v.n})`);
}

/* ---------- uji mandiri ---------- */
async function ujiMandiri(chromium) {
  let jumlah = 0, gagal = 0;
  const cek = (nama, ok) => { jumlah++; if (!ok) { gagal++; console.log('GAGAL  ' + nama); } };
  const tolak = (argv) => { try { bacaArgumen(argv); return false; } catch { return true; } };
  [['--lebar', 'abc'], ['--lebar', '-5'], ['--lebar', '99999'], ['--lebar', '360;rm'], ['--lebar', '1e3'], ['--lebar'], ['--lebar', '--ukur'], ['--halaman', '../../etc/passwd'], ['--halaman', 'https://jahat.example'], ['--akar', '/etc'], ['--tidak-ada'], ['--tes', '--ukur'], ['$(id)']]
    .forEach((a) => cek('argumen ditolak: ' + a.join(' '), tolak(a)));
  cek('argumen sah diterima dan lebar ganda disatukan', JSON.stringify(bacaArgumen(['--lebar', '360,360,1024']).lebar) === '[360,1024]');
  ['/../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/..%2f..%2fetc%2fpasswd', '/%00', '/%E0%A4%A', 'etc/passwd', '//etc/passwd', '/tidak-ada.html'].forEach((u) => cek('server menolak jalur ' + u, berkasUntuk(REPO, u) === null));
  cek('server melayani beranda', berkasUntuk(REPO, '/?x=1') === join(REPO, 'index.html'));

  const rangka = (isi, css = '') => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>t</title><style>body{margin:0;font:16px/1.4 sans-serif}${css}</style><main>${isi}</main>`;
  const KASUS = [
    ['bersih', rangka('<h1>Judul</h1><p>Kalimat biasa yang membungkus dengan baik pada layar sempit sekalipun.</p><button style="height:48px;min-width:80px">Tombol</button>'), []],
    ['halaman melebar', rangka('<div style="width:700px;height:10px;background:#000"></div>'), ['GESER']],
    ['teks keluar layar', rangka('<p style="white-space:nowrap;margin-left:200px">kalimat yang sengaja sangat panjang dan tidak boleh membungkus sama sekali</p>'), ['LUAR']],
    ['teks keluar layar di body overflow hidden', rangka('<p style="white-space:nowrap;margin-left:200px">kalimat yang sengaja sangat panjang dan tidak boleh membungkus sama sekali</p>', 'body{overflow-x:hidden}'), ['LUAR']],
    ['teks terpotong ke samping', rangka('<div style="width:80px;overflow:hidden;white-space:nowrap">teks yang pasti terpotong kotaknya</div>'), ['POTONG']],
    ['teks terpotong ke bawah', rangka('<div style="height:20px;overflow:hidden">baris satu<br>baris dua<br>baris tiga</div>'), ['POTONG']],
    ['dua teks menimpa', rangka('<div style="position:relative;height:60px"><span style="position:absolute;top:5px;left:5px">Teks pertama</span><span style="position:absolute;top:8px;left:20px">Teks kedua</span></div>'), ['TIMPA', 'TERTUTUP']],
    ['kata terbelah', rangka('<h2 style="width:60px;overflow-wrap:anywhere;font-size:30px">Pendaftaran</h2>'), ['PATAH']],
    ['alamat panjang boleh patah', rangka('<p style="overflow-wrap:anywhere">https://contoh.example/jalur/yang/sangat/panjang/sekali/sampai/membungkus/berkali-kali/di-layar-sempit</p>'), []],
    ['rangkaian tanpa spasi di atas 30 huruf boleh patah', rangka('<p style="width:100px;overflow-wrap:anywhere">NamaFiktifSangatPanjangTanpaSpasiSamaSekali</p>'), []],
    ['huruf terlalu kecil', rangka('<p style="font-size:9px">kecil sekali</p>'), ['FONT']],
    ['huruf SVG mengecil', rangka('<svg viewBox="0 0 1000 40" style="width:100%"><text x="0" y="20" style="font-size:12px">label grafik</text></svg>'), ['FONT']],
    ['gambar rusak', rangka('<img src="/tidak-ada.png" alt="x" width="40" height="40">'), ['GAMBAR', 'GALAT']],
    ['gambar gepeng', rangka('<img alt="x" style="width:200px;height:40px" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22/%3E">'), ['GAMBAR']],
    ['tombol kecil', rangka('<button style="height:24px;width:24px;padding:0">x</button>'), ['KECIL']],
    ['tautan dalam kalimat dikecualikan', rangka('<p>Baca <a href="#a">aturan ini</a> sebelum mendaftar.</p>'), []],
    ['kontrol di luar layar', rangka('<button style="height:48px;width:120px;margin-left:320px">Geser</button>'), ['LUAR']],
    ['placeholder terpotong', rangka('<input placeholder="Tuliskan nama panggilan kamu di kolom ini ya" style="width:120px;height:48px">'), ['POTONG']],
    ['teks meluber dari tombol', rangka('<button style="width:60px;height:48px;white-space:nowrap">Daftar sekarang juga</button>'), ['MELUBER']],
    ['gulir samping tanpa fokus', rangka('<div style="overflow-x:auto;width:200px"><div style="width:600px">isi lebar</div></div>'), ['GULIR']],
    ['gulir samping berfokus lolos', rangka('<div tabindex="0" style="overflow-x:auto;width:200px"><div style="width:600px">isi lebar</div></div>'), []],
    ['teks tertutup lapisan', rangka('<div style="position:relative"><p>Kalimat penting yang tertutup</p><div style="position:absolute;inset:0;background:#000"></div></div>'), ['TERTUTUP']],
    ['gambar tanpa pointer tetap dianggap menutup', rangka('<div style="position:relative"><p>Kalimat penting yang tertutup</p><div style="position:absolute;inset:0;background:#000;pointer-events:none"></div></div>'), ['TERTUTUP']],
    ['teks pembaca layar dan tersembunyi diabaikan', rangka('<h2 style="position:absolute;left:-9999px">tersembunyi</h2><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">hanya pembaca layar</span><p style="display:none">x</p><details><summary style="min-height:48px">Ringkas</summary><p style="width:900px">isi tertutup</p></details>'), []],
    ['label tombol membungkus', rangka('<button class="f" style="width:90px;height:60px">Kembali ke waitlist</button>'), ['BUNGKUS']],
    ['label tombol satu baris lolos', rangka('<button class="f" style="height:48px;min-width:60px">Kembali</button>'), []],
    ['judul menempel pada kotak', rangka('<div style="border:1px solid #000;height:60px">kotak</div><h2 style="margin:0">Judul bagian</h2>'), ['RAPAT']],
    ['judul berjarak dari kotak lolos', rangka('<div style="border:1px solid #000;height:60px">kotak</div><h2 style="margin:26px 0 0">Judul bagian</h2>'), []],
    ['teks jahat di temuan dibersihkan', rangka('<p style="white-space:nowrap;margin-left:300px">\u202e&lt;script&gt;alert(1)&lt;/script&gt;\u001b[31m panjang sekali sekali sekali sekali sekali sekali sekali</p>'), ['LUAR']]
  ];
  const rute = {}; KASUS.forEach((k, i) => { rute['/_uji/' + i] = k[1]; });
  const srv = await mulaiServer(REPO, rute), dasar = 'http://127.0.0.1:' + srv.address().port, browser = await chromium.launch();
  for (let i = 0; i < KASUS.length; i++) {
    const [nama, , harap] = KASUS[i];
    const t = await konteksBaru(browser, 360, { dasar });
    await t.pg.goto(dasar + '/_uji/' + i, { waitUntil: 'load' });
    const temuan = (await t.pg.evaluate(periksaDiHalaman, {})).temuan;
    const jenis = new Set(temuan.map((x) => x.jenis)); if (t.galat.length) jenis.add('GALAT');
    if (!harap.length) cek(`pendeteksi diam pada "${nama}" (dapat: ${[...jenis]})`, jenis.size === 0);
    else cek(`pendeteksi menangkap "${nama}" (${harap}; dapat: ${[...jenis]})`, harap.every((h) => jenis.has(h)));
    if (nama.startsWith('teks jahat')) cek('temuan tanpa karakter kontrol atau bidi dan maksimal 60 huruf', temuan.every((x) => x.teks.length <= 60 && !/[\u0000-\u001f\u202a-\u202e]/.test(x.teks + x.di)));
    await t.c.close();
  }
  /* kesetaraan isi: kolom yang disembunyikan di layar sempit harus tertangkap */
  {
    const halaman = rangka('<table><tr><th>Data</th><th class="k">Keterangan wajib</th></tr><tr><td>Email</td><td class="k">Wajib diisi</td></tr></table>', '@media(max-width:640px){.k{display:none}}');
    rute['/_uji/isi'] = halaman;
    const catatan = [];
    for (const w of [360, 1440]) {
      const t = await konteksBaru(browser, w, { dasar });
      await t.pg.goto(dasar + '/_uji/isi');
      catatan.push({ halaman: 'x', keadaan: 'awal', lebar: w, isiTeks: (await t.pg.evaluate(periksaDiHalaman, {})).isiTeks });
      await t.c.close();
    }
    const h = bandingkanIsi(catatan);
    cek('isi yang hilang di 360 px tertangkap', h.length === 2 && h.every((x) => x.jenis === 'HILANG' && x.lebar === 360));
  }
  const c2 = (halaman, lebar, isiTeks) => ({ halaman, keadaan: 'a', lebar, isiTeks });
  cek('isi sama tidak dilaporkan', bandingkanIsi([c2('x', 360, ['satu', 'dua']), c2('x', 1440, ['dua', 'satu'])]).length === 0);
  cek('pecahan teks yang digabung tidak dianggap hilang', bandingkanIsi([c2('x', 360, ['satu dua']), c2('x', 1440, ['satu'])]).length === 0);
  cek('tautan header beranda dikecualikan hanya sampai 900 px', bandingkanIsi([c2('beranda', 768, []), c2('beranda', 1440, ['faq'])]).length === 0 && bandingkanIsi([c2('beranda', 1024, []), c2('beranda', 1440, ['faq'])]).length === 1);
  cek('pengecualian tidak berlaku di halaman lain', bandingkanIsi([c2('galeri', 360, []), c2('galeri', 1440, ['faq'])]).length === 1);
  cek('satu lebar saja tidak dibandingkan', bandingkanIsi([c2('x', 360, ['a'])]).length === 0);
  cek('setiap pengecualian punya alasan', BOLEH_HILANG.every((b) => b.alasan && b.alasan.length > 10 && b.teks.length > 0));

  /* tidak ada permintaan keluar */
  {
    const t = await konteksBaru(browser, 360, { dasar });
    await t.pg.goto(dasar + '/_uji/0');
    const hasil = await t.pg.evaluate(() => fetch('https://example.com/').then(() => 'tembus', () => 'diputus'));
    cek('permintaan ke luar diputus dan tercatat', hasil === 'diputus' && t.luar.length === 1);
    const cfg = await t.pg.evaluate(() => fetch('/config.js').then((r) => r.text()));
    cek('config.js asli diganti tiruan tanpa alamat Supabase', !/supabase|sb_publishable/.test(cfg));
    await t.c.close();
  }
  await browser.close(); srv.close();
  return { jumlah, gagal };
}

/* ---------- utama ---------- */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let o;
  try { o = bacaArgumen(process.argv.slice(2)); } catch (e) { console.error('Argumen salah: ' + e.message); process.exit(2); }
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright tidak tersedia'); process.exit(2); }
  let gagal = 0;
  if (!o.ukur) {
    const u = await ujiMandiri(chromium); gagal += u.gagal;
    console.log(`Uji mandiri: ${u.jumlah - u.gagal} dari ${u.jumlah} lulus`);
  }
  if (!o.tes) {
    const r = await jalankan(chromium, o);
    const baris = ringkas(r.hasil);
    baris.forEach((b) => console.log(b));
    const perJenis = {}; r.hasil.forEach((x) => { perJenis[x.jenis] = (perJenis[x.jenis] || 0) + 1; });
    console.log(`Halaman: ${r.pemeriksaan} pemuatan (${r.keadaan} keadaan; lebar ${r.lebar.join(', ')}); temuan ${r.hasil.length} (${baris.length} kelompok) ${JSON.stringify(perJenis)}`);
    if (o.json) writeFileSync(o.json, JSON.stringify({ ...r }, null, 1));
    if (!o.ukur && r.hasil.length) gagal += r.hasil.length;
  }
  process.exit(gagal ? 1 : 0);
}
