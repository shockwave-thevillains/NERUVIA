/* Bagian browser dari tools/uji-tautan.mjs (kegiatan D2): setiap tautan diklik sungguhan di 390, 768, dan 1440.
   Server hanya di 127.0.0.1 dengan header dan pengalihan dari vercel.json. Semua permintaan ke luar diputus dan dicatat,
   jadi endpoint waitlist dan Supabase tidak pernah dihubungi. Formulir tidak pernah dikirim.
   Opsional: NV_FOTO=<folder> menyimpan tangkapan layar tujuan jangkar dan tiap halaman. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, normalize, sep } from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const PAGES = 'https://uji.github.io';
export const LEBAR = [390, 768, 1440];
const opsiLayar = (lebar) => ({ viewport: { width: lebar, height: lebar <= 768 ? 844 : 900 }, hasTouch: lebar <= 768, isMobile: lebar <= 768 });

/* satu pembaca berkas untuk server lokal dan tiruan GitHub Pages; "situs" boleh menimpa isi (kontrol negatif) */
function pembaca(akar, situs = {}) {
  const ubah = situs.ubah || {};
  return (jalan) => {
    let p; try { p = decodeURIComponent(jalan); } catch { return null; }
    if (p.split(/[\/\\]/).some((x) => x.startsWith('.'))) return null; /* .git dan berkas bertitik tidak dilayani */
    let f = normalize(join(akar, p));
    if (f !== normalize(akar + sep) && !f.startsWith(normalize(akar + sep))) return null;
    if (existsSync(f) && statSync(f).isDirectory()) { if (!p.endsWith('/')) return null; f = join(f, 'index.html'); }
    if (!existsSync(f)) return null;
    const nama = f.slice(normalize(akar + sep).length).split(sep).join('/');
    let isi = readFileSync(f);
    if (nama.endsWith('.html') && situs.tanpaCsp) isi = Buffer.from(isi.toString('utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, ''));
    if (Object.hasOwn(ubah, nama)) {
      const [a, b] = ubah[nama]; const teks = isi.toString('utf8');
      if (!teks.includes(a)) throw new Error('acuan kontrol hilang di ' + nama + ': ' + a);
      isi = Buffer.from(teks.replace(a, () => b));
    }
    return { isi, tipe: MIME[extname(f)] || 'application/octet-stream' };
  };
}
async function nyalakan(akar, situs) {
  const baca = pembaca(akar, situs);
  const v = JSON.parse(readFileSync(join(akar, 'vercel.json'), 'utf8'));
  const server = createServer((req, resp) => {
    let p; try { p = new URL(req.url, 'http://x').pathname; } catch { resp.writeHead(400); return resp.end(); }
    const alih = (v.redirects || []).find((r) => r.source === p);
    if (alih) { resp.writeHead(alih.permanent ? 308 : 307, { Location: alih.destination }); return resp.end(); }
    let hasil = null, status = 200;
    try { hasil = baca(p); if (!hasil) { status = 404; hasil = baca('/404.html'); } } catch (e) { resp.writeHead(500); return resp.end(String(e.message)); }
    const h = { 'Content-Type': hasil.tipe, 'Cache-Control': 'no-store' };
    if (!situs?.tanpaCsp) for (const a of v.headers) if (a.source === '/(.*)' || a.source === p) for (const { key, value } of a.headers) h[key] = value;
    resp.writeHead(status, h); resp.end(hasil.isi);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { dasar: 'http://127.0.0.1:' + server.address().port, tutup: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}

/* ---------- konteks browser yang mencatat semua kejanggalan ---------- */
async function konteks(br, { akar, situs, lebar, subfolder, catat, info }) {
  const ctx = await br.newContext(opsiLayar(lebar));
  const asal = subfolder ? PAGES : null;
  const baca = subfolder ? pembaca(akar, situs) : null;
  let dasar = null, server = null;
  if (subfolder) dasar = PAGES + '/neruvia';
  else { server = await nyalakan(akar, situs); dasar = server.dasar; }
  const milik = (u) => (subfolder ? u.startsWith(asal + '/') : u.startsWith(dasar + '/'));
  await ctx.route('**/*', async (rute) => {
    const u = rute.request().url();
    if (!milik(u) && !/^(data|blob):/.test(u)) { catat('luar', 'permintaan ke luar: ' + u.slice(0, 120)); return rute.abort(); }
    if (!subfolder) return rute.continue();
    const j = new URL(u).pathname;
    if (j !== '/neruvia' && !j.startsWith('/neruvia/')) return rute.fulfill({ status: 404, contentType: 'text/plain', body: 'di luar subfolder' });
    if (j === '/neruvia') return rute.fulfill({ status: 301, headers: { Location: '/neruvia/' } });
    let h = baca(j.slice('/neruvia'.length));
    if (h) return rute.fulfill({ status: 200, contentType: h.tipe, body: h.isi });
    h = baca('/404.html'); return rute.fulfill({ status: 404, contentType: h.tipe, body: h.isi });
  });
  ctx.on('page', (page) => {
    page.on('response', (r) => {
      if (r.status() < 400) return;
      const q = r.request(), j = new URL(r.url()).pathname;
      if (q.isNavigationRequest() && /halaman-yang-tidak-ada/.test(j)) return;
      /* diketahui: di subfolder GitHub Pages, 404.html sempat meminta /assets/... sebelum skripnya menambahkan /<repo> */
      if (subfolder && j.startsWith('/assets/') && /halaman-yang-tidak-ada/.test(page.url())) { info.akarSebelumTulisUlang++; return; }
      catat('status', r.status() + ' ' + j + ' dari ' + new URL(page.url() || dasar).pathname);
    });
    page.on('requestfailed', (q) => { const e = q.failure()?.errorText || ''; if (milik(q.url()) && !/ERR_ABORTED/.test(e)) catat('gagal-muat', e + ' ' + q.url().slice(0, 120)); });
    page.on('pageerror', (e) => catat('galat', 'pageerror: ' + e.message.slice(0, 160)));
    page.on('console', (m) => {
      const t = m.text();
      if (/Content Security Policy/i.test(t)) return catat('csp', t.slice(0, 160));
      /* "Failed to load resource" sudah dicatat lewat status atau permintaan ke luar */
      if (m.type() === 'error' && !/^Failed to load resource/.test(t)) catat('galat', t.slice(0, 160));
    });
  });
  const page = await ctx.newPage();
  return { ctx, page, dasar, tutup: async () => { await ctx.close(); if (server) await server.tutup(); } };
}

async function siap(page) {
  await page.waitForLoadState('load');
  const j = new URL(page.url()).pathname;
  if (/\/belajar\/(index\.html)?$/.test(j)) await page.waitForFunction(() => { const g = document.querySelector('#grid'); return g && g.getAttribute('aria-busy') !== 'true' && g.querySelectorAll('.card').length >= 3; }, null, { timeout: 8000 });
  else if (/\/belajar\/pelajaran\.html$/.test(j)) await page.waitForSelector('main .acts, main > .empty', { timeout: 8000 });
}

async function gulirDiam(page) {
  let lama = -1, sama = 0;
  for (let i = 0; i < 80 && sama < 5; i++) { await page.waitForTimeout(100); const y = await page.evaluate(() => scrollY); sama = Math.abs(y - lama) < 1 ? sama + 1 : 0; lama = y; }
}
/* tujuan jangkar harus benar-benar terlihat: judulnya (atau elemen itu sendiri) di layar, tidak tertutup, tidak transparan */
async function jangkarTampak(page, frag) {
  /* diperiksa sesudah gulir diam, supaya judul yang hanya numpang lewat tidak dihitung tampak */
  await gulirDiam(page);
  let akhir = null;
  for (let i = 0; i < 40; i++) {
    akhir = await page.evaluate((f) => {
      let id = f; try { id = decodeURIComponent(f); } catch {}
      const t = document.getElementById(id);
      if (!t) return { ok: false, ket: 'elemen tidak ada' };
      if (!t.getClientRects().length) return { ok: false, ket: 'elemen tidak dirender' };
      if (t === document.querySelector('main') && scrollY < 8) return { ok: true };
      /* judul yang sengaja diletakkan di luar layar (khusus pembaca layar) tidak dihitung; pakai bagian atas tujuannya */
      const j = t.matches('h1,h2,h3,h4') ? t : ([...t.querySelectorAll('h1,h2,h3,h4')].find((h) => { const b = h.getBoundingClientRect(); return b.right > 0 && b.width > 1; }) || t);
      const r = j.getBoundingClientRect();
      const atas = Math.max(r.top, 0), bawah = Math.min(r.bottom, innerHeight);
      if (bawah - atas < Math.min(12, r.height)) return { ok: false, ket: 'di luar layar (atas ' + Math.round(r.top) + ')' };
      const baris = j.getClientRects()[0] || r;
      const y = j === t && bawah - atas > 240 ? atas + 120 : Math.max(atas + 1, Math.min(bawah - 1, (atas + Math.min(bawah, atas + 24)) / 2));
      const kena = [0.1, 0.3, 0.5].some((x) => { const e = document.elementFromPoint(baris.left + baris.width * x, y); return e && (t === e || t.contains(e)); });
      if (!kena) return { ok: false, ket: 'tertutup elemen lain' };
      let o = 1; for (let e = j; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
      return o > 0.9 ? { ok: true } : { ok: false, ket: 'transparan (' + o.toFixed(2) + ')' };
    }, frag);
    if (akhir.ok) return akhir;
    await page.waitForTimeout(150);
  }
  return akhir;
}

/* Ketuk hanya sesudah sasaran diam di tengah layar: gulir halus milik halaman membuat koordinat bergeser saat diketuk. */
async function tenang(page, el) {
  await el.evaluate((a) => a.scrollIntoView({ block: 'center', behavior: 'instant' }));
  let lama = '', sama = 0;
  for (let i = 0; i < 50 && sama < 4; i++) {
    await page.waitForTimeout(80);
    const kini = await el.evaluate((a) => { const r = a.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(scrollY)].join(); });
    sama = kini === lama ? sama + 1 : 0; lama = kini;
  }
}

const daftarTautan = (page) => page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a, i) => ({
  i, href: a.getAttribute('href'), penuh: a.href, skip: a.classList.contains('skip'), menu: !!a.closest('#menu'),
  lipat: !!a.closest('details:not([open])'), teks: (a.textContent || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)
})));

/* semua sumber daya yang disebut DOM (termasuk calon srcset yang tidak dipilih browser ini) harus ada */
async function periksaSumber(page, lingkungan, catat, sudah) {
  const daftar = await page.evaluate(() => {
    const h = [];
    for (const e of document.querySelectorAll('img,source,script[src],link[href],video[poster]')) {
      for (const k of ['src', 'poster']) if (e.getAttribute(k)) h.push(new URL(e.getAttribute(k), document.baseURI).href);
      if (e.tagName === 'LINK') h.push(e.href);
      for (const k of ['srcset', 'imagesrcset']) for (const c of (e.getAttribute(k) || '').split(',')) { const u = c.trim().split(/\s+/)[0]; if (u) h.push(new URL(u, document.baseURI).href); }
    }
    return h;
  });
  for (const u of daftar) {
    if (/^data:/.test(u) || sudah.has(u)) continue; sudah.add(u);
    const status = await page.evaluate(async (x) => { try { return (await fetch(x, { method: 'GET', cache: 'no-store' })).status; } catch { return 0; } }, u).catch(() => 0);
    if (status === 0) {
      /* connect-src 'none' atau asal lain menolak fetch: periksa berkasnya langsung */
      const a = new URL(u); const j = a.pathname.slice(lingkungan.subfolder ? '/neruvia'.length : 0);
      if (a.origin !== new URL(lingkungan.dasar).origin || !lingkungan.baca(j)) catat('sumber', 'sumber tidak ada: ' + u.slice(0, 120));
    } else if (status >= 400) catat('sumber', status + ' ' + new URL(u).pathname);
  }
}

/* gulir sampai bawah agar sumber malas ikut diminta, lalu cari gambar yang rusak */
async function gulirDanGambar(page, catat) {
  const rusak = await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 40)); }
    await new Promise((r) => setTimeout(r, 300));
    const h = [...document.images].filter((i) => i.getClientRects().length && i.complete && i.currentSrc && !i.naturalWidth).map((i) => i.currentSrc);
    scrollTo({ top: 0, behavior: 'instant' }); return h;
  });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  for (const u of rusak) catat('gambar', 'gambar rusak: ' + u.slice(0, 120));
}

