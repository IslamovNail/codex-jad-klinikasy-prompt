"""Турбиналық ұштық: сырты, роторы, мойынтіректері, түтіктері, боры бөлек. Бірлік: мм, артқы ұшы +x, бор -z."""
import sys
import time
import numpy as np
import bake as B
from sdf import Grid, capsule, noise, smax, smin, step

OUT = sys.argv[1] if len(sys.argv) > 1 else 'build/handpiece.glb'; Q = float(sys.argv[2]) if len(sys.argv) > 2 else 1.
t0 = time.time(); s = B.reset(); lows = []; tau = 2 * np.pi
KEY = np.array([(0, 0, 0), (6, 0, .1), (16, 0, 1.3), (28, 0, 4.4), (44, 0, 8.6), (62, 0, 11.6), (84, 0, 13.6), (104, 0, 14.7), (128, 0, 15.6)], float)


def path(n=900):
    from scipy.interpolate import CubicSpline
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(KEY, axis=0), axis=1))]; c = CubicSpline(d, KEY); u = np.linspace(0, d[-1], n); p, t = c(u), c(u, 1)
    return u, p, t / np.linalg.norm(t, axis=1)[:, None]


U, PP, TT = path()


def at(u): return np.stack([np.interp(u, U, PP[:, i]) for i in range(3)], -1), np.stack([np.interp(u, U, TT[:, i]) for i in range(3)], -1)


def sweep(prof, nseg, disp=None, axis=None, dense=0.):
    """prof: [(жол бойымен орны, радиус)]; axis берілсе, z осімен айналдырады. Қайтарады: төбелер, төртбұрыштар, uv, (u, бұрыш)."""
    p = np.array(prof, float)
    if dense:
        q = [p[0]]
        for a, b in zip(p, p[1:]): n = max(1, int(np.ceil(np.linalg.norm(b - a) / dense))); q += [a + (b - a) * k / n for k in range(1, n + 1)]
        p = np.array(q)
    a = np.arange(nseg + 1) / nseg * tau; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    uu, aa = np.repeat(p[:, 0], nseg + 1), np.tile(a, len(p)); r = np.repeat(p[:, 1], nseg + 1)
    if disp is not None: r = r + disp(uu, aa)
    if axis is None:
        c, t = at(uu); up = np.array([0, 1., 0]); n = np.cross(t, up); v = c + r[:, None] * (np.cos(aa)[:, None] * up + np.sin(aa)[:, None] * n)
    else: v = np.stack([r * np.cos(aa), r * np.sin(aa), uu], -1)
    i = np.arange(len(p) - 1)[:, None] * (nseg + 1) + np.arange(nseg)[None]; f = np.stack([i, i + 1, i + nseg + 2, i + nseg + 1], -1).reshape(-1, 4)
    return v, f, np.stack([np.tile(a / tau, len(p)), np.repeat(L / L[-1], nseg + 1)], -1), uu, aa


def bevel(pts, r=.12, n=4):
    """Қырларды доғалайды."""
    p = [np.array(q, float) for q in pts]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b); k = min(r, la * .45, lc * .45)
        if k < 1e-4: out.append(b); continue
        s0, s1 = b + (a - b) / la * k, b + (c - b) / lc * k
        out += [(1 - t) ** 2 * s0 + 2 * t * (1 - t) * b + t * t * s1 for t in np.linspace(0, 1, n)]
    return out + [p[-1]]


def setuv(o, uv):
    l = o.data.uv_layers.new(name='UVMap'); vi = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', uv[vi].astype(np.float32).ravel())


def metal(v, base='#c9ccce', rough=.24, seed=1, wear=1.):
    rng = np.random.default_rng(seed); n = np.zeros(len(v))
    for _ in range(26): k = rng.normal(size=3) * rng.uniform(.1, 1.1); n += np.cos(v @ k + rng.uniform(0, 6))
    n /= 3.6; c = B.lin(base) * (1 - .035 * np.clip(n, -1, 1))[:, None]; return c, np.clip(rough + .045 * n * wear, .06, 1)


def lathe(name, prof, seg_lo, size, paint, disp=None, axis=None, bump=(), metalv=1, dense=.12, seg_hi=720, ext=.1):
    v, f, uv, _, _ = sweep(prof, seg_lo, None, axis); lo = B.mesh(name, v, f); setuv(lo, uv)
    v, f, uv, uu, aa = sweep(prof, int(seg_hi * Q), disp, axis, dense / Q); c, r = paint(v, uu, aa); hi = B.mesh(name + '_hi', v, f, {'col': c, 'rough': r})
    hm = B.hi_material(hi, bump); B.bake(hi, lo, hm, size, ext=ext, metal=metalv); hi.hide_render = True; lows.append(lo); print(name, len(lo.data.polygons) * 2, round(time.time() - t0, 1), flush=True); return lo


