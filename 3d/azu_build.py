"""Азу ұстаз: денесі (морфтары бар), көзі, көзілдірігі, киімі, қолдары, сызғышы, сүйегі -> build/azu.glb"""
import sys
import time
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont
import azu_shape as Z
import bake as B
from sdf import Grid, capsule, ellipsoid, noise, smax, smin, step
from weave import leather, weave

OUT = sys.argv[1] if len(sys.argv) > 1 else 'build/azu.glb'; Q = float(sys.argv[2]) if len(sys.argv) > 2 else 1.
t0 = time.time(); s = B.reset(); F = Z.FACES['A']; ER = F['er']; GROUND = .30
parts = {}                                   # атауы -> (нысан, сүйек)
log = lambda *a: print(*a, round(time.time() - t0, 1), flush=True)
rng = np.random.default_rng(7)
mixc = lambda c, h, k: c * (1 - k) + B.lin(h) * k


def solid(name, bone, g, vol, tris, size, paint, bump=(), fx=None, metal=0, angle=55, ext=.05, keep=None):
    v, f = g.mesh(vol); c, r = paint(v); hi = B.mesh(name + '_hi', v, f, {'col': np.clip(c, 0, 1), 'rough': r}); hm = B.hi_material(hi, bump)
    if fx: fx(hm)
    lo = B.lowpoly(hi, tris, name, angle); B.bake(hi, lo, hm, size, ext=ext, metal=metal, ao_samples=20); hi.hide_render = True; bpy.data.objects.remove(hi) if not keep else None
    parts[name] = (lo, bone); log(name, len(f), '->', len(lo.data.polygons)); return lo


def plain(name, bone, v, f, color, rough=.4, metal=0., alpha=None, img=None, uv=None):
    o = B.mesh(name, v, f); m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*B.lin(color), 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if alpha is not None: p.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if uv is not None: l = o.data.uv_layers.new(name='UVMap'); vi = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', uv[vi].astype(np.float32).ravel())
    if img is not None: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs[0], p.inputs['Base Color'])
    o.data.materials.append(m); parts[name] = (o, bone); return o


def flat(c, r): return lambda v: (np.tile(B.lin(c), (len(v), 1)) * (1 + .05 * np.sin(v @ np.array([3.1, 2.3, 4.7])))[:, None], np.full(len(v), r))


