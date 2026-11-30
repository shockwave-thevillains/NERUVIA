#!/usr/bin/env node
/* Uji Neru pixel art di hero (menggantikan uji 21 frame raster lama).
   Pakai: node tools/uji-muat-neru.mjs   (keluar 0 bila lulus, 1 bila ada yang gagal, 2 bila Playwright tidak ada)
   Memastikan: gambar diam (tanpa JS atau gerak dikurangi) tetap tampil dan cukup untuk LCP; sprite sheet dimuat sekali dan
   kecil; canvas menyala dengan skala piksel bulat (kelipatan 120) di setiap kerapatan layar; kepala menoleh mengikuti kursor
   (piksel canvas berbeda untuk kursor kiri, tengah, kanan); canvas punya nama aksesibel; jalur negatif aman: reduced-motion,
   JS mati, sprite 404, sprite rusak. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let gagal = 0, lulus = 0;
const cek = (ok, ket) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL: ' + ket); } };

/* ---- bagian statis (tanpa browser) ---- */
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const imgHero = (html.match(/<img[^>]*src="assets\/neru-pixel-0\.png"[^>]*>/) || [''])[0];
const preloads = html.match(/<link[^>]*rel="preload"[^>]*as="image"[^>]*>/g) || [];
const imgWave = (html.match(/<img[^>]*src="assets\/neru-wave\.webp"[^>]*>/) || [''])[0];
cek(imgHero !== '', 'gambar diam hero harus assets/neru-pixel-0.png');
cek(/fetchpriority="high"/.test(imgHero), 'gambar hero harus fetchpriority=high');
cek(!/loading="lazy"/.test(imgHero), 'gambar hero (LCP) tidak boleh loading=lazy');
cek(/width="120"/.test(imgHero) && /height="124"/.test(imgHero), 'gambar hero harus berukuran 120x124 supaya tata letak tidak bergeser');
cek(/alt="[^"]{12,}"/.test(imgHero), 'gambar hero harus punya alt yang menjelaskan adegan');
cek(preloads.length === 1 && /neru-pixel-0\.png/.test(preloads[0]) && /fetchpriority="high"/.test(preloads[0]), 'tepat satu preload gambar, menunjuk neru-pixel-0.png dan fetchpriority=high');
cek(/loading="lazy"/.test(imgWave) && /decoding="async"/.test(imgWave), 'gambar wave harus loading=lazy dan decoding=async');
const sheetPath = join(ROOT, 'assets', 'neru-pixel.png');
cek(existsSync(sheetPath), 'assets/neru-pixel.png harus ada (jalankan python3 tools/buat-neru-pixel.py)');
if (existsSync(sheetPath)) {
  const b = readFileSync(sheetPath);
  cek(b.readUInt32BE(16) === 120 * 18 && b.readUInt32BE(20) === 124, `sprite sheet harus 2160x124 (ada ${b.readUInt32BE(16)}x${b.readUInt32BE(20)})`);
  cek(b.length <= 40 * 1024, `sprite sheet harus <= 40 KB (ada ${(b.length / 1024).toFixed(1)} KB)`);
}
cek(!/maskot-animasi\//.test(html), 'beranda tidak lagi memuat frame raster lama');

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright tidak tersedia: uji browser dilewati'); console.log(`${lulus} lulus, ${gagal} gagal (statis saja)`); process.exit(gagal ? 1 : 2); }

const server = await new Promise((res) => {
  const s = createServer((req, resp) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = normalize(join(ROOT, p));
    if (!f.startsWith(ROOT)) { resp.writeHead(403); return resp.end(); }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { resp.writeHead(404); return resp.end('tidak ada'); }
    resp.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    resp.end(readFileSync(f));
  }).listen(0, '127.0.0.1', () => res(s));
});
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();
const PROF = {
  d1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  d1440x2: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  d1440x125: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 },
  t768: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2 },
  m390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 },
  m360: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 },
};

