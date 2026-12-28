"""Ұстаздың үстелі: ағаш тақтай, мата мұқабалы кітаптар, қарындаш салынған металл стақан, модель тіреуіші -> build/props.glb"""
import sys
import time
import bpy
import numpy as np
import bake as B
from sdf import Grid, capsule, noise, smax, smin, step
from weave import weave

OUT = sys.argv[1]; t0 = time.time(); s = B.reset(); outs = []
mixc = lambda c, h, k: c * (1 - k[:, None]) + B.lin(h) * k[:, None]


def part(name, g, vol, tris, size, paint, bump=(), fx=None, metal=0, angle=45):
    v, f = g.mesh(vol); c, r = paint(v); hi = B.mesh(name + '_hi', v, f, {'col': np.clip(c, 0, 1), 'rough': r}); hm = B.hi_material(hi, bump)
    if fx: fx(hm)
    lo = B.lowpoly(hi, tris, name, angle); B.bake(hi, lo, hm, size, ext=.10, metal=metal, ao_samples=20); bpy.data.objects.remove(hi); outs.append(lo); print(name, round(time.time() - t0, 1), flush=True)


# үстел тақтайы: үш тақтай, жұмыр жиек; үсті z=0
g = Grid((-9.4, -3.0, -.62), (6.4, 3.4, .06), .055); x, y, z = g.P; box = smax(smax(np.abs(x + 1.5) - 7.6, np.abs(y - .2) - 2.95, .12), np.abs(z + .28) - .28, .12)
for q in (-.75, 1.15): box = smax(box, .06 - np.sqrt((y - q) ** 2 + (z - .01) ** 2), .03)
def wood(v):
    x_, y_, z_ = v.T; b = np.digitize(y_, [-.75, 1.15]); o = b * 3.7; w = y_ * 3.1 + o + .38 * np.sin(x_ * .33 + o) + .10 * np.sin(x_ * .9 + y_ * 2 + o * 2); ring = np.sin(w * 6 + .8 * np.sin(x_ * .9 + o)); fine = np.sin(w * 46 + np.sin(x_ * .7)) * .5 + np.sin(w * 91 + x_) * .3; t = ring * .5 + fine * .12 + (b - 1) * .35
    kn = sum(np.exp(-(((x_ - a) / .32) ** 2 + ((y_ - c_) / .16) ** 2)) for a, c_ in ((-5.2, -.1), (2.8, 2.0), (4.6, -1.7))); c = B.ramp(t, [(-1.3, '#5b341b'), (-.3, '#7c4c29'), (.5, '#94602f'), (1.3, '#a97740')]); return mixc(c, '#3a2011', np.clip(kn, 0, 1) * .8), .38 + .03 * fine + .05 * ring
part('desk', g, box, 3000, 2048, wood, [(16, .003, (.05, 1, 1))])
# кітаптар
def book(name, cx, cy, z0, w, d, h, rot, cover, fold):
    c_, s_ = np.cos(rot), np.sin(rot); R = max(w, d) / 2 + .25; g = Grid((cx - R, cy - R, z0 - .03), (cx + R, cy + R, z0 + h + .05), .026); x, y, z = g.P; u = (x - cx) * c_ + (y - cy) * s_; w_ = -(x - cx) * s_ + (y - cy) * c_; zz = z - z0 - h / 2; T = .045
    lid = smax(np.maximum(np.abs(u) - w / 2, np.abs(w_) - d / 2), np.abs(np.abs(zz) - h / 2 + T) - T, .02); spine = smax(np.abs(np.sqrt(np.maximum(-(u + w / 2 - .16), 0) ** 2 * 1.6 + (zz * .55) ** 2) - .16) - .05 if False else np.abs(u + w / 2 + .02 - .10 * (zz / h * 2) ** 2) - T, np.maximum(np.abs(w_) - d / 2, np.abs(zz) - h / 2), .02); cov = smin(lid, spine, .05)
    pg = np.maximum(np.maximum(np.abs(u - .01 + .03 * (1 - (zz / h * 2) ** 2) * (u > 0)) - w / 2 + .09, np.abs(w_) - d / 2 + .08), np.abs(zz) - h / 2 + T * 1.5); vol = np.minimum(cov, pg); A, C = g.full(cov), g.full(pg)
    def paint(v):
        a, p = np.abs(g.at(A, v)), np.abs(g.at(C, v)); isp = p < a; ln = np.sin((v[:, 2] - z0) * 150 + 2 * np.sin(v[:, 0] * 9 + v[:, 1] * 7)); c = np.where(isp[:, None], B.lin('#e6d9bd') * (1 + .16 * ln[:, None]), B.lin(cover) * (1 + .04 * np.sin(v @ np.array([5, 7, 3.]))[:, None])); uu = (v[:, 0] - cx) * c_ + (v[:, 1] - cy) * s_; ww = -(v[:, 0] - cx) * s_ + (v[:, 1] - cy) * c_; sp = (uu < -w / 2 + .03) & ~isp; gold = sp & ((np.abs(np.abs(ww) - d / 2 + .28) < .025) | (np.abs(np.abs(ww) - d / 2 + .38) < .012) | ((np.abs(ww) < d * .2) & (np.abs(v[:, 2] - z0 - h / 2) < h * .10))); c = np.where(gold[:, None], B.lin('#d8b25c'), c); return c, np.where(gold, .3, np.where(isp, .8, .72))
    part(name, g, vol, 3000, 512, paint, fx=lambda hm: weave(hm, .034, .004))