def tubemesh(pts, r, n=12, caps=True):
    P = np.array(pts, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; r = np.broadcast_to(r, len(P)); a = np.arange(n) / n * 2 * np.pi; u = np.cross(T[0], [0.3, .1, 1]); u /= np.linalg.norm(u); V = []
    for p, t, q in zip(P, T, r): u = u - t * (u @ t); u /= np.linalg.norm(u); w = np.cross(t, u); V.append(p + q * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    V = np.concatenate(V); i = np.arange(len(P) - 1)[:, None] * n + np.arange(n)[None]; j = np.arange(len(P) - 1)[:, None] * n + (np.arange(n) + 1)[None] % n; q = np.stack([i, j, j + n, i + n], -1).reshape(-1, 4); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    if caps: V = np.concatenate([V, P[:1], P[-1:]]); k = np.arange(n); kk = (k + 1) % n; b = (len(P) - 1) * n; f = np.concatenate([f, np.stack([kk, k, np.full(n, len(V) - 2)], -1), np.stack([b + k, b + kk, np.full(n, len(V) - 1)], -1)])
    return V, f


def join(ms):
    V, Fc, n = [], [], 0
    for v, f in ms: V.append(v); Fc.append(np.asarray(f) + n); n += len(v)
    return np.concatenate(V), np.concatenate(Fc)


# ---------- денесі ----------
SH = Z.shapes(F); g, vol, ex = Z.body(F, .036 / Q); v0, f0 = g.mesh(vol); v0 = v0.astype(np.float64); log('дене торы', len(v0))
rest = lambda v: SH['rest'][1](SH['rest'][0](v)); fis = g.at(ex['fis'] * step(-.35, -.05, g.P[2] - ex['H']), v0); N1, N2 = [noise(g.n, q / g.h, 30 + i) for i, q in enumerate((.35, 1.1))]; n1, n2 = g.at(N1, v0), g.at(N2, v0)


def paint_body(v):
    x, y, z = v.T; e = z + .10 * np.cos(np.arctan2(y, x) * 2); c = B.ramp(z + .25 * n2, [(1, '#dcc7a0'), (3.0, '#e8dcc2'), (4.6, '#ece4d2'), (6.6, '#e9e5da'), (7.5, '#dfe0dc')])
    root = step(2.72, 2.58, e)[:, None]; rc = B.ramp(z + .35 * n2, [(.4, '#b08a54'), (1.6, '#c9a872'), (2.7, '#d5b888')]); c = c * (1 - root) + rc * root; c = mixc(c, '#a07a45', (np.exp(-((e - 2.64) / .05) ** 2) * .35)[:, None])
    c = mixc(c, '#8d6a42', np.clip(fis * .75, 0, 1)[:, None]); c = mixc(c, '#f7f2e6', (np.clip(n1 * .4 + n2 * .4 - .5, 0, 1) * .3 * step(3, 4, z))[:, None]); front = y < -.3
    ch = sum(np.exp(-(((x - q * 1.62) / .44) ** 2 + ((z - F['mz'] - .42) / .30) ** 2)) for q in (-1, 1)) * front; c = mixc(c, '#e08e7c', (.50 * ch)[:, None])
    rho = np.sqrt((x / Z.A0) ** 2 + ((z - F['mz']) / Z.B0) ** 2); ys = Z.surf(x, z); lip = step(1.72, 1.38, rho) * step(.35, .1, y - ys) * front; c = mixc(c, '#cf8a7a', (.62 * lip)[:, None]); ins = ((rho < 1.6) & (y > ys + .20) & (y < 0) & (np.abs(z - F['mz']) < .7))
    deep = step(.16, .34, y - ys) * (rho < 1.7) * (y < 0) * (np.abs(z - F['mz']) < .75); c = mixc(c, '#7c2329', deep[:, None]); r = .26 + .025 * n1 + .22 * root[:, 0] - .06 * lip; r = r * (1 - deep) + .2 * deep
    for q in (-1, 1):
        cc = Z.eye_c(F, q); d = np.linalg.norm(v - cc, axis=1); ux, uz = (x - cc[0]) / (ER * Z.LA), (z - cc[2] - .02) / (ER * Z.LB); rr = np.sqrt(ux ** 2 + uz ** 2); rim = np.exp(-((rr - 1.02) / .07) ** 2) * (d < ER + .13) * front; c = mixc(c, '#c08676', (.55 * rim)[:, None]); up = step(1.45, 1.1, rr) * step(.1, .5, uz) * (d < ER + .3) * front; c = mixc(c, '#d9b7a2', (.30 * up)[:, None]); c = mixc(c, '#8f4a45', ((d < ER + .04) * front * 1.)[:, None])
        r = np.where(rim > .3, .16, r)
    return c, np.clip(r, .08, 1)


c, r = paint_body(v0); hi = B.mesh('body_hi', v0, f0, {'col': np.clip(c, 0, 1), 'rough': r}); hm = B.hi_material(hi, [(5, .006, (1, 1, 3)), (30, .0015, (1, 1, 1))]); lo = B.lowpoly(hi, 30000, 'body', 60)
B.bake(hi, lo, hm, 2048, ext=.05, ao_samples=20); bpy.data.objects.remove(hi); co = np.empty(len(lo.data.vertices) * 3); lo.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); base = rest(co); lo.data.vertices.foreach_set('co', base.ravel())
lo.shape_key_add(name='Basis')
for k, (mo, ey) in SH.items():
    if k == 'rest': continue
    p = (ey or SH['rest'][1])((mo or SH['rest'][0])(co)); sk = lo.shape_key_add(name=k); p = np.where(np.abs(p - base) < 1e-4, base, p); sk.value = 0; sk.data.foreach_set('co', p.ravel().astype(np.float32))
lo.data.update(); parts['body'] = (lo, None); log('body', len(lo.data.polygons))
# тіл
mc = np.array([0, float(Z.surf(np.array(0.), np.array(F['mz']))), F['mz']]); g = Grid((-.6, mc[1] - .1, mc[2] - .6), (.6, mc[1] + 1.1, mc[2] + .2), .025); x, y, z = g.P; tg = ellipsoid(g.P, (0, mc[1] + .55, mc[2] - .30), (.40, .42, .13)) + .035 * np.exp(-(x / .05) ** 2) * step(-.1, .1, z - mc[2] + .25)
solid('tongue', 'jaw', g, tg, 900, 256, flat('#c9545a', .28), [(9, .02, (1, 1, 1))])

# ---------- көзі ----------
iw = 512; yy, xx = np.mgrid[0:iw, 0:iw]; u = (xx + .5) / iw * 2 - 1; v = 1 - (yy + .5) / iw * 2; rr = np.hypot(u, v); th = np.arctan2(v, u); IR, PU = F['iris'], F['iris'] * .46; f1 = sum(np.sin(th * k + p) for k, p in ((23, 0), (41, 1.3), (67, 2.1), (97, .4), (131, 3))) / 5; q = np.clip((rr - PU) / (IR - PU), 0, 1); ir = B.ramp(q.ravel(), [(0, '#7a5a34'), (.18, '#6f8290'), (.45, '#4a7fae'), (.8, '#2f5f92'), (1, '#16304f')]).reshape(iw, iw, 3) * (1 + .38 * f1 * (1 - .5 * q))[..., None]
sc = np.tile(B.lin('#efebe4'), (iw, iw, 1)); vn = np.abs(sum(np.sin(u * a + v * b + 2 * np.sin(v * c_ + u * 3)) for a, b, c_ in ((9, 14, 5), (17, -8, 7), (-13, 21, 6))) / 3); sc = sc * (1 - .16 * step(.05, .0, vn) * step(.72, .98, rr))[..., None] * np.array([1, .97, .95]) ** (step(.7, 1, rr)[..., None] * 3)
im = np.where((rr < IR)[..., None], ir, sc); lim = np.exp(-((rr - IR) / .035) ** 2)[..., None] * .75; im = im * (1 - lim) + np.array([.01, .02, .035]) * lim; pu = step(PU + .015, PU - .015, rr)[..., None]; im = im * (1 - pu) + .002 * pu; srgb = np.where(im <= .0031308, im * 12.92, 1.055 * np.clip(im, 1e-6, None) ** (1 / 2.4) - .055); Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8)).save(B.TMP + '/iris.png'); IM = bpy.data.images.load(B.TMP + '/iris.png')
def ball(r, n=40, m=28, fn=None):
    a = np.linspace(0, np.pi, m); b = np.arange(n + 1) / n * 2 * np.pi; A, Bb = np.meshgrid(a, b, indexing='ij'); d = np.stack([np.sin(A) * np.cos(Bb), -np.cos(A), np.sin(A) * np.sin(Bb)], -1).reshape(-1, 3); rad = np.full(len(d), r) if fn is None else fn(np.hypot(d[:, 0], d[:, 2]), d[:, 1] < 0, r); vv = d * rad[:, None]; i = np.arange(m - 1)[:, None] * (n + 1) + np.arange(n)[None]; ff = np.stack([i, i + 1, i + n + 2, i + n + 1], -1).reshape(-1, 4); ff = ff[:, ::-1]; return vv, np.concatenate([ff[:, [0, 1, 2]], ff[:, [0, 2, 3]]]), np.stack([d[:, 0] * .5 + .5, d[:, 2] * .5 + .5], -1)