async function buka(profil, o = {}) {
  const ctx = await browser.newContext({ ...PROF[profil], reducedMotion: o.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: o.js !== false });
  const page = await ctx.newPage();
  const galat = [], sheetReq = [];
  page.on('pageerror', (e) => galat.push(String(e)));
  page.on('request', (r) => { if (/neru-pixel\.png/.test(r.url())) sheetReq.push(r.url()); });
  if (o.route) await page.route('**/neru-pixel.png', o.route);
  await page.goto(base + '/', { waitUntil: 'load' });
  if (o.live) await page.waitForFunction(() => document.getElementById('neru').classList.contains('live'), null, { timeout: 15000 }).catch(() => {});
  else await page.waitForTimeout(1500);
  return { ctx, page, galat, sheetReq };
}
const ringkas = (page) => page.evaluate(() => {
  const n = document.getElementById('neru'), im = n.querySelector('img'), cv = n.querySelector('canvas');
  return {
    live: n.classList.contains('live'), imgTampil: getComputedStyle(im).display !== 'none', cvTampil: getComputedStyle(cv).display !== 'none',
    cvW: cv.width, cvH: cv.height, cssW: cv.getBoundingClientRect().width, role: cv.getAttribute('role'), nama: cv.getAttribute('aria-label') || '',
    ariaHidden: cv.getAttribute('aria-hidden'), dpr: window.devicePixelRatio,
  };
});
const sidik = (page) => page.evaluate(() => {
  const cv = document.querySelector('#neru canvas'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let h = 5381, opak = 0; for (let i = 0; i < d.length; i += 4 * 7) { h = ((h * 33) ^ d[i] ^ (d[i + 1] << 3) ^ (d[i + 2] << 6)) >>> 0; if (d[i + 3] === 255) opak++; }
  return { h, opak };
});

/* ---- jalur normal di tiap kerapatan layar ---- */
for (const pf of Object.keys(PROF)) {
  const { ctx, page, galat, sheetReq } = await buka(pf, { live: true });
  const k = await ringkas(page);
  cek(k.live && k.cvTampil && !k.imgTampil, `${pf}: canvas menyala dan gambar diam disembunyikan`);
  cek(k.cvW % 120 === 0 && k.cvW >= 120 && k.cvH === k.cvW / 120 * 124, `${pf}: skala piksel bulat (lebar canvas ${k.cvW}, kelipatan 120)`);
  cek(Math.abs(k.cssW * k.dpr - k.cvW) < 1.5, `${pf}: ukuran CSS canvas sama dengan piksel perangkat (${(k.cssW * k.dpr).toFixed(1)} vs ${k.cvW})`);
  cek(k.role === 'img' && k.nama.length > 12 && k.ariaHidden === null, `${pf}: canvas punya role=img dan nama aksesibel`);
  cek(sheetReq.length === 1, `${pf}: sprite sheet diminta tepat satu kali (ada ${sheetReq.length})`);
  cek(galat.length === 0, `${pf}: tanpa galat halaman (${galat.join('; ')})`);
  const s0 = await sidik(page);
  cek(s0.opak > 0, `${pf}: canvas berisi gambar (piksel buram ${s0.opak})`);
  await ctx.close();
}

/* ---- kepala menoleh mengikuti kursor ---- */
{
  const { ctx, page } = await buka('d1440', { live: true });
  const gerak = async (x) => { await page.mouse.move(x, 300, { steps: 4 }); await page.waitForTimeout(1400); return sidik(page); };
  const kiri = await gerak(30), kanan = await gerak(1410), tengah = await gerak(720);
  cek(kiri.h !== kanan.h, 'kursor kiri dan kanan menghasilkan pose berbeda');
  cek(kiri.h !== tengah.h && kanan.h !== tengah.h, 'pose tengah berbeda dari pose kiri dan kanan');
  const kiri2 = await gerak(30);
  cek(kiri2.h === kiri.h, 'kursor kiri yang sama selalu menghasilkan pose yang sama');
  await ctx.close();
}

/* ---- tanpa kursor: kepala menoleh sendiri (idle) ---- */
{
  const { ctx, page } = await buka('d1440', { live: true });
  const a = await sidik(page); await page.waitForTimeout(2200); const b = await sidik(page);
  cek(a.h !== b.h, 'tanpa kursor kepala tetap bergerak sendiri');
  await ctx.close();
}

/* ---- jalur negatif ---- */
{
  const { ctx, page, galat, sheetReq } = await buka('d1440', { reduce: true });
  const k = await ringkas(page);
  cek(!k.live && k.imgTampil && !k.cvTampil, 'reduced-motion: gambar diam tampil, canvas tidak menyala');
  cek(sheetReq.length === 0 && galat.length === 0, 'reduced-motion: sprite sheet tidak diminta dan tanpa galat');
  await ctx.close();
}
{
  const { ctx, page } = await buka('d1440', { js: false });
  const k = await page.evaluate(() => { const n = document.getElementById('neru'); return { img: getComputedStyle(n.querySelector('img')).display !== 'none', cv: getComputedStyle(n.querySelector('canvas')).display !== 'none', ok: n.querySelector('img').naturalWidth }; });
  cek(k.img && !k.cv && k.ok === 120, 'JS mati: gambar diam 120 px tampil, canvas tersembunyi');
  await ctx.close();
}
{
  const { ctx, page, galat } = await buka('d1440', { route: (r) => r.fulfill({ status: 404, body: 'tidak ada' }) });
  const k = await ringkas(page);
  cek(!k.live && k.imgTampil && !k.cvTampil && galat.length === 0, 'sprite 404: gambar diam tetap tampil tanpa galat');
  await ctx.close();
}
{
  const { ctx, page, galat } = await buka('d1440', { route: (r) => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('bukan png') }) });
  const k = await ringkas(page);
  cek(!k.live && k.imgTampil && galat.length === 0, 'sprite rusak: gambar diam tetap tampil tanpa galat');
  await ctx.close();
}

await browser.close(); server.close();
console.log(`${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
