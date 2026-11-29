/* Uji kecocokan dokumen NERUVIA dengan isi repo (kegiatan D4). Hanya membaca: tidak menulis berkas repo,
   tidak memakai jaringan, dan tidak memakai shell (git dipanggil dengan daftar argumen tetap). Tanpa dependensi npm.

   Pakai:
     node tools/uji-dokumen.mjs                 periksa repo, lalu uji mandiri
     node tools/uji-dokumen.mjs --repo          periksa repo saja
     node tools/uji-dokumen.mjs --tes           uji mandiri saja (repo tiruan di folder sementara)
     node tools/uji-dokumen.mjs --akar=FOLDER   periksa akar repo lain (hanya bersama --repo)
     node tools/uji-dokumen.mjs --bantuan

   Kode keluar: 0 lulus, 1 ada temuan atau uji gagal atau pemakaian salah.

   Yang diperiksa (kode temuan):
     U01  jalur berkas dalam tanda kutip balik di dokumen hidup harus ada
     U02  perintah `node tools/...` harus menunjuk alat yang ada, dan tiap opsi --x harus dikenal alat itu
     U03  tautan Markdown relatif harus menunjuk berkas yang ada
     U04  cakupan: tiap alat disebut di README.md dan docs/arsitektur.md, tiap halaman dan SQL di arsitektur,
          tiap dokumen di docs/ disebut oleh sedikitnya satu dokumen lain
     U05  angka yang bisa dihitung: jumlah berkas per folder, jumlah level/pelajaran/id, aturan header Vercel,
          dan status draf per modul di PRD
     U06  tiap baris "selesai" di antrean PROGRESS memuat hash commit yang ada di riwayat HEAD
     U07  dokumen dan halaman tidak memuat alamat email selain contoh (identitas tidak ditampilkan)

   Batas yang diketahui: pemeriksa berbasis pola teks. Ia tidak menilai apakah sebuah kalimat masih benar
   (misalnya "sudah diterapkan" atau "belum"); itu tetap tugas peninjau. Dokumen catatan sejarah
   (PROGRESS, audit, laporan per kegiatan, RUJUKAN, PERLU-KEPUTUSAN) tidak diperiksa U01 dan U02 karena
   menggambarkan keadaan pada waktunya. */
import { readFileSync, readdirSync, lstatSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve, relative, sep, posix, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const BERKAS_INI = fileURLToPath(import.meta.url);
const AKAR_BAWAAN = resolve(dirname(BERKAS_INI), '..');
const MAKS_BYTE = 2 * 1024 * 1024;
const MAKS_BARIS = 20000; // karakter per baris; baris dokumen nyata terpanjang jauh di bawah ini

/* Dokumen hidup: harus menggambarkan keadaan repo saat ini. */
const HIDUP = [
  /^README\.md$/, /^docs\/[^/]+\.md$/, /^docs\/security\/[^/]+\.md$/, /^docs\/konteks\/[^/]+\.md$/,
  /^docs\/loop\/(RUNBOOK|MATERI|GLOSARIUM)\.md$/, /^tools\/video\/README\.md$/,
];

/* Nama yang sengaja disebut walau tidak ada di repo. Tiap entri wajib punya alasan. */
export const SENGAJA_TIDAK_ADA = new Map([
  ['package.json', 'dokumen menyatakan repo tidak memakainya'],
  ['sitemap.xml', 'baru terbit setelah alamat resmi diisi di tools/seo-situs.json'],
  ['unduhan.json', 'contoh nama berkas unduhan dari editor admin'],
  ['tools/video/out/', 'folder keluaran render video, diabaikan git'],
]);

const AWALAN_REPO = ['admin', 'assets', 'belajar', 'content', 'docs', 'supabase', 'tools'];
const AKHIRAN = /\.(html|js|mjs|json|md|css|sql|py|txt|xml|webp|avif|png|jpg|svg|woff2|mp4|webm)$/;

export function bersihkan(teks) {
  return String(teks).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '\ufffd').slice(0, 200);
}

