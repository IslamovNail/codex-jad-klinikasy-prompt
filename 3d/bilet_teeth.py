"""15 билеттің тіс суреті: өз тіс модельдерімізден рендер. Іске қосу: PLATE_OUT=content/bilet python bilet_teeth.py [нөмір ...]"""
import os
import sys
import bpy
import numpy as np
from PIL import Image
import bake as B
import plate
import teeth as T
from plate import Plate
from scipy.ndimage import gaussian_filter
from sdf import Grid, capsule, ellipsoid, noise, smax, smin, step, tube

W, HH = 800, 600; ONLY = [int(a) for a in sys.argv[1:]] or range(1, 16)
ENAMEL = dict(rough=.17, sss=.45, coat=.6, ior=1.62, radius=(.9, .75, .55), bump=[(9, .008)]); GUM = dict(rough=.26, sss=.6, radius=(1.4, .45, .3), coat=.75, bump=[(2.2, .10), (7, .035)])
far = lambda g: g.full(np.float32(9))


def premolar():
    """Кіші азу тіс: екі төмпешік, ортасында ұзына бойлы сай."""
    h = max(.08, T.S.H); g = Grid((-4.6, -5.4, -9), (4.6, 5.4, 8.4), h); x, y, z = g.P; up = np.clip(z, -9, 8)
    k = np.interp(np.ravel(up), [-9, -4, 0, 2.6, 5, 7.6], [.45, .66, .80, 1, .95, .78]).reshape(z.shape); a, b = 3.55 * k, 4.35 * k; n = 2.5
    out = ((np.abs(x / a) ** n + np.abs(y / b) ** n + 1e-9) ** (1 / n) - 1) * np.minimum(a, b)
    wav = .25 * np.sin(1.1 * x); groove = np.exp(-((y - .25 - wav * .5) / .55) ** 2) * step(2.6, 1.7, np.abs(x)); arms = sum(np.exp(-(((x - s * 1.9) * .8 + (np.abs(y - .25) - .55) * .6 * s) / .22) ** 2) * step(1.5, .6, np.abs(y - .25)) for s in (-1, 1))
    H = 8.0 - .30 * (np.abs(y - .2) - 2.35) ** 2 - 1.7 * np.exp(-((y - .25) / 1.0) ** 2) - .13 * x * x + 1.75 * step(1.7, 2.9, np.abs(x)) * np.exp(-((y - .25) / 1.5) ** 2) - .45 * groove * 0 - .5 * np.exp(-((y - .25 - wav * .5) / .22) ** 2) * step(2.5, 1.7, np.abs(x)) - .28 * arms
    ridge = .14 * np.exp(-(x / .5) ** 2) * step(.8, 2, np.abs(y)); H = H + ridge
    outer = smax(out, z - H, .55); zc = .5 * (np.abs(x) / 3) ** 2 - .3; fis = np.clip(np.exp(-((y - .25 - wav * .5) / .2) ** 2) * step(2.5, 1.7, np.abs(x)) + .7 * arms, 0, 1); dent = np.maximum(smax(out + .9, z - H + 1.4, .4), outer + .02)
    return g, dict(outer=g.full(outer), zc=g.full(zc), dent=g.full(dent), H=g.full(H), fis=g.full(fis)), [noise(g.n, q / h, 40 + i) for i, q in enumerate((.25, .7, 1.8))]


KIT = {'m': (T.G, T.F, T.N), 'i': T.INC, 'p': premolar()}
for _k in 'mp': _g, _f, _ = KIT[_k]; _b = gaussian_filter(_g.full(_f['fis']), .20 / _g.h); _f['soft'] = _b / _b.max()  # дақ сайдан сәл жайылады


def nearest(ds, k=.10): return -k * np.log(sum(np.exp(-np.asarray(d) / k) for d in ds))


def skin(kind, lesion=None, stain=0., tint=None):
    """Тістің беті. stain – сайдағы қоңыр дақтың күші."""
    g, f, n = KIT[kind]; keep = T.INC; T.INC = (g, f, n)
    les = lesion(g, f, n) if lesion else None
    try: (v, t), c = T.skin('molar' if kind == 'm' else 'x', lesion=les)
    finally: T.INC = keep
    if stain:
        a = lambda q: g.at(q, v); s = np.clip(a(f['soft']) * step(2.2, .8, a(f['H']) - v[:, 2]) * (1 + .55 * a(n[2])) - .22, 0, 1)[:, None] * stain; s = np.clip(s * 1.8, 0, .95); c = c * (1 - s) + B.lin('#3a1f10') * s
    return (v, t), c * np.array(tint if tint is not None else (1., .955, .86) if kind != 'i' else (1.06, 1.02, .93))


