/* Neru hidup: animasi adegan hero (kode canvas). Dibuat oleh tools/buat-neru-hidup.py. Jangan disunting tangan.
   Dasar gambar: assets/neru-pixel.js. Berkas ini hanya menandai objek di grid yang sama lalu menggerakkannya.
   Gerak: Neru mengetik, awan bergeser pelan, kelopak sakura jatuh, daun dan ekor bergoyang, lampu berdenyut, uap mug.
   Interaksi: mouse mendekat -> Neru berhenti mengetik dan menoleh ke mouse; bagian tubuh diklik -> Neru kegelian. */
(function () {
  'use strict';
  var W = 488, H = 324, N = W * H;
  var cv = document.getElementById('neru-kanvas');
  if (!cv || !cv.getContext) return;
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (rm && rm.matches) return;
  if (cv.width !== W || cv.height !== H) return;
  var ctx = cv.getContext('2d');
  var im = ctx.getImageData(0, 0, W, H);
  var out = new Uint32Array(im.data.buffer);
  var base = new Uint32Array(out);
  if (base[(N >> 1) + 7] === 0) return;           /* gambar dasar belum ada */
  var D = /*DATA*/null, VIS = /*VISOR*/null;

  /* ---------- util ---------- */
  function rgb(r, g, b) { return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; }
  var VCOL = rgb(VIS[0], VIS[1], VIS[2]);
  function part(r) {
    var n = 0, i, j, k = 0;
    for (i = 2; i < r.length; i += 3) n += r[i];
    var s = { n: n, x: new Int16Array(n), y: new Int16Array(n), i: new Int32Array(n), c: new Uint32Array(n) };
    for (i = 0; i < r.length; i += 3) for (j = 0; j < r[i + 2]; j++) {
      s.x[k] = r[i + 1] + j; s.y[k] = r[i]; s.i[k] = r[i] * W + r[i + 1] + j; s.c[k] = base[s.i[k]]; k++;
    }
    return s;
  }
  function mask(list) {
    var m = new Uint8Array(N), a, k;
    for (a = 0; a < list.length; a++) for (k = 0; k < list[a].n; k++) m[list[a].i[k]] = 1;
    return m;
  }
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  var seed = 12345;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  var S = {}, key;
  for (key in D) S[key] = part(D[key]);
  var plate = new Uint32Array(base);
  function isi(hole, ok) {                       /* isi lubang dari piksel sumber terdekat */
    var q = new Int32Array(N), h = 0, t = 0, seen = new Uint8Array(N), p, x, d, n2;
    for (p = 0; p < N; p++) {
      if (hole[p] || !ok[p]) continue;
      x = p % W;
      if ((x < W - 1 && hole[p + 1]) || (x > 0 && hole[p - 1]) || (p + W < N && hole[p + W]) || (p >= W && hole[p - W])) { q[t++] = p; seen[p] = 1; }
    }
    while (h < t) {
      p = q[h++]; x = p % W;
      for (d = 0; d < 4; d++) {
        if (d === 0) { if (x >= W - 1) continue; n2 = p + 1; }
        else if (d === 1) { if (x <= 0) continue; n2 = p - 1; }
        else if (d === 2) { n2 = p + W; if (n2 >= N) continue; }
        else { n2 = p - W; if (n2 < 0) continue; }
        if (hole[n2] && !seen[n2]) { seen[n2] = 1; plate[n2] = plate[p]; q[t++] = n2; }
      }
    }
  }
  var gerak = [S.kepala, S.telL, S.telR, S.mata, S.pawL, S.pawR, S.ekor, S.gel, S.perc0, S.perc1, S.perc2, S.ivy, S.ivy2, S.tkiri, S.trak, S.tjen, S.dog];
  var mAwan = mask([S.awan1, S.awan2]), mLangit = mask([S.langit]), mGerak = mask(gerak);
  var ok1 = new Uint8Array(N), ok2 = new Uint8Array(N), p0;
  for (p0 = 0; p0 < N; p0++) { ok1[p0] = (!mGerak[p0] && !mAwan[p0]) ? 1 : 0; ok2[p0] = (mLangit[p0] && !mAwan[p0]) ? 1 : 0; }
  isi(mGerak, ok1);
  isi(mAwan, ok2);

  /* sasaran klik: 1 kepala, 2 tangan, 3 ekor, 4 badan */
  var hit = new Uint8Array(N), a2, k2;
  function tandai(s, v) { for (k2 = 0; k2 < s.n; k2++) hit[s.i[k2]] = v; }
  tandai(S.badan, 4); tandai(S.ekor, 3); tandai(S.pawL, 2); tandai(S.pawR, 2);
  tandai(S.hitK, 1); tandai(S.kepala, 1); tandai(S.telL, 1); tandai(S.telR, 1); tandai(S.mata, 1);

  /* ---------- gambar ---------- */
  function draw(s, dx, dy) {
    var i, x, y;
    for (i = 0; i < s.n; i++) {
      x = s.x[i] + dx; y = s.y[i] + dy;
      if (x >= 0 && x < W && y >= 0 && y < H) out[y * W + x] = s.c[i];
    }
  }
  function drawRow(s, fn, dy) {                  /* geser per baris (goyang) */
    var i, x, y;
    for (i = 0; i < s.n; i++) {
      x = s.x[i] + fn(s.y[i]); y = s.y[i] + dy;
      if (x >= 0 && x < W && y >= 0 && y < H) out[y * W + x] = s.c[i];
    }
  }
  function drawCloud(s, dx) {
    var i, x, y, p;
    for (i = 0; i < s.n; i++) {
      x = s.x[i] + dx; y = s.y[i];
      if (x < 0 || x >= W) continue;
      p = y * W + x;
      if (mLangit[p]) out[p] = s.c[i];
    }
  }
  function terang(s, f) {
    var i, c, r, g, b;
    for (i = 0; i < s.n; i++) {
      c = s.c[i]; r = (c & 255) * f; g = ((c >> 8) & 255) * f; b = ((c >> 16) & 255) * f;
      out[s.i[i]] = rgb(r > 255 ? 255 : r | 0, g > 255 ? 255 : g | 0, b > 255 ? 255 : b | 0);
    }
  }
  function titik(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) out[y * W + x] = c; }
  function campur(x, y, r, g, b, a) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    var c = out[y * W + x], cr = c & 255, cg = (c >> 8) & 255, cb = (c >> 16) & 255;
    out[y * W + x] = rgb((cr + (r - cr) * a) | 0, (cg + (g - cg) * a) | 0, (cb + (b - cb) * a) | 0);
  }

  /* huruf 3x5 untuk gelembung */
  var F = { H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], A: ['010', '101', '111', '101', '101'],
            G: ['011', '100', '101', '101', '011'], E: ['111', '100', '110', '100', '111'], L: ['100', '100', '100', '100', '111'] };
  var KATA = { 1: 'HIHI', 2: 'GELI', 3: 'HAHA', 4: 'HEHE' };
  var WARNA_BUBBLE = base[110 * W + 184], WARNA_HATI = base[108 * W + 200];
  function teksGelembung(kata, dy) {
    var x, y;
    for (y = 99; y < 121; y++) for (x = 186; x < 214; x++) titik(x, y + dy, WARNA_BUBBLE);
    var gx = 185, gy = 104, c, r, q, row;
    for (c = 0; c < kata.length; c++) {
      for (r = 0; r < 5; r++) { row = F[kata[c]][r]; for (q = 0; q < 3; q++) if (row.charAt(q) === '1') {
        titik(gx + q * 2, gy + r * 2 + dy, WARNA_HATI); titik(gx + q * 2 + 1, gy + r * 2 + dy, WARNA_HATI);
        titik(gx + q * 2, gy + r * 2 + 1 + dy, WARNA_HATI); titik(gx + q * 2 + 1, gy + r * 2 + 1 + dy, WARNA_HATI); } }
      gx += 8;
    }
  }

  /* mata sipit "> <" saat kegelian, garis datar saat berkedip */
  var CORE = rgb(215, 242, 255), GLOW = rgb(40, 130, 255);
  function mataSipit(ox, oy) {
    var i, p, pts = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [4, 6], [3, 7], [2, 8], [1, 9], [0, 10]];
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      titik(246 + p[0] + ox - 1, 183 + p[1] + oy, GLOW); titik(246 + p[0] + ox + 3, 183 + p[1] + oy, GLOW);
      titik(246 + p[0] + ox, 183 + p[1] + oy, CORE); titik(246 + p[0] + ox + 1, 183 + p[1] + oy, CORE); titik(246 + p[0] + ox + 2, 183 + p[1] + oy, CORE);
      titik(305 - p[0] + ox + 1, 185 + p[1] + oy, GLOW); titik(305 - p[0] + ox - 3, 185 + p[1] + oy, GLOW);
      titik(305 - p[0] + ox, 185 + p[1] + oy, CORE); titik(305 - p[0] + ox - 1, 185 + p[1] + oy, CORE); titik(305 - p[0] + ox - 2, 185 + p[1] + oy, CORE);
    }
  }
  function mataKedip(ox, oy) {
    var x;
    for (x = 241; x < 263; x++) { titik(x + ox, 195 + oy, CORE); titik(x + ox, 196 + oy, GLOW); }
    for (x = 281; x < 305; x++) { titik(x + ox, 197 + oy, CORE); titik(x + ox, 198 + oy, GLOW); }
  }

  /* ---------- keadaan ---------- */
  var mx = -1e9, my = -1e9, mouse = false, lx = 0, ly = 0;
  var tk = { until: 0, part: 1 };
  var kb = { next: 0.6, burst: 6, last: -9, count: 0, paw: 0, until: [0, 0], key: -1, keyUntil: 0, keyX: 270 };
  var kedip = { next: 3, until: 0 };
  var telingaT = { next: 2, until: 0, sisi: 0 };
  var petal = [], i0;
  for (i0 = 0; i0 < 9; i0++) petal.push({ x: 430 + rnd() * 55, y: 30 + rnd() * 70, sx: 3 + rnd() * 4, sy: 6 + rnd() * 5, ph: rnd() * 6.28, big: rnd() < 0.35, t0: rnd() * 16 });
  var PCOL1 = rgb(255, 232, 244), PCOL2 = rgb(247, 178, 212);

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mx = e.clientX; my = e.clientY; mouse = true;
    var h = hitAt(e.clientX, e.clientY);
    cv.style.cursor = h ? 'pointer' : '';
  }, { passive: true });
  document.addEventListener('mouseleave', function () { mouse = false; });
  window.addEventListener('blur', function () { mouse = false; });
  function hitAt(cx, cy) {
    var r = cv.getBoundingClientRect();
    if (!r.width) return 0;
    var gx = Math.floor((cx - r.left) / r.width * W), gy = Math.floor((cy - r.top) / r.height * H), dx, dy, v;
    for (dy = -2; dy <= 2; dy++) for (dx = -2; dx <= 2; dx++) {
      if (gx + dx < 0 || gx + dx >= W || gy + dy < 0 || gy + dy >= H) continue;
      v = hit[(gy + dy) * W + gx + dx]; if (v) return v;
    }
    return 0;
  }
  var tNow = 0;
  cv.addEventListener('pointerdown', function (e) {
    var h = hitAt(e.clientX, e.clientY);
    if (h) { tk.part = h; tk.until = tNow + 1.7; }
  });

  /* ---------- satu frame ---------- */
  function render(t) {
    tNow = t;
    var r = cv.getBoundingClientRect(), near = false, geli = t < tk.until, i;
    var cx0 = r.left + r.width * 292 / W, cy0 = r.top + r.height * 176 / H, rad = r.width * 0.34;
    if (mouse && r.width) {
      var d = Math.sqrt((mx - cx0) * (mx - cx0) + (my - cy0) * (my - cy0));
      near = d < rad;
    }
    var tx = near ? cl((mx - cx0) / (r.width * 0.16), -1, 1) : 0, ty = near ? cl((my - cy0) / (r.height * 0.16), -1, 1) : 0;
    lx += (tx - lx) * 0.3; ly += (ty - ly) * 0.3;

    out.set(plate);

    /* awan */
    drawCloud(S.awan1, Math.round(9 * Math.sin(t * 0.16)));
    drawCloud(S.awan2, Math.round(8 * Math.sin(t * 0.12 + 2)));

    /* cahaya */
    terang(S.lampu, 1 + 0.07 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 5.1));
    terang(S.logo, 0.82 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.2)));

    /* tumbuhan tertiup angin */
    drawRow(S.ivy, function (y) { return Math.round(1.5 * (y / 180 + 0.2) * Math.sin(t * 0.9 + y * 0.05)); }, 0);
    drawRow(S.ivy2, function (y) { return Math.round(1.1 * Math.sin(t * 1.1 + y * 0.09)); }, 0);
    drawRow(S.tkiri, function (y) { return Math.round(1.3 * ((274 - y) / 70) * Math.sin(t * 1.0 + y * 0.03)); }, 0);
    drawRow(S.trak, function (y) { return Math.round(1.1 * Math.sin(t * 1.2 + 1)); }, 0);
    drawRow(S.tjen, function (y) { return Math.round(1.0 * Math.sin(t * 1.4 + 2)); }, 0);

    /* anjing di ambang jendela */
    var dogDy = Math.sin(t * 1.5) > 0.7 ? -1 : 0;
    draw(S.dog, 0, dogDy);
    if ((t % 3.8) < 0.14) { var e0; for (e0 = 0; e0 < S.dogEye.n; e0++) titik(S.dogEye.x[e0], S.dogEye.y[e0] + dogDy, rgb(244, 244, 250)); }

    /* gelembung dan percikan */
    var gelDy = Math.sin(t * 2.0) > 0.3 ? -1 : 0;
    draw(S.gel, 0, gelDy);
    if (geli) teksGelembung(KATA[tk.part], gelDy);
    for (i = 0; i < 3; i++) if ((((t * 1.5 + i * 0.34) % 1) < 0.72) || geli) draw(S['perc' + i], 0, 0);

    /* ekor */
    var tailA = geli ? 2.6 : (near ? 2.0 : 1.4), tailW = geli ? 11 : (near ? 4.5 : 2.2);
    drawRow(S.ekor, function (y) { return Math.round(tailA * Math.sin(t * tailW) * ((263 - y) / 35)); }, 0);

    /* mengetik */
    var pawDy = [0, 0];
    if (!near && !geli) {
      if (t >= kb.next) {
        kb.paw = rnd() < 0.7 ? 1 - kb.paw : kb.paw;
        kb.until[kb.paw] = t + 0.11; kb.key = kb.paw; kb.keyUntil = t + 0.13;
        kb.keyX = 263 + ((rnd() * 12) | 0) * 4; kb.last = t; kb.count++;
        kb.burst--;
        if (kb.burst <= 0) { kb.burst = 6 + ((rnd() * 7) | 0); kb.next = t + 0.7 + rnd() * 1.1; }
        else kb.next = t + 0.09 + rnd() * 0.13;
      }
      pawDy[0] = t < kb.until[0] ? 1 : 0; pawDy[1] = t < kb.until[1] ? 1 : 0;
    }
    if (geli) { var sh = Math.floor(t * 14) % 2; pawDy[0] = -1 - sh; pawDy[1] = -2 + sh; }

    /* kepala */
    var hx = Math.round(lx * 1.2), hy = Math.round(ly * 0.8), ex = Math.round(lx * 2), ey = Math.round(ly * 1);
    var nafas = Math.sin(t * 1.7) > 0.55 ? 1 : 0;
    if (!near && !geli) { hy += nafas; if (t - kb.last < 0.12 && kb.count % 3 === 0) hy += 1; }
    else if (near) hy += nafas ? 1 : 0;
    if (geli) { hx = (Math.floor(t * 14) % 2) ? 1 : -1; hy = (Math.floor(t * 7) % 2) ? -1 : 0; }
    draw(S.kepala, hx, hy);
    for (i = 0; i < S.mata.n; i++) titik(S.mata.x[i] + hx, S.mata.y[i] + hy, VCOL);
    /* telinga berkedut */
    if (t >= telingaT.next) { telingaT.until = t + 0.28; telingaT.sisi = (rnd() * 3) | 0; telingaT.next = t + (near ? 1.2 + rnd() : 4 + rnd() * 3); }
    var tw = (t < telingaT.until || geli) ? 1 : 0, tL = (tw && (telingaT.sisi !== 1 || geli)) ? -2 : 0, tR = (tw && (telingaT.sisi !== 0 || geli)) ? 2 : 0;
    if (geli) { var s2 = (Math.floor(t * 14) % 2) ? 1 : -1; tL = 2 * s2; tR = -2 * s2; }
    drawRow(S.telL, function (y) { return hx + Math.round(tL * (147 - y) / 35); }, hy);
    drawRow(S.telR, function (y) { return hx + Math.round(tR * (150 - y) / 36); }, hy);
    /* mata */
    if (t >= kedip.next) { kedip.until = t + 0.15; kedip.next = t + 3 + rnd() * 3.5; }
    if (geli) mataSipit(hx, hy);
    else if (t < kedip.until) mataKedip(hx, hy);
    else draw(S.mata, hx + ex, hy + ey);
    /* tangan di atas kepala */
    draw(S.pawL, geli ? hx : 0, pawDy[0]);
    draw(S.pawR, geli ? hx : 0, pawDy[1]);
    if (t < kb.keyUntil && !geli) { var kx; for (kx = 0; kx < 3; kx++) { campur(kb.keyX + kx, 288, 215, 232, 255, 0.7); campur(kb.keyX + kx, 289, 215, 232, 255, 0.7); } }

    /* uap mug */
    var k, j, ux, ua;
    for (k = 0; k < 3; k++) for (j = 0; j < 22; j++) {
      if (((j + Math.floor(t * 7) + k * 3) % 4) === 3) continue;
      ux = 366 + k * 5 + Math.round(1.6 * Math.sin(j * 0.35 + t * 2.2 + k * 2));
      ua = 0.5 * (1 - j / 22);
      campur(ux, 260 - j, 245, 248, 255, ua);
    }
    /* kelopak sakura */
    for (i = 0; i < petal.length; i++) {
      var pt = petal[i], tt = (t + pt.t0) % 18, px = pt.x - tt * pt.sx + 2 * Math.sin(tt * 1.3 + pt.ph), py = pt.y + tt * pt.sy;
      if (py > 134 || px < 378) continue;
      var xi = Math.round(px), yi = Math.round(py), c = pt.big ? PCOL2 : PCOL1;
      if (mLangit[yi * W + xi] || (xi > 440 && yi < 125)) { titik(xi, yi, c); if (pt.big) titik(xi + 1, yi, PCOL1); }
    }
    ctx.putImageData(im, 0, 0);
  }

  /* ---------- putaran ---------- */
  var raf = 0, last = 0, t0 = 0, aktif = false, terlihat = true;
  function langkah(ts) {
    if (!aktif) return;
    raf = requestAnimationFrame(langkah);
    if (ts - last < 48) return;                  /* sekitar 20 fps */
    last = ts;
    render((ts - t0) / 1000);
  }
  function mulai() {
    if (aktif || !terlihat || document.hidden) return;
    aktif = true; t0 = performance.now() - tNow * 1000; raf = requestAnimationFrame(langkah);
  }
  function henti() { aktif = false; if (raf) cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) henti(); else mulai(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { terlihat = es[0].isIntersecting; if (terlihat) mulai(); else henti(); }, { threshold: 0.05 }).observe(cv);
  }
  if (rm && rm.addEventListener) rm.addEventListener('change', function () { if (rm.matches) { henti(); out.set(base); ctx.putImageData(im, 0, 0); } });
  mulai();
})();