for sd, nm in ((-1, 'R'), (1, 'L')):
    c = Z.eye_c(F, sd); vv, ff, uv = ball(ER, fn=lambda q, fr, r: np.where(fr & (q < IR), r * (1 - .075 * (1 - (q / IR) ** 2)), r) * .985); plain('eye' + nm, 'eye' + nm, vv + c, ff, '#ffffff', .22, img=IM, uv=uv)
    vv, ff, uv = ball(ER, fn=lambda q, fr, r: r * (1 + .05 * np.where(fr, np.clip(1 - (q / (IR * 1.08)) ** 2, 0, 1), 0))); k = vv[:, 1] < -.05; keep = k[ff].all(1); plain('cornea' + nm, 'eye' + nm, vv + c, ff[keep], '#ffffff', .02, alpha=.12)
    # қас: жүздеген талшық
    hs = []
    for i in range(150):
        t = rng.uniform(-1, 1); x0 = c[0] + sd * (-.02) + t * .58; z0 = c[2] + ER * 1.30 + .15 * (1 - t * t) + rng.uniform(-.055, .055) * (1 - .5 * abs(t)); L = rng.uniform(.13, .22) * (1 - .35 * abs(t)); dr = np.array([np.sign(c[0]) * .9, 0, .34 - .5 * t * np.sign(c[0]) + rng.uniform(-.2, .2)]); dr /= np.linalg.norm(dr); pts = []
        for j in range(4): w = j / 3; p = np.array([x0, 0, z0]) + dr * L * w + np.array([0, 0, -.03 * w * w]); y_ = float(Z.surf(np.array(p[0]), np.array(p[2]))) - .05 - .05 * np.sin(w * 2.4) - .02 * (i % 3); pts.append([p[0], y_, p[2]])
        hs.append(tubemesh(pts, [.017, .017, .012, .003], 4, False))
    plain('brow' + nm, 'brow' + nm, *join(hs), '#4a3020', .5)
log('көз')
# ---------- көзілдірік ----------
gl, le = [], []; a = np.linspace(0, 2 * np.pi, 73); GR = ER * 1.24; gy = min(Z.eye_c(F, 1)[1] - ER * 1.05, -2.0) - .30
for sd in (-1, 1):
    c = Z.eye_c(F, sd); cx = c[0] * 1.04; tilt = lambda p: np.stack([p[..., 0], p[..., 1] + .10 * np.abs(p[..., 0] - cx) * np.sign((p[..., 0] - cx) * sd) * 1.2 * ((p[..., 0] - cx) * sd > 0), p[..., 2]], -1); ring = tilt(np.stack([cx + GR * np.cos(a), np.full(73, gy), c[2] + GR * .97 * np.sin(a)], -1)); vv, ff = tubemesh(ring, .040, 12, False); gl.append((vv, ff))
    vv, ff = tubemesh(tilt(np.stack([cx + (GR - .045) * np.cos(a), np.full(73, gy), c[2] + (GR * .97 - .045) * np.sin(a)], -1)), .018, 8, False); gl.append((vv, ff))
    rs = np.linspace(0, 1, 9); lv = [[cx + (GR - .03) * r_ * np.cos(b), gy - .07 * (1 - r_ * r_), c[2] + (GR * .97 - .03) * r_ * np.sin(b)] for r_ in rs for b in a[:-1]]; n = 72; i = np.arange(8)[:, None] * n + np.arange(n)[None]; j = np.arange(8)[:, None] * n + (np.arange(n) + 1)[None] % n; le.append((tilt(np.array(lv)), np.concatenate([np.stack([i, i + n, j + n], -1).reshape(-1, 3), np.stack([i, j + n, j], -1).reshape(-1, 3)])))
    xo = cx + sd * GR; yo = gy + .12 * GR; zt = c[2] + .10; tp = [(xo - sd * .01, yo, zt), (xo + sd * .12, yo + .02, zt), (sd * 2.62, yo + .45, zt + .01), (sd * 2.86, -1.0, zt + .02), (sd * 2.88, .2, zt), (sd * 2.72, .95, zt - .08), (sd * 2.52, 1.30, zt - .32), (sd * 2.42, 1.42, zt - .62)]
    from scipy.interpolate import CubicSpline
    tt = np.linspace(0, 1, len(tp)); P = CubicSpline(tt, np.array(tp))(np.linspace(0, 1, 48)); gl.append(tubemesh(P, np.r_[np.full(36, .034), np.linspace(.034, .055, 12)], 10)); gl.append(tubemesh([(xo + sd * .05, yo, zt - .09), (xo + sd * .05, yo, zt + .09)], .05, 12))