def solid(name, g, vol, tris, size, paint, bump=(), metalv=1, angle=50):
    v, f = g.mesh(vol); c, r = paint(v); hi = B.mesh(name + '_hi', v, f, {'col': c, 'rough': r}); hm = B.hi_material(hi, bump); lo = B.lowpoly(hi, tris, name, angle)
    B.bake(hi, lo, hm, size, ext=.08, metal=metalv); hi.hide_render = True; lows.append(lo); print(name, len(f), '->', len(lo.data.polygons), round(time.time() - t0, 1), flush=True); return lo


BRUSH = [(3.2, .0030, (9, .12, .12)), (11, .0012, (7, .15, .15))]
# ---- басы мен мойны: бір тұтас құйма
hh = .11 / Q; g = Grid((-6.6, -6.6, -7.8), (31, 6.6, 9.6), hh); x, y, zz = g.P; rr = np.sqrt(x * x + y * y)
hd = smax(rr - 5.35 + .010 * (zz + .5) ** 2, np.abs(zz + .1) - 5.7, 1.1)
low = smax(rr - 3.6, np.abs(zz + 5.9) - .75, .3); hd = smin(hd, low, .5)
u = np.linspace(0, 30.8, 40); c, _ = at(u); rad = np.interp(u, [0, 6, 13, 22, 30.8], [3.7, 3.65, 3.55, 4.05, 4.85]); neck = None
for i in range(len(u) - 1): q = capsule(g.P, c[i], c[i + 1], rad[i], rad[i + 1]); neck = q if neck is None else np.minimum(neck, q)
cend, tend = at(np.array([30.2])); cut = (x - cend[0, 0]) * tend[0, 0] + (zz - cend[0, 2]) * tend[0, 2]
ext = smin(hd, neck, 2.2); ext = smax(ext, cut, .15)
inner = smax(rr - 4.35, np.abs(zz) - 4.9, .2); inner = np.minimum(inner, smax(rr - 1.7, zz, .05))  # бор тесігі
inner = np.minimum(inner, smax(rr - 4.05, 3.5 - zz, .1))
bore = None
for i in range(4, len(u) - 1): q = capsule(g.P, c[i], c[i + 1], rad[i] - .95, rad[i + 1] - .95); bore = q if bore is None else np.minimum(bore, q)
inner = np.minimum(inner, bore)
holes = None
for a in (.55, -.55, 2.1, -2.1):
    q = capsule(g.P, (4.35 * np.cos(a), 4.35 * np.sin(a), -7.2), (4.7 * np.cos(a), 4.7 * np.sin(a), -4.3), .27); holes = q if holes is None else np.minimum(holes, q)
q = capsule(g.P, (4.6, 0, -6.6), (4.75, 0, -4.6), .62); holes = np.minimum(holes, q)
head = smax(smax(ext, -inner, .06), -holes, .08)
def ph(v):
    c, r = metal(v, '#c6c9cb', .23, 3); return c, r
solid('head', g, head, 26000, 2048, ph, BRUSH)
led = smax(capsule(g.P, (4.62, 0, -6.4), (4.75, 0, -4.7), .56), -6.45 - zz, .05); solid('led', g, led, 900, 128, lambda v: (np.tile(B.lin('#eef3f6'), (len(v), 1)), np.full(len(v), .08)), metalv=0)
# ---- тұтқа
def knurl(uu, aa):
    w = step(52, 54, uu) * step(92, 90, uu); a = np.sin(aa * 34 + uu * 3.1); b = np.sin(aa * 34 - uu * 3.1); return w * .10 * (np.clip(a * b, -.2, 1) - .3)
prof = [(30.3, 4.0), (30.3, 4.85), (31.2, 4.95), (31.2, 4.72), (31.9, 4.72), (31.9, 5.02), (40, 5.75), (49, 6.45), (49, 6.25), (49.6, 6.25), (49.6, 6.55), (52, 6.65), (62, 7.05), (76, 7.2), (91, 6.95), (92.5, 6.9), (92.5, 6.62), (93.4, 6.62), (93.4, 6.95), (102, 6.95), (102.5, 6.75), (102.5, 5.9), (92, 6.0), (76, 6.3), (62, 6.1), (45, 5.0), (30.3, 4.0)]
def pg(v, uu, aa):
    c, r = metal(v, '#c9cccd', .22, 5); k = step(52, 54, uu) * step(92, 90, uu); gr = np.clip(-knurl(uu, aa) / .05, 0, 1); c = c * (1 - .28 * gr * k)[:, None]; return c, r + .10 * k
