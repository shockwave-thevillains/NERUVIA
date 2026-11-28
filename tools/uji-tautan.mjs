#!/usr/bin/env node
/* Uji tautan (kegiatan D2). Hanya membaca; tidak mengubah berkas dan tidak pernah membuka alamat di luar mesin ini.
   Pakai:
     node tools/uji-tautan.mjs                 statis (repo), uji mandiri, lalu browser (390, 768, 1440; beberapa menit)
     node tools/uji-tautan.mjs --cepat         tanpa browser (sekitar 1 detik)
     node tools/uji-tautan.mjs --ref origin/main   periksa statis isi sebuah ref git, mis. branch yang tayang (hanya membaca)
     node tools/uji-tautan.mjs --luar          daftar tautan eksternal di dokumen dan konten beserta catatan verifikasinya
   Kode keluar 0 lulus, 1 gagal, 2 lulus tetapi Playwright tidak ada.

   Kode temuan:
     E01 tautan atau sumber kosong, atau href "#"          E02 karakter kendali, bidi, atau garis miring terbalik
     E03 skema berbahaya (javascript:, data:, file:, ...)   E04 alamat protokol-relatif (//host)
     E05 http:// tanpa TLS                                  E06 sumber daya pihak ketiga di halaman
     E07 tautan atau form ke luar situs di halaman          E08 mailto:/tel: (kontak tampil)
     E09 alamat luar janggal (kredensial, IP, localhost, punycode, tidak bisa diurai)
     E10 jalur berawalan "/" di luar 404.html (rusak di subfolder GitHub Pages)
     E11 jalur relatif di 404.html (rusak di alamat bertingkat)
     E12 jalur keluar dari akar situs                       E13 berkas tujuan tidak ada
     E14 beda huruf besar/kecil (404 di server peka huruf)  E15 folder tanpa index.html
     E16 tujuan dikecualikan .vercelignore                  E17 jangkar tidak ada di halaman tujuan
     E18 id tujuan jangkar ganda                            E19 id pelajaran tidak ada di kursus.json
     E20 target="_blank" tanpa rel="noopener"               E21 elemen <base>
     E22 pengodean persen rusak atau menyamarkan jalur      E24 aria-controls/labelledby/for menunjuk id yang tidak ada
     E25 vercel.json menunjuk halaman yang tidak ada        E26 robots.txt/sitemap.xml menunjuk berkas yang tidak ada
     E27 tautan relatif rusak di dokumen Markdown           E28 pelajaran berisi tanpa berkas, atau berkas tanpa pelajaran
     E29 tautan ke folder tanpa garis miring penutup */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, dirname, extname, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BERKAS_VERIFIKASI = 'docs/loop/D2-tautan-luar.json';