b = np.linspace(-1, 1, 15); hw = Z.eye_c(F, 1)[0] * 1.04 - GR; gl.append(tubemesh([(q * (hw + .02), gy - .10 * (1 - q * q), F['ez'] + .16 + .11 * (1 - q * q)) for q in b], .038, 10))
plain('glasses', 'body', *join(gl), '#c9a35e', .18, 1.); plain('lenses', 'body', *join(le), '#ffffff', .02, alpha=.10); log('көзілдірік')
# ---------- қалпақ ----------
HAT = Matrix.Translation((.10, .06, 7.20)) @ Matrix.Rotation(.14, 4, 'Y') @ Matrix.Rotation(-.10, 4, 'X')
g = Grid((-1.5, -1.4, -.55), (1.5, 1.4, .80), .022); x, y, z = g.P; rr = ((np.abs(x / 1.28) ** 2.3 + np.abs(y / 1.16) ** 2.3 + 1e-9) ** (1 / 2.3) - 1) * 1.16 + .10 * step(-.2, .7, z); sk = np.abs(rr + .05) - .05; sk = smax(sk, np.abs(z - .10) - .56, .05); sk = smin(sk, np.sqrt((rr + .02) ** 2 + (z + .42) ** 2) - .062, .03)
solid('hat_cap', 'hat', g, sk, 4000, 1024, flat('#1c2f5e', .82), fx=lambda h: weave(h, .042, .010, True))
g = Grid((-2.2, -2.2, .50), (2.2, 2.2, 1.0), .026); x, y, z = g.P; bend = z - .70 + .018 * (x * x + y * y) - .012 * np.sin(2.1 * x + 1); sq = np.maximum(np.abs(x), np.abs(y)); d = smax(np.sqrt(np.maximum(np.abs(x) - 1.72, 0) ** 2 + np.maximum(np.abs(y) - 1.72, 0) ** 2) + np.minimum(np.maximum(np.abs(x) - 1.72, np.abs(y) - 1.72), 0) - .10, np.abs(bend) - .062, .06)
st = np.exp(-((sq - 1.66) / .012) ** 2) * (np.sin((x + y) * 24) > -.45); d = d + .012 * np.exp(-((sq - 1.66) / .03) ** 2)
def pboard(v): c, r = flat('#1d3163', .80)(v); q = np.maximum(np.abs(v[:, 0]), np.abs(v[:, 1])); k = (np.exp(-((q - 1.66) / .016) ** 2) * (np.sin((v[:, 0] + v[:, 1]) * 24) > -.4))[:, None]; return mixc(c, '#6d83b8', .75 * k), r
solid('hat_board', 'hat', g, d, 3500, 1024, pboard, fx=lambda h: weave(h, .042, .010, True)); g = Grid((-.25, -.25, .68), (.25, .25, 1.0), .012); solid('hat_button', 'hat', g, ellipsoid(g.P, (0, 0, .78), (.17, .17, .10)), 500, 128, flat('#e58a1f', .55), fx=lambda h: weave(h, .02, .005))
# шашақ: өрілген бау мен жіптер
def rope(P, r, tw=5, k=3): P = np.array(P, float); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T, [0.1, .2, 1]); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(T, u); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return join([tubemesh(P + r * .55 * (np.cos(L * tw * 6.283 + j * 6.283 / k)[:, None] * u + np.sin(L * tw * 6.283 + j * 6.283 / k)[:, None] * w), r * .62, 6) for j in range(k)])
TX, TY = 1.80, -1.35; pts = [(0, 0, .86), (.5, -.36, .80), (1.1, -.82, .755), (1.62, -1.22, .70), (1.80, -1.35, .60)]; P = CubicSpline(np.linspace(0, 1, 5), np.array(pts))(np.linspace(0, 1, 60)); cord = [rope(P, .045)]
plain('tassel_cord', 'hat', *join(cord), '#e8891c', .6); P = np.array([(TX, TY, .62 - q) for q in np.linspace(0, .55, 24)]); plain('tassel_top', 'tassel1', *join([rope(P, .045)]), '#e8891c', .6); hs = [tubemesh([(TX + .10 * np.cos(q) * (1 if 0 < i < 9 else .7), TY + .10 * np.sin(q) * (1 if 0 < i < 9 else .7), .10 - .02 * i) for q in np.linspace(0, 6.283, 13)], .016, 5, False) for i in range(10)]
for i in range(120): an, R0 = rng.uniform(0, 6.283), np.sqrt(rng.uniform(0, 1)); L = rng.uniform(.72, .82); sw = rng.uniform(-.03, .03, 2); hs.append(tubemesh([(TX + np.cos(an) * R0 * (.07 + .10 * w ** .6) + sw[0] * w * w, TY + np.sin(an) * R0 * (.07 + .10 * w ** .6) + sw[1] * w * w, .10 - L * w) for w in np.linspace(0, 1, 5)], .0125, 4, False))
plain('tassel', 'tassel2', *join(hs), '#f09a2a', .55)
for n in ('hat_cap', 'hat_board', 'hat_button', 'tassel_cord', 'tassel_top', 'tassel'): parts[n][0].data.transform(HAT)
log('қалпақ')
# ---------- көбелек галстук ----------
bz = 2.92; by = float(Z.surf(np.array(0.), np.array(bz))) - .14; g = Grid((-1.05, by - .42, bz - .55), (1.05, by + .5, bz + .55), .018); x, y, z = g.P; z = z - bz; ax_ = np.abs(x); hgt = .14 + .32 * step(.10, .85, ax_); puff = .10 + .15 * np.sin(np.clip((ax_ - .05) / .95, 0, .999) * np.pi).clip(0) ** .7; fold = .05 * np.sin(z / np.maximum(hgt, .1) * 5.5 + 1.0 * np.sign(x)) * step(.95, .2, ax_) + .02 * np.sin(z / np.maximum(hgt, .1) * 12)
yb = by + .13 * (ax_ / .9) ** 2; d = smax(smax((np.sqrt((z / hgt) ** 2 + ((y - yb - fold) / puff) ** 2 + 1e-9) - 1) * .13, ax_ - .92 - .05 * np.cos(z * 5), .06), .04 - ax_, .03); knot = ellipsoid((x, y, z), (0, by - .05, 0), (.17, .17, .21)) + .012 * np.sin(z * 30 + x * 8); d = smin(d, knot, .03)
solid('bow', 'body', g, d, 5000, 512, flat('#d96a12', .42), fx=lambda h: weave(h, .030, .004, True))
g = Grid((-2.35, -2.1, bz - .2), (2.35, 2.0, bz + .2), .03); x, y, z = g.P; w_, d_ = Z.W(z), Z.D(z); fb = ((np.abs(x / w_) ** 2.5 + np.abs(y / d_) ** 2.5 + 1e-9) ** .4 - 1) * d_; solid('band', 'body', g, smax(np.abs(fb - .035) - .035, np.abs(z - bz) - .115, .03), 4500, 512, flat('#c95f0f', .5), fx=lambda h: weave(h, .030, .005)); log('галстук')
# ---------- бәтеңке ----------
def shoe(sd):
    cx = sd * 1.24; g = Grid((cx - .85, -1.35, GROUND - .03), (cx + .85, .85, 1.62), .020); x, y, z = g.P; X = x - cx - sd * .06 * np.clip(-y, 0, 1.2); h0 = GROUND
    foot = lambda grow: (np.sqrt((X / (.55 + grow + .05 * step(.2, -.7, y))) ** 2 + ((y + .28) / (.86 + grow)) ** 2 + 1e-9) - 1) * .55
    up = smax(foot(0), z - (.98 - .16 * step(.1, -.8, y) - .22 * step(-.55, -1.05, y)), .28); shaft = smax(np.sqrt((x - cx) ** 2 + (y - .02) ** 2) - (.63 + .02 * np.sin(z * 9)), np.abs(z - 1.02) - .44, .07); up = smin(up, shaft, .22); collar = np.sqrt((np.sqrt((x - cx) ** 2 + (y - .02) ** 2) - .63) ** 2 + (z - 1.44) ** 2) - .075; up = smin(up, collar, .03)
    up = smax(up, h0 + .13 - z, .04); tongue = 0; cap = np.exp(-((np.sqrt((X / .55) ** 2 + ((y + .28) / .86) ** 2) * 0 + y + .70 + .20 * X * X) / .018) ** 2) * step(.45, .55, z); up = up + .016 * cap; mid = np.exp(-(X / .15) ** 8) * step(-.75, -.6, y) * step(.0, -.1, y) * step(.6, .8, z); up = up + .012 * mid
    up = smax(up, -(np.sqrt((x - cx) ** 2 + (y - .02) ** 2) - .52) if False else -smax(np.sqrt((x - cx) ** 2 + (y - .02) ** 2) - .54, 1.2 - z, .02), .03)
    sole = smax(foot(.075) - .0, np.abs(z - h0 - .075) - .075, .03); heel = 0; welt = np.abs(z - h0 - .15); sole = sole + .010 * (np.sin(y * 55 + X * 20) * step(.02, .0, welt)); return g, up, sole, cx, X, h0