/* buka satu halaman, periksa sumber dan jangkarnya, lalu klik setiap tautan dari muatan segar */
async function jelajahHalaman(br, o) {
  const temuan = []; const info = { akarSebelumTulisUlang: 0 };
  let label = '';
  const catat = (jenis, ket) => temuan.push({ jenis, ket: label + ': ' + ket });
  const k = await konteks(br, { ...o, catat, info });
  const alamat = k.dasar + o.jalan; const diklik = new Set(), tersembunyi = new Set(); let tautan = 0;
  const lingkungan = { dasar: k.dasar, subfolder: o.subfolder, baca: pembaca(o.akar, o.situs) };
  try {
    label = o.lebar + (o.subfolder ? ' subfolder ' : ' ') + o.jalan;
    await k.page.goto(alamat); await siap(k.page); await gulirDanGambar(k.page, catat);
    if (!o.tanpaSumber) await periksaSumber(k.page, lingkungan, catat, new Set());
    if (o.foto) await k.page.screenshot({ path: join(o.foto, nama(o, 'halaman')), fullPage: false });
    const semua = await daftarTautan(k.page);
    for (const t of semua) {
      label = o.lebar + (o.subfolder ? ' subfolder ' : ' ') + o.jalan + ' [' + t.i + ' "' + t.teks + '" -> ' + t.href + ']';
      if (o.hanya && !o.hanya.test(t.href)) continue;
      const kunci = t.i + '|' + t.href;
      try {
        await k.page.goto('about:blank'); await k.page.goto(alamat); await siap(k.page);
        await k.page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        const el = k.page.locator('a[href]').nth(t.i);
        if ((await el.getAttribute('href')) !== t.href) { catat('klik', 'urutan tautan berubah antarmuatan'); continue; }
        if (t.menu) {
          const tombol = k.page.locator('#menu-btn');
          if (!(await tombol.isVisible())) { tersembunyi.add(kunci); continue; }
          await tombol.click(); await el.waitFor({ state: 'visible', timeout: 4000 });
        }
        if (t.lipat) {
          const judul = el.locator('xpath=ancestor::details[1]/summary');
          await tenang(k.page, judul); await judul.click(); await el.waitFor({ state: 'visible', timeout: 4000 });
        }
        if (!t.skip && !(await el.isVisible())) { tersembunyi.add(kunci); continue; }
        if (!t.skip) await tenang(k.page, el);
        const mau = new URL(t.penuh);
        if (mau.origin !== new URL(k.dasar).origin) { catat('klik', 'menuju luar situs'); continue; }
        if (o.subfolder && !mau.pathname.startsWith('/neruvia/')) { catat('klik', 'keluar dari subfolder: ' + mau.pathname); continue; }
        const dok = [];
        const dengar = (r) => { if (r.request().isNavigationRequest() && r.frame() === k.page.mainFrame()) dok.push(r.status()); };
        k.page.on('response', dengar);
        try {
          if (t.skip) {
            let fokus = false;
            for (let n = 0; n < 4 && !fokus; n++) { await k.page.keyboard.press('Tab'); fokus = await el.evaluate((a) => a === document.activeElement); }
            if (!fokus) { catat('klik', 'tautan lompat tidak terjangkau dengan Tab'); continue; }
            await k.page.keyboard.press('Enter');
          } else if (o.lebar <= 768) await el.tap({ timeout: 5000 });
          else await el.click({ timeout: 5000 });
          const cocok = (u) => { const a = new URL(u); const p = (x) => x.replace(/\/(belajar|admin)$/, '/$1/'); return p(a.pathname) === p(mau.pathname) && a.search === mau.search && (a.hash === mau.hash || (mau.hash === '' && a.hash === '')); };
          await k.page.waitForURL((u) => cocok(u.href), { timeout: 6000, waitUntil: 'load' });
          await siap(k.page);
          if (dok.some((s) => s >= 400)) catat('klik', 'tujuan menjawab ' + dok.join(','));
          if (!t.href.startsWith('#') && /\/belajar\/pelajaran\.html$/.test(mau.pathname) && await k.page.locator('main > .empty').count()) catat('klik', 'pelajaran tujuan gagal tampil');
          if (mau.hash.length > 1) {
            const j = await jangkarTampak(k.page, mau.hash.slice(1));
            if (!j.ok) catat('jangkar', 'tujuan ' + mau.hash + ' ' + j.ket);
            if (o.foto && !diklik.has(mau.hash)) { diklik.add(mau.hash); await k.page.waitForTimeout(900); await k.page.screenshot({ path: join(o.foto, nama(o, 'jangkar-' + mau.hash.slice(1))) }); }
          }
          tautan++;
        } finally { k.page.off('response', dengar); }
      } catch (e) { catat('klik', 'tidak sampai: ' + String(e.message).split('\n')[0].slice(0, 160)); }
    }
    return { temuan, info, diklik: tautan, jumlah: semua.length, tersembunyi: [...tersembunyi], semua };
  } catch (e) { catat('muat', String(e.message).split('\n')[0].slice(0, 160)); return { temuan, info, diklik: tautan, jumlah: 0, tersembunyi: [], semua: [] }; }
  finally { await k.tutup(); }
}
const nama = (o, apa) => (o.lebar + (o.subfolder ? '-sub' : '') + '-' + o.jalan.replace(/[^A-Za-z0-9]+/g, '_') + '-' + apa.replace(/[^A-Za-z0-9-]+/g, '_') + '.png');

