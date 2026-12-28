"""Көлемдік мүсіндеуге ортақ функциялар. Бірлік: мм. Теріс мән – дененің іші."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(pts):
    p = np.array(pts, float); p = p[np.argsort(p[:, 0])]
    f = PchipInterpolator(p[:, 0], p[:, 1]); lo, hi = p[0, 0], p[-1, 0]
    return lambda z: f(np.clip(z, lo, hi)).astype(np.float32)


def capsule(P, a, b, ra, rb=None):
    """Жуандығы өзгеретін таяқша."""
    rb = ra if rb is None else rb
    a, b = np.array(a, np.float32), np.array(b, np.float32); ba = b - a
    pa = [P[i] - a[i] for i in range(3)]
    h = np.clip(sum(pa[i] * ba[i] for i in range(3)) / max(float(ba @ ba), 1e-9), 0, 1)
    return np.sqrt(sum((pa[i] - ba[i] * h) ** 2 for i in range(3))) - (ra + (rb - ra) * h)


def tube(P, pts, r, k=.1):
    d = None
    for i in range(len(pts) - 1):
        c = capsule(P, pts[i], pts[i + 1], r[i], r[i + 1]); d = c if d is None else smin(d, c, k)
    return d


def ellipsoid(P, c, r):
    q = [(P[i] - c[i]) / r[i] for i in range(3)]
    k0 = np.sqrt(sum(x * x for x in q)); k1 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3)))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def noise(shape, sigma, seed):
    """Тегіс кездейсоқ өріс, шамасы 1 маңында."""
    f = gaussian_filter(np.random.default_rng(seed).standard_normal(shape).astype(np.float32), sigma, mode='wrap')
    return f / f.std()


class Grid:
    def __init__(self, lo, hi, h):
        self.lo, self.h = np.array(lo, float), h
        self.n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1
        self.P = np.meshgrid(*[np.float32(lo[i] + h * np.arange(self.n[i])) for i in range(3)], indexing='ij', sparse=True)

    def full(self, f):
        return np.broadcast_to(f, self.n).astype(np.float32)

    def mesh(self, f):
        v, t, _, _ = marching_cubes(np.pad(self.full(f), 1, constant_values=self.h * 3), 0)
        return (v - 1) * self.h + self.lo, t  # беті сыртқа қарайды

    def at(self, f, v):
        return map_coordinates(self.full(f), ((v - self.lo) / self.h).T, order=1, mode='nearest')