for sd, nm in ((-1, 'R'), (1, 'L')):
    g, up, sole, cx, _, h0 = shoe(sd)
    def pu(v): c, r = flat('#6b3517', .40)(v); k = np.clip(np.sin(v[:, 0] * 5 + v[:, 1] * 3) * np.sin(v[:, 2] * 7 + v[:, 1] * 4) * .5 + .3, 0, 1)[:, None]; c = mixc(c, '#8c4a20', .5 * k); c = mixc(c, '#3a1b0b', (.6 * np.exp(-((v[:, 2] - h0 - .17) / .05) ** 2))[:, None]); return c, r + .08 * k[:, 0]
    solid('shoe' + nm, 'foot' + nm, g, up, 5500, 1024, pu, fx=lambda h: leather(h, 16, .008)); solid('sole' + nm, 'foot' + nm, g, sole, 2600, 512, flat('#33251c', .7), [(8, .012, (1, 1, 1))])
    # тігіс пен бау
    st, lc = [], []; m = 46
    for i in range(m): a_ = i / m * 6.283; p = lambda q: (cx + .605 * np.cos(q) + sd * .06 * max(0, .28 - .9 * np.sin(q)), -.28 + .915 * np.sin(q), h0 + .158); st.append(tubemesh([p(a_), p(a_ + .045), p(a_ + .09)], .011, 5))
    plain('stitch' + nm, 'foot' + nm, *join(st), '#e3c48c', .7); top = lambda y_: .99 - .16 * float(step(.1, -.8, np.array(y_))) + .03
    vol_ = g.full(up)
    def onto(P, lift):
        # бау нүктелерін бәтеңке бетіне түсіру
        P = np.array(P, float); e = .02
        for _ in range(8):
            d_ = g.at(vol_, P); G = np.stack([g.at(vol_, P + np.eye(3)[k] * e) - g.at(vol_, P - np.eye(3)[k] * e) for k in range(3)], -1); G /= np.linalg.norm(G, axis=1)[:, None] + 1e-6; P -= np.clip(d_ - lift, -.12, .12)[:, None] * G
        return P
    for i in range(4):
        c0, q = (-.68 - .075 * i, 1.24 - .13 * i), np.linspace(-1, 1, 13)
        for k in (1, -1): lc.append(rope(onto([(cx + .20 * w, c0[0] - .02 * w * k, c0[1] - .065 * w * k) for w in q], .024 + (.024 if k > 0 else 0) ), .030, 5))
    q = np.linspace(0, 1, 30)
    for k in (1, -1):
        lc.append(rope(onto([(cx + k * (.03 + .24 * np.sin(w * 3.1416) + .05 * w), -.72, 1.27 + .13 * np.sin(w * 6.283)) for w in q], .06), .028, 7)); lc.append(rope(onto([(cx + k * (.03 + .22 * w), -.72 - .05 * w, 1.27 - .26 * w ** 1.3) for w in q[:20]], .055), .026, 6))
    lc.append(tubemesh(onto([(cx - .05, -.72, 1.27), (cx, -.74, 1.27), (cx + .05, -.72, 1.27)], .06), .05, 8))
    plain('lace' + nm, 'foot' + nm, *join(lc), '#d9c39c', .75)