/* ---------- sumber berkas ---------- */
const git = (akar, arg) => execFileSync('git', arg, { cwd: akar, maxBuffer: 64 * 1024 * 1024 });
export function sumberDisk(akar) {
  const daftar = git(akar, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']).toString('utf8').split('\0').filter((p) => p && existsSync(join(akar, p)));
  return { berkas: new Set(daftar), baca: (p) => readFileSync(join(akar, p), 'utf8') };
}
export function sumberRef(akar, ref) {
  if (!/^[A-Za-z0-9_][A-Za-z0-9._\/-]*$/.test(ref)) throw new Error('nama ref tidak sah');
  const daftar = git(akar, ['ls-tree', '-r', '-z', '--name-only', ref, '--']).toString('utf8').split('\0').filter(Boolean);
  return { berkas: new Set(daftar), baca: (p) => git(akar, ['show', ref + ':' + p]).toString('utf8') };
}
export const sumberPeta = (o) => ({ berkas: new Set(Object.keys(o)), baca: (p) => { if (!Object.hasOwn(o, p)) throw new Error('tidak ada: ' + p); return o[p]; } });

/* ---------- pemindai HTML linear ---------- */
const ENTITAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', colon: ':', sol: '/', bsol: '\\', period: '.', Tab: '\t', NewLine: '\n', num: '#', quest: '?', percnt: '%', lpar: '(', rpar: ')' };
export const dekode = (s) => s.replace(/&(#[xX][0-9a-fA-F]{1,8};?|#[0-9]{1,8};?|[A-Za-z]{2,10};)/g, (asal, k) => {
  if (k[0] === '#') { const n = /^#[xX]/.test(k) ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '\ufffd'; }
  const nama = k.slice(0, -1); return Object.hasOwn(ENTITAS, nama) ? ENTITAS[nama] : asal;
});
export function pindaiHtml(html) {
  const tag = [], skrip = [], gaya = []; const n = html.length; let i = 0;
  const spasi = (c) => c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === '\f';
  while (i < n) {
    const a = html.indexOf('<', i); if (a < 0) break;
    if (html.startsWith('<!--', a)) { const e = html.indexOf('-->', a + 4); i = e < 0 ? n : e + 3; continue; }
    const m = /^[a-zA-Z][a-zA-Z0-9-]{0,40}/.exec(html.slice(a + 1, a + 42));
    if (!m) { if (html[a + 1] === '!' || html[a + 1] === '/') { const e = html.indexOf('>', a + 1); i = e < 0 ? n : e + 1; } else i = a + 1; continue; }
    const nama = m[0].toLowerCase(); let j = a + 1 + m[0].length; const attr = new Map();
    while (j < n && html[j] !== '>') {
      if (spasi(html[j]) || html[j] === '/') { j++; continue; }
      let k = j + 1; while (k < n && !spasi(html[k]) && html[k] !== '=' && html[k] !== '>' && html[k] !== '/') k++;
      const kunci = html.slice(j, k).toLowerCase(); let nilai = ''; j = k;
      while (j < n && spasi(html[j])) j++;
      if (html[j] === '=') {
        j++; while (j < n && spasi(html[j])) j++;
        const q = html[j];
        if (q === '"' || q === "'") { const e = html.indexOf(q, j + 1); nilai = html.slice(j + 1, e < 0 ? n : e); j = e < 0 ? n : e + 1; }
        else { let e = j; while (e < n && !spasi(html[e]) && html[e] !== '>') e++; nilai = html.slice(j, e); j = e; }
      }
      if (!attr.has(kunci)) attr.set(kunci, dekode(nilai));
    }
    tag.push({ nama, attr, pos: a }); i = j + 1;
    if (nama === 'script' || nama === 'style' || nama === 'textarea' || nama === 'title') {
      const re = new RegExp('</' + nama + '(?=[\\s/>])', 'ig'); re.lastIndex = i; const t = re.exec(html); const ujung = t ? t.index : n;
      if (nama === 'script') skrip.push(html.slice(i, ujung)); if (nama === 'style') gaya.push(html.slice(i, ujung));
      i = ujung;
    }
  }
  return { tag, skrip, gaya };
}
export function urlCss(css) {
  const bersih = css.replace(/\/\*[\s\S]*?(\*\/|$)/g, ''); const h = [];
  for (const m of bersih.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"'()\s]*))\s*\)/gi)) h.push(m[1] ?? m[2] ?? m[3] ?? '');
  for (const m of bersih.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)) h.push(m[1] ?? m[2]);
  return h;
}
/* teks dalam tanda kutip yang seluruhnya berupa jalur berkas lokal. Bila teks itu disambung dengan "+" di belakangnya,
   query dan jangkarnya belum lengkap: hanya berkasnya yang diperiksa (alamat rakitan diklik lewat browser). */
export function jalurJs(js) {
  const h = [];
  const spasi = /\s*/y;
  for (const m of js.matchAll(/(['"`])((?:\/|(?:\.\.?\/){1,8})?[A-Za-z0-9_-]{1,80}(?:[\/.][A-Za-z0-9_-]{1,80}){0,12}\.(?:html|json|js|css|webp|avif|png|svg|jpg|woff2)(?:[?#][^'"`\s]{0,200})?)\1/g)) {
    spasi.lastIndex = m.index + m[0].length; spasi.exec(js);
    const sambung = js[spasi.lastIndex] === '+';
    h.push({ u: sambung ? m[2].split(/[?#]/)[0] : m[2], sambung });
  }
  return h;
}

/* ---------- klasifikasi dan penyelesaian alamat ---------- */
const KENDALI = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\\]/;
export function golongkan(nilai) {
  const pangkas = nilai.replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');
  const kotor = KENDALI.test(pangkas);
  const s = pangkas.replace(/[\t\n\r]/g, '');
  if (s === '' || s === '#') return { jenis: 'kosong', s, kotor };
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(s);
  if (m) {
    const skema = m[1].toLowerCase();
    if (skema === 'http' || skema === 'https') return { jenis: 'luar', skema, s, kotor };
    if (skema === 'mailto' || skema === 'tel' || skema === 'sms') return { jenis: 'kontak', skema, s, kotor };
    return { jenis: skema === 'data' ? 'data' : 'bahaya', skema, s, kotor };
  }
  if (/^[\/\\]{2}/.test(s)) return { jenis: 'protokol', s, kotor };
  return { jenis: 'lokal', s, kotor };
}
export function luarJanggal(s) {
  let u; try { u = new URL(s); } catch { return 'tidak bisa diurai'; }
  if (u.username || u.password) return 'memuat kredensial';
  const h = u.hostname.toLowerCase();
  if (/^\[|^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return 'alamat IP';
  if (h === 'localhost' || /\.(localhost|local|internal)$/.test(h)) return 'host lokal';
  if (h.split('.').some((l) => l.startsWith('xn--'))) return 'punycode (bisa menyamar)';
  if (!h.includes('.') || /\.\.|^[-.]|[-.]$/.test(h)) return 'nama host tidak lengkap';
  return null;
}
function polaAbaikan(teks) {
  return teks.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const p = l.replace(/^\//, '').replace(/\/$/, '');
    return new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, '[^/]*') + '($|/)');
  });
}

export function periksa(sumber) {
  const temuan = []; const hitung = { halaman: 0, rujukan: 0, lokal: 0, jangkar: 0, luar: 0, js: 0, css: 0, aria: 0, markdown: 0, pelajaran: 0 };
  const lapor = (kode, berkas, nilai, ket) => temuan.push({ kode, berkas, nilai: String(nilai).slice(0, 160), ket: ket || '' });
  const F = sumber.berkas;
  const baca = (p) => { try { return sumber.baca(p); } catch { return ''; } };
  const huruf = new Map([...F].map((p) => [p.toLowerCase(), p]));
  const folder = new Set(); for (const p of F) { let d = p; while (d.includes('/')) { d = d.slice(0, d.lastIndexOf('/')); folder.add(d); } }
  const abaikan = F.has('.vercelignore') ? polaAbaikan(baca('.vercelignore')) : [];
  const diabaikan = (p) => abaikan.some((r) => r.test(p));

  const html = [...F].filter((p) => p.endsWith('.html') && !p.startsWith('docs/')).sort();
  const hal = new Map(html.map((p) => [p, pindaiHtml(baca(p))]));
  hitung.halaman = html.length;
  const idHal = new Map();
  for (const [p, h] of hal) {
    const ids = new Map();
    for (const t of h.tag) { const v = t.attr.get('id') ?? (t.nama === 'a' ? t.attr.get('name') : undefined); if (v) ids.set(v, (ids.get(v) || 0) + 1); }
    idHal.set(p, ids);
  }
  let idPelajaran = null, kursus = null;
  if (F.has('content/kursus.json')) {
    try {
      kursus = JSON.parse(baca('content/kursus.json'));
      idPelajaran = new Map();
      for (const l of kursus.level) for (const m of l.modul || []) for (const p of m.pelajaran || []) idPelajaran.set(p.id, p.isi);
    } catch { lapor('E28', 'content/kursus.json', '', 'tidak bisa diurai'); }
  }

  /* menyelesaikan satu jalur lokal terhadap berkas dasar; mengembalikan berkas tujuan atau null */
  function tuju(dari, dasar, s, asal, sambung) {
    const iH = s.indexOf('#'); const frag = iH >= 0 ? s.slice(iH + 1) : null; let sisa = iH >= 0 ? s.slice(0, iH) : s;
    const iQ = sisa.indexOf('?'); const query = iQ >= 0 ? sisa.slice(iQ + 1) : null; sisa = iQ >= 0 ? sisa.slice(0, iQ) : sisa;
    let target = dasar;
    if (sisa !== '') {
      if (sisa.startsWith('/')) { if (dari !== '404.html') lapor('E10', dari, asal); }
      else if (dari === '404.html') lapor('E11', dari, asal);
      const tumpuk = sisa.startsWith('/') ? [] : dasar.split('/').slice(0, -1);
      let akhirFolder = false;
      for (const mentah of sisa.split('/')) {
        let seg; try { seg = decodeURIComponent(mentah); } catch { lapor('E22', dari, asal, 'persen rusak'); return null; }
        if (seg !== mentah && (/[\/\\\u0000]/.test(seg) || seg === '.' || seg === '..')) { lapor('E22', dari, asal, 'jalur disamarkan'); return null; }
        akhirFolder = seg === '' || seg === '.' || seg === '..';
        if (seg === '' || seg === '.') continue;
        if (seg === '..') { if (!tumpuk.length) { lapor('E12', dari, asal); return null; } tumpuk.pop(); continue; }
        tumpuk.push(seg);
      }
      target = tumpuk.join('/');
      if (target === '') target = 'index.html';
      else if (folder.has(target) && !F.has(target)) {
        if (!akhirFolder) lapor('E29', dari, asal);
        target += '/index.html';
        if (!F.has(target)) { lapor('E15', dari, asal); return null; }
      } else if (akhirFolder) target += '/index.html';
      if (!F.has(target)) {
        const lain = huruf.get(target.toLowerCase());
        lapor(lain ? 'E14' : 'E13', dari, asal, lain ? 'yang ada: ' + lain : 'dicari: ' + target); return null;
      }
      if (diabaikan(target)) lapor('E16', dari, asal, target);
    }
    if (frag !== null && frag !== '' && hal.has(target)) {
      hitung.jangkar++;
      let f = frag; try { f = decodeURIComponent(frag); } catch { lapor('E22', dari, asal, 'persen rusak di jangkar'); }
      const jml = idHal.get(target).get(f) || 0;
      if (!jml) lapor('E17', dari, asal, '#' + f + ' di ' + target);
      else if (jml > 1) lapor('E18', dari, asal, '#' + f + ' di ' + target);
    }
    if (target === 'belajar/pelajaran.html' && sisa !== '' && idPelajaran && !sambung) {
      const id = new URLSearchParams(query || '').get('id');
      if (!id || !idPelajaran.has(id)) lapor('E19', dari, asal, 'id=' + id);
    }
    return target;
  }
  /* satu rujukan: jenis 'navigasi' (a, area, form), 'sumber' (img, script, link, ...), 'gambar' (boleh data:), 'js', 'css' */
  function rujuk(dari, dasar, nilai, jenis, sambung) {
    hitung.rujukan++;
    const g = golongkan(nilai);
    if (g.kotor) lapor('E02', dari, JSON.stringify(nilai));
    if (g.jenis === 'kosong') return lapor('E01', dari, nilai);
    if (g.jenis === 'bahaya') return lapor('E03', dari, nilai);
    if (g.jenis === 'data') { if (jenis !== 'gambar' && jenis !== 'css') lapor('E03', dari, nilai); return; }
    if (g.jenis === 'kontak') return lapor('E08', dari, nilai);
    if (g.jenis === 'protokol') return lapor('E04', dari, nilai);
    if (g.jenis === 'luar') {
      hitung.luar++;
      if (g.skema === 'http') lapor('E05', dari, nilai);
      const j = luarJanggal(g.s); if (j) lapor('E09', dari, nilai, j);
      return lapor(jenis === 'navigasi' ? 'E07' : 'E06', dari, nilai);
    }
    hitung.lokal++;
    tuju(dari, dasar, g.s, nilai, sambung);
  }

  const jsDipakai = new Map(); /* berkas js -> halaman yang memuatnya */
  const cssDipakai = new Set();
  for (const [p, h] of hal) {
    for (const t of h.tag) {
      const A = t.attr, ada = (k) => A.has(k);
      if (t.nama === 'base') lapor('E21', p, A.get('href') || '');
      if ((t.nama === 'a' || t.nama === 'area') && ada('href')) {
        rujuk(p, p, A.get('href'), 'navigasi');
        if ((A.get('target') || '').toLowerCase() === '_blank' && !/\b(noopener|noreferrer)\b/i.test(A.get('rel') || '')) lapor('E20', p, A.get('href'));
      }
      if (t.nama === 'form' && ada('action')) rujuk(p, p, A.get('action'), 'navigasi');
      if (ada('formaction')) rujuk(p, p, A.get('formaction'), 'navigasi');
      if (t.nama === 'link' && ada('href')) {
        rujuk(p, p, A.get('href'), 'sumber');
        if (/\bstylesheet\b/i.test(A.get('rel') || '')) { const g = golongkan(A.get('href')); if (g.jenis === 'lokal') cssDipakai.add(posix.normalize(posix.join(g.s.startsWith('/') ? '' : posix.dirname(p), g.s.split(/[?#]/)[0])).replace(/^\//, '')); }
      }
      for (const k of ['src', 'poster', 'data', 'xlink:href', 'background']) {
        if (!ada(k) || (k === 'data' && t.nama !== 'object')) continue;
        rujuk(p, p, A.get(k), /^(img|source|image)$/.test(t.nama) || k === 'poster' ? 'gambar' : 'sumber');
        if (t.nama === 'script' && k === 'src') { const g = golongkan(A.get(k)); if (g.jenis === 'lokal') { const f = posix.normalize(posix.join(g.s.startsWith('/') ? '' : posix.dirname(p), g.s.split(/[?#]/)[0])).replace(/^\//, ''); if (!jsDipakai.has(f)) jsDipakai.set(f, new Set()); jsDipakai.get(f).add(p); } }
      }
      if (t.nama === 'use' && ada('href')) rujuk(p, p, A.get('href'), 'sumber');
      for (const k of ['srcset', 'imagesrcset']) if (ada(k)) {
        const calon = A.get(k).split(/,(?=\s)|,(?=[^\s,]+\s+\d)/).map((x) => x.trim());
        for (const c of calon) { const bagian = c.split(/\s+/); if (!c || bagian.length > 2 || (bagian[1] && !/^\d+(\.\d+)?[wx]$/.test(bagian[1]))) lapor('E01', p, c, 'calon srcset rusak'); else rujuk(p, p, bagian[0], 'gambar'); }
      }
      if (t.nama === 'meta') {
        if (/^(og:(image|url)|twitter:image)$/i.test(A.get('property') || A.get('name') || '') && golongkan(A.get('content') || '').jenis !== 'luar') lapor('E01', p, A.get('content') || '', 'meta bagikan harus alamat https penuh');
        if (/^refresh$/i.test(A.get('http-equiv') || '')) { const m = /url\s*=\s*['"]?([^'"]*)/i.exec(A.get('content') || ''); if (m) rujuk(p, p, m[1], 'navigasi'); }
      }
      if (ada('style')) for (const u of urlCss(A.get('style'))) { hitung.css++; rujuk(p, p, u, 'css'); }
      for (const k of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-owns', 'aria-activedescendant', 'for', 'list', 'headers', 'form']) {
        if (!ada(k) || (k === 'for' && t.nama !== 'label' && t.nama !== 'output') || (k === 'form' && !/^(button|input|select|textarea)$/.test(t.nama))) continue;
        for (const id of A.get(k).split(/\s+/).filter(Boolean)) { hitung.aria++; if (!idHal.get(p).has(id)) lapor('E24', p, k + '="' + id + '"'); }
      }
    }
    for (const css of h.gaya) for (const u of urlCss(css)) { hitung.css++; if (!u.startsWith('#')) rujuk(p, p, u, 'css'); }
    for (const js of h.skrip) for (const x of jalurJs(js)) { hitung.js++; rujuk(p, p, x.u, 'js', x.sambung); }
  }
  for (const f of cssDipakai) if (F.has(f)) for (const u of urlCss(baca(f))) { hitung.css++; if (!u.startsWith('#')) rujuk(f, f, u, 'css'); }
  /* di berkas .js terpisah, alamat diselesaikan terhadap halaman yang memuatnya */
  for (const [f, halaman] of jsDipakai) if (F.has(f) && !f.startsWith('assets/vendor/')) for (const p of halaman) for (const x of jalurJs(baca(f))) { hitung.js++; rujuk(p, p, x.u, 'js', x.sambung); }

  if (F.has('vercel.json')) {
    let v = null; try { v = JSON.parse(baca('vercel.json')); } catch { lapor('E25', 'vercel.json', '', 'tidak bisa diurai'); }
    const adaJalur = (s) => { const t = s.replace(/^\//, ''); return t === '' ? F.has('index.html') : F.has(t) || F.has(t.replace(/\/$/, '') + '/index.html'); };
    for (const r of v?.redirects || []) { if (!adaJalur(String(r.destination))) lapor('E25', 'vercel.json', r.destination, 'tujuan pengalihan'); if (!adaJalur(String(r.source))) lapor('E25', 'vercel.json', r.source, 'sumber pengalihan'); }
    for (const x of v?.headers || []) if (!/[(*:]/.test(x.source) && !adaJalur(x.source)) lapor('E25', 'vercel.json', x.source, 'aturan header');
  }
  const petaAlamat = [];
  if (F.has('robots.txt')) for (const m of baca('robots.txt').matchAll(/^\s*sitemap:\s*(\S+)/gim)) petaAlamat.push(['robots.txt', m[1]]);
  if (F.has('sitemap.xml')) for (const m of baca('sitemap.xml').matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/gi)) petaAlamat.push(['sitemap.xml', dekode(m[1])]);
  for (const [f, a] of petaAlamat) {
    let u; try { u = new URL(a); } catch { lapor('E26', f, a, 'bukan alamat penuh'); continue; }
    if (u.protocol !== 'https:') lapor('E05', f, a);
    const t = u.pathname.replace(/^\//, '');
    /* situs bisa berada di subfolder: cocokkan akhiran jalur dengan berkas yang ada */
    const bagian = t.split('/'); let cocok = false;
    for (let k = 0; k < Math.min(bagian.length, 2) && !cocok; k++) { const s = bagian.slice(k).join('/'); cocok = s === '' ? F.has('index.html') : F.has(s) || F.has(s.replace(/\/$/, '') + '/index.html'); }
    if (!cocok) lapor('E26', f, a);
  }
  if (idPelajaran) {
    for (const [id, isi] of idPelajaran) { hitung.pelajaran++; if (isi !== 'belum' && !F.has('content/pelajaran/' + id + '.json')) lapor('E28', 'content/kursus.json', id, 'berkas isi tidak ada'); }
    for (const p of F) { const m = /^content\/pelajaran\/(.+)\.json$/.exec(p); if (m && (!idPelajaran.has(m[1]) || idPelajaran.get(m[1]) === 'belum')) lapor('E28', p, m[1], 'tidak dipakai kursus.json'); }
  }
  for (const p of F) if (p.endsWith('.md')) {
    const teks = baca(p).replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '').replace(/`[^`\n]*`/g, '');
    for (const m of teks.matchAll(/\]\(\s*<?([^()<>\s]*)>?(?:\s+"[^"\n]*")?\s*\)|^\s{0,3}\[[^\]\n]+\]:\s+<?([^<>\s]+)>?/gm)) {
      const u = m[1] ?? m[2]; const g = golongkan(u);
      if (g.jenis === 'luar' || g.jenis === 'kontak') continue;
      hitung.markdown++;
      if (g.jenis !== 'lokal') { if (!u.startsWith('#')) lapor('E27', p, u); continue; }
      const jalur = g.s.split(/[?#]/)[0]; if (!jalur) continue;
      const t = posix.normalize(jalur.startsWith('/') ? jalur.slice(1) : posix.join(posix.dirname(p), jalur)).replace(/\/$/, '');
      if (t.startsWith('..') || !(F.has(t) || folder.has(t) || t === '.')) lapor('E27', p, u);
    }
  }
  /* berkas JS yang sama dimuat beberapa halaman menghasilkan temuan kembar */
  const unik = new Map(); for (const t of temuan) unik.set(t.kode + '|' + t.berkas + '|' + t.nilai + '|' + t.ket, t);
  return { temuan: [...unik.values()], hitung };
}

/* ---------- tautan eksternal (daftar saja; tidak ada permintaan jaringan) ---------- */
const CONTOH_UJI = /\/\/(?:[^\/]*@)?(?:a[.\-]|x[\/.]|localhost|127\.|10\.|\[|\d{6,}|(?:www\.)?example|cdn\.example|contoh|neruvia-uji|jahat|evil|spam|lain\.|pemilik\.|situs|alamat|user|-a\.)|\.(?:contoh|test|invalid|example)(?:[\/:?]|$)|^https?:\/\/(?:www\.)?w3\.org\/(?:19|20)\d\d\/|sitemaps\.org\/schemas|\.supabase\.co|\*/i;
export function tautanLuar(sumber) {
  const h = new Map();
  for (const p of [...sumber.berkas].sort()) {
    if (!(p === 'README.md' || /^(docs|content)\/.*\.(md|json)$/.test(p)) || p === BERKAS_VERIFIKASI) continue;
    for (const m of sumber.baca(p).matchAll(/https?:\/\/[^\s"'<>`\\|\[\]{}]+/g)) {
      let u = m[0].replace(/[.,;:*]+$/, '');
      while (u.endsWith(')') && u.split(')').length > u.split('(').length) u = u.slice(0, -1).replace(/[.,;:*]+$/, '');
      if (CONTOH_UJI.test(u) || u === 'https://') continue;
      if (!h.has(u)) h.set(u, new Set()); h.get(u).add(p);
    }
  }
  return h;
}

/* ---------- uji mandiri: situs kecil di memori, dirusak satu per satu ---------- */
export function situsUji() {
  const hal = (isi, kepala = '') => '<!doctype html><html><head>' + kepala + '</head><body>' + isi + '</body></html>';
  return {
    'index.html': hal('<a href="#form">f</a><a href="belajar/">b</a><a href="privasi.html#hak">p</a><div id="form"><label for="n">n</label><input id="n"></div><picture><source srcset="assets/a-1.webp 1w, assets/a-2.webp 2w"><img src="assets/a-1.webp" alt=""></picture><script>var x="assets/a-2.webp";</script>', '<link rel="stylesheet" href="s.css">'),
    'privasi.html': hal('<h2 id="hak">h</h2><a href="index.html#form">k</a>'),
    '404.html': hal('<a href="/">r</a><a href="/#form">f</a><img src="/assets/a-1.webp" alt="">'),
    'belajar/index.html': hal('<a href="../index.html">r</a><a href="pelajaran.html?id=l1-m1-p1">1</a><script src="g.js"></script>'),
    'belajar/pelajaran.html': hal('<a href="index.html">g</a><script>fetch("../content/kursus.json")</script>'),
    'belajar/g.js': 'var a="pelajaran.html?id=l1-m1-p1";',
    's.css': 'body{background:url("assets/a-1.webp")} @font-face{src:url(assets/f.woff2)}',
    'assets/a-1.webp': 'x', 'assets/a-2.webp': 'x', 'assets/f.woff2': 'x', 'assets/besar.png': 'x',
    '.vercelignore': '# komentar\nassets/besar.png\n',
    'vercel.json': JSON.stringify({ redirects: [{ source: '/belajar', destination: '/belajar/' }], headers: [{ source: '/(.*)', headers: [] }, { source: '/privasi.html', headers: [] }] }),
    'robots.txt': 'User-agent: *\nAllow: /\n',
    'content/kursus.json': JSON.stringify({ level: [{ modul: [{ pelajaran: [{ id: 'l1-m1-p1', isi: 'draf' }, { id: 'l1-m1-p2', isi: 'belum' }] }] }] }),
    'content/pelajaran/l1-m1-p1.json': '{}',
    'README.md': '[a](docs/x.md) [b](#bagian) [c](https://situs-nyata.org/x)\n```\n[contoh](tidak-ada.md)\n```\n',
    'docs/x.md': '[kembali](../README.md)'
  };
}
export function ujiMandiri(cek) {
  const awal = periksa(sumberPeta(situsUji()));
  cek(awal.temuan.length === 0, 'situs acuan harus bersih, didapat ' + JSON.stringify(awal.temuan.slice(0, 4)));
  const ubah = (f, a, b) => (o) => { if (!o[f].includes(a)) throw new Error('acuan hilang: ' + a); o[f] = o[f].replace(a, () => b); };
  const sisip = (html, f = 'index.html') => ubah(f, '<body>', '<body>' + html);
  const a = (href, f) => sisip('<a href="' + href + '">x</a>', f);
  const kasus = [
    ['href kosong', a(''), 'E01'], ['href pagar saja', a('#'), 'E01'], ['href spasi saja', a('   '), 'E01'], ['srcset rusak', sisip('<img srcset="assets/a-1.webp lebar" alt="">'), 'E01'], ['og:image relatif', sisip('<meta property="og:image" content="assets/a-1.webp">'), 'E01'],
    ['karakter bidi', a('privasi.html\u202e'), 'E02'], ['garis miring terbalik', a('belajar\\index.html'), 'E02'], ['NUL lewat entitas', a('privasi&#0;.html'), 'E02'],
    ['javascript:', a('javascript:alert(1)'), 'E03'], ['javascript campur huruf', a('JaVaScRiPt:alert(1)'), 'E03'], ['javascript berentitas', a('java&#115;cript&colon;alert(1)'), 'E03'], ['javascript terpotong tab', a('jav&#x09;ascript:alert(1)'), 'E03'], ['javascript berspasi depan', a('  &#1;javascript:alert(1)'), 'E03'], ['data: pada tautan', a('data:text/html,<script>1</script>'), 'E03'], ['vbscript', a('vbscript:msgbox(1)'), 'E03'], ['file:', a('file:///etc/passwd'), 'E03'], ['data: pada skrip', sisip('<script src="data:text/javascript,1"></script>'), 'E03'],
    ['protokol-relatif', a('//jahat.org/x'), 'E04'], ['protokol-relatif garis terbalik', a('\\\\jahat.org'), 'E04'],
    ['http polos', a('http://situs.org/'), 'E05'], ['skrip pihak ketiga', sisip('<script src="https://cdn.pihak3.org/x.js"></script>'), 'E06'], ['font pihak ketiga di CSS', ubah('s.css', 'url(assets/f.woff2)', 'url(https://font.pihak3.org/f.woff2)'), 'E06'], ['piksel pelacak di style', sisip('<div style="background:url(https://lacak.pihak3.org/p)"></div>'), 'E06'],
    ['tautan keluar', a('https://situs-lain.org/'), 'E07'], ['form keluar', sisip('<form action="https://situs-lain.org/p"></form>'), 'E07'], ['meta refresh keluar', sisip('<meta http-equiv="refresh" content="0;url=https://situs-lain.org/">'), 'E07'],
    ['mailto', a('mailto:orang@situs.org'), 'E08'], ['tel', a('tel:+620000'), 'E08'],
    ['kredensial', a('https://u:p@situs.org/'), 'E09'], ['alamat IP', a('https://192.168.0.1/'), 'E09'], ['IP desimal', a('https://2130706433/'), 'E09'], ['punycode', a('https://xn--nruvia-bva.org/'), 'E09'], ['localhost', a('https://localhost/'), 'E09'],
    ['akar di halaman biasa', a('/privasi.html'), 'E10'], ['akar di CSS', ubah('s.css', 'url(assets/f.woff2)', 'url(/assets/f.woff2)'), 'E10'], ['relatif di 404', a('privasi.html', '404.html'), 'E11'],
    ['keluar akar', a('../../etc/passwd'), 'E12'], ['berkas hilang', a('tidak-ada.html'), 'E13'], ['gambar hilang di srcset', ubah('index.html', 'a-2.webp 2w', 'a-9.webp 2w'), 'E13'], ['berkas hilang di JS', ubah('index.html', '"assets/a-2.webp"', '"assets/a-7.webp"'), 'E13'], ['berkas hilang di JS terpisah', ubah('belajar/g.js', 'pelajaran.html', 'pelajarn.html'), 'E13'], ['berkas hilang di CSS', ubah('s.css', 'a-1.webp', 'z.webp'), 'E13'],
    ['beda huruf', a('Privasi.html'), 'E14'], ['folder tanpa index', a('assets/'), 'E15'], ['aset dikecualikan', sisip('<img src="assets/besar.png" alt="">'), 'E16'],
    ['jangkar hilang', a('#tidak-ada'), 'E17'], ['jangkar lintas halaman hilang', a('privasi.html#salah'), 'E17'], ['jangkar 404 ke beranda hilang', a('/#salah', '404.html'), 'E17'], ['id hanya di komentar', (o) => { ubah('privasi.html', '<h2 id="hak">h</h2>', '<!-- <h2 id="hak">h</h2> -->')(o); }, 'E17'], ['id hanya di teks skrip', (o) => { ubah('privasi.html', '<h2 id="hak">h</h2>', '<script>"<h2 id=hak>"</script>')(o); }, 'E17'],
    ['id ganda', sisip('<i id="hak"></i>', 'privasi.html'), 'E18'], ['id pelajaran salah', a('pelajaran.html?id=l9-m9-p9', 'belajar/index.html'), 'E19'], ['pelajaran tanpa id', a('pelajaran.html', 'belajar/index.html'), 'E19'], ['id pelajaran prototipe', a('pelajaran.html?id=__proto__', 'belajar/index.html'), 'E19'],
    ['_blank tanpa noopener', sisip('<a href="privasi.html" target="_blank">x</a>'), 'E20'], ['elemen base', sisip('<base href="https://jahat.org/">'), 'E21'],
    ['persen rusak', a('privasi%E0%A4%A.html'), 'E22'], ['traversal tersandi', a('%2e%2e/%2e%2e/etc'), 'E22'], ['garis miring tersandi', a('belajar%2findex.html'), 'E22'],
    ['label for hilang', ubah('index.html', 'for="n"', 'for="m"'), 'E24'], ['aria-controls hilang', sisip('<button aria-controls="hantu">x</button>'), 'E24'],
    ['pengalihan ke halaman hilang', ubah('vercel.json', '"destination":"/belajar/"', '"destination":"/kelas/"'), 'E25'], ['header halaman hilang', ubah('vercel.json', '/privasi.html', '/lama.html'), 'E25'], ['vercel.json rusak', (o) => { o['vercel.json'] = '{'; }, 'E25'],
    ['robots menunjuk sitemap hilang', (o) => { o['robots.txt'] += 'Sitemap: https://situs.org/sitemap.xml\n'; }, 'E26'], ['sitemap menunjuk halaman hilang', (o) => { o['sitemap.xml'] = '<urlset><url><loc>https://situs.org/hantu.html</loc></url></urlset>'; }, 'E26'],
    ['tautan markdown rusak', ubah('README.md', 'docs/x.md', 'docs/y.md'), 'E27'], ['markdown keluar repo', ubah('docs/x.md', '../README.md', '../../rahasia.md'), 'E27'], ['referensi markdown rusak', (o) => { o['docs/x.md'] += '\n[r]: hilang.md\n'; }, 'E27'],
    ['isi pelajaran hilang', (o) => { delete o['content/pelajaran/l1-m1-p1.json']; }, 'E28'], ['berkas pelajaran yatim', (o) => { o['content/pelajaran/l5-m1-p1.json'] = '{}'; }, 'E28'], ['kursus.json rusak', (o) => { o['content/kursus.json'] = '['; }, 'E28'],
    ['folder tanpa garis miring', a('belajar'), 'E29'],
    ['id pelajaran kosong di JS tanpa sambungan', ubah('belajar/g.js', 'pelajaran.html?id=l1-m1-p1', 'pelajaran.html?id='), 'E19'], ['berkas hilang di awalan JS', (o) => { o['belajar/g.js'] += 'var b="hantu.html?id="+x;'; }, 'E13']
  ];
  let n = 0;
  for (const [nama, rusak, harus] of kasus) {
    try { const o = situsUji(); rusak(o); const k = periksa(sumberPeta(o)).temuan.map((t) => t.kode); n++; cek(k.includes(harus), 'kasus "' + nama + '" harus memicu ' + harus + ', didapat ' + (k.join(',') || 'tidak ada')); }
    catch (e) { cek(false, 'kasus "' + nama + '": ' + e.message); }
  }
  /* yang sah tidak boleh ditandai */
  const sah = [
    ['data: pada gambar', sisip('<img src="data:image/gif;base64,R0lGOD" alt="">')], ['jangkar kosong di akhir', a('privasi.html#')], ['query biasa', a('privasi.html?x=1')], ['persen sah', sisip('<a href="privasi.html#%68ak">x</a>')],
    ['komentar berisi tautan rusak', sisip('<!-- <a href="tidak-ada.html">x</a> -->')], ['_blank dengan noopener', sisip('<a href="privasi.html" target="_blank" rel="noopener">x</a>')], ['url(#id) SVG', sisip('<style>.a{fill:url(#form)}</style>')], ['teks mirip tag di textarea', sisip('<textarea><a href="hantu.html"></textarea>')],
    ['awalan alamat yang disambung di JS', (o) => { o['belajar/g.js'] += 'var b="pelajaran.html?id=" + encodeURIComponent(x);'; }]
  ];
  for (const [nama, f] of sah) { const o = situsUji(); f(o); const t = periksa(sumberPeta(o)).temuan; cek(t.length === 0, 'kasus sah "' + nama + '" tidak boleh ditandai: ' + JSON.stringify(t)); }
  /* masukan raksasa dan rusak harus selesai cepat tanpa galat */
  const berat = ['<a '.repeat(100000), '<a href="' + 'a/'.repeat(100000), '<!--'.repeat(100000), '<script>' + '"'.repeat(200000), '<style>' + 'url('.repeat(50000), '<img srcset="' + ','.repeat(100000) + '">', '<a href="' + '&#'.repeat(100000) + '">', '<div ' + '= '.repeat(100000) + '>', '<a href="#' + 'a-'.repeat(60000) + '">', '<script>"' + 'a.'.repeat(60000) + '"</script>'];
  for (const [i, x] of berat.entries()) {
    const o = situsUji(); o['index.html'] = x; const t0 = Date.now(); let ok = true; try { periksa(sumberPeta(o)); } catch { ok = false; }
    cek(ok && Date.now() - t0 < 5000, 'masukan berat ' + (i + 1) + ' galat atau lambat (' + (Date.now() - t0) + ' ms)');
  }
  { const o = situsUji(); o['README.md'] = '[a]('.repeat(100000); const t0 = Date.now(); periksa(sumberPeta(o)); cek(Date.now() - t0 < 5000, 'markdown berat lambat'); }
  let tolak = 0; for (const r of ['--help', '-x', 'a b', 'a;rm', '$(x)', '']) { try { sumberRef(ROOT, r); } catch (e) { if (e.message === 'nama ref tidak sah') tolak++; } }
  cek(tolak === 6, 'nama ref berbahaya harus ditolak (' + tolak + '/6)');
  return { negatif: n, sah: sah.length, berat: berat.length + 1 };
}

/* ---------- jalankan ---------- */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv.slice(2);
  let lulus = 0, gagal = 0;
  const cek = (ok, ket) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL: ' + ket); } };
  const cetak = (r) => { for (const t of r.temuan) console.log(`  ${t.kode} ${t.berkas}: ${t.nilai}${t.ket ? ' (' + t.ket + ')' : ''}`); };
  const angka = (h) => Object.entries(h).map(([k, v]) => k + ' ' + v).join(', ');
  const dikenal = new Set(['--cepat', '--luar', '--ref']);
  const iRef = arg.indexOf('--ref');
  const asing = arg.filter((x, i) => !dikenal.has(x) && !(iRef >= 0 && i === iRef + 1));
  if (asing.length || (iRef >= 0 && !arg[iRef + 1])) { console.error('Argumen tidak dikenal. Pakai: node tools/uji-tautan.mjs [--cepat] [--ref <ref>] [--luar]'); process.exit(1); }
  if (iRef >= 0) {
    let r; try { r = periksa(sumberRef(ROOT, arg[iRef + 1])); } catch (e) { console.error('GAGAL: ' + String(e.message).split('\n')[0]); process.exit(1); }
    console.log('== Statis pada ' + arg[iRef + 1] + ' ==\n  ' + angka(r.hitung)); cetak(r); console.log(`\n${r.temuan.length} temuan`); process.exit(r.temuan.length ? 1 : 0);
  }
  const sumber = sumberDisk(ROOT);
  if (arg.includes('--luar')) {
    const luar = tautanLuar(sumber);
    let catatan = {}; try { catatan = JSON.parse(sumber.baca(BERKAS_VERIFIKASI)).tautan; } catch { console.log('Catatan verifikasi belum ada: ' + BERKAS_VERIFIKASI); }
    const per = {};
    for (const [u, f] of luar) { const s = Object.hasOwn(catatan, u) ? catatan[u].status : 'belum_dicatat'; per[s] = (per[s] || 0) + 1; const j = luarJanggal(u) || (u.startsWith('http:') ? 'http polos' : ''); console.log(`${s.padEnd(18)} ${u}  [${[...f].join(', ')}]${j ? '  JANGGAL: ' + j : ''}`); if (j) gagal++; }
    console.log(`\n${luar.size} tautan eksternal; ` + angka(per) + `; ${gagal} janggal. Tidak ada permintaan jaringan.`);
    process.exit(gagal ? 1 : 0);
  }
  console.log('== Statis ==');
  const r = periksa(sumber); console.log('  ' + angka(r.hitung)); cetak(r); cek(r.temuan.length === 0, r.temuan.length + ' temuan pada repo');
  cek(r.hitung.halaman >= 7 && r.hitung.lokal >= 100 && r.hitung.jangkar >= 20 && r.hitung.pelajaran >= 30, 'pemindaian terlalu sedikit; pemindai mungkin rusak: ' + angka(r.hitung));
  const buruk = [...tautanLuar(sumber).keys()].filter((u) => u.startsWith('http:') || luarJanggal(u));
  cek(buruk.length === 0, 'tautan eksternal janggal di dokumen/konten: ' + buruk.join(' '));
  console.log('== Uji mandiri (situs di memori) ==');
  const u = ujiMandiri(cek); console.log(`  ${u.negatif} kasus negatif, ${u.sah} kasus sah, ${u.berat} masukan berat`);
  let browser = false;
  if (!arg.includes('--cepat')) {
    let chromium = null; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright tidak tersedia: uji browser dilewati.'); }
    if (chromium) { browser = true; const { ujiBrowser } = await import('./uji-tautan-browser.mjs'); await ujiBrowser({ chromium, akar: ROOT, cek }); }
  }
  console.log(`\n${lulus} pemeriksaan lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : (!arg.includes('--cepat') && !browser ? 2 : 0));
}
