"""Схемаларға ортақ пішіндер: бүтін азу тіс, күрек тіс, бұру, түтік, айналу денесі."""
import numpy as np
import bake as B
import schemes_molar as S
from sdf import Grid, curve, noise, smax, smin, step

G, F, N = S.G, S.F, S.N
ENAMEL, DENT, GUM, BONE, COMP = S.ENAMEL, S.DENT, S.GUM, S.BONE, S.COMP
PULP = S.PULP
STEEL = dict(rough=.22, metal=1., color='#c9ced2'); GOLD = dict(rough=.2, metal=1., color='#e6b650'); CERAM = dict(rough=.12, sss=.3, coat=.7, color='#dfe6ea')


def rot(v, rx=0, ry=0, rz=0, s=1., at=(0, 0, 0), o=(0, 0, 0)):
    """Нүктелерді o төңірегінде градуспен бұрып, at орнына қояды."""
    a, b, c = np.radians([rx, ry, rz]); X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return (np.asarray(v) - o) @ (X @ Y @ Z).T * s + np.array(at)


def _incisor():
    """Жоғарғы орталық күрек тіс, сызбада кесу қыры жоғары қаратылған. Сауыт 10,5, түбір 13, ені 8,5 мм."""
    h = max(.08, S.H); g = Grid((-5, -4.6, -13.6), (5, 4.6, 11.4), h); x, y, z = g.P
    mx = curve([(-13.2, .5), (-9, 1.9), (-4, 2.75), (0, 3.2), (3, 3.65), (7.5, 4.25), (9.5, 4.2), (11, 3.9)])(z); dx = curve([(-13.2, -.6), (-9, -1.9), (-4, -2.75), (0, -3.15), (3, -3.6), (7, -4.15), (9.3, -3.95), (11, -3.2)])(z)
    lab = curve([(-13.2, -.5), (-8, -2.2), (0, -3.05), (2.2, -3.45), (6, -2.85), (10.5, -1.0), (11.4, -.7)])(z); lin = curve([(-13.2, .5), (-8, 2.4), (0, 3.1), (1.8, 3.35), (4, 2.1), (7.5, .55), (10.5, -.1), (11.4, -.2)])(z)
    def shell(i):
        cx, rx, cy, ry = (mx + dx) / 2, np.maximum((mx - dx) / 2 - i, .05), (lab + lin) / 2, np.maximum((lin - lab) / 2 - i, .05); n = 2.2 + 1.2 * step(2, 9, z)
        return ((np.abs((x - cx) / rx) ** n + np.abs((y - cy) / ry) ** n + 1e-9) ** (1 / n) - 1) * np.minimum(rx, ry)
    edge = 10.5 - .035 * (x - .8) ** 2; out = shell(0.) + .05 * step(3, 8, z) * np.cos(2 * np.pi * x / 2.8) * step(0, -1, y)
    zc = 1.1 * (x / 3.4) ** 2 - .15; r = smax(out + .1, z - zc, .1); outer = smax(smin(smax(out, zc - .2 - z, .1), r, .1), z - edge, .45); outer = smax(outer, -13.2 - z, .3)
    th = .25 + .75 * step(0, 5, z); dent = np.where(z > zc, smax(shell(0.) + th, z - 8.9 + .03 * x * x, .5), outer + .02); pr = np.interp(np.ravel(z), [-13, -6, 0, 4, 7.2], [.12, .4, .75, .8, .3]).reshape(z.shape)
    pulp = smax(np.sqrt((x / (1 + .55 * step(0, 5, z))) ** 2 + (y - (lab + lin) / 2) ** 2) - pr, np.maximum(z - 7.2, -12.9 - z), .3)
    return g, dict(outer=g.full(outer), zc=g.full(zc), dent=g.full(np.maximum(dent, outer + .02)), pulp=g.full(pulp)), [noise(g.n, q / h, 80 + i) for i, q in enumerate((.25, .7, 1.8))]


INC = _incisor()