/* berjalan lewat "Berikutnya" sampai pelajaran terakhir lalu "Sebelumnya" sampai pertama; urutan harus sama dengan kursus.json */
async function jalanPelajaran(br, o, urut) {
  const temuan = []; const info = { akarSebelumTulisUlang: 0 }; let label = o.lebar + (o.subfolder ? ' subfolder' : '') + ' jalan pelajaran';
  const catat = (jenis, ket) => temuan.push({ jenis, ket: label + ': ' + ket });
  const k = await konteks(br, { ...o, catat, info }); let langkah = 0;
  const idKini = () => new URL(k.page.url()).searchParams.get('id');
  try {
    await k.page.goto(k.dasar + '/belajar/pelajaran.html?id=' + urut[0]); await siap(k.page);
    for (const arah of ['maju', 'mundur']) {
      const daftar = arah === 'maju' ? urut : [...urut].reverse();
      for (let n = 0; n < daftar.length; n++) {
        label = o.lebar + (o.subfolder ? ' subfolder' : '') + ' ' + arah + ' ' + daftar[n];
        if (idKini() !== daftar[n]) { catat('jalan', 'berada di ' + idKini()); return { temuan, langkah }; }
        if (await k.page.locator('main > .empty').count()) { catat('jalan', 'pelajaran gagal tampil'); return { temuan, langkah }; }
        const [sebelum, sesudah] = [k.page.locator('.nav2 a').nth(0), k.page.locator('.nav2 a').nth(1)];
        await sesudah.waitFor({ state: 'visible', timeout: 8000 });
        const ujung = n === daftar.length - 1;
        const tombol = arah === 'maju' ? sesudah : sebelum;
        if (ujung) {
          if (await tombol.getAttribute('href') !== null) catat('jalan', 'ujung daftar masih bertaut');
          break;
        }
        if (o.lebar <= 768) await tombol.tap({ timeout: 5000 }); else await tombol.click({ timeout: 5000 });
        await k.page.waitForURL((u) => u.searchParams.get('id') === daftar[n + 1], { timeout: 6000 }); await siap(k.page); langkah++;
      }
    }
  } catch (e) { catat('jalan', String(e.message).split('\n')[0].slice(0, 160)); }
  finally { await k.tutup(); }
  return { temuan, langkah };
}