lathe('grip', bevel(prof, .16), 112, 2048, pg, knurl, bump=BRUSH, seg_hi=1500, dense=.13)
prof = [(101.6, 5.2), (101.6, 6.7), (103.2, 6.7), (103.2, 6.45), (103.8, 6.45), (103.8, 7.0), (113.5, 7.0), (113.5, 6.6), (115, 6.6), (115, 5.6), (122, 5.6), (122, 5.0), (101.6, 5.2)]
def grooves(uu, aa): return np.where((uu > 104.6) & (uu < 112.8), -.16 * np.clip(np.cos(aa * 40), 0, 1) ** 2, 0) + np.where((uu > 115.4) & (uu < 121.6), -.13 * (.5 + .5 * np.cos(uu / .55 * tau)), 0)
lathe('coupling', bevel(prof, .14), 96, 1024, lambda v, u, a: metal(v, '#b9bcbe', .28, 7), grooves, bump=BRUSH, seg_hi=1500)
# ---- ішкі түтіктер мен артқы тығын
def tubev(offs, r, u0, u1, n=60):
    uu = np.linspace(u0, u1, n); c, t = at(uu); up = np.array([0, 1., 0]); nn = np.cross(t, up); k = np.interp(uu, [u0, 40, u1], [.45, .8, 1]); return c + (offs[0] * up + offs[1] * nn) * k[:, None], r