book('book1', 4.15, 1.35, 0, 2.7, 3.4, .62, .06, '#7a2130', 0); book('book2', 4.10, 1.30, .625, 2.45, 3.1, .52, -.10, '#1f4a46', 0); book('book3', 4.2, 1.35, 1.15, 2.2, 2.8, .46, .16, '#b1842f', 0)
# металл стақан мен қарындаштар (кітап үстінде емес, үстелде)
cx, cy = 4.9, -1.55; g = Grid((cx - .62, cy - .62, -.02), (cx + .62, cy + .62, 1.5), .022); x, y, z = g.P; r = np.sqrt((x - cx) ** 2 + (y - cy) ** 2); wall = smax(np.abs(r - .50 - .02 * z) - .028, np.abs(z - .68) - .66, .02); fl = np.maximum(r - .5, np.abs(z - .05) - .04); rim = np.sqrt((r - .525) ** 2 + (z - 1.33) ** 2) - .045; beads = np.sqrt((r - .515) ** 2 + (z - .22) ** 2) - .035
part('cup', g, smin(np.minimum(wall, fl), np.minimum(rim, beads), .02), 5000, 512, lambda v: (np.tile(B.lin('#b9bdc0'), (len(v), 1)), .27 + .05 * np.sin(v[:, 2] * 60)), [(30, .002, (.1, .1, 3))], metal=1)
for i, (a, tilt, col, L) in enumerate(((.5, .16, '#c8402a', 2.35), (2.2, .20, '#e0a21c', 2.6), (3.6, .17, '#27588f', 2.2), (5.0, .19, '#2c7a4b', 2.45))):
    ax = np.array([np.cos(a) * tilt, np.sin(a) * tilt, 1.]); ax /= np.linalg.norm(ax); b0 = np.array([cx - np.cos(a) * .12, cy - np.sin(a) * .12, .10]); e = b0 + ax * L; g = Grid(np.minimum(b0, e) - .13, np.maximum(b0, e) + .13, .016); P = g.P; t = sum((P[k] - b0[k]) * ax[k] for k in range(3)); e1 = np.cross(ax, [0, 1, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); u = sum((P[k] - b0[k]) * e1[k] for k in range(3)); w = sum((P[k] - b0[k]) * e2[k] for k in range(3)); hexa = np.maximum(np.maximum(np.abs(w), np.abs(.866 * u + .5 * w)), np.abs(.866 * u - .5 * w)) - .078; rr = np.sqrt(u * u + w * w); cone = rr - (L - t) * .23; vol = smax(smax(hexa, cone, .006), -t, .01)
    def pp(v, b0=b0, ax=ax, L=L, col=col):
        t = (v - b0) @ ax; q = (v - b0) - t[:, None] * ax; ang = np.arctan2(q[:, 1], q[:, 0]); k = L - .36 + .025 * np.abs(np.sin(ang * 3)); c = np.where((t > L - .11)[:, None], B.lin('#22201f'), np.where((t > k)[:, None], B.lin('#d9ab74') * (1 + .1 * np.sin(t * 60 + ang * 4))[:, None], B.lin(col))); return c, np.where(t > k, .75, .28)
    part(f'pencil{i}', g, vol, 900, 256, pp)
# модель тіреуіші: ағаш табан мен жез сақина
sx, sy = -4.6, -.35; g = Grid((sx - 1.3, sy - 1.3, -.02), (sx + 1.3, sy + 1.3, .42), .024); x, y, z = g.P; r = np.sqrt((x - sx) ** 2 + (y - sy) ** 2); prof = 1.16 - .10 * step(.16, .24, z) - .10 * step(.02, .10, z) * step(.16, .08, z) * 0 - .05 * np.exp(-((z - .17) / .03) ** 2)
part('stand', g, smax(r - prof, np.abs(z - .17) - .17, .04), 3500, 512, lambda v: (B.ramp(np.sin(v[:, 1] * 9 + .6 * np.sin(v[:, 0] * 2)) + .4 * np.sin(v[:, 1] * 70 + 3 * np.sin(v[:, 0] * 3)), [(-1.3, '#3a2012'), (0, '#532f1a'), (1.3, '#6d4325')]), np.full(len(v), .28)), [(14, .003, (.1, 1, 1))])
g = Grid((sx - 1.05, sy - 1.05, .28), (sx + 1.05, sy + 1.05, .48), .02); x, y, z = g.P; r = np.sqrt((x - sx) ** 2 + (y - sy) ** 2); part('stand_ring', g, np.sqrt((r - .88) ** 2 + (z - .345) ** 2) - .045, 3000, 256, lambda v: (np.tile(B.lin('#cfa455'), (len(v), 1)), np.full(len(v), .22)), metal=1)
B.export(OUT, outs); print('дайын', round(time.time() - t0, 1))