function git(akar, args) {
  return spawnSync('git', ['-C', akar, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

/* Daftar berkas repo: terlacak ditambah yang baru dan tidak diabaikan, supaya hasil sama sebelum dan sesudah commit. */
export function daftarBerkas(akar) {
  const r = git(akar, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
  if (r.status !== 0) throw new Error('akar bukan repo git yang bisa dibaca');
  return [...new Set(r.stdout.split('\0').filter(Boolean))].filter((f) => existsSync(join(akar, f))).sort();
}

/* Baca teks hanya untuk berkas biasa di dalam akar; tautan simbolik dan berkas raksasa dilewati. */
function baca(akar, rel) {
  const p = join(akar, rel);
  let s;
  try { s = lstatSync(p); } catch { return null; }
  if (!s.isFile() || s.size > MAKS_BYTE) return null;
  return readFileSync(p, 'utf8');
}

function didalam(akar, p) {
  const r = relative(akar, p);
  return r === '' || (!r.startsWith('..' + sep) && r !== '..' && !r.startsWith(sep));
}

/* Isi tiap pasangan tanda kutip balik pada satu baris; blok kode dikembalikan per baris. */
export function potongan(teks) {
  const hasil = [];
  let blok = false;
  teks.split('\n').forEach((baris, i) => {
    const b = baris.slice(0, MAKS_BARIS);
    if (/^\s*```/.test(b)) { blok = !blok; return; }
    if (blok) { hasil.push({ no: i + 1, isi: b.trim(), blok: true }); return; }
    const bagian = b.split('`');
    for (let k = 1; k < bagian.length - 1; k += 2) hasil.push({ no: i + 1, isi: bagian[k].trim(), blok: false });
  });
  return hasil;
}

/* Apakah sebuah potongan tampak sebagai jalur berkas repo? Kembalikan jalur yang dibersihkan atau null. */
export function calonJalur(isi) {
  let s = isi.replace(/[?#].*$/, ''); // kueri dan jangkar bukan bagian nama berkas
  if (!s || s.length > 200 || /[\s"'(){}=;,|$\\]/.test(s)) return null;
  if (/^[a-z]+:/i.test(s) || s.startsWith('#') || s.startsWith('~') || s.startsWith('-')) return null;
  if (s.startsWith('./')) s = s.slice(2);
  if (s.startsWith('/')) s = s.slice(1); // alamat dari akar situs
  if (!s) return null;
  if (s.includes('<') || s.includes('>') || s.includes('*') || s.includes('...') || s.includes('…')) return null; // pola, bukan nama
  const kepala = s.split('/')[0];
  if (s.includes('/')) return AWALAN_REPO.includes(kepala) || kepala === '..' ? s : null;
  return AKHIRAN.test(s) && !s.startsWith('.') ? s : null;
}

function adaJalur(akar, dok, jalur, berkas, namaDasar) {
  const kandidat = [jalur, posix.join(posix.dirname(dok), jalur)];
  for (const k of kandidat) {
    const p = resolve(akar, k);
    if (didalam(akar, p) && existsSync(p)) return true;
  }
  if (!jalur.includes('/')) return namaDasar.has(jalur);
  // jalur sebagian yang lazim, misalnya `admin/index.html` dari dalam `supabase/`
  return berkas.some((f) => f.endsWith('/' + jalur));
}

export function periksaRepo(akar) {
  const temuan = [];
  const hitung = { dokumen: 0, jalur: 0, perintah: 0, opsi: 0, tautan: 0, cakupan: 0, angka: 0, hash: 0, email: 0 };
  const catat = (kode, tempat, pesan) => temuan.push({ kode, tempat: bersihkan(tempat), pesan: bersihkan(pesan) });
  const berkas = daftarBerkas(akar);
  const namaDasar = new Set(berkas.map((f) => basename(f)));
  const md = berkas.filter((f) => f.endsWith('.md'));
  const isiMd = new Map();
  for (const f of md) {
    const t = baca(akar, f);
    if (t === null) catat('U01', f, 'dokumen tidak dibaca (bukan berkas biasa atau lebih dari 2 MB)');
    else isiMd.set(f, t);
  }
  const hidup = [...isiMd.keys()].filter((f) => HIDUP.some((r) => r.test(f)));
  hitung.dokumen = hidup.length;

  for (const dok of hidup) {
    for (const { no, isi, blok } of potongan(isiMd.get(dok))) {
      const di = `${dok}:${no}`;
      /* U02: perintah node tools/... (di baris atau blok kode) */
      const perintah = /(?:^|\s)node\s+(tools\/[A-Za-z0-9._/-]{1,80}\.mjs)([^#|&;]{0,300})/.exec(' ' + isi);
      if (perintah) {
        hitung.perintah++;
        const [, alat, sisa] = perintah;
        const sumber = berkas.includes(alat) ? baca(akar, alat) : null;
        if (sumber === null) catat('U02', di, `alat tidak ada: ${alat}`);
        else {
          for (const m of sisa.matchAll(/(?:^|[\s[])(--[a-z][a-z0-9-]{0,40})/g)) {
            hitung.opsi++;
            const opsi = m[1];
            const dikenal = new RegExp(`${opsi}(?![a-z0-9-])`).test(sumber);
            if (!dikenal) catat('U02', di, `opsi ${opsi} tidak ditemukan di ${alat}`);
          }
        }
        continue;
      }
      /* U01: jalur berkas */
      if (blok) continue;
      const j = calonJalur(isi);
      if (!j) continue;
      hitung.jalur++;
      if (SENGAJA_TIDAK_ADA.has(j)) continue;
      if (!adaJalur(akar, dok, j, berkas, namaDasar)) catat('U01', di, `jalur tidak ada: ${j}`);
    }
  }

  /* U03: tautan Markdown relatif di semua dokumen */
  for (const [dok, t] of isiMd) {
    t.split('\n').forEach((baris, i) => {
      const b = baris.slice(0, MAKS_BARIS).replace(/`[^`]*`/g, '');
      for (const m of b.matchAll(/\]\(([^()\s]{1,300})\)/g)) {
        const tujuan = m[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(tujuan) || tujuan.startsWith('#')) continue;
        hitung.tautan++;
        const bersih = tujuan.replace(/[?#].*$/, '');
        const p = bersih.startsWith('/') ? resolve(akar, '.' + bersih) : resolve(akar, posix.dirname(dok), bersih);
        if (!didalam(akar, p) || !existsSync(p)) catat('U03', `${dok}:${i + 1}`, `tautan putus: ${tujuan}`);
      }
    });
  }

  /* U04: cakupan */
  const readme = isiMd.get('README.md') || '';
  const arsi = isiMd.get('docs/arsitektur.md') || '';
  const sebut = (teks, nama) => new RegExp(`(?<![A-Za-z0-9_-])${nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_-])`).test(teks);
  for (const f of berkas.filter((x) => /^tools\/[^/]+\.(mjs|py|json)$/.test(x))) {
    const n = basename(f);
    for (const [namaDok, teks] of [['README.md', readme], ['docs/arsitektur.md', arsi]]) {
      hitung.cakupan++;
      if (!sebut(teks, n)) catat('U04', namaDok, `alat ${f} tidak disebut`);
    }
  }
  for (const f of berkas.filter((x) => /^(?:[^/]+|admin\/[^/]+|belajar\/[^/]+)\.html$/.test(x) || /^supabase\/.+\.sql$/.test(x))) {
    hitung.cakupan++;
    // halaman bernama index.html harus disebut dengan foldernya (kecuali beranda)
    const ada = f.endsWith('/index.html') ? arsi.includes(f) : sebut(arsi, basename(f));
    if (!ada) catat('U04', 'docs/arsitektur.md', `${f} tidak disebut`);
  }
  for (const f of md.filter((x) => x.startsWith('docs/'))) {
    hitung.cakupan++;
    const n = basename(f);
    if (![...isiMd].some(([lain, t]) => lain !== f && sebut(t, n))) catat('U04', f, 'dokumen tidak disebut dokumen mana pun');
  }

  /* U05: angka */
  const cek = (nyata, tulis, tempat, nama) => {
    hitung.angka++;
    if (nyata !== tulis) catat('U05', tempat, `${nama}: tertulis ${tulis}, nyata ${nyata}`);
  };
  if (arsi) {
    const total = /total (\d{1,6}) berkas terlacak/.exec(arsi);
    if (total) cek(berkas.length, Number(total[1]), 'docs/arsitektur.md', 'total berkas');
    for (const m of arsi.matchAll(/^\| (akar|`([a-z]+)\/`) \| (\d{1,6}) \|/gm)) {
      const folder = m[2];
      const n = folder ? berkas.filter((f) => f.startsWith(folder + '/')).length : berkas.filter((f) => !f.includes('/')).length;
      cek(n, Number(m[3]), 'docs/arsitektur.md', `berkas ${folder || 'akar'}`);
    }
  }
  let kursus = null;
  try { kursus = JSON.parse(baca(akar, 'content/kursus.json') ?? 'null'); } catch { catat('U05', 'content/kursus.json', 'JSON tidak bisa dibaca'); }
  const level = Array.isArray(kursus?.level) ? kursus.level : [];
  if (level.length) {
    const modul = level.flatMap((l) => (Array.isArray(l?.modul) ? l.modul : []).map((m) => ({ ...m, nomorLevel: l.nomor })));
    const pelajaran = modul.flatMap((m) => (Array.isArray(m.pelajaran) ? m.pelajaran : []));
    const id = new Set([...level, ...modul, ...pelajaran].map((x) => x?.id).filter(Boolean)).size;
    const a = /(\d{1,4}) level, (\d{1,5}) pelajaran, (\d{1,5}) id unik/.exec(arsi);
    if (a) {
      cek(level.length, Number(a[1]), 'docs/arsitektur.md', 'jumlah level');
      cek(pelajaran.length, Number(a[2]), 'docs/arsitektur.md', 'jumlah pelajaran');
      cek(id, Number(a[3]), 'docs/arsitektur.md', 'jumlah id unik');
    }
    /* PRD, baris "Pelajaran tertulis Level N": "Modul M: draf X dari Y" */
    const prd = isiMd.get('docs/konteks/PRD.md') || '';
    for (const baris of prd.split('\n')) {
      const kepala = /^\| Pelajaran tertulis Level (\d) \|/.exec(baris);
      if (!kepala) continue;
      const nomorLevel = Number(kepala[1]);
      const milik = modul.filter((m) => m.nomorLevel === nomorLevel);
      const tertulis = [...baris.matchAll(/Modul (\d{1,2}): draf (\d{1,3}) dari (\d{1,3})/g)];
      cek(milik.length, tertulis.length, 'docs/konteks/PRD.md', `jumlah modul Level ${nomorLevel} yang disebut`);
      for (const m of tertulis) {
        const sasaran = milik.find((x) => String(x.id).endsWith('-m' + m[1]));
        const isi = Array.isArray(sasaran?.pelajaran) ? sasaran.pelajaran : [];
        cek(isi.filter((p) => p?.isi === 'draf').length, Number(m[2]), 'docs/konteks/PRD.md', `draf Level ${nomorLevel} Modul ${m[1]}`);
        cek(isi.length, Number(m[3]), 'docs/konteks/PRD.md', `pelajaran Level ${nomorLevel} Modul ${m[1]}`);
      }
    }
  }
  const mentahVercel = baca(akar, 'vercel.json');
  const aturan = /(\d{1,3}) rute untuk (\d{1,3}) halaman HTML, sehingga (\d{1,3}) aturan header/.exec(arsi);
  if (aturan) {
    let v = null;
    try { v = JSON.parse(mentahVercel ?? 'null'); } catch { catat('U05', 'vercel.json', 'JSON tidak bisa dibaca'); }
    const h = Array.isArray(v?.headers) ? v.headers : [];
    cek(h.filter((x) => x?.source !== '/(.*)').length, Number(aturan[1]), 'docs/arsitektur.md', 'rute CSP');
    cek(berkas.filter((f) => f.endsWith('.html') && !/^(tools|docs|assets)\//.test(f)).length, Number(aturan[2]), 'docs/arsitektur.md', 'halaman HTML');
    cek(h.length, Number(aturan[3]), 'docs/arsitektur.md', 'aturan header');
  }

  /* U06: hash di antrean PROGRESS */
  const progres = isiMd.get('docs/loop/PROGRESS.md') || '';
  for (const baris of progres.split('\n')) {
    const m = /^\| ([A-Z]\d{1,2}) \|.*\| selesai \|([^|]*)\|\s*$/.exec(baris.slice(0, MAKS_BARIS));
    if (!m) continue;
    hitung.hash++;
    const hash = m[2].trim().replace(/^`([^`]*)`$/, '$1');
    if (!/^[0-9a-f]{7,40}$/.test(hash)) { catat('U06', `PROGRESS ${m[1]}`, `hash commit kosong atau tidak sah: ${hash}`); continue; }
    if (git(akar, ['merge-base', '--is-ancestor', hash, 'HEAD']).status !== 0) catat('U06', `PROGRESS ${m[1]}`, `hash ${hash} tidak ada di riwayat HEAD`);
  }

  /* U07: alamat email nyata di dokumen dan halaman */
  const aman = /@(?:[a-z0-9-]+\.)*(?:contoh\.com|contoh\.id|example\.(?:com|org|net)|contoh|example|test|invalid|localhost|x\.com|domain\.com|email\.com|anthropic\.com|users\.noreply\.github\.com)$/i;
  for (const f of berkas.filter((x) => /\.(md|html)$/.test(x) && !x.startsWith('assets/'))) {
    const t = isiMd.get(f) ?? baca(akar, f);
    if (t === null) continue;
    hitung.email++;
    t.split('\n').forEach((baris, i) => {
      for (const m of baris.slice(0, MAKS_BARIS).matchAll(/[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){0,4}\.[A-Za-z]{2,24}/g)) {
        if (/\.(png|jpg|webp|avif|svg)$/i.test(m[0]) || aman.test(m[0])) continue;
        catat('U07', `${f}:${i + 1}`, 'alamat email yang bukan contoh (nilainya tidak dicetak)');
      }
    });
  }
  return { temuan, hitung };
}

/* ---------- uji mandiri ---------- */
function tiruan(ubah) {
  const d = mkdtempSync(join(tmpdir(), 'neruvia-uji-dokumen-'));
  const berkas = {
    'README.md': 'Lihat `tools/alat.mjs`, `docs/arsitektur.md`, dan [panduan](docs/panduan.md). Jalankan `node tools/alat.mjs --cepat`.\n',
    'docs/arsitektur.md': 'Alat `alat.mjs`. Halaman `index.html`. SQL `a.sql`. Baca `docs/panduan.md`.\ntotal 8 berkas terlacak\n| akar | 3 | x |\n| `docs/` | 2 | x |\n1 level, 2 pelajaran, 4 id unik\n0 rute untuk 1 halaman HTML, sehingga 1 aturan header\n',
    'docs/panduan.md': 'Kembali ke [arsitektur](arsitektur.md). Contoh orang@contoh.com.\n',
    'tools/alat.mjs': "const o = process.argv.includes('--cepat');\n",
    'index.html': '<p>halo</p>\n',
    'supabase/a.sql': 'select 1;\n',
    'content/kursus.json': JSON.stringify({ level: [{ id: 'l1', nomor: 1, modul: [{ id: 'l1-m1', pelajaran: [{ id: 'l1-m1-p1', isi: 'draf' }, { id: 'l1-m1-p2', isi: 'belum' }] }] }] }),
    'vercel.json': JSON.stringify({ headers: [{ source: '/(.*)' }] }),
  };
  const tulis = (rel, isi) => { mkdirSync(dirname(join(d, rel)), { recursive: true }); writeFileSync(join(d, rel), isi); };
  for (const [k, v] of Object.entries(berkas)) tulis(k, v);
  const g = (...a) => git(d, ['-c', 'user.name=Claude', '-c', 'user.email=claude@example.com', '-c', 'commit.gpgsign=false', ...a]);
  g('init', '-q'); g('add', '-A'); g('commit', '-qm', 'dasar');
  if (ubah) ubah({ d, tulis, tambah: (rel, teks) => writeFileSync(join(d, rel), readFileSync(join(d, rel), 'utf8') + teks), g, hash: () => g('rev-parse', '--short', 'HEAD').stdout.trim() });
  return d;
}

function ujiMandiri() {
  let lulus = 0, gagal = 0;
  const ok = (nama, syarat, rinci = '') => { if (syarat) lulus++; else { gagal++; console.log(`  GAGAL ${nama} ${bersihkan(rinci)}`); } };
  const jalan = (ubah, fn) => {
    const d = tiruan(ubah);
    try { fn(periksaRepo(d), d); } finally { rmSync(d, { recursive: true, force: true }); }
  };
  const harus = (nama, kode, ubah, pola) => jalan(ubah, (h) => ok(nama, h.temuan.some((t) => t.kode === kode && (!pola || pola.test(t.pesan))), JSON.stringify(h.temuan)));
  const bersih = (nama, ubah) => jalan(ubah, (h) => ok(nama, h.temuan.length === 0, JSON.stringify(h.temuan)));

  /* kontrol positif */
  jalan(null, (h) => {
    ok('dasar tanpa temuan', h.temuan.length === 0, JSON.stringify(h.temuan));
    ok('dasar benar-benar memeriksa', h.hitung.jalur >= 3 && h.hitung.perintah === 1 && h.hitung.tautan === 2 && h.hitung.angka >= 9 && h.hitung.cakupan >= 6, JSON.stringify(h.hitung));
  });

  /* kasus negatif */
  harus('jalur hilang', 'U01', (r) => r.tambah('README.md', 'Lihat `tools/hilang.mjs`.\n'), /hilang\.mjs/);
  harus('nama dasar hilang', 'U01', (r) => r.tambah('README.md', 'Lihat `tidak-ada.js`.\n'));
  harus('jalur keluar dari akar', 'U01', (r) => r.tambah('README.md', 'Lihat `../../../../etc/hostname`.\n'), /etc\/hostname/);
  /* berkas di luar akar yang benar-benar ada tidak boleh dianggap memenuhi rujukan */
  const luar = mkdtempSync(join(tmpdir(), 'neruvia-uji-luar-'));
  try {
    writeFileSync(join(luar, 'rahasia.txt'), 'x');
    const keLuar = `../${basename(luar)}/rahasia.txt`;
    harus('jalur ke berkas nyata di luar akar', 'U01', (r) => r.tambah('README.md', `Lihat \`${keLuar}\`.\n`), /rahasia\.txt/);
    harus('tautan ke berkas nyata di luar akar', 'U03', (r) => r.tambah('README.md', `[x](${keLuar})\n`), /rahasia\.txt/);
  } finally { rmSync(luar, { recursive: true, force: true }); }
  harus('alamat situs hilang', 'U01', (r) => r.tambah('README.md', 'Buka `/belajar/hilang.html?id=1`.\n'));
  harus('alat perintah hilang', 'U02', (r) => r.tambah('README.md', '`node tools/lenyap.mjs`\n'), /lenyap/);
  harus('opsi tidak dikenal', 'U02', (r) => r.tambah('README.md', '`node tools/alat.mjs --penuh`\n'), /--penuh/);
  harus('opsi hanya awalan opsi asli', 'U02', (r) => r.tambah('README.md', '`node tools/alat.mjs --cep`\n'), /--cep /);
  harus('perintah di blok kode', 'U02', (r) => r.tambah('README.md', '```\nnode tools/alat.mjs --hapus   # komentar\n```\n'), /--hapus/);
  harus('tautan putus', 'U03', (r) => r.tambah('docs/panduan.md', '[x](hilang.md)\n'));
  harus('tautan keluar akar', 'U03', (r) => r.tambah('docs/panduan.md', '[x](../../../../etc/hostname)\n'));
  harus('alat tidak disebut', 'U04', (r) => r.tulis('tools/baru.mjs', '\n'), /baru\.mjs/);
  harus('nama mirip tidak dihitung', 'U04', (r) => r.tulis('tools/lat.mjs', '\n'), /lat\.mjs/);
  harus('halaman tidak disebut', 'U04', (r) => r.tulis('belajar/index.html', '\n'), /belajar\/index\.html/);
  harus('SQL tidak disebut', 'U04', (r) => r.tulis('supabase/b.sql', '\n'), /b\.sql/);
  harus('dokumen yatim', 'U04', (r) => r.tulis('docs/yatim.md', 'x\n'), /tidak disebut dokumen/);
  harus('jumlah berkas basi', 'U05', (r) => r.tulis('assets/x.txt', 'x'), /total berkas/);
  harus('jumlah pelajaran basi', 'U05', (r) => r.tulis('content/kursus.json', JSON.stringify({ level: [{ id: 'l1', nomor: 1, modul: [] }] })), /pelajaran/);
  harus('status draf PRD basi', 'U05', (r) => r.tulis('docs/konteks/PRD.md', '| Pelajaran tertulis Level 1 | Modul 1: draf 2 dari 2 |\n'), /draf Level 1 Modul 1/);
  harus('modul tidak disebut PRD', 'U05', (r) => r.tulis('docs/konteks/PRD.md', '| Pelajaran tertulis Level 1 | belum |\n'), /jumlah modul/);
  harus('aturan header basi', 'U05', (r) => r.tulis('vercel.json', JSON.stringify({ headers: [{ source: '/(.*)' }, { source: '/a' }] })), /rute CSP|aturan header/);
  harus('kursus JSON rusak', 'U05', (r) => r.tulis('content/kursus.json', '{rusak'), /tidak bisa dibaca/);
  harus('vercel JSON rusak', 'U05', (r) => r.tulis('vercel.json', '{rusak'), /tidak bisa dibaca/);
  harus('hash tidak ada', 'U06', (r) => r.tulis('docs/loop/PROGRESS.md', '| A1 | x | y | selesai | 0000000 |\n'), /tidak ada di riwayat/);
  harus('hash berkutip tetapi tidak ada', 'U06', (r) => r.tulis('docs/loop/PROGRESS.md', '| A1 | x | y | selesai | `0000000` |\n'), /tidak ada di riwayat/);
  harus('kutip hash tidak berpasangan', 'U06', (r) => r.tulis('docs/loop/PROGRESS.md', `| A1 | x | y | selesai | \`${r.hash()} |\n`), /tidak sah/);
  harus('hash kosong', 'U06', (r) => r.tulis('docs/loop/PROGRESS.md', '| A1 | x | y | selesai | |\n'), /kosong/);
  harus('hash disusupi opsi git', 'U06', (r) => r.tulis('docs/loop/PROGRESS.md', '| A1 | x | y | selesai | --all |\n'), /tidak sah/);
  harus('hash di cabang lain', 'U06', (r) => {
    r.g('checkout', '-qb', 'lain'); r.g('commit', '-qm', 'lain', '--allow-empty'); const h = r.hash(); r.g('checkout', '-q', '-');
    r.tulis('docs/loop/PROGRESS.md', `| A1 | x | y | selesai | ${h} |\n`);
  }, /tidak ada di riwayat/);
  const surel = ['nama.asli', 'surel-sungguhan.co.id'].join('@');
  harus('email di dokumen', 'U07', (r) => r.tambah('docs/panduan.md', `Hubungi ${surel}.\n`));
  harus('email di halaman', 'U07', (r) => r.tambah('index.html', `<a>${surel}</a>\n`));
  jalan((r) => r.tambah('docs/panduan.md', `${surel}\n`), (h) => ok('email tidak dicetak', !JSON.stringify(h.temuan).includes(surel)));
  harus('domain mirip contoh tetap ditandai', 'U07', (r) => r.tambah('docs/panduan.md', ['a', 'bukancontoh.com'].join('@') + '\n'));
  jalan((r) => r.tambah('README.md', 'Lihat `tools/\u001b[31mx\u202e.mjs`.\n'), (h) => ok('keluaran dibersihkan', h.temuan.length === 1 && !/[\u0000-\u001f\u202e]/.test(h.temuan[0].pesan), JSON.stringify(h.temuan)));
  jalan((r) => { rmSync(join(r.d, 'docs/panduan.md')); symlinkSync('/etc/hostname', join(r.d, 'docs/panduan.md')); },
    (h) => ok('tautan simbolik tidak dibaca', h.temuan.some((t) => /tidak dibaca/.test(t.pesan)), JSON.stringify(h.temuan)));
  harus('dokumen raksasa ditolak', 'U01', (r) => r.tulis('docs/panduan.md', 'a'.repeat(MAKS_BYTE + 1)), /tidak dibaca/);
  jalan((r) => r.tambah('README.md', '`'.repeat(5001) + '\n' + '['.repeat(50000) + '](' + 'a'.repeat(50000) + '\n' + 'a@'.repeat(30000) + '\n' + 'node tools/'.repeat(5000) + '\n'),
    () => ok('baris jahat selesai diperiksa', true));

  /* kontrol: hal yang tidak boleh ditandai */
  bersih('pola dan alamat luar dilewati', (r) => r.tambah('README.md', '`content/pelajaran/<id>.json`, `tools/uji-*.mjs`, `https://contoh.test/a.js`, `package.json`, `localStorage`, `/rest/v1/admins`, `a.b(c)`, [luar](https://contoh.test/x), [jangkar](#a)\n'));
  bersih('jalur relatif terhadap dokumen', (r) => r.tambah('docs/panduan.md', '`arsitektur.md` dan `../README.md`\n'));
  bersih('hash sah diterima', (r) => r.tulis('docs/loop/PROGRESS.md', `| A1 | x | y | selesai | ${r.hash()} |\n| A2 | x | y | belum | |\nLihat arsitektur.\n`) || r.tambah('docs/arsitektur.md', 'PROGRESS.md\n') || r.tulis('docs/arsitektur.md', readFileSync(join(r.d, 'docs/arsitektur.md'), 'utf8').replace('total 8', 'total 9').replace('| `docs/` | 2 |', '| `docs/` | 3 |')));
  bersih('hash berkutip diterima', (r) => r.tulis('docs/loop/PROGRESS.md', `| A1 | x | y | selesai | \`${r.hash()}\` |\n`) || r.tulis('docs/arsitektur.md', readFileSync(join(r.d, 'docs/arsitektur.md'), 'utf8').replace('total 8', 'total 9').replace('| `docs/` | 2 |', '| `docs/` | 3 |') + 'PROGRESS.md\n'));
  bersih('catatan sejarah boleh menyebut berkas lama', (r) => {
    r.tulis('docs/loop/AUDIT.md', 'Dulu ada `tools/lama.mjs`.\n');
    r.tulis('docs/arsitektur.md', readFileSync(join(r.d, 'docs/arsitektur.md'), 'utf8').replace('total 8', 'total 9').replace('| `docs/` | 2 |', '| `docs/` | 3 |') + 'AUDIT.md\n');
  });
  ok('calonJalur: pola ditolak', calonJalur('tools/<nama>.mjs') === null && calonJalur('assets/*.webp') === null);
  ok('calonJalur: kode ditolak', calonJalur('NVProgress.lanjut') === null && calonJalur('a = b') === null && calonJalur('--cepat') === null);
  ok('calonJalur: alamat dengan kueri', calonJalur('/belajar/pelajaran.html?id=x') === 'belajar/pelajaran.html');

  /* baris perintah */
  const cli = (...a) => spawnSync(process.execPath, [BERKAS_INI, ...a], { encoding: 'utf8', timeout: 60000 });
  ok('opsi asing ditolak', cli('--apa').status === 1);
  ok('--akar tanpa --repo ditolak', cli('--akar=/tmp').status === 1);
  ok('--akar kosong ditolak', cli('--repo', '--akar=').status === 1);
  ok('akar bukan repo gagal', cli('--repo', '--akar=/proc').status === 1);
  ok('bantuan keluar 0', cli('--bantuan').status === 0);
  const d1 = tiruan(null);
  const d2 = tiruan((r) => r.tambah('README.md', '`tools/hilang.mjs`\n'));
  try {
    ok('repo bersih keluar 0', cli('--repo', `--akar=${d1}`).status === 0);
    ok('repo bertemuan keluar 1', cli('--repo', `--akar=${d2}`).status === 1);
    ok('opsi asing menggagalkan walau repo bersih', cli('--repo', `--akar=${d1}`, '--apa').status === 1);
    ok('tidak menulis apa pun', git(d1, ['status', '--porcelain']).stdout === '');
  } finally { rmSync(d1, { recursive: true, force: true }); rmSync(d2, { recursive: true, force: true }); }
  return { lulus, gagal };
}

function utama(argv) {
  const dikenal = (a) => ['--repo', '--tes', '--bantuan'].includes(a) || a.startsWith('--akar=');
  const asing = argv.find((a) => !dikenal(a));
  const akarArg = argv.find((a) => a.startsWith('--akar='));
  if (argv.includes('--bantuan')) { console.log('Pakai: node tools/uji-dokumen.mjs [--repo] [--tes] [--akar=FOLDER]'); return 0; }
  if (asing) { console.error(`opsi tidak dikenal: ${bersihkan(asing)}`); return 1; }
  if (akarArg && (!argv.includes('--repo') || argv.includes('--tes') || akarArg.length === 7)) { console.error('--akar hanya bersama --repo dan tidak boleh kosong'); return 1; }
  const repo = argv.includes('--repo') || !argv.includes('--tes');
  const tes = argv.includes('--tes') || !argv.includes('--repo');
  let kode = 0;
  if (repo) {
    let h;
    try { h = periksaRepo(akarArg ? resolve(akarArg.slice(7)) : AKAR_BAWAAN); } catch (e) { console.error(`gagal memeriksa: ${bersihkan(e.message)}`); return 1; }
    for (const t of h.temuan) console.log(`  ${t.kode} ${t.tempat}: ${t.pesan}`);
    console.log(`Repo: ${Object.entries(h.hitung).map(([k, v]) => `${k} ${v}`).join(', ')}; ${h.temuan.length} temuan.`);
    if (h.temuan.length) kode = 1;
  }
  if (tes) {
    const { lulus, gagal } = ujiMandiri();
    console.log(`Uji mandiri: ${lulus} lulus, ${gagal} gagal.`);
    if (gagal) kode = 1;
  }
  return kode;
}

if (process.argv[1] && resolve(process.argv[1]) === BERKAS_INI) process.exitCode = utama(process.argv.slice(2));