def skin(kind='molar', cut=None, lesion=None, dark=True):
    """Бүтін тістің беті, төбе түсі. lesion – қоңыр ошақ ойығы, cut – таза кесілген көлем."""
    g, f, n = (G, F, N) if kind == 'molar' else INC; o = f['outer']
    for q in (cut, lesion):
        if q is not None: o = smax(o, -q, .08)
    v, t = g.mesh(o); a = lambda q: g.at(q, v); m = [a(q) for q in n]; up = v[:, 2] - a(f['zc']); cr = step(-.05, .12, up)[:, None]
    en = B.ramp(np.clip(up, 0, 7) + .4 * m[2], [(0, '#dcc8a0'), (1.4, '#e6dcc6'), (4, '#eae6dc'), (7, '#e6e9ea')]); ce = B.ramp(m[2] + .3 * m[1], [(-2, '#c4a36c'), (2, '#dcc291')])
    if 'fis' in f: fi = (np.clip(a(f['fis']) * step(.3, .02, np.abs(a(f['outer']))) * step(1.6, .4, a(f['H']) - v[:, 2]), 0, 1) * .5)[:, None]; en = en * (1 - fi) + B.lin('#8a5a30') * fi
    c = ce * (1 - cr) + en * cr
    if lesion is not None:
        d = a(lesion); hal = (step(.75, .05, d) * .75)[:, None]; c = c * (1 - hal) + B.lin('#a4733a') * hal; q = step(.16, .02, d + .05 * m[0])[:, None]; c = c * (1 - q) + B.ramp(m[1] + .5 * m[0], [(-2, '#1f110a'), (0, '#472814'), (1.6, '#7a4c24')]) * q
    if cut is not None: q = step(.12, .03, a(cut))[:, None]; dn = step(0, -.1, a(f['dent']))[:, None]; c = c * (1 - q) + (B.lin('#e2c281') * dn + B.lin('#e4dfd0') * (1 - dn)) * q
    return (v, t), c


def flat(mesh, col): return np.tile(B.lin(col), (len(mesh[0]), 1))


def lathe(prof, n=96, axis=(0, 0)):
    """prof: [(r, z)] төменнен жоғары"""
    p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = np.stack([np.outer(p[:, 0], np.cos(a)) + axis[0], np.outer(p[:, 0], np.sin(a)) + axis[1], np.repeat(p[:, 1:2], n, 1)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(p) - 1), np.arange(n), indexing='ij'); k = (j + 1) % n; q = np.stack([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j], -1).reshape(-1, 4); return v, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def pipe(pts, r, n=24, flat_=(1, 1)):
    """Нүктелер бойымен түтік. flat_ – қимасының ені мен қалыңдығы."""
    P = np.array(pts, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = np.cross(T[0], [0, 0, 1.]); u = u if np.linalg.norm(u) > .1 else np.cross(T[0], [0, 1., 0]); V = []
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); R = np.broadcast_to(r, len(P))
    for p, t, q in zip(P, T, R): u = u - t * (u @ t); u /= np.linalg.norm(u); w = np.cross(t, u); V.append(p + q * (np.outer(np.cos(a), u) * flat_[0] + np.outer(np.sin(a), w) * flat_[1]))
    m = len(P); v = np.concatenate(V + [P[:1], P[-1:]]); f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n) for i in range(m - 1) for j in range(n)] + [(i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]
    f += [(m * n, (j + 1) % n, j) for j in range(n)] + [(m * n + 1, (m - 1) * n + j, (m - 1) * n + (j + 1) % n) for j in range(n)]; return v, np.array(f)


def spline(pts, n=80):
    from scipy.interpolate import CubicSpline
    p = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return CubicSpline(t, p)(np.linspace(0, t[-1], n))


def dots(v, r, seed=0):
    """Ұсақ қырлы түйіршіктер: әр нүктеде кездейсоқ бұрылған октаэдр тәрізді кристалл."""
    rng = np.random.default_rng(seed); o = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1.]]); f = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
    q, _ = np.linalg.qr(rng.standard_normal((len(v), 3, 3))); s = np.reshape(r * rng.uniform(.8, 1.2, len(v)), (-1, 1, 1)); V = (np.einsum('ij,njk->nik', o, q) * s * rng.uniform(.75, 1.1, (len(v), 6, 1)) + v[:, None]).reshape(-1, 3)
    return V, (f[None] + 6 * np.arange(len(v))[:, None, None]).reshape(-1, 3)