def fissure(wide=.45, deep=.9, grow=0.):
    """Сай бойымен жайылған тісжегі."""
    def f(g, F, n): return np.maximum(wide - F['soft'] * (1 + .30 * n[2]) - grow, 0 - (F['outer'] + deep)) * .9
    return f


def spot(c, r, k=.12, dirt=0.):
    def f(g, F, n): return ellipsoid(g.P, c, r) + k * n[1] + .5 * k * n[0]
    return f


def both(*q): return lambda g, F, n: np.minimum.reduce([a(g, F, n) for a in q])


def put(p, name, kind, x, y=0., rz=0., s=(1, 1, 1), ry=0., rx=0., z=0., **k):
    (v, t), c = skin(kind, **k); v = T.rot(v * np.array(s), rx, ry, rz, 1., (x, y, z)); return p.solid(name, (v, t), ENAMEL, c)


def gum_top(p, seats, wide=30, level=1.3, col=('#b84f4c', '#d47a72', '#e29a8f')):
    """Қызылиек, шайнау жағынан: әр тістің айналасында жиек көтеріледі."""
    h = .14; X, Y = np.meshgrid(np.arange(-wide / 2, wide / 2, h), np.arange(-13, 13, h), indexing='ij'); n1, n2 = noise(X.shape, 1.6 / h, 3), noise(X.shape, .5 / h, 4)
    d = nearest([np.sqrt(((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2) for x, y, rx, ry in seats]); Z = level + .9 * np.exp(-((d - 1.12) / .20) ** 2) - 3.2 * step(1.3, 2.7, d) - 3 * step(.95, .72, d) + .22 * n1 + .03 * n2
    q = np.clip(d, 0, 3); c = B.ramp(-(q - 1.1) * 1.5 + .5 * n1, [(-2, col[0]), (0, col[1]), (.6, col[2])]) if False else B.ramp(q.ravel() + .22 * n1.ravel(), [(.95, col[2]), (1.35, col[1]), (2.1, col[0])])
    ves = np.clip(1 - np.abs(noise(X.shape, .9 / h, 9).ravel()) / .09, 0, 1)[:, None] * step(1.4, 2., d).ravel()[:, None] * .28; c = c * (1 - ves) + B.lin('#8e2a2c') * ves
    a, b = X.shape; i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); k = (i * b + j).ravel(); f = np.concatenate([np.stack([k, k + b, k + b + 1], -1), np.stack([k, k + b + 1, k + 1], -1)])
    return p.solid('gum', (np.stack([X, Y, Z], -1).reshape(-1, 3), f), GUM, c, sharp=0)


def gum_front(p, seats, low=-3.4, wide=32):
    """Қызылиек, алдынан: тіс арасында емізікше түседі."""
    h = .12; X, Z = np.meshgrid(np.arange(-wide / 2, wide / 2, h), np.arange(-9, 13, h), indexing='ij'); n1, n2 = noise(X.shape, 1.5 / h, 5), noise(X.shape, .45 / h, 6)
    e = nearest([np.sqrt(((X - x) / w) ** 2 + .004) for x, w in seats], .05); m = .55 - 4.0 * np.clip(e, 0, 1.05) ** 2.6; Z = np.maximum(Z, m - .10); q = Z - m
    Y = 1.2 - 4.75 * np.sqrt(step(-.05, 1.0, q)) - .35 * step(.8, 3, q) + .9 * step(3, 11, q) + .55 * step(.55, 1, e) + .10 * n1 + .012 * n2
    c = B.ramp(q.ravel() + .5 * n1.ravel(), [(0, '#e0978d'), (1.6, '#d9837b'), (5, '#bd5653'), (9, '#a23f40')]); ves = np.clip(1 - np.abs(noise(X.shape, 1. / h, 9).ravel()) / .08, 0, 1)[:, None] * step(3.5, 7, q).ravel()[:, None] * .35; c = c * (1 - ves) + B.lin('#8e2326') * ves
    keep = q > -.3; a, b = X.shape; i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); k = (i * b + j).ravel(); f = np.concatenate([np.stack([k, k + b, k + b + 1], -1), np.stack([k, k + b + 1, k + 1], -1)]); f = f[keep.ravel()[f].all(1)]
    return p.solid('gum', (np.stack([X, Y, Z], -1).reshape(-1, 3), f), GUM, c, sharp=0)


