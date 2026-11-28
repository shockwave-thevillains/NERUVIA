#!/usr/bin/env node
/* Uji keyboard menyeluruh: landing, form, galeri, pelajaran (kegiatan H5). Hanya membaca; tidak mengubah berkas.
   Pakai:  node tools/uji-keyboard.mjs            (statis, jalan Tab, perilaku, kasus negatif; sekitar 4 menit)
           node tools/uji-keyboard.mjs --cepat    (statis saja, tanpa browser)
   Tidak ada permintaan ke luar server uji: alamat waitlist dijawab tiruan, alamat lain diputus.

   Kode jalan Tab: K01 elemen tak tercapai, K02 urutan tidak mengikuti dokumen atau tabindex positif, K03 Shift+Tab tidak
   membalik urutan, K04 fokus terjebak, K05 cincin fokus tidak tampak (kontras < 3:1), K06 elemen terfokus tertutup atau
   di luar layar, K07 bisa diklik tetapi tidak bisa difokus, K08 fokus pada elemen transparan, K09 galat halaman.
   Kode perilaku: I01 tautan lompat, I02 menu HP, I03 form waitlist, I04 FAQ, tahap, carousel, I05 galeri,
   I06 impor dan ekspor, I07 soal cek, I08 latihan interaktif, I09 tombol selesai dan navigasi, I10 masukan jahat,
   I11 fokus di header yang menempel tidak menggulir halaman.
   Kode keluar 0 lulus, 1 gagal, 2 lulus tetapi Playwright tidak ada. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CEPAT = process.argv.includes('--cepat');
const baca = (p) => readFileSync(join(ROOT, p), 'utf8');

let lulus = 0, gagal = 0, negatif = 0;
const cek = (ok, ket) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL: ' + ket); } };

/* ---------- statis (fungsi murni atas teks) ---------- */
const tanpaKomentar = (s) => s.replace(/<!--[\s\S]*?(-->|$)/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
export function periksaStatis(f) {
  const k = new Set(); const b = tanpaKomentar(f.beranda), p = tanpaKomentar(f.pelajaran), g = tanpaKomentar(f.galeri);
  const r = tanpaKomentar(f.ruang), pr = tanpaKomentar(f.privasi);
  for (const h of [b, p, g, pr]) if (/\btabindex\s*=\s*["']?\s*[1-9]/i.test(h)) k.add('S01');
  if (!/\.nav:not\(\.on-dark\) :focus-visible\s*,\s*\.skip:focus-visible\s*\{\s*outline-color\s*:\s*var\(--ink\)/.test(b)) k.add('S02');
  if (/\.arrows button\[aria-disabled=true\][^{]*\{[^}]*opacity/.test(b)) k.add('S03');
  if (/\bbtn\.disabled\s*=/.test(b)) k.add('S04');
  if (!/addEventListener\('focusin',function\(e\)\{\s*var el=e\.target/.test(b)) k.add('S05');
  if (/\.disabled\s*=\s*(true|!0)/.test(p)) k.add('S06');
  if (!/^main :is\(a,button,input,summary\)\s*\{\s*scroll-margin-top\s*:\s*(8[0-9]|9[0-9]|1\d\d)px/m.test(r)) k.add('S07');
  if (!/^main a\s*,\s*footer a\s*\{\s*scroll-margin-top\s*:\s*(8[0-9]|9[0-9]|1\d\d)px/m.test(pr)) k.add('S08');
  if (/scroll-padding-top/.test(r + pr)) k.add('S11');
  if (!/@media\(max-width:360px\)\{main :is\(a,button,input,summary\)\{scroll-margin-top:(10\d|1[1-9]\d)px/.test(r) || !/@media\(max-width:360px\)\{main a,footer a\{scroll-margin-top:(1[4-9]\d)px/.test(pr)) k.add('S12');
  if (!/pulihkan\(lama\.fokus\)/.test(g)) k.add('S09');
  for (const h of [b, p, g, pr, r]) if (/:focus-visible[^{}]*\{[^}]*outline\s*:\s*(none|0)\b/.test(h.replace(/\.ls \.tx a:focus-visible\{outline:none\}|\.rail:focus-visible\{[^}]*\}/g, ''))) k.add('S10');
  return [...k].sort();
}
const asli = { beranda: baca('index.html'), pelajaran: baca('belajar/pelajaran.html'), galeri: baca('belajar/index.html'), ruang: baca('belajar/ruang.css'), privasi: baca('kebijakan-privasi.html') };

console.log('== Statis ==');
{ const k = periksaStatis(asli); for (let i = 1; i <= 12; i++) { const c = 'S' + String(i).padStart(2, '0'); cek(!k.includes(c), 'pemeriksaan ' + c + ' gagal pada berkas repo'); } }
console.log('== Kasus negatif statis ==');
{
  const g = (kunci, a, b) => (o) => { if (!o[kunci].includes(a)) throw new Error('acuan hilang: ' + a); return { ...o, [kunci]: o[kunci].replace(a, () => b) }; };
  const kasus = [
    ['tabindex positif', g('beranda', '<a class="skip"', '<a tabindex="3" class="skip"'), 'S01'],
    ['tabindex positif tanpa kutip', g('galeri', '<a class="skip"', '<a tabindex=1 class="skip"'), 'S01'],
    ['aturan cincin header dihapus', g('beranda', '.nav:not(.on-dark) :focus-visible,.skip:focus-visible{outline-color:var(--ink)}', ''), 'S02'],
    ['aturan cincin header hanya di komentar', g('beranda', '.nav:not(.on-dark) :focus-visible,.skip:focus-visible{outline-color:var(--ink)}', '/* .nav:not(.on-dark) :focus-visible,.skip:focus-visible{outline-color:var(--ink)} */'), 'S02'],
    ['panah mati kembali transparan', g('beranda', 'cursor:default;background:transparent;', 'cursor:default;opacity:.4;background:transparent;'), 'S03'],
    ['tombol kirim kembali disabled', g('beranda', 'busy=on;', 'busy=on;btn.disabled=on;'), 'S04'],
    ['penjaga fokus dihapus', g('beranda', "d.addEventListener('focusin',function(e){", "d.addEventListener('x',function(e){"), 'S05'],
    ['opsi soal kembali disabled', g('pelajaran', "x.setAttribute('aria-disabled','true');", 'x.disabled=true;'), 'S06'],
    ['ruang tanpa scroll-margin', g('ruang', 'main :is(a,button,input,summary){scroll-margin-top:88px}', ''), 'S07'],
    ['galeri dan pelajaran tanpa aturan layar sempit', g('ruang', '@media(max-width:360px){main :is(a,button,input,summary){scroll-margin-top:104px}}', ''), 'S12'],
    ['privasi: aturan layar sempit terlalu kecil', g('privasi', 'scroll-margin-top:146px', 'scroll-margin-top:96px'), 'S12'],
    ['scroll-margin terlalu kecil', g('ruang', 'scroll-margin-top:88px', 'scroll-margin-top:8px'), 'S07'],
    ['privasi tanpa scroll-margin', g('privasi', 'main a,footer a{scroll-margin-top:92px}', ''), 'S08'],
    ['scroll-padding yang membuat header melompat', g('ruang', 'html{-webkit-text-size-adjust:100%}', 'html{-webkit-text-size-adjust:100%;scroll-padding-top:88px}'), 'S11'],
    ['galeri tidak memulihkan fokus', g('galeri', 'pulihkan(lama.fokus);', ''), 'S09'],
    ['outline dimatikan', g('ruang', ':focus-visible{outline:3px solid var(--ink);', ':focus-visible{outline:none;'), 'S10'],
    ['outline 0 di tombol', g('pelajaran', '.opt{', '.opt:focus-visible{outline:0}\n.opt{'), 'S10'],
  ];
  for (const [nama, rusak, harus] of kasus) {
    try { const k = periksaStatis(rusak({ ...asli })); negatif++; cek(k.includes(harus), 'kasus "' + nama + '" harus memicu ' + harus + ', didapat ' + (k.join(',') || 'tidak ada')); }
    catch (e) { cek(false, 'kasus "' + nama + '": ' + e.message); }
  }
}

let chromium = null;
if (!CEPAT) { try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright tidak tersedia: uji browser dilewati.'); } }
if (chromium) await ujiBrowser();

console.log(`\n${lulus} pemeriksaan lulus, ${gagal} gagal (${negatif} kasus negatif dijalankan)`);
process.exit(gagal ? 1 : (!chromium && !CEPAT ? 2 : 0));

async function ujiBrowser() {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
  const aturan = JSON.parse(baca('vercel.json')).headers;
  const palsu = new Map();   /* halaman buatan untuk kasus negatif */
  const server = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (palsu.has(p)) { res.writeHead(200, { 'Content-Type': MIME['.html'] }); return res.end(palsu.get(p)); }
    let f = normalize(join(ROOT, p));
    if (f !== normalize(ROOT + sep) && !f.startsWith(normalize(ROOT + sep))) { res.writeHead(403); return res.end(); }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end('tidak ada'); }
    const h = { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    for (const a of aturan) if (a.source === '/(.*)' || a.source === p) for (const { key, value } of a.headers) if (key !== 'Strict-Transport-Security') h[key] = value;
    res.writeHead(200, h); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const br = await chromium.launch(); const awal = Date.now(); const jam = () => console.log('  (' + Math.round((Date.now() - awal) / 1000) + ' dtk)');
  const pembanding = await (await br.newContext()).newPage();

  /* konteks baru; ubah = {path: fungsi(teks)} untuk kasus negatif (CSP dilewati hanya di sana) */
  async function buka(jalan, { w = 1440, gerak = false, ubah = null } = {}) {
    const ctx = await br.newContext({ viewport: { width: w, height: w < 500 ? 844 : w < 1100 ? 1024 : 900 }, reducedMotion: gerak ? 'no-preference' : 'reduce', acceptDownloads: true, bypassCSP: !!ubah });
    const kirim = []; const jawab = { status: 201 }; const luar = [];
    await ctx.route((u) => !u.href.startsWith(base), async (r) => {
      const q = r.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' };
      if (/\/rest\/v1\/waitlist$/.test(q.url())) {
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        kirim.push(q.postData()); await new Promise((s) => setTimeout(s, 700));
        return r.fulfill({ status: jawab.status, headers: cors, body: '' });
      }
      luar.push(q.url()); return r.abort();
    });
    if (ubah) for (const [p, fn] of Object.entries(ubah)) await ctx.route((u) => u.href.startsWith(base) && u.pathname === p, async (r) => {
      const res = await r.fetch(); const t = await res.text(), baru = fn(t);
      if (baru === t) throw new Error('mutasi tidak mengubah ' + p);
      const h = res.headers(); delete h['content-security-policy']; delete h['content-length'];
      return r.fulfill({ status: res.status(), headers: h, body: baru });
    });
    const page = await ctx.newPage(); const log = [];
    page.on('pageerror', (e) => log.push(e.message));
    await page.goto(base + jalan, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    return { ctx, page, log, kirim, jawab, luar };
  }

  const daftarHarap = () => [...document.querySelectorAll('a[href],area[href],button,input,select,textarea,summary,[tabindex]')].filter((e) => {
    if (e.disabled || e.type === 'hidden' || e.closest('[inert]') || e.getAttribute('tabindex') === '-1') return false;
    if (e.closest('details:not([open])') && !e.matches('details:not([open])>summary')) return false;
    return getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0;
  }).map((e) => (e.dataset.kb ||= String(window.__kb = (window.__kb || 0) + 1)));
  const klikSaja = () => [...document.querySelectorAll('body *')].filter((e) => {
    const s = getComputedStyle(e);
    const klik = e.hasAttribute('onclick') || e.getAttribute('role') === 'button' || (s.cursor === 'pointer' && getComputedStyle(e.parentElement).cursor !== 'pointer');
    if (!klik || s.visibility === 'hidden' || !e.getClientRects().length) return false;
    return !e.closest('a[href],button,input,select,textarea,summary,label,[tabindex]:not([tabindex="-1"])');
  }).map((e) => e.tagName + '.' + e.className);
  const infoFokus = () => {
    const e = document.activeElement;
    if (!e || e === document.body || e === document.documentElement) return null;
    e.dataset.kb ||= String(window.__kb = (window.__kb || 0) + 1);
    const t = e.matches('input.sr') ? document.querySelector('label[for="' + e.id + '"]') || e : e;
    let titik = 0, kena = 0; const rad = parseFloat(getComputedStyle(t).borderTopLeftRadius) || 0;
    for (const q of t.getClientRects()) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const m = Math.min(rad, q.height / 2, q.width / 2) * 0.32 + 2, x = q.left + m + (q.width - 2 * m) * i / 4, y = q.top + m + (q.height - 2 * m) * j / 2;
      titik++; const h = document.elementFromPoint(x, y);
      if (h && (t.contains(h) || (t.closest('li') && t.closest('li') === h.closest('li')))) kena++;
    }
    let op = 1; for (let n = t; n && n.nodeType === 1; n = n.parentElement) op *= +getComputedStyle(n).opacity;
    const r = t.getBoundingClientRect();
    return { id: e.dataset.kb, nama: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) + '"', x: r.left, y: r.top, w: r.width, h: r.height, lihat: titik ? kena / titik : 0, op };
  };
  async function diam(page, gerak) {
    await page.waitForTimeout(gerak ? 330 : 240);
    let lalu = null; const t = Date.now();
    for (;;) {
      const s = await page.evaluate(() => { const e = document.activeElement; const r = e ? e.getBoundingClientRect() : {}; return [r.top | 0, r.left | 0, scrollY | 0].join(); });
      if (s === lalu || Date.now() - t > 2000) return; lalu = s; await page.waitForTimeout(gerak ? 120 : 60);
    }
  }
  /* kontras cincin: bandingkan tangkapan dengan dan tanpa outline; hitung piksel yang berubah >= 3:1 */
  async function cincin(page, s) {
    const v = page.viewportSize(), x = Math.max(0, s.x - 10), y = Math.max(0, s.y - 10);
    const clip = { x, y, width: Math.min(v.width, s.x + s.w + 10) - x, height: Math.min(v.height, s.y + s.h + 10) - y };
    if (clip.width < 3 || clip.height < 3) return 0;
    const atur = (mati) => page.evaluate((mati) => {
      const e = document.activeElement, t = [e, e.nextElementSibling, e.previousElementSibling];
      for (let n = e.parentElement, k = 0; n && k < 4; n = n.parentElement, k++) t.push(n);
      if (e.id && e.matches('input')) t.push(document.querySelector('label[for="' + e.id + '"]'));
      e.style.caretColor = 'transparent';
      for (const n of t) if (n) { if (mati) n.style.setProperty('outline-color', 'transparent', 'important'); else n.style.removeProperty('outline-color'); }
    }, mati);
    await atur(false); const A = await page.screenshot({ clip, animations: 'disabled' });
    await atur(true); const B = await page.screenshot({ clip, animations: 'disabled' }); await atur(false);
    const kuat = await pembanding.evaluate(async (d) => {
      const [A, B] = await Promise.all(d.map(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }));
      const L = (D, i) => [0.2126, 0.7152, 0.0722].reduce((n, b, k) => { const v = D[i + k] / 255; return n + b * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
      let n = 0; for (let i = 0; i < A.length; i += 4) { const a = L(A, i), b = L(B, i); if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3) n++; } return n;
    }, [A.toString('base64'), B.toString('base64')]);
    return kuat / (2 * (s.w + s.h));
  }

  /* satu jalan Tab dan Shift+Tab; kembalikan peta kode -> rincian */
  async function jalan({ page, log }, { gerak = false, piksel = !gerak, batas = 90 } = {}) {
    const kode = new Map(); const catat = (k, d) => { if (!kode.has(k)) kode.set(k, []); kode.get(k).push(d); };
    const harap = await page.evaluate(daftarHarap);
    if (await page.evaluate(() => !!document.querySelector('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])'))) catat('K02', 'tabindex positif');
    for (const x of await page.evaluate(klikSaja)) catat('K07', x);
    const putar = async (tombol) => {
      const urut = [], lihat = new Set(); let kosong = 0;
      for (let i = 0; i < batas; i++) {
        await page.keyboard.press(tombol); await diam(page, gerak);
        const s = await page.evaluate(infoFokus);
        if (!s) { if (++kosong > 2) break; continue; }
        if (lihat.has(s.id)) break;
        lihat.add(s.id); urut.push(s.id);
        if (tombol === 'Tab') {
          if (s.lihat < 0.9) catat('K06', s.nama + ' terlihat ' + s.lihat.toFixed(2));
          if (s.op < 0.5) catat('K08', s.nama);
          if (piksel) { const r = await cincin(page, s); if (r < 0.9) catat('K05', s.nama + ' rasio ' + r.toFixed(2)); }
        } else {
          if (s.lihat < 0.9) catat('K06', 'Shift+Tab ' + s.nama + ' terlihat ' + s.lihat.toFixed(2));
        }
      }
      return urut;
    };
    const maju = await putar('Tab');
    const hilang = harap.filter((i) => !maju.includes(i));
    if (hilang.length) catat('K01', hilang.length + ' elemen');
    if (hilang.length > 1 && maju.length < harap.length / 2) catat('K04', 'berhenti sesudah ' + maju.length + ' dari ' + harap.length);
    const putarKe = (a, x) => { const i = a.indexOf(x); return i < 0 ? a : a.slice(i).concat(a.slice(0, i)); };
    const sama = maju.filter((i) => harap.includes(i)), acuan = harap.filter((i) => maju.includes(i));
    if (putarKe(sama, acuan[0]).join() !== acuan.join()) catat('K02', 'urutan berbeda dari dokumen');
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); });
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(300);
    await page.evaluate(daftarHarap);   /* nomor ulang dalam urutan yang sama */
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(gerak ? 900 : 200);
    const harap2 = await page.evaluate(daftarHarap);
    const mundur = await putar('Shift+Tab');
    const balik = mundur.filter((i) => harap2.includes(i)).reverse(), acuan2 = harap2.filter((i) => mundur.includes(i));
    if (mundur.length < harap2.length || putarKe(balik, acuan2[0]).join() !== acuan2.join()) catat('K03', 'Shift+Tab ' + mundur.length + ' dari ' + harap2.length);
    for (const l of log) catat('K09', l);
    return kode;
  }

  console.log('== Jalan Tab dan Shift+Tab ==');
  const halaman = ['/', '/belajar/', '/belajar/pelajaran.html?id=l1-m1-p3', '/kebijakan-privasi.html', '/terima-kasih.html', '/404.html'];
  const antre = [];
  for (const h of halaman) for (const w of [390, 768, 1440]) antre.push({ h, w, gerak: false });
  for (const w of [360, 390, 768, 1024, 1440]) antre.push({ h: '/', w, gerak: true });
  for (const w of [390, 1440]) antre.push({ h: '/belajar/pelajaran.html?id=l1-m1-p3', w, gerak: true });
  /* layar sangat sempit (setara zoom besar): header ruang belajar dan privasi turun baris */
  for (const h of ['/belajar/pelajaran.html?id=l1-m1-p3', '/kebijakan-privasi.html']) antre.push({ h, w: 320, gerak: false });
  const jumlahJalan = antre.length; let fokusDiuji = 0;
  await Promise.all([0, 1, 2].map(async () => {
    while (antre.length) {
      const { h, w, gerak } = antre.shift();
      const o = await buka(h, { w, gerak });
      const k = await jalan(o, { gerak });
      fokusDiuji += await o.page.evaluate(daftarHarap).then((a) => a.length);
      for (const c of ['K01', 'K02', 'K03', 'K04', 'K05', 'K06', 'K07', 'K08', 'K09']) cek(!k.has(c), `${h} ${w} ${gerak ? 'gerak' : 'diam'} ${c}: ${(k.get(c) || []).slice(0, 4).join(' | ')}`);
      cek(o.luar.length === 0, h + ': permintaan ke luar ' + o.luar.join(' '));
      await o.ctx.close();
    }
  }));
  console.log(`  ${jumlahJalan} jalan, ${fokusDiuji} elemen fokus`);

  /* ---------- perilaku ---------- */
  const aktif = (p) => p.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? 'BODY' : e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList[0] ? '.' + e.classList[0] : ''); });
  const tekan = async (p, k, ms = 250) => { await p.keyboard.press(k); await p.waitForTimeout(ms); };
  const PEL = '/belajar/pelajaran.html?id=l1-m1-p3';
  /* tiap skenario mengembalikan daftar [lulus, keterangan]; dipakai juga oleh kasus negatif */
  const skenario = {
    async I01(o, p) {
      await tekan(p, 'Tab'); const a = await aktif(p); await tekan(p, 'Enter', 700); await tekan(p, 'Tab', 700);
      return [[/\.skip$/.test(a), 'Tab pertama = tautan lompat, didapat ' + a], [await p.evaluate(() => !!document.activeElement.closest('#waitlist-d, main#isi')), 'Tab sesudah lompat berada di tujuan, didapat ' + await aktif(p)]];
    },
    async I02(o, p) {
      const h = []; await p.focus('#menu-btn'); await tekan(p, 'Enter', 400);
      h.push([await p.evaluate(() => !!document.activeElement.closest('#menu')), 'menu terbuka memindah fokus ke menu']);
      h.push([await p.evaluate(() => document.querySelector('main').inert === true), 'isi di belakang menu inert']);
      await tekan(p, 'Escape', 400); h.push([await aktif(p) === 'button#menu-btn.menu-btn', 'Escape mengembalikan fokus ke tombol']);
      await tekan(p, ' ', 400); await p.focus('.nav .brand'); await tekan(p, 'Enter', 500);
      h.push([await p.evaluate(() => !document.querySelector('#menu').classList.contains('open') && !document.querySelector('main').inert && !document.documentElement.classList.contains('menu-lock')), 'logo menutup menu dan membuka kunci gulir']);
      return h;
    },
    async I03(o, p) {
      const h = []; await p.focus('#f-email'); await tekan(p, 'Enter');
      h.push([await aktif(p) === 'input#f-email', 'Enter saat kosong fokus ke isian galat']);
      await p.fill('#f-email', 'uji@contoh.example'); await p.focus('#f-consent'); await tekan(p, ' '); await p.focus('.chip:nth-child(3)'); await tekan(p, ' ');
      h.push([await p.isChecked('#f-consent') && await p.getAttribute('.chip:nth-child(3)', 'aria-pressed') === 'true', 'Spasi mencentang dan memilih level']);
      await p.waitForTimeout(1300); o.jawab.status = 500; await p.focus('#wl-btn'); await tekan(p, 'Enter', 150);
      h.push([await aktif(p) === 'button#wl-btn.cta', 'fokus tetap di tombol saat mengirim, didapat ' + await aktif(p)]);
      await tekan(p, 'Enter', 100); await tekan(p, ' ', 1200);
      h.push([o.kirim.length === 1, 'tidak ada kirim ganda, permintaan ' + o.kirim.length]);
      h.push([await aktif(p) === 'button#wl-btn.cta' && /Gagal/.test(await p.textContent('#wl-msg')), 'sesudah gagal fokus tetap di tombol dan pesan tampil']);
      o.jawab.status = 201; await tekan(p, 'Enter', 1000);
      h.push([o.kirim.length === 2 && (/wl-done/.test(await aktif(p)) || /terima-kasih/.test(p.url())), 'berhasil: fokus ke pesan sukses']);
      return h;
    },
    async I04(o, p) {
      const h = []; await p.focus('.qa summary'); await tekan(p, 'Enter'); const a = await p.evaluate(() => document.querySelector('.qa details').open); await tekan(p, ' ');
      h.push([a && !(await p.evaluate(() => document.querySelector('.qa details').open)), 'FAQ buka dengan Enter, tutup dengan Spasi']);
      await p.focus('.step[data-i="1"]'); await tekan(p, 'Enter'); h.push([await p.textContent('#stage-name') === 'AKTIF: PRACTICE' && await p.textContent('#rot') === 'PUTAR', 'tahap dipilih dengan Enter dan rotasi berhenti']);
      await p.focus('#rail'); const x = () => p.evaluate(() => document.querySelector('#rail').scrollLeft); const a0 = await x();
      await tekan(p, 'End', 500); const a1 = await x(); await tekan(p, 'Home', 500); const a2 = await x(); await tekan(p, 'ArrowRight', 500); const a3 = await x();
      h.push([a1 > a0 && a2 < a1 && a3 > a2, `carousel panah, Home, End: ${a0},${a1},${a2},${a3}`]);
      return h;
    },
    async I05(o, p) {
      const h = []; await p.focus('button.f[data-f="segera"]'); await tekan(p, 'Enter');
      h.push([await aktif(p) === 'button.f' && await p.getAttribute('button.f[data-f="segera"]', 'aria-pressed') === 'true', 'filter dengan Enter, fokus tetap']);
      await p.focus('button.f[data-f="semua"]'); await tekan(p, 'Enter'); await p.focus('summary'); await tekan(p, 'Enter');
      await tekan(p, 'Tab'); const href = await p.evaluate(() => document.activeElement.getAttribute('href'));
      h.push([/^pelajaran\.html\?id=/.test(href || ''), 'Tab dari modul terbuka masuk ke pelajaran']);
      const lain = await o.ctx.newPage(); await lain.goto(base + '/belajar/pelajaran.html?id=l1-m1-p1', { waitUntil: 'networkidle' });
      await lain.evaluate(() => window.NVProgress.mark('l1-m1-p1', true)); await p.waitForTimeout(500); await lain.close(); await p.bringToFront();
      h.push([await p.evaluate(() => document.querySelector('details').open && !!document.querySelector('li.done')), 'progres dari tab lain: daftar diperbarui dan modul tetap terbuka']);
      h.push([await p.evaluate(() => document.activeElement.getAttribute('href')) === href, 'progres dari tab lain: fokus tetap, didapat ' + await aktif(p)]);
      return h;
    },
    async I06(o, p) {
      /* pendengar tetap: tanpa ini penyadapan dialog berkas bisa baru aktif sesudah tombol ditekan (balapan di alat, bukan di halaman) */
      p.on('filechooser', () => {});
      const h = []; await p.focus('#bk-out');
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }).catch(() => null), p.keyboard.press('Enter')]);
      h.push([!!dl, 'ekspor dengan Enter mengunduh']); await tekan(p, 'Tab'); h.push([await aktif(p) === 'input#bk-in.sr', 'Tab ke impor']);
      for (const k of ['Enter', 'Space']) {
        const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null), p.keyboard.press(k)]);
        h.push([!!fc, 'impor dibuka dengan ' + k]);
        if (!fc) continue;
        const jahat = k === 'Enter' ? '<img src=x onerror="window.__jahat=1">' : '{"__proto__":{"jahat":1},"versi":1,"selesai":{"<a href=javascript:alert(1)>":"2026-11-01"}}';
        const sebelum = await p.evaluate(daftarHarap).then((a) => a.length);
        await fc.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(jahat) }); await p.waitForTimeout(400);
        h.push([await aktif(p) === 'input#bk-in.sr' && (await p.textContent('#bk-msg')).length > 0, 'berkas jahat ' + k + ': pesan tampil, fokus tetap']);
        h.push([await p.evaluate(() => !window.__jahat && !({}).jahat && !document.querySelector('a[href^="javascript:"]')), 'berkas jahat ' + k + ': tidak dieksekusi']);
        h.push([await p.evaluate(daftarHarap).then((a) => a.length) === sebelum, 'berkas jahat ' + k + ': tidak menambah elemen fokus']);
      }
      return h;
    },
    async I07(o, p) {
      const h = []; await p.focus('.q .opt'); await tekan(p, 'Enter');
      h.push([await p.evaluate(() => document.activeElement === document.querySelector('.q .opt')), 'soal: fokus tetap di pilihan, didapat ' + await aktif(p)]);
      h.push([await p.evaluate(() => [...document.querySelector('.q').querySelectorAll('.opt')].every((b) => b.getAttribute('aria-disabled') === 'true') && document.querySelector('.q .fb').textContent.length > 10), 'soal: pilihan dikunci dan umpan balik tampil']);
      const skor = () => p.evaluate(() => [...document.querySelectorAll('.score')].pop().textContent);
      const a = await skor(); await tekan(p, 'Enter'); await tekan(p, 'Tab'); await tekan(p, ' ');
      h.push([await skor() === a && /Dijawab 1 /.test(a), 'soal: Enter dan Spasi ulang tidak menghitung dua kali: ' + a + ' / ' + await skor()]);
      h.push([await p.evaluate(() => document.activeElement === document.querySelectorAll('.q .opt')[1]), 'soal: Tab sesudah menjawab ke pilihan berikutnya']);
      return h;
    },
    async I08(o, p) {
      const h = []; await p.focus('.popt'); await tekan(p, 'Enter');
      h.push([await p.evaluate(() => document.activeElement === document.querySelector('.popt')), 'latihan: fokus tetap']);
      for (const s of await p.$$('.pq')) { await (await s.$('.popt')).focus(); await tekan(p, ' ', 80); }
      await p.focus('.latact button'); await tekan(p, 'Enter', 500);
      h.push([await p.evaluate(() => document.activeElement === document.querySelector('.popt') && !document.querySelector('.lat [aria-disabled]')), 'latihan: ulangi mengembalikan fokus ke situasi pertama']);
      return h;
    },
    async I09(o, p) {
      const h = []; await p.focus('.acts button'); await tekan(p, 'Enter');
      h.push([await p.getAttribute('.acts button', 'aria-pressed') === 'true' && await aktif(p) === 'button.btn', 'tandai selesai dengan Enter, fokus tetap']);
      await tekan(p, 'Tab'); h.push([await aktif(p) === 'a.btn', 'Tab ke tautan Lanjut']); await tekan(p, 'Shift+Tab'); await tekan(p, ' ');
      h.push([await p.getAttribute('.acts button', 'aria-pressed') === 'false', 'batalkan dengan Spasi']);
      await p.focus('.nav2 a[href]'); await Promise.all([p.waitForURL(/id=l1-m1-p[24]/, { timeout: 4000 }).catch(() => null), p.keyboard.press('Enter')]);
      h.push([/id=l1-m1-p[24]/.test(p.url()), 'navigasi pelajaran dengan Enter']);
      return h;
    },
    async I10(o, p) {
      const n = await p.evaluate(daftarHarap).then((a) => a.length);
      return [[await p.evaluate(() => !window.__jahat && !document.querySelector('#isi img,#isi iframe,#isi [onclick],#isi [onfocus],#isi [autofocus],#isi [tabindex="9"]')), 'isi jahat tidak menjadi elemen'],
        [n > 8 && await p.evaluate(() => document.querySelector('.q .opt').textContent.includes('<button')), 'isi jahat tampil sebagai teks']];
    },
  };
  /* memfokuskan tautan di header yang menempel tidak boleh menggulir halaman */
  skenario.I11 = async (o, p) => {
    await p.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' })); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('.back').focus({ preventScroll: true }));
    const y = () => p.evaluate(() => Math.round(scrollY)); const a = await y();
    await tekan(p, 'Shift+Tab'); const b = await y(); await tekan(p, 'Tab'); const c = await y();
    return [[a > 800 && a === b && b === c, `fokus di header tidak menggulir halaman: ${a},${b},${c}`]];
  };
  const peta = [['I11', '/belajar/', 390], ['I11', PEL, 1440], ['I11', '/kebijakan-privasi.html', 390], ['I01', '/', 1440], ['I01', '/', 390], ['I01', '/belajar/', 1440], ['I01', PEL, 390], ['I02', '/', 390], ['I02', '/', 768], ['I03', '/', 390], ['I03', '/', 1440], ['I04', '/', 390], ['I04', '/', 1440], ['I05', '/belajar/', 390], ['I05', '/belajar/', 1440], ['I06', '/belajar/', 390], ['I06', '/belajar/', 1440], ['I07', PEL, 390], ['I07', PEL, 1440], ['I08', PEL, 390], ['I08', PEL, 768], ['I09', PEL, 390], ['I09', PEL, 1440]];
  async function main(nama, h, w, gerak, ubah) {
    const o = await buka(h, { w, gerak, ubah });
    try { return { o, hasil: await skenario[nama](o, o.page) }; }
    catch (e) { return { o, hasil: [[false, 'galat: ' + e.message.split('\n')[0]]] }; }
    finally { await o.ctx.close(); }
  }
  /* jalankan tugas dengan beberapa pekerja sekaligus */
  const kolam = async (daftar, kerja, n = 4) => { const a = daftar.map((x, i) => [x, i]); await Promise.all(Array.from({ length: n }, async () => { while (a.length) { const [x, i] = a.shift(); await kerja(x, i); } })); };
  jam();
  console.log('== Perilaku keyboard ==');
  await kolam(peta, async ([nama, h, w]) => {
    const { o, hasil } = await main(nama, h, w, false);
    for (const [ok, ket] of hasil) cek(ok, `${nama} ${h} ${w}: ${ket}`);
    cek(o.log.length === 0 && o.luar.length === 0, `${nama} ${h} ${w}: galat atau permintaan luar ${o.log.join(';')} ${o.luar.join(' ')}`);
  }, 3);
  {
    const x = '<button autofocus tabindex="9" onfocus="window.__jahat=1">x</button><img src=x onerror="window.__jahat=1">';
    const isi = JSON.parse(baca('content/pelajaran/l1-m1-p3.json')); isi.cek[0].opsi[0] = x; isi.tujuan = x; isi.interaktif.pasangan[0].a = x;
    const { hasil } = await main('I10', PEL, 390, false, { '/content/pelajaran/l1-m1-p3.json': () => JSON.stringify(isi) });
    for (const [ok, ket] of hasil) cek(ok, 'I10: ' + ket);
  }

  jam();
  console.log('== Kasus negatif browser: halaman buatan ==');
  const rangka = (isi, css = '', js = '') => `<!doctype html><meta charset="utf-8"><title>uji</title><style>body{font:16px sans-serif;margin:40px;background:#fff}a,button,input,div.k{display:block;margin:24px 0;padding:10px;width:200px}:focus-visible{outline:3px solid #080808;outline-offset:3px}${css}</style><a href="#a" id="a">satu</a>${isi}<button id="z">tiga</button><script>${js}</script>`;
  const B = '<button id="b">dua</button>';
  const buatan = [
    ['halaman sehat', rangka(B), null],
    ['div dengan onclick saja', rangka('<div class="k" onclick="void 0">klik</div>'), 'K07'],
    ['div berkursor tunjuk', rangka('<div class="k" style="cursor:pointer">klik</div>'), 'K07'],
    ['role button tanpa tabindex', rangka('<div class="k" role="button">klik</div>'), 'K07'],
    ['tabindex positif', rangka('<button tabindex="5">lompat</button>'), 'K02'],
    ['fokus dipindah paksa ke belakang', rangka(B, '', 'document.querySelector("#z").addEventListener("focus",function(){document.querySelector("#a").focus()})'), 'K01'],
    ['jebakan: Tab dimatikan', rangka(B + '<button>x</button><button>y</button><button>w</button>', '', 'document.querySelector("#b").addEventListener("keydown",function(e){if(e.key==="Tab")e.preventDefault()})'), 'K04'],
    ['Shift+Tab dimatikan', rangka(B, '', 'addEventListener("keydown",function(e){if(e.key==="Tab"&&e.shiftKey)e.preventDefault()})'), 'K03'],
    ['outline dihapus', rangka(B, '#b:focus-visible{outline:none}'), 'K05'],
    ['outline pucat di putih', rangka(B, '#b:focus-visible{outline-color:#38E1FF}'), 'K05'],
    ['tertutup lapisan tetap', rangka(B + '<div style="position:fixed;inset:0 0 auto 0;height:100vh;background:#eee;pointer-events:auto"></div>'), 'K06'],
    ['didorong ke luar layar', rangka('<button style="position:absolute;left:-999px">hilang</button>'), 'K06'],
    ['transparan tetapi bisa difokus', rangka('<button style="opacity:0">gaib</button>'), 'K08'],
    ['galat skrip', rangka(B, '', 'setTimeout(function(){takAda()},50)'), 'K09'],
    ['nama jahat tidak merusak alat', rangka('<button aria-label="&quot;]});process.exit(0)//<img src=x onerror=alert(1)>">j</button>'), null],
  ];
  await kolam(buatan, async ([nama, html, harus], i) => {
    palsu.set('/buatan' + i + '.html', html);
    const o = await buka('/buatan' + i + '.html', { w: 1440 }); const k = await jalan(o, { batas: 14 }); await o.ctx.close();
    if (harus) { negatif++; cek(k.has(harus), `kasus "${nama}" harus memicu ${harus}, didapat ${[...k.keys()].join(',') || 'tidak ada'}`); }
    else cek(k.size === 0, `kasus "${nama}" harus bersih, didapat ${[...k].map(([a, b]) => a + ' ' + b.join('|')).join('; ')}`);
  });

  jam();
  console.log('== Kasus negatif browser: perbaikan H5 dibatalkan ==');
  const ganti = (a, b) => (t) => t.replace(a, () => b);
  const batal = [
    ['tombol kirim disabled lagi', 'I03', '/', 390, { '/': ganti('busy=on;', 'busy=on;btn.disabled=on;') }],
    ['opsi soal disabled lagi', 'I07', PEL, 390, { '/belajar/pelajaran.html': ganti("x.setAttribute('aria-disabled','true');", 'x.disabled=true;') }],
    ['penjaga jawab ulang dihapus', 'I07', PEL, 1440, { '/belajar/pelajaran.html': ganti("if(b.getAttribute('aria-disabled')==='true')return;", '') }],
    ['galeri tidak memulihkan fokus', 'I05', '/belajar/', 1440, { '/belajar/': ganti('pulihkan(lama.fokus);', '') }],
    ['galeri menutup modul lagi', 'I05', '/belajar/', 390, { '/belajar/': ganti("d.open=!!lama.buka['$'+l.id];", '') }],
    ['scroll-padding membuat header melompat', 'I11', PEL, 390, { '/belajar/ruang.css': ganti('html{-webkit-text-size-adjust:100%}', 'html{-webkit-text-size-adjust:100%;scroll-padding-top:88px}') }],
    ['logo tidak menutup menu', 'I02', '/', 390, { '/': ganti("nav.querySelector('.brand').addEventListener", "[].forEach") }],
  ];
  await kolam(batal, async ([nama, sk, h, w, ubah]) => {
    const { hasil } = await main(sk, h, w, false, ubah); negatif++;
    cek(hasil.some(([ok]) => !ok), `kasus "${nama}" harus membuat ${sk} gagal`);
  }, 3);
  const batalJalan = [
    ['cincin header cyan lagi', '/', 1440, { '/': ganti('.nav:not(.on-dark) :focus-visible,.skip:focus-visible{outline-color:var(--ink)}', '') }, 'K05'],
    ['penjaga fokus tertutup dimatikan', '/', 768, { '/': ganti("if(!lewatTab||nav.contains(el)", "if(true||nav.contains(el)") }, 'K06'],
    ['galeri tanpa scroll-margin', '/belajar/', 1440, { '/belajar/ruang.css': ganti('main :is(a,button,input,summary){scroll-margin-top:88px}', '') }, 'K06'],
    ['pelajaran tanpa scroll-margin', PEL, 390, { '/belajar/ruang.css': ganti('main :is(a,button,input,summary){scroll-margin-top:88px}', '') }, 'K06'],
    ['privasi 320 tanpa aturan layar sempit', '/kebijakan-privasi.html', 320, { '/kebijakan-privasi.html': ganti('@media(max-width:360px){main a,footer a{scroll-margin-top:146px}}', '') }, 'K06'],
    ['privasi tanpa scroll-margin', '/kebijakan-privasi.html', 390, { '/kebijakan-privasi.html': ganti('main a,footer a{scroll-margin-top:92px}', '') }, 'K06'],
  ];
  await kolam(batalJalan, async ([nama, h, w, ubah, harus]) => {
    const o = await buka(h, { w, ubah }); const k = await jalan(o, { piksel: harus === 'K05' }); await o.ctx.close(); negatif++;
    cek(k.has(harus), `kasus "${nama}" harus memicu ${harus}, didapat ${[...k.keys()].join(',') || 'tidak ada'}`);
  }, 4);
  jam(); await br.close(); server.close();
}