log('бәтеңке')
# ---------- қолы: x бойымен түзу, алақаны төмен ----------
SHX, SHZ = 2.42, 4.35; UA, FA = 1.22, 1.12; EL, WR = SHX + UA, SHX + UA + FA
FING = [(-.235, .50, .100), (-.08, .57, .105), (.08, .54, .102), (.225, .44, .092)]  # y орны, ұзындығы, радиусы
g = Grid((SHX - .45, -.72, SHZ - .42), (WR + 1.42, .62, SHZ + .42), .022); P3 = g.P; x, y, z = P3
arm = smin(capsule(P3, (SHX - .3, 0, SHZ), (EL, 0, SHZ), .30, .235), capsule(P3, (EL, 0, SHZ), (WR - .04, 0, SHZ), .235, .195), .12); PX = WR + .36
palm = smax(ellipsoid(P3, (PX, 0, SHZ), (.44, .345, .175)), np.abs(y) - .33, .08); wrist = capsule(P3, (WR - .02, 0, SHZ), (WR + .25, 0, SHZ), .185, .19); hand = smin(palm, wrist, .10)
for fy, fl, fr in FING: b0 = (PX + .28, fy, SHZ + .01); hand = smin(hand, capsule(P3, b0, (PX + .28 + fl, fy * 1.22, SHZ - .015), fr, fr * .88), .045)
hand = smin(hand, capsule(P3, (WR + .20, -.20, SHZ - .02), (WR + .58, -.53, SHZ - .05), .125, .105), .09); seams = sum(np.exp(-((y - q) / .016) ** 2) * step(WR + .20, WR + .30, x) * step(PX + .24, PX + .14, x) * (z > SHZ) for q in (-.13, 0, .13)); hand = hand - .022 * seams
cuffg = np.sqrt((np.sqrt(y * y + (z - SHZ) ** 2) - .185) ** 2 + (x - WR - .06) ** 2) - .055; hand = smin(hand, cuffg, .02); rr = np.sqrt(y * y + (z - SHZ) ** 2); cuff = smax(np.abs(rr - .245) - .045, np.abs(x - WR + .12) - .17, .035); cuff = np.minimum(cuff, np.sqrt((rr - .262) ** 2 + (x - WR - .03) ** 2) - .05)
HX = WR + .02; allv = np.minimum(np.minimum(smax(arm, x - WR + .02, .02), hand), cuff); A = {k: g.full(q) for k, q in (('hand', hand), ('cuff', cuff), ('arm', arm))}
def parm(v):
    x_, y_, z_ = v.T; ha, cu, ar = [np.abs(g.at(A[k], v)) for k in ('hand', 'cuff', 'arm')]; w = np.argmin(np.stack([ar + (x_ > WR - .02) * 9, ha + (x_ < WR - .05) * 9, cu]), 0); c = np.where((w == 0)[:, None], B.lin('#eae1cd'), np.where((w == 1)[:, None], B.lin('#efece4'), B.lin('#1d3163'))); r = np.where(w == 0, .28, np.where(w == 1, .86, .8)); return c * (1 + .03 * np.sin(v @ np.array([9., 7, 11])))[:, None], r