def dam(p, x=0, y=0, rx=5.9, ry=5.7):
    """Коффердам: тіс мойнын қысып тұрған жасыл пленка."""
    h = .15; X, Y = np.meshgrid(np.arange(-16, 16, h), np.arange(-13, 13, h), indexing='ij'); d = np.sqrt(((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2); Z = .6 + 1.3 * np.exp(-((d - 1) / .28) ** 2) - 1.2 * step(1, 2.2, d) + .22 * np.sin(3 * np.arctan2(Y, X) + 1) * step(1.1, 2, d)
    a, b = X.shape; i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); k = (i * b + j).ravel(); f = np.concatenate([np.stack([k, k + b, k + b + 1], -1), np.stack([k, k + b + 1, k + 1], -1)]); return p.solid('dam', (np.stack([X, Y, Z], -1).reshape(-1, 3), f), dict(rough=.42, color='#1f6b50', coat=.15, sss=.1), None, sharp=0)


TOP, FRONT = (0, -.42, 1), (0, -1, -.10)
top = lambda mm=17, view=TOP, c=(0, 0, 5): Plate(W, HH, mm, c, view, -.15)
front = lambda mm=21, c=(0, 0, -4.2), view=FRONT: Plate(W, HH, mm, c, view, .35)
UP = dict(ry=180)


def arch(p, main, gum=True, x0=0.):
    """main – ортадағы күрек тістің (lesion, x) баптауы. Жоғарғы алдыңғы тістер қатары."""
    seats = [(-16.6, 3.9), (-8.6, 4.35), (0, 4.35), (7.7, 3.4), (14.6, 3.9)]; kind = [(.92, 1.02), (1, 1), (1, 1), (.79, .9), (.92, 1.02)]
    for i, ((x, w), (sx, sz)) in enumerate(zip(seats, kind)): put(p, f't{i}', 'i', x + x0, .05 * abs(x) ** 1.1, 0, (sx if x <= 0 else -sx if False else sx, 1, sz), **UP, lesion=main.get(i), z=0)
    if gum: gum_front(p, [(x + x0, w) for x, w in seats])


def draw(n):
    s2 = (1.0, 1.0, 1.0)
    if n == 1:
        p = top(15.5); dam(p); put(p, 'a', 'm', 0, lesion=fissure(.78, .45), stain=.7); put(p, 'b', 'm', -11.6, z=-.4); put(p, 'c', 'p', 9.7, z=-.4)
    elif n == 2: p = front(17, (1.2, 0, -5)); arch(p, {2: spot((-4.0, -1.0, 5.3), (.95, 1.5, 1.7), .12)})
    elif n == 3: p = front(17, (1.6, 0, -5)); arch(p, {2: spot((-3.9, -1.0, 6.2), (1.35, 1.5, 2.0), .16)})
    elif n == 4:
        p = top(21); put(p, 'a', 'm', -5.7, lesion=fissure(.40, 1.0), stain=1); put(p, 'b', 'm', 5.7, rz=180, lesion=fissure(.46, 1.0), stain=1); put(p, 'c', 'm', 16.9); gum_top(p, [(-5.7, 0, 5.6, 5.4), (5.7, 0, 5.6, 5.4), (16.9, 0, 5.6, 5.4)])
    elif n == 5:
        p = top(17, c=(1.5, 0, 5)); put(p, 'a', 'p', -4.1); put(p, 'b', 'p', 3.4, lesion=spot((3.4, .2, 5.6), (1.9, 2.0, 2.6), .22), stain=.6); put(p, 'c', 'm', 13.2); gum_top(p, [(-4.1, 0, 3.7, 4.6), (3.4, 0, 3.7, 4.6), (13.2, 0, 5.6, 5.4)])
    elif n == 6: p = front(18, (0, 0, -3.4)); arch(p, {2: spot((.5, -3.3, 1.5), (1.35, 1.1, .95), .12)})
    elif n == 7: p = front(18, (0, 0, -3.8)); arch(p, {2: spot((0, -3.6, 2.6), (2.5, 1.3, 1.75), .16)})
    elif n == 8:
        p = top(15.5); put(p, 'a', 'm', 0, lesion=lambda g, F, n_: ellipsoid(g.P, (2.7, -2.5, 6.6), (.95, .85, 1.3)) + .05 * n_[1], stain=.55); put(p, 'b', 'm', -11.4); put(p, 'c', 'p', 9.4); gum_top(p, [(0, 0, 5.6, 5.4), (-11.4, 0, 5.6, 5.4), (9.4, 0, 3.7, 4.6)])
    elif n == 9:
        p = top(16.5, (0, -1.15, 1), (0, -1.6, 3.6)); put(p, 'a', 'm', 0, lesion=lambda g, F, n_: np.maximum(ellipsoid(g.P, (-.7, -5.0, 3.5), (.42, 1.2, .5)), -9) + .03 * n_[1], stain=.35); put(p, 'b', 'm', -11.4); put(p, 'c', 'p', 9.4); gum_top(p, [(0, 0, 5.6, 5.4), (-11.4, 0, 5.6, 5.4), (9.4, 0, 3.7, 4.6)])
    elif n == 10:
        p = top(21); put(p, 'a', 'm', -5.5, lesion=spot((5.4, 0, 5.2), (1.2, 1.35, 2.4), .14), stain=.45); put(p, 'b', 'm', 5.5, lesion=spot((-5.4, 0, 5.2), (1.2, 1.25, 2.4), .14), stain=.45); put(p, 'c', 'p', 14.8); gum_top(p, [(-5.5, 0, 5.6, 5.4), (5.5, 0, 5.6, 5.4), (14.8, 0, 3.7, 4.6)])
    elif n == 11:
        p = top(15.5); put(p, 'a', 'm', 0, lesion=spot((.1, -.2, 5.2), (1.75, 1.45, 2.0), .24), stain=.5); put(p, 'b', 'm', -11.4); put(p, 'c', 'p', 9.4); gum_top(p, [(0, 0, 5.6, 5.4), (-11.4, 0, 5.6, 5.4), (9.4, 0, 3.7, 4.6)])
    elif n == 12:
        p = top(20, c=(1.2, 0, 5)); put(p, 'a', 'p', -5.2, lesion=spot((3.5, .2, 5.4), (1.0, 1.1, 2.2), .12), stain=.35); put(p, 'b', 'm', 4.1, lesion=both(fissure(.55, .8), spot((-5.4, .2, 5.2), (1.0, 1.1, 2.2), .12)), stain=.95); put(p, 'c', 'p', -12.6); put(p, 'd', 'm', 15.4); gum_top(p, [(-5.2, 0, 3.7, 4.6), (4.1, 0, 5.6, 5.4), (-12.6, 0, 3.7, 4.6), (15.4, 0, 5.6, 5.4)])
    elif n == 13: p = front(23, (3.0, 0, -4.4)); arch(p, {2: spot((-4.1, -1.2, 5.6), (1.15, 1.7, 1.25), .14), 3: spot((4.1, -1.2, 5.6), (1.1, 1.7, 1.25), .14)})
    elif n == 14:
        p = top(22, c=(.5, 0, 5)); put(p, 'a', 'm', -5.4, lesion=fissure(.50, .9), stain=1); put(p, 'b', 'p', 3.9, stain=.3); put(p, 'c', 'p', 11.2); put(p, 'd', 'm', -16.6); gum_top(p, [(-5.4, 0, 5.6, 5.4), (3.9, 0, 3.7, 4.6), (11.2, 0, 3.7, 4.6), (-16.6, 0, 5.6, 5.4)])
    else:
        p = top(19); put(p, 'a', 'p', 0, lesion=both(spot((-3.5, .2, 5.4), (1.9, 1.5, 2.6), .14), spot((-1.6, .2, 6.0), (1.5, .75, 1.1), .10)), stain=.4); put(p, 'b', 'p', -7.4); put(p, 'c', 'm', 9.5); gum_top(p, [(0, 0, 3.7, 4.6), (-7.4, 0, 3.7, 4.6), (9.5, 0, 5.6, 5.4)])
    p.render(f't{n}'); src = os.path.join(plate.TMP, f't{n}.png'); im = Image.open(src).convert('RGBA'); w, h = im.size; g = np.linspace(0, 1, h)[:, None, None]; dark = np.array([58, 18, 18]) * (1 - g) + np.array([26, 8, 9]) * g
    if n == 1: dark = np.array([26, 92, 69]) * np.ones_like(g)
    bg = Image.fromarray(np.broadcast_to(dark, (h, w, 3)).astype(np.uint8)).convert('RGBA'); bg.alpha_composite(im); bg.convert('RGB').save(f'{plate.OUT}/t{n}.webp', quality=84, method=6)


for n in ONLY: draw(n)