/* Posisi pendaratan tautan jangkar landing: puncak bagian tujuan harus jatuh di puncak layar, dari mana pun diklik.
   Mengembalikan satu baris per kombinasi lebar, gerak, titik awal, dan tujuan; "selisih" dalam px (0 = tepat). */
export const TUJUAN = ['jalur-d', 'level-d', 'modul-d', 'faq-d', 'waitlist-d'];
export async function ukurLompatan({ chromium, akar, situs, lebar = LEBAR, gerak = ['no-preference', 'reduce'], awal = ['atas', 'bawah', 'alamat'], tujuan = TUJUAN }) {
  const br = await chromium.launch(); const server = await nyalakan(akar, situs);
  try {
    const kombinasi = lebar.flatMap((l) => gerak.map((g) => [l, g]));
    const hasil = await Promise.all(kombinasi.map(async ([l, g]) => {
      const ctx = await br.newContext({ ...opsiLayar(l), reducedMotion: g }); const page = await ctx.newPage(); const baris = [];
      await ctx.route('**/*', (r) => (r.request().url().startsWith(server.dasar + '/') ? r.continue() : r.abort()));
      const diam = () => gulirDiam(page);
      for (const mulai of awal) for (const t of mulai === 'bawah-footer' ? ['level-d'] : tujuan) {
        await page.goto('about:blank');
        await page.goto(server.dasar + (mulai === 'alamat' ? '/#' + t : '/'), { waitUntil: 'load' });
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        if (mulai !== 'alamat') {
          if (mulai !== 'atas') { await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await diam(); }
          let el;
          if (mulai === 'bawah-footer') el = page.locator('footer a[href="#' + t + '"]').first();
          else if (t === 'waitlist-d') el = page.locator('#nav a.cta');
          else if (l <= 900) { await page.locator('#menu-btn').click(); el = page.locator('#menu a[href="#' + t + '"]'); await el.waitFor({ state: 'visible', timeout: 4000 }); }
          else el = page.locator('#nav nav a[href="#' + t + '"]');
          if (l <= 768) await el.tap({ timeout: 5000 }); else await el.click({ timeout: 5000 });
        }
        await diam();
        const u = await page.evaluate((id) => ({ selisih: Math.round(document.getElementById(id).getBoundingClientRect().top), sisa: Math.round(document.documentElement.scrollHeight - innerHeight - scrollY) }), t);
        baris.push({ lebar: l, gerak: g, awal: mulai, tujuan: t, selisih: u.selisih, tepat: Math.abs(u.selisih) <= 4 || (u.selisih > 0 && u.sisa <= 2) });
      }
      await ctx.close(); return baris;
    }));
    return hasil.flat();
  } finally { await br.close(); await server.tutup(); }
}

