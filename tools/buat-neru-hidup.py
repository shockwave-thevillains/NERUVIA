#!/usr/bin/env python3
"""Membuat assets/neru-hidup.js: topeng objek + kode animasi untuk adegan hero Neru.

Sumber tunggal: assets/neru-pixel.js (grid 488x324). Skrip ini TIDAK memotong gambar referensi
dan TIDAK memakai gambar baru. Ia hanya menandai objek (awan, kepala, tangan, ekor, daun, dst.)
di grid yang sama sebagai daftar run (y, x, panjang), lalu menulis kode animasi.
Pakai:  python3 tools/buat-neru-hidup.py
"""
import re, os, json
import numpy as np
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'assets', 'neru-pixel.js'), encoding='utf-8').read()
m = re.search(r'P=\[(.*?)\],R=\[(.*?)\],W=(\d+),H=(\d+);', src, re.S)
pal = [tuple(int(h.strip('"')[i:i+2], 16) for i in (0, 2, 4)) for h in m.group(1).split(',')]
runs_in = list(map(int, m.group(2).split(',')))
W, H = int(m.group(3)), int(m.group(4))
flat = np.zeros((W * H, 3), np.int64); p = 0
for i in range(0, len(runs_in), 2):
    flat[p:p + runs_in[i + 1]] = pal[runs_in[i]]; p += runs_in[i + 1]
A = flat.reshape(H, W, 3)
R, G, B = A[..., 0], A[..., 1], A[..., 2]
Lm = 0.299 * R + 0.587 * G + 0.114 * B
mn = A.min(2)

def box(x0, y0, x1, y1):
    k = np.zeros((H, W), bool); k[y0:y1, x0:x1] = True; return k
def comp(k, seed):
    lab, n = ndi.label(k, structure=np.ones((3, 3))); l = lab[seed[1], seed[0]]
    return (lab == l) if l > 0 else np.zeros_like(k)
def comps(k, minsize=1):
    lab, n = ndi.label(k, structure=np.ones((3, 3)))
    return [(lab == i) for i in range(1, n + 1) if (lab == i).sum() >= minsize]
def dil(k, r=1): return ndi.binary_dilation(k, structure=np.ones((3, 3)), iterations=r)
def fill(k): return ndi.binary_fill_holes(k)
def ell(cx, cy, rx, ry):
    yy, xx = np.mgrid[0:H, 0:W]; return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
def xmean(k): return np.argwhere(k)[:, 1].mean()

M = {}
# kepala
bub = box(176, 92, 227, 139)
furzone = box(224, 108, 383, 238) & ~box(224, 108, 236, 140)
furc = comp(furzone & (mn >= 200), (290, 152))
hd = fill(furc | (dil(furc, 2) & (Lm < 45) & furzone))
hd |= (ell(355, 206, 23, 27) & box(330, 176, 384, 236)) | (ell(219, 190, 10, 18) & box(207, 170, 231, 210))
hd = fill(hd) & box(206, 108, 384, 238) & ~bub
telL = hd & box(233, 108, 276, 147); telR = hd & box(318, 108, 364, 150)
visor = fill(hd & (Lm < 60) & box(228, 164, 326, 222))
mata = visor & (box(234, 180, 272, 206) | box(274, 181, 313, 208))
vcol = np.median(A[visor & ~mata], axis=0).astype(int)
M['kepala'] = hd & ~telL & ~telR & ~mata; M['telL'] = telL; M['telR'] = telR; M['mata'] = mata
# tangan, ekor
def paw(b, seed):
    f = comp(b & (mn >= 195), seed); return fill(f | (dil(f, 2) & (Lm < 45) & b))
M['pawL'] = paw(box(240, 248, 278, 286), (255, 268)) & ~hd
M['pawR'] = paw(box(277, 248, 339, 285), (300, 268)) & ~hd
M['ekor'] = fill(comp((((mn >= 200) | (Lm < 62)) & box(368, 228, 404, 263)), (378, 240))) & ~hd
# gelembung + percikan
bc = comp(box(176, 92, 227, 139) & ((mn >= 215) | (Lm < 40) | ((B > 200) & (R < 110) & (G < 170))), (205, 110))
M['gel'] = fill(bc)
yl = (R >= 225) & (G >= 165) & (B <= 110) & box(183, 146, 207, 194)
sp = sorted(comps(yl, 4), key=lambda k: -np.argwhere(k)[:, 0].mean())
for i, k in enumerate(sp[:3]): M['perc%d' % i] = k
# tumbuhan
gr = (G > R + 14) & (G > B + 10) & (G >= 100)
M['ivy'] = gr & box(56, 0, 106, 180); M['ivy2'] = gr & box(106, 0, 137, 48)
M['tkiri'] = gr & box(18, 204, 110, 274); M['trak'] = gr & box(138, 70, 176, 104)
M['tjen'] = gr & box(372, 170, 446, 204) & ~box(437, 140, 486, 170)
# anjing
dgc = comp(box(436, 138, 488, 206) & ((Lm < 62) | (mn >= 215)), (455, 175))
dog = fill(dgc) & ~box(436, 198, 488, 206)
M['dog'] = dog; M['dogEye'] = dog & (Lm < 40) & box(446, 176, 468, 186)
# cahaya (tidak dipindah, hanya diterangkan/digelapkan)
M['lampu'] = (R >= 150) & (R >= G) & (G >= B + 30) & box(96, 150, 165, 200)
M['logo'] = (B >= 200) & (G >= 150) & (R <= 140) & box(166, 224, 204, 262)
# langit + awan
rg = box(333, 88, 449, 135)
sky = (B >= 225) & (R <= 150) & (G >= 150)
cl = (R >= 205) & (G >= 225) & (B >= 240) & ((R - G) < 28) & (G >= R - 3) & box(333, 88, 439, 135) & ~dil(hd, 2)
langit = rg & (sky | cl)
cc = comps(cl, 6)
M['langit'] = langit
M['awan1'] = np.zeros((H, W), bool); M['awan2'] = np.zeros((H, W), bool)
for k in cc: M['awan1' if xmean(k) < 395 else 'awan2'] |= k
# sasaran klik
body = box(258, 232, 354, 284) & ~hd & ~M['pawL'] & ~M['pawR'] & ~M['ekor']
M['badan'] = body
M['hitK'] = fill(ndi.binary_closing(hd, structure=np.ones((3, 3)), iterations=7)) & ~M['pawL'] & ~M['pawR']

def runs(k):
    out = []
    for y in range(H):
        row = k[y]; x = 0
        while x < W:
            if row[x]:
                s = x
                while x < W and row[x]: x += 1
                out += [y, s, x - s]
            else: x += 1
    return out
data = {k: runs(v) for k, v in M.items()}
js_data = json.dumps(data, separators=(',', ':'))
tpl = open(os.path.join(ROOT, 'tools', 'neru-hidup.tpl.js'), encoding='utf-8').read()
js = tpl.replace('/*DATA*/null', js_data).replace('/*VISOR*/null', json.dumps([int(x) for x in vcol]))
open(os.path.join(ROOT, 'assets', 'neru-hidup.js'), 'w', encoding='utf-8').write(js)
print('neru-hidup.js', len(js), 'byte;', {k: int(v.sum()) for k, v in M.items()})
