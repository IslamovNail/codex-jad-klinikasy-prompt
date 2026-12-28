"""Биоматериалтану схемаларының суреттері: Блэк кластары, бор сақиналары, гибридті қабат, матрица, коффердам."""
import re
import sys
import numpy as np
import bake as B
import molar_shape as M
from sdf import Grid, capsule, ellipsoid, noise, smax, smin, step

ONLY = set(sys.argv[1:]); sys.argv = sys.argv[:1]
from plate import SAMPLES, Plate  # noqa: E402
from teeth import COMP, DENT, ENAMEL, F, G, GUM, INC, STEEL, dots, lathe, pipe, rot, skin, spline  # noqa: E402


def black():
    p = Plate(360, 400, 40.5, (0, 0, 0), (0, -1, 0)); x, y, z = G.P; n1 = INC[2][1]; X, Y, Z = INC[0].P; m1 = noise(G.n, .5 / G.h, 9)
    seg = [(3.1, -.25), (1.35, .05), (-.2, -.3), (-1.7, .1), (-3.05, -.35)]; fis = None
    for a, b in list(zip(seg, seg[1:])) + [((1.3, .1), (1.2, 2.3)), ((-.1, -.3), (.05, -2.0)), ((-1.8, .1), (-2.35, 1.6))]:
        q = capsule((x, y, z * 0), (*a, 0), (*b, 0), .42, .34); fis = q if fis is None else smin(fis, q, .3)
    fis = np.maximum(fis, F['H'] - 1.1 - z) - .06 * m1
    side = ellipsoid(G.P, (5.7, -.2, 4.6), (1.2, 1.7, 1.25)) - .10 * m1; tip = ellipsoid(G.P, (2.45, -3.2, 7.75), (1.15, 1.15, 1.0)) - .06 * m1
    c3 = ellipsoid(INC[0].P, (4.35, -1.0, 6.9), (1.35, 1.4, 1.5)) - .06 * n1; c4 = (6.9 + (4.3 - X) * 1.25 + (Y + 1) * .9 - Z) * .52 - .12 * n1; c5 = ellipsoid(INC[0].P, (0, -3.5, 1.7), (2.35, .95, .8)) - .07 * n1
    spot = lambda i: (-13.4 + 13.4 * (i % 3), 0, 11.7 - 21.6 * (i // 3))
    for i, (k, les, r, o, pt) in enumerate([('molar', fis, dict(rx=58), (0, 0, 3.0), (-.2, -.3, 5.5)), ('molar', side, dict(rx=14, rz=-52), (0, 0, -3.2), (5.2, -.2, 4.6)), ('inc', c3, dict(rx=2, rz=-34), (0, 0, -1.4), (4.2, -1.2, 6.9)), ('inc', c4, dict(rx=8, rz=-26), (0, 0, -1.4), (2.9, -1.2, 8.2)), ('inc', c5, dict(rx=4), (0, 0, -1.4), (0, -3.2, 1.7)), ('molar', tip, dict(rx=30, rz=12), (0, 0, -2.0), (2.45, -3.3, 7.4))]):
        (v, t), c = skin(k, lesion=les); s = 1.0 if i == 0 else .80 if k == 'molar' else .72; at = spot(i)
        p.solid(f't{i}', (rot(v, **r, s=s, at=at, o=o), t), ENAMEL, c); p.at(f'c{i + 1}', *rot([pt], **r, s=s, at=at, o=o)[0])
    p.render('biomat-black')


RINGS = [(k, h, int(u)) for k, h, u in re.findall(r"id: '(\w+)'.*?hex: '(#\w+)'.*?um: (\d+)", open('../src/lib/burs.ts').read())] if __name__ == '__main__' else []


def burs():
    assert len(RINGS) == 6; p = Plate(360, 312, 36, (0, 0, 0), (0, -1, 0)); rng = np.random.default_rng(3)
    for i, (k, hexc, um) in enumerate(RINGS):
        X = -15 + 6 * i; s = 1.18; prof = [(.02, -9.0), (.35, -8.95), (.55, -8.7), (.62, -8.2), (.80, -1.6), (.80, -1.2), (.45, -.7), (.42, .2), (.80, .75), (.80, 9.4), (.72, 9.6), (.02, 9.6)]; prof = [(r * s, z * .86 + 6.6) for r, z in prof]
        P = np.concatenate([np.linspace(a, b, 12, endpoint=False) for a, b in zip(prof, prof[1:])] + [prof[-1:]]); p.solid(f'bur{i}', lathe(P, axis=(X, 0)), dict(STEEL, bump=[(9, .004)]))
        p.solid(f'ring{i}', lathe([(.81 * s, 8.3), (.835 * s, 8.35), (.835 * s, 9.75), (.81 * s, 9.8)], axis=(X, 0)), dict(color=hexc, rough=.35, coat=.5), sharp=0); p.at(k, X, -1, 9.05)
        # алмас түйіршіктері: өлшемі мкм бойынша нақты масштабта
        g = um / 1000; zb, zt = -8.95 * .86 + 6.6, -1.2 * .86 + 6.6; n = int(min(60000, 1.1 * 26 / (g * g))); z = rng.uniform(zb, zt, n); a = rng.uniform(0, 2 * np.pi, n); r = np.interp(z, [q[1] for q in prof[:6]], [q[0] for q in prof[:6]])
        p.solid(f'grit{i}', dots(np.c_[X + r * np.cos(a), r * np.sin(a), z], g / 2, i), dict(color='#aeb4b8', rough=.18, metal=.35, coat=.8), sharp=1)
        # төменде: үлкейтілген 1 мм беті
        R, zc, mag = 2.35, -7.6, 4.7; p.solid(f'disc{i}', (lambda v, t: (np.c_[v[:, 0] + X, -v[:, 2], v[:, 1] + zc], t))(*lathe([(R + .22, -.5), (R + .22, .25), (R, .3), (R, 0), (.01, 0)])), dict(STEEL, rough=.35, bump=[(3, .01)]))
        gm = g * mag; n = int(min(90000, 1.4 * np.pi * R * R / (gm * gm))); q = rng.uniform(-R, R, (n * 2, 2)); q = q[np.hypot(*q.T) < R - gm / 2]; p.solid(f'zoom{i}', dots(np.c_[X + q[:, 0], np.full(len(q), -gm * .2), zc + q[:, 1]], gm * .55, 9 + i), dict(color='#b9c0c4', rough=.15, metal=.3, coat=.9), sharp=1)
    p.render('biomat-burs')


def hybrid():
    """Бірлік: мкм. Түтікше диаметрі 2,5, гибридті қабат 5 мкм шамасында."""
    h = .16 if SAMPLES > 24 else .26; g = Grid((-18, 0, -14.5), (18, 5, 14.5), h); x, y, z = g.P; n = [noise(g.n, q / h, 30 + i) for i, q in enumerate((.35, 1.1, 3))]; p = Plate(360, 290, 36, (0, 0, 0), (0, -1, .16)); z1, z2, z3 = 7.6, 3.4, -1.6
    tub = None; taper = None
    for i, cx in enumerate((-13.5, -4.5, 4.5, 13.5)):
        q = np.sqrt((x - cx - .25 * np.sin(z * .25 + i)) ** 2 + (y - .1) ** 2); r = 1.15 + 1.0 * step(z3 - .5, z2, z); tub = q - r if tub is None else np.minimum(tub, q - r); e = q - r * np.where(z > z3 - 2, .93, .93) + 1.3 * step(z3 - 5.5 - (i % 2) * 1.5, z3 - 9.5 - (i % 2) * 1.5, z); taper = e if taper is None else np.minimum(taper, e)
    lim = np.maximum(np.maximum(np.abs(x) - 17.9, y - 4.9), np.maximum(np.abs(z) - 14.4, .05 - y)); wav = .22 * n[2]; add = lambda nm, f, mat, c: (lambda v, t: p.solid(nm, (v, t), mat, c(v) if callable(c) else np.tile(B.lin(c), (len(v), 1))))(*g.mesh(np.maximum(f, lim)))
    rng = np.random.default_rng(5); fil = np.full(g.n, 9., np.float32)
    for _ in range(170):
        c = rng.uniform((-18, 0, z1 + .5), (18, 1.6, 14.5)); r = rng.choice([.28, .45, .7, 1.05], p=[.4, .3, .2, .1]); fil = np.minimum(fil, np.sqrt((x - c[0]) ** 2 + ((y - c[1]) * 1.1) ** 2 + (z - c[2]) ** 2) - r - .1 * n[0] * r)
    comp = z1 + wav - z; add('comp', np.maximum(comp, -fil), COMP, lambda v: B.ramp(g.at(n[1], v), [(-2, '#7ea6cf'), (2, '#93b9de')])); add('fill', np.maximum(fil + .02, comp), dict(rough=.25, coat=.5), '#dfe9f2')
    bond = np.maximum(z - z1 - wav + .03, z2 + .3 * n[1] - z); hyb = np.maximum(np.maximum(z - z2 - .3 * n[1] + .03, z3 + .35 * n[1] - z), -tub); add('bond', bond, dict(rough=.12, sss=.4, coat=.8), '#f0bf4b')
    fib = np.full(g.n, 9., np.float32); t = np.linspace(0, 1, 9)
    for _ in range(420):
        a = rng.uniform((-18, .02, z3 - .2), (18, 1.1, z2 - .2)); d = rng.normal(size=3) * (1, .25, .75); d /= np.linalg.norm(d); L = rng.uniform(3, 6); w = rng.normal(size=3) * (.5, .2, .5); pts = a + np.outer(t - .5, d * L) + np.outer(np.sin(t * 6.3), w); lo = np.maximum(((pts.min(0) - 1 - g.lo) / h).astype(int), 0); hi = np.maximum(((pts.max(0) + 1 - g.lo) / h).astype(int), 0); sl = tuple(slice(i, j) for i, j in zip(lo, hi)); P = (x[sl[0]], y[:, sl[1]], z[:, :, sl[2]])
        for i in range(8): fib[sl] = np.minimum(fib[sl], capsule(P, pts[i], pts[i + 1], .15))
    add('hyb', np.maximum(hyb, -fib), dict(rough=.3, sss=.3, coat=.4), lambda v: B.ramp(g.at(n[1], v), [(-2, '#d58f4b'), (2, '#e6ab68')])); add('fib', np.maximum(np.maximum(fib, np.maximum(z - z2, z3 - .5 - z)), -tub), dict(rough=.4, sss=.2), '#8a3f1f')
    add('tag', np.maximum(np.maximum(taper, z - z2 - .1), z3 - 12.5 - z), dict(rough=.1, sss=.4, coat=.8), '#f0bf4b'); peri = tub - .55; low = z - z3 - .35 * n[1] + .03
    add('peri', np.maximum(np.maximum(peri, -tub), low), DENT, '#f6e8c4'); add('dent', np.maximum(low, -peri + .02), DENT, lambda v: B.ramp(g.at(n[1], v) + .8 * g.at(n[0], v), [(-2, '#d6b172'), (2, '#e6c88f')]))
    add('lumen', np.maximum(np.maximum(tub, low), np.minimum(.9 - y, 9)), dict(rough=.6), '#a07845')
    for nm, q in dict(comp=(-9, 11), bond=(0, 5.5), hyb=(-9, .9), tag=(4.5, -5), tub=(-13.6, -12.6), dent=(0, -9)).items(): p.at(nm, q[0], 0, q[1])
    p.render('biomat-hybrid')


def pair_bed(p, xs, h=.12, lim=(-15.5, 15.5), low=-9):
    """Екі тістің арасындағы қызылиек, тісаралық бүртігімен."""
    g = Grid((lim[0], -7.4, low), (lim[1], 7.4, 3.2), h); X, Y, Z = g.P; mg = np.stack([q.ravel() for q in np.meshgrid(*[np.ravel(q) for q in g.P], indexing='ij')], -1); out = np.full(g.n, 9., np.float32)
    for cx, fl in xs:
        q = (mg - (cx, 0, 0)) * (fl, 1, 1); d = G.at(F['outer'], q).reshape(g.n) + np.hypot(np.maximum(0, np.abs(X - cx) - 6.3), np.maximum(0, np.abs(Y) - 6.1)); out = np.minimum(out, d)
    n1, n2 = noise(g.n, .5 / h, 4), noise(g.n, 1.6 / h, 5); mid = np.exp(-(X / 1.7) ** 2) * step(6.6, 3.6, np.abs(Y)); top = .05 + 1.7 * mid + .03 * n2 - .30 * np.maximum(0, np.abs(Y) - 4.5 + .5 * np.exp(-(X / 1.6) ** 2)) ** 2.2; gum = smax(Z - top, -(out - .03), .35); gum = np.maximum(gum, np.maximum(np.abs(X) - lim[1] + .15, np.maximum(np.abs(Y) - 7.2 , low + .1 - Z)))
    v, t = g.mesh(gum); p.solid('gum', (v, t), GUM, B.ramp(g.at(n2, v) + .4 * g.at(n1, v), [(-3, '#d4776d'), (0, '#dd877c'), (3, '#e59a8f')]))


def matrix():
    p = Plate(360, 330, 27.5, (0, 0, 4.6), (-.16, -1, .5)); x, y, z = G.P; L = 5.72; pair_bed(p, [(-L, 1), (L, -1)])
    box = np.maximum(np.maximum(1.6 - x, 1.5 - z), np.abs(y + .1) - 2.6); box = smin(box, np.maximum(np.maximum(np.abs(x) - 2.6, np.abs(y + .1) - 1.4), 3.6 - z), .2)
    (v, t), c = skin(cut=box); p.solid('t1', (rot(v, at=(-L, 0, 0)), t), ENAMEL, c); (v, t), c = skin(); v = v * (-1, 1, 1); p.solid('t2', (rot(v, at=(L, 0, 0)), t[:, ::-1]), ENAMEL, c)
    fv, ft = G.mesh(np.maximum(np.maximum(box + .03, F['outer'] + .02), z - 5.4)); p.solid('fill', (rot(fv, at=(-L, 0, 0)), ft), COMP, np.tile(B.lin('#7faee0'), (len(fv), 1)))
    # секциялық матрица: дөңес жұқа болат таспа
    a, b = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(0, 1, 60), indexing='ij'); Y = a * (5.2 - .5 * (1 - b)); Z = .7 + b * 6.0 - .5 * a ** 2 * b; Xb = M.MES(Z) - L + .10 - 2.6 * np.abs(a) ** 2.6; v = np.stack([Xb, Y, Z], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(89), np.arange(59), indexing='ij'); q = (i * 60 + j).ravel(); f = np.concatenate([np.c_[q, q + 60, q + 61], np.c_[q, q + 61, q + 1]]); o = p.solid('band', (v, f), dict(color='#e2e6e8', rough=.16, metal=1.), sharp=0); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .07
    # ағаш сына
    u = np.linspace(0, 1, 40); w = .35 + 1.0 * np.minimum(1, u * 1.6 + .05); V = np.concatenate([np.stack([s_ * w * .80 + .12, 6.6 - u * 14.4, 1.55 + w * k], -1) for s_, k in ((-1, -.35), (1, -.35), (.28, 1.15), (-.28, 1.15))]); n = 40; F_ = [(e * n + i, ((e + 1) % 4) * n + i, ((e + 1) % 4) * n + i + 1) for e in range(4) for i in range(n - 1)] + [(e * n + i, ((e + 1) % 4) * n + i + 1, e * n + i + 1) for e in range(4) for i in range(n - 1)] + [(n - 1, 2 * n - 1, 3 * n - 1), (n - 1, 3 * n - 1, 4 * n - 1), (0, 2 * n, n), (0, 3 * n, 2 * n)]
    o = p.solid('wedge', (V, np.array(F_)), dict(color='#c98a47', rough=.6, bump=[(3, .05)])); m = o.modifiers.new('b', 'BEVEL'); m.width = .12; m.segments = 3
    # серпімді сақина: табандары екі эмбразурада, доғасы көрші тіс үстінде
    th = np.linspace(np.radians(-62), np.radians(242), 120); R = 6.6; ring = np.c_[np.zeros(120), R * np.cos(th), R * np.sin(th)]; ring = rot(ring, ry=24, at=(2.9, 0, 9.4)); p.solid('ring', pipe(ring, .55), dict(STEEL, rough=.16), sharp=0)
    for e, s_ in ((0, 1), (-1, -1)):
        a = ring[e]; foot = np.array([.15, s_ * 5.0, 2.7]); p.solid(f'leg{e}', pipe(spline([a, (a + foot) / 2 + (0, s_ * .5, 0), foot]), .55), dict(STEEL, rough=.16), sharp=0); g = Grid((-2.2, s_ * 5 - 2, .8), (2.4, s_ * 5 + 2, 5.6), .12); X, Y, Z = g.P; cap = ellipsoid(g.P, (.15, s_ * 5.2, 3.0), (1.2, 1.1, 1.8)); p.solid(f'foot{e}', g.mesh(cap), dict(color='#2f7f8f', rough=.35, coat=.4))
    for nm, q in dict(band=(-.6, -3.2, 5.4), contact=(.05, 0, 5.9), wedge=(.1, -7.2, 1.7), ring=tuple(ring[60]), papilla=(-.3, -5.4, .2), fill=(-L + 3.2, 0, 5.4)).items(): p.at(nm, *q)
    p.render('biomat-matrix')


def dam():
    p = Plate(360, 330, 74, (0, 0, 0), (0, -.55, 1)); hs = [(-15, -3.5, 4.6), (-4.6, 1.2, 4.7), (6.0, 1.6, 4.9), (17, -3.2, 2.9)]; h = .3; g = Grid((-29, -29, -4), (29, 29, 4), h); x, y, z = g.P
    lift = sum(2.1 * np.exp(-((np.hypot(x - a, y - b) - r) / 1.5) ** 2) * (.2 if i == 3 else 1) for i, (a, b, r) in enumerate(hs))
    sheet = np.abs(z - lift * .7 - .0035 * (x * x + y * y) + .4) - .38; sheet = np.maximum(sheet, np.maximum(np.abs(x) - 27.6 + .5 * np.cos(np.pi * y / 11), np.abs(y) - 27.6 + .4 * np.cos(np.pi * x / 11)))
    for a, b, r in hs: sheet = smax(sheet, r - np.hypot(x - a, y - b), .3)
    v, t = g.mesh(sheet); p.solid('sheet', (v, t), dict(color='#2f8a78', rough=.55, sss=.15, bump=[(1.2, .06)]))
    fr = spline([(-30.5, 29, 2), (-31.5, 10, 2.2), (-31, -12, 2.2), (-27, -27, 2.2), (-12, -31.5, 2.2), (12, -31.5, 2.2), (27, -27, 2.2), (31, -12, 2.2), (31.5, 10, 2.2), (30.5, 29, 2)], 200); p.solid('frame', pipe(fr, 1.25), dict(color='#6d8fc0', rough=.3, coat=.5), sharp=0)
    for i in list(range(12, 190, 16)): a = fr[i]; d = -a * (1, 1, 0) / np.hypot(*a[:2]); p.solid(f'pin{i}', pipe([a, a + d * 2.2, a + d * 4.4 + (0, 0, .8)], [.75, .6, .35]), dict(color='#6d8fc0', rough=.3, coat=.5), sharp=0)
    for i, (a, b, r) in enumerate(hs[:3]):
        (v, t), c = skin('molar'); k = v[:, 2] > -3; s = [.92, .80, .80][i]; p.solid(f'tooth{i}', (rot(v, rz=[8, 4, -4][i], s=s, at=(a, b, -.6)), t), ENAMEL, c)
    # кламмер: екі жақтау және артқы доға
    cx, cy = hs[0][:2]; st = dict(STEEL, rough=.2)
    for s_ in (1, -1):
        g = Grid((-9, 1 if s_ > 0 else -11, 0), (9, 11 if s_ > 0 else -1, 4.4), .16); X, Y, Z = g.P; f = np.maximum(np.maximum(np.abs(X) - 5.2 + .10 * (np.abs(Y) - 5) ** 2, np.abs(Z - 1.7 - .10 * (np.abs(Y) - 4)) - .32), np.maximum(np.abs(Y) - 9.0, 4.2 + .13 * np.minimum(np.abs(X), 4) ** 2 * -1 - np.abs(Y))); f = np.maximum(f, .85 - np.hypot(X, np.abs(Y) - 7.2)); v, t = g.mesh(f); p.solid(f'jaw{s_}', (v + (cx, cy, 1.0), t), st)
    bow = spline([(cx - 4.2, cy + 6.4, 2.9), (cx - 7.4, cy + 5.2, 6.8), (cx - 9.6, cy, 9.2), (cx - 7.4, cy - 5.2, 6.8), (cx - 4.2, cy - 6.4, 2.9)]); p.solid('bow', pipe(bow, .85, flat_=(1.5, .55)), st, sharp=0)
    fl = spline([(.8, -19, 9), (.7, -9, 4.5), (.7, -3, 3.0), (.72, 1.5, 2.2), (.75, 7, 3.4), (1.2, 13, 6), (3, 19, 9)]); p.solid('floss', pipe(fl, .28), dict(color='#ffffff', rough=.5), sharp=0)
    for nm, q in dict(sheet=(0, -17, 1), frame=(-31.4, 8, 3), clamp=(cx - .5, cy - 7.6, 3.4), hole=(17, -3.2, 0), floss=(.7, -12, 6)).items(): p.at(nm, *q)
    p.render('biomat-dam')


for n, f in dict(black=black, burs=burs, hybrid=hybrid, matrix=matrix, dam=dam).items():
    if __name__ == '__main__' and (not ONLY or n in ONLY): f()