al = solid('armL', None, g, allv, 11000, 1024, parm, fx=lambda h: weave(h, .034, .005), angle=60)
ar = al.copy(); ar.data = al.data.copy(); ar.name = ar.data.name = 'armR'; s.collection.objects.link(ar); ar.data.transform(Matrix.Scale(-1, 4, (1, 0, 0))); ar.data.flip_normals(); parts['armR'] = (ar, None); log('қол')
# ---------- сызғыш ----------
RW, RH = 2048, 224; im = np.zeros((RH, RW, 3)); yy, xx = np.mgrid[0:RH, 0:RW]; nz = noise((RH, RW), (3, 160), 3); n3 = noise((RH, RW), (1.2, 60), 4); n4 = noise((RH, RW), (30, 220), 5); t = np.sin((yy / 9 + 2.2 * n4) * 1.7) * .5 + .3 * nz + .35 * n3; im = B.ramp(t.ravel(), [(-1.6, '#8f5c2b'), (-.4, '#c08a4c'), (.5, '#d6a566'), (1.6, '#e6bf86')]).reshape(RH, RW, 3); wear = np.minimum(np.minimum(yy, RH - yy) / 14, np.minimum(xx, RW - xx) / 26) + .45 * noise((RH, RW), 7, 6); wk = np.clip(1 - wear, 0, 1)[..., None]; im = im * (1 - wk * .55) + B.lin('#f0d6a8') * wk * .55; srgb = np.where(im <= .0031308, im * 12.92, 1.055 * np.clip(im, 1e-6, None) ** (1 / 2.4) - .055); I = Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8)); D = ImageDraw.Draw(I); fnt = ImageFont.truetype([p for p in __import__('glob').glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Bold' in p and 'Mono' not in p][0], 58); mm = (RW - 120) / 200
for i in range(201): X_ = 60 + i * mm; L = 74 if i % 10 == 0 else 54 if i % 5 == 0 else 34; D.line([(X_, 0), (X_, L)], fill=(52, 30, 16), width=4 if i % 10 == 0 else 3); (i % 10 == 0) and D.text((X_ + (14 if i == 0 else -14 if i == 200 else 0), 112), str(i // 10), font=fnt, fill=(58, 33, 18), anchor='mm')
arr = np.asarray(I).astype(float); fd = np.clip(noise((RH, RW), 4, 9) - 1.1, 0, 1)[..., None] * .6; arr = arr * (1 - fd) + 200 * fd * np.array([1, .8, .55]); Image.fromarray(np.uint8(np.clip(arr, 0, 255))).save(B.TMP + '/ruler.png'); RI = bpy.data.images.load(B.TMP + '/ruler.png')
RL = 4.3; n = 28; secs = [(-.235, -.028), (-.21, -.04), (.19, -.04), (.235, -.012), (.235, .004), (.19, .04), (-.21, .04), (-.235, .028)]; V = []; UV = []
for i in range(n + 1): xx_ = -.55 + RL * i / n; V += [(xx_, a_, b_) for a_, b_ in secs]; UV += [(i / n, .5 + a_ / .47) for a_, b_ in secs]
i = np.arange(n)[:, None] * 8 + np.arange(8)[None]; j = np.arange(n)[:, None] * 8 + (np.arange(8) + 1)[None] % 8; f_ = np.concatenate([np.stack([i, i + 8, j + 8], -1).reshape(-1, 3), np.stack([i, j + 8, j], -1).reshape(-1, 3)]); e_ = [(0, k, k + 1) for k in range(1, 7)] + [(n * 8, n * 8 + k + 1, n * 8 + k) for k in range(1, 7)]
def big(p, sd=None):
    # үлкен қолғап: білектен әрі бәрін 1,45 есе үлкейту
    p = np.array(p, float); a_ = np.abs(p[..., 0]); f_ = 1 + .45 * step(EL + .55, WR + .02, a_); p[..., 0] = np.sign(p[..., 0]) * np.where(a_ > WR, WR + (a_ - WR) * 1.45, a_); p[..., 1] = p[..., 1] * f_; p[..., 2] = SHZ + (p[..., 2] - SHZ) * f_; return p
HR = big([-(PX + .30), 0, SHZ - .25]); ru = plain('ruler', None, np.array(V) @ np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]).T + HR, np.concatenate([f_, e_])[:, ::-1], '#ffffff', .48, img=RI, uv=np.array(UV)); log('сызғыш')
# ---------- сүйек ----------
arm_d = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm_d); s.collection.objects.link(rig); B.only(rig); bpy.ops.object.mode_set(mode='EDIT'); eb = arm_d.edit_bones
def bone(n, h, t, p=None): h, t = (big(h), big(t)) if n[:4] in ('hand', 'fore', 'uppe') or n[0] in 'f' and n[1].isdigit() or n[:2] in ('t0', 't1') else (h, t); b = eb.new(n); b.head, b.tail = h, t; b.parent = eb[p] if p else None; return b
bone('root', (0, 0, GROUND), (0, 0, GROUND + .5)); bone('body', (0, 0, 2.6), (0, 0, 3.6), 'root')
for sd, n in ((-1, 'R'), (1, 'L')):
    X_ = sd; bone('leg' + n, (sd * 1.05, 0, 2.55), (sd * 1.22, 0, 1.2), 'body'); bone('foot' + n, (sd * 1.24, 0, 1.0), (sd * 1.24, -.5, GROUND + .1), 'root'); c = Z.eye_c(F, sd); bone('eye' + n, c, c + np.array([0, -.4, 0]), 'body'); bone('brow' + n, (c[0], c[1] - .6, c[2] + ER * 1.3), (c[0], c[1] - .9, c[2] + ER * 1.3), 'body')
    bone('upper' + n, (sd * SHX, 0, SHZ), (sd * EL, 0, SHZ), 'body'); bone('fore' + n, (sd * EL, 0, SHZ), (sd * WR, 0, SHZ), 'upper' + n); bone('hand' + n, (sd * WR, 0, SHZ), (sd * PX, 0, SHZ), 'fore' + n)
    for k, (fy, fl, fr) in enumerate(FING): b0, m_, e = PX + .24, PX + .28 + fl * .48, PX + .28 + fl; bone(f'f{k}a{n}', (sd * b0, fy, SHZ), (sd * m_, fy * 1.1, SHZ), 'hand' + n); bone(f'f{k}b{n}', (sd * m_, fy * 1.1, SHZ), (sd * e, fy * 1.22, SHZ), f'f{k}a{n}')
    bone('t0' + n, (sd * (WR + .22), -.22, SHZ - .02), (sd * (WR + .42), -.39, SHZ - .04), 'hand' + n); bone('t1' + n, (sd * (WR + .42), -.39, SHZ - .04), (sd * (WR + .60), -.54, SHZ - .05), 't0' + n)
bone('jaw', mc, mc + np.array([0, -.3, 0]), 'body'); hp = lambda *p: np.array(HAT @ Vector(p)); bone('hat', hp(0, 0, -.3), hp(0, 0, .6), 'body'); bone('tassel1', hp(TX, TY, .60), hp(TX, TY, .10), 'hat'); bone('tassel2', hp(TX, TY, .10), hp(TX, TY, -.6), 'tassel1')
bone('ruler0', HR, HR + np.array([0, -1.0, 0]), 'handR'); bone('ruler1', HR + np.array([0, -1.0, 0]), HR + np.array([0, -2.3, 0]), 'ruler0'); bone('ruler2', HR + np.array([0, -2.3, 0]), HR + np.array([0, -3.7, 0]), 'ruler1'); bpy.ops.object.mode_set(mode='OBJECT')
def weights(o, W_):
    for n, w in W_.items():
        vg = o.vertex_groups.new(name=n); q = np.round(np.clip(w, 0, 1), 3)
        for val in np.unique(q[q > .004]): vg.add(np.nonzero(q == val)[0].tolist(), float(val), 'REPLACE')
    o.parent = rig; m = o.modifiers.new('a', 'ARMATURE'); m.object = rig
def cos(o): a_ = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a_); return a_.reshape(-1, 3)
v = cos(parts['body'][0]); k = step(2.95, 1.75, v[:, 2]); rs_ = step(-.35, .35, v[:, 0]); weights(parts['body'][0], {'body': 1 - k, 'legR': k * (1 - rs_), 'legL': k * rs_})
for n, sd in (('R', -1), ('L', 1)):
    o = parts['arm' + n][0]; v = cos(o); x_ = v[:, 0] * sd; y_ = v[:, 1]; e = step(EL - .20, EL + .20, x_); w = step(WR - .05, WR + .10, x_); W_ = {'upper' + n: 1 - e, 'fore' + n: e * (1 - w)}; rem = w.copy(); th_ = step(-.24, -.36, y_ + .0 * x_) * (x_ < PX + .27) * step(WR + .16, WR + .30, x_); tt_ = np.clip(((x_ - WR - .22) * .38 + (-y_ - .22) * .33) / (.38 ** 2 + .33 ** 2) ** .5, 0, 1) / .5; tb = step(.35, .65, tt_); W_['t0' + n] = rem * th_ * (1 - tb); W_['t1' + n] = rem * th_ * tb; rem = rem * (1 - th_); fi = step(PX + .16, PX + .32, x_); d_ = np.stack([np.abs(y_ - q[0] * (1 + .22 * np.clip((x_ - PX - .28) / q[1], 0, 1))) / q[2] for q in FING]); idx = np.argmin(d_, 0)
    for k_, (fy, fl, fr) in enumerate(FING): on = (idx == k_) * fi * rem; b_ = step(PX + .28 + fl * .48 - .07, PX + .28 + fl * .48 + .07, x_); W_[f'f{k_}a{n}'] = on * (1 - b_); W_[f'f{k_}b{n}'] = on * b_
    W_['hand' + n] = rem * (1 - fi); weights(o, W_); o.data.vertices.foreach_set('co', big(v).ravel().astype(np.float32)); o.data.update()
v = cos(ru); q = -(v[:, 1] - HR[1]); a1, a2 = step(.6, 1.4, q), step(1.9, 2.7, q); weights(ru, {'ruler0': 1 - a1, 'ruler1': a1 * (1 - a2), 'ruler2': a2})
for n, (o, b_) in parts.items():
    if b_: weights(o, {b_: np.ones(len(o.data.vertices))})
import os
B.export(OUT, [rig] + [o for o, _ in parts.values()], export_morph=True, export_morph_normal=True, export_try_sparse_sk=True, export_skins=True, export_def_bones=False)
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT).replace('.glb', '.blend')); log('дайын')