def pipe(name, items, col, rough, met):
    V, F, UV, n = [], [], [], 0
    for off, r, u0, u1 in items:
        cc, _ = tubev(off, r, u0, u1); a = np.arange(21) / 20 * tau
        t = np.gradient(cc, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; up = np.array([0, 1., 0]); nn = np.cross(t, up); up2 = np.cross(nn, t)
        for rad, flip in ((r, 0), (r * .68, 1)):
            v = (cc[:, None] + rad * (np.cos(a)[None, :, None] * up2[:, None] + np.sin(a)[None, :, None] * nn[:, None])).reshape(-1, 3); i = np.arange(len(cc) - 1)[:, None] * 21 + np.arange(20)[None]
            q = np.stack([i, i + 1, i + 22, i + 21], -1).reshape(-1, 4); q = q[:, ::-1] if flip else q; F.append(q + n); V.append(v); UV.append(np.stack([np.tile(a / tau, len(cc)), np.repeat(np.linspace(0, 1, len(cc)), 21)], -1)); n += len(v)
        for e in (0, len(cc) - 1):
            i = np.arange(20); A, C = n - 2 * len(cc) * 21 + e * 21, n - len(cc) * 21 + e * 21; q = np.stack([A + i, A + i + 1, C + i + 1, C + i], -1); F.append(q if e else q[:, ::-1])
    V, F, UV = map(np.concatenate, (V, F, UV)); lo = B.mesh(name, V, F); setuv(lo, UV); c, r = metal(V, col, rough, 9); hi = B.mesh(name + '_hi', V, F, {'col': c, 'rough': r}); hm = B.hi_material(hi, BRUSH if met else ()); B.bake(hi, lo, hm, 512, metal=met, ext=.05, ao=False); hi.hide_render = True; lows.append(lo)
pipe('tube_air', [((-1.4, 1.2), 1.25, 9, 121)], '#c8cbcd', .25, 1); pipe('tube_water', [((2.1, 1.0), .75, 14, 121)], '#b9793f', .3, 1); pipe('tube_exhaust', [((.4, -2.1), 1.45, 12, 121)], '#a9adb0', .32, 1)
# ---- артқы төсем: ауа, су, шығар ауа, жарық тесіктері
g = Grid((117.2, -5.4, 9.6), (121.4, 5.4, 21), .1); x, y, zz = g.P; c0, t0_ = at(np.array([119.4])); c0, t0_ = c0[0], t0_[0]; ax = (x - c0[0]) * t0_[0] + (zz - c0[2]) * t0_[2]; nx, nz = -t0_[2], t0_[0]; pz = (x - c0[0]) * nx + (zz - c0[2]) * nz
gas = smax(np.sqrt(y * y + pz * pz) - 4.92, np.abs(ax) - 1.1, .12)
for oy, oz, r in ((-1.4, 1.2, 1.05), (2.1, 1.0, .6), (.4, -2.1, 1.2), (-2.6, -1.6, .55)): gas = smax(gas, r - np.sqrt((y - oy) ** 2 + (pz - oz) ** 2), .08)
solid('gasket', g, gas, 5000, 512, lambda v: (np.tile(B.lin('#23282b'), (len(v), 1)), np.full(len(v), .62)), [(9, .012, (1, 1, 1))], metalv=0)
# ---- батырма қақпағы
prof = [(3.7, .02), (3.7, 3.9), (5.75, 3.95), (5.75, 4.75), (6.5, 4.75), (7.05, 4.35), (7.05, 3.55), (6.75, 3.5), (6.75, 3.2), (7.35, 3.15), (7.55, 2.7), (7.42, 1.4), (7.38, .02)]
lathe('cap', bevel(prof, .13), 96, 1024, lambda v, u, a: metal(v, '#cfd2d3', .16, 11), axis=1, bump=[(4, .006, (1, 1, 1))], seg_hi=900, dense=.07)
# ---- ротор: білік, қалақтар, цанга
g = Grid((-4.6, -4.6, -7.2), (4.6, 4.6, 4.2), .07 / Q); x, y, zz = g.P; rr = np.sqrt(x * x + y * y); an = np.arctan2(y, x)
sh = smax(rr - 1.45, np.abs(zz + 1.6) - 5.0, .15); hub = smax(rr - 2.35, np.abs(zz) - 1.55, .15); n = 12; ph0 = (an + .30 * (rr - 2.2) ** 1 * 1.0) * n / tau; w = np.abs(ph0 - np.round(ph0)) * tau / n * rr - .20
bl = smax(smax(w, rr - 3.95, .1), np.abs(zz) - 1.45, .1); bl = smax(bl, 1.9 - rr, .1); disc = smax(rr - 3.7, np.abs(zz) - .16, .05); rot = smin(smin(sh, hub, .2), smin(bl, disc, .12), .18)
rot = smax(rot, -(rr - .86), .05); slit = np.minimum(np.abs(x), np.abs(y)) - .10; rot = smax(rot, -smax(slit, zz + 4.6, .03), .04)
solid('rotor', g, rot, 16000, 1024, lambda v: metal(v, '#c4b27e', .24, 13), [(5, .006, (1, 1, 1))])
for name, zc in (('bearing_top', 2.75), ('bearing_bottom', -2.75)):
    z1 = zz - zc; out = smax(np.maximum(rr - 4.25, 3.55 - rr), np.abs(z1) - .85, .08); inn = smax(np.maximum(rr - 2.05, 1.5 - rr), np.abs(z1) - .85, .08); gro = np.sqrt((rr - 2.8) ** 2 + z1 * z1) - .80
    race = smax(np.minimum(out, inn), -gro, .05); a8 = (an * 8 / tau); da = (a8 - np.round(a8)) * tau / 8; ball = np.sqrt((rr * np.cos(da) - 2.8) ** 2 + (rr * np.sin(da)) ** 2 + z1 * z1) - .74; q = np.minimum(race, ball)
    solid(name, g, q, 9000, 512, lambda v, zc=zc: ((lambda c, r, b: (np.where(b[:, None], B.lin('#eceae2'), c), np.where(b, .1, r)))(*metal(v, '#b7babd', .2, 15), np.abs(np.hypot(v[:, 0], v[:, 1]) - 2.8) < .7)), metalv=.75)
# ---- бор: болат сабы, көк сақинасы, алмаз түйіршікті шар басы
prof = [(-18.6 + .86 * (1 - np.cos(a)), .86 * np.sin(a) + .004) for a in np.linspace(0, 2.62, 26)] + [(-16.4, .40), (-14.6, .55), (-13.4, .80), (-4, .80), (3.2, .80), (3.4, .66), (3.4, .01)]
def grit(uu, aa):
    k = step(-16.75, -16.95, uu); i = np.round(uu / .055) * 1.; j = np.round(aa * 26); hs = np.modf(np.sin(i * 127.1 + j * 311.7) * 43758.5453)[0]; d = np.hypot(uu / .055 - i, aa * 26 - j); return k * (.075 * np.abs(hs) * np.clip(1 - d * 1.35, 0, 1) - .01)
def pb(v, uu, aa):
    c, r = metal(v, '#c3c6c8', .2, 17); g_ = np.clip(grit(uu, aa) / .04, 0, 1); k = step(-16.7, -16.95, uu); c = c * (1 - k)[:, None] + (B.lin('#8d9093') * (1 - g_)[:, None] + B.lin('#e9e6d6') * g_[:, None]) * k[:, None]; r = r + k * (.35 - .2 * g_); b = (step(-12.3, -12.2, uu) * step(-10.9, -11, uu))[:, None]; return c * (1 - b) + B.lin('#1b5fb8') * b, r + .12 * b[:, 0]
lathe('bur', prof, 40, 1024, pb, grit, axis=1, bump=[(6, .003, (1, 1, 8))], seg_hi=560, dense=.018, ext=.12)
import bpy
from mathutils import Matrix
for lo in lows: lo.data.transform(Matrix.Scale(.1, 4)); lo.data.update()
B.export(OUT, lows)
for o in list(bpy.data.objects):
    if o.name.endswith('_hi'): bpy.data.objects.remove(o)
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '.blend')); print('дайын', round(time.time() - t0, 1))