export async function ujiBrowser({ chromium, akar, cek }) {
  console.log('== Browser ==');
  const foto = process.env.NV_FOTO || null; if (foto) mkdirSync(foto, { recursive: true });
  const kursus = JSON.parse(readFileSync(join(akar, 'content', 'kursus.json'), 'utf8'));
  const urut = kursus.level.flatMap((l) => l.modul.flatMap((m) => m.pelajaran.map((p) => p.id)));
  const benih = ['/', '/belajar/', '/belajar/pelajaran.html?id=' + urut[0], '/belajar/pelajaran.html', '/belajar/pelajaran.html?id=tidak-ada', '/kebijakan-privasi.html', '/terima-kasih.html', '/admin/', '/halaman-yang-tidak-ada', '/halaman-yang-tidak-ada/dalam/sekali'];
  const br = await chromium.launch();
  try {
    const putaran = [...LEBAR.map((lebar) => ({ lebar, subfolder: false })), { lebar: 390, subfolder: true }, { lebar: 1440, subfolder: true }];
    const hasil = await Promise.all(putaran.map(async (r) => {
      const halaman = [];
      for (const jalan of benih) halaman.push({ jalan, ...(await jelajahHalaman(br, { akar, ...r, jalan, foto })) });
      return { ...r, halaman, pelajaran: await jalanPelajaran(br, { akar, ...r }, urut) };
    }));
    const lompat = await ukurLompatan({ chromium, akar, awal: ['atas', 'bawah', 'bawah-footer', 'alamat'] });
    const meleset = lompat.filter((x) => !x.tepat);
    cek(lompat.length === 96 && meleset.length === 0, 'pendaratan jangkar landing: ' + meleset.length + ' dari ' + lompat.length + ' meleset');
    for (const x of meleset) console.log(`    ${x.lebar} ${x.gerak} dari ${x.awal} ke #${x.tujuan}: selisih ${x.selisih} px`);
    console.log(`  ${lompat.length} lompatan jangkar landing, selisih terbesar ${Math.max(...lompat.map((x) => Math.abs(x.selisih)))} px`);
    const tampak = new Map();
    for (const r of hasil) {
      const L = r.lebar + (r.subfolder ? ' subfolder' : '');
      const temuan = [...r.halaman.flatMap((h) => h.temuan), ...r.pelajaran.temuan];
      const unik = [...new Set(temuan.map((t) => t.jenis + ' | ' + t.ket))];
      cek(unik.length === 0, L + ': ' + unik.length + ' temuan');
      for (const u of unik.slice(0, 60)) console.log('    ' + u);
      const jml = r.halaman.reduce((n, h) => n + h.jumlah, 0), klik = r.halaman.reduce((n, h) => n + h.diklik, 0), sembunyi = r.halaman.reduce((n, h) => n + h.tersembunyi.length, 0);
      const akarAwal = r.halaman.reduce((n, h) => n + h.info.akarSebelumTulisUlang, 0);
      console.log(`  ${L}: ${benih.length} halaman, ${jml} tautan, ${klik} diklik sampai tujuan, ${sembunyi} tidak tampil di lebar ini, ${r.pelajaran.langkah} langkah antarpelajaran` + (r.subfolder ? `, ${akarAwal} permintaan /assets sebelum 404 menulis ulang (diketahui)` : ''));
      cek(r.pelajaran.langkah === 2 * (urut.length - 1), L + ': langkah antarpelajaran ' + r.pelajaran.langkah + ', seharusnya ' + 2 * (urut.length - 1));
      /* penjaga agar penjelajah tidak diam-diam tidak memeriksa apa pun */
      const h = (j) => r.halaman.find((x) => x.jalan === j);
      cek(h('/').jumlah >= 18 && h('/belajar/').jumlah >= urut.length + 2 && h('/kebijakan-privasi.html').jumlah >= 12 && h('/halaman-yang-tidak-ada').jumlah >= 4, L + ': tautan yang ditemukan terlalu sedikit');
      cek(klik + sembunyi === jml || unik.length > 0, L + ': ada tautan yang tidak diklik tanpa catatan');
      for (const x of r.halaman) for (const t of x.semua) { const k = x.jalan + '|' + t.i + '|' + t.href.replace(/^\/neruvia\//, '/'); tampak.set(k, tampak.get(k) || !x.tersembunyi.includes(t.i + '|' + t.href)); }
    }
    const takPernah = [...tampak].filter(([, v]) => !v).map(([k]) => k);
    cek(takPernah.length === 0, 'tautan yang tidak pernah tampil di lebar mana pun: ' + takPernah.join('; '));

    /* kontrol negatif: tiap kerusakan sengaja harus ditemukan oleh penjelajah yang sama */
    const privasi = 'kebijakan-privasi.html';
    const sisip = (isi) => ({ [privasi]: ['</body>', isi + '</body>'] });
    const kontrol = [
      ['tautan ke folder salah', { ubah: { 'index.html': ['href="belajar/"', 'href="belajarx/"'] } }, '/', 390, /belajarx/, ['klik', 'status']],
      ['jangkar disembunyikan di layar sempit', { tanpaCsp: true, ubah: sisip('<style>@media(max-width:700px){#hak{display:none}}</style>') }, '/' + privasi, 390, /#hak$/, ['jangkar']],
      ['jangkar tertutup lapisan', { tanpaCsp: true, ubah: sisip('<script>addEventListener("click",function(){var d=document.createElement("div");d.style.cssText="position:fixed;inset:0;z-index:999999;background:#000";document.body.appendChild(d)},true)</script>') }, '/' + privasi, 1440, /#hak$/, ['jangkar']],
      ['jangkar mendarat di luar layar', { tanpaCsp: true, ubah: sisip('<style>#data{scroll-margin-top:-3000px}</style>') }, '/' + privasi, 390, /#data$/, ['jangkar']],
      ['tautan tertutup lapisan', { tanpaCsp: true, ubah: sisip('<div style="position:fixed;inset:0;z-index:99999"></div>') }, '/' + privasi, 1440, /^index\.html$/, ['klik']],
      ['klik dibatalkan skrip', { tanpaCsp: true, ubah: sisip('<script>addEventListener("click",function(e){e.preventDefault()},true)</script>') }, '/' + privasi, 390, /#data$/, ['klik']],
      ['gambar hilang', { tanpaCsp: true, ubah: sisip('<img src="hilang.png" alt="x" width="20" height="20">') }, '/' + privasi, 390, /^$/, ['status', 'sumber', 'gambar']],
      ['calon srcset hilang', { ubah: { 'index.html': ['neru-768.webp 768w', 'neru-769.webp 768w'] } }, '/', 390, /^$/, ['sumber', 'status']],
      ['sumber pihak ketiga', { tanpaCsp: true, ubah: sisip('<img src="https://pihak-ketiga.invalid/p.png" alt="">') }, '/' + privasi, 390, /^$/, ['luar']],
      ['sumber pihak ketiga ditahan CSP', { ubah: { [privasi]: ['</main>', '<img src="https://pihak-ketiga.invalid/p.png" alt=""></main>'] } }, '/' + privasi, 390, /^$/, ['csp']],
      ['404 di subfolder tanpa tulis ulang', { ubah: { '404.html': ['\\.github\\.io$', '\\.tidak-cocok$'] }, tanpaCsp: true }, '/halaman-yang-tidak-ada', 390, /^\/$/, ['klik', 'status'], true]
    ];
    for (const [judul, situs, jalan, lebar, hanya, harus, subfolder] of kontrol) {
      const r = await jelajahHalaman(br, { akar, situs, jalan, lebar, hanya, subfolder: !!subfolder, tanpaSumber: !/srcset|gambar/.test(judul) });
      const jenis = new Set(r.temuan.map((t) => t.jenis));
      cek(harus.some((j) => jenis.has(j)) && !jenis.has('muat'), 'kontrol "' + judul + '" tidak terdeteksi (' + [...jenis].join(',') + ')');
    }
    {
      const r = await jalanPelajaran(br, { akar, lebar: 390, subfolder: false, situs: { tanpaCsp: true, ubah: { 'belajar/pelajaran.html': ["a.href='pelajaran.html?id='+encodeURIComponent(x.p.id);a.title", "a.href='pelajaran.html?id='+encodeURIComponent(x.p.id)+'x';a.title"] } } }, urut);
      cek(r.temuan.some((t) => t.jenis === 'jalan'), 'kontrol "tombol pelajaran berikutnya salah" tidak terdeteksi');
    }
    {
      const r = await ukurLompatan({ chromium, akar, lebar: [390], gerak: ['no-preference'], awal: ['bawah-footer'], situs: { tanpaCsp: true, ubah: { 'index.html': ["if(t&&t.classList.contains('recede')) t.style.setProperty('--ty','0px');", ''] } } });
      cek(r.length === 1 && !r[0].tepat && r[0].selisih < -40, 'kontrol "perbaikan pendaratan jangkar dicabut" tidak terdeteksi (' + JSON.stringify(r) + ')');
    }
    console.log('  ' + (kontrol.length + 2) + ' kontrol negatif browser');
  } finally { await br.close(); }
}
