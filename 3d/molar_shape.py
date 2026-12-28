"""Оң жақ төменгі бірінші азу тістің (46) пішіні. x: медиальды +, y: ұрт жағы +, z: шайнау беті +, z=0 – тіс мойны.
Өлшемдері: сауыт биіктігі 7,5; түбір 14; сауыттың ені 11 (MD) × 10,5 (BL); мойны 9 × 9 мм."""
import numpy as np
from sdf import Grid, capsule, curve, ellipsoid, noise, smax, smin, step, tube

CUSPS = {'MB': (2.75, 2.75, 7.25), 'DB': (-.65, 3.0, 7.0), 'D': (-3.75, 1.75, 6.35), 'ML': (2.45, -3.25, 7.75), 'DL': (-2.25, -3.2, 7.45)}
FOSSA = (-.25, -.25)
MES = curve([(-4, 4.1), (-1, 4.45), (0, 4.6), (2, 5.1), (4.7, 5.62), (6.3, 5.35), (8, 4.7)])
DIS = curve([(-4, -4.2), (-1, -4.35), (0, -4.4), (2, -4.9), (4.2, -5.38), (5.8, -5.2), (8, -4.4)])
BUC = curve([(-4, 4.1), (-1, 4.45), (0, 4.65), (1.7, 5.35), (3.6, 5.1), (5.5, 4.45), (8, 3.3)])
LIN = curve([(-4, -3.9), (-1, -4.2), (0, -4.35), (2, -4.8), (4, -5.1), (6, -4.95), (8, -4.3)])


def body(x, y, z, inset=0., grooves=True):
    m, d, b, l = MES(z) - inset, DIS(z) + inset, BUC(z) - inset, LIN(z) + inset
    cx, rx, cy, ry = (m + d) / 2, (m - d) / 2, (b + l) / 2, (b - l) / 2
    v = (y - cy) / ry
    u = (x - cx) / (rx * (1 - .09 * np.clip(-v, 0, 1) ** 1.5) * (1 - .05 * np.clip(-(x - cx) / rx, 0, 1) * np.clip(v, 0, 1)))
    n = 2.35 + .75 * step(0, 6, z)
    f = ((np.abs(u) ** n + np.abs(v) ** n + 1e-9) ** (1 / n) - 1) * np.minimum(rx, ry)
    if grooves:
        up = step(2.2, 5.2, z)
        for x0, w, dep, s in ((1.15, .42, .42, 1), (-2.35, .42, .34, 1), (.1, .55, .36, -1)):
            xx = x0 + (z - 5) * .06
            f = f + dep * up * np.exp(-((x - xx) / w) ** 2) * step(.15, .7, s * v)
        f = f - .10 * up * np.cos(2 * np.pi * (x + .6) / 3.4) * step(.3, .8, v)
        # тамыр маңындағы ойыстау
        f = f + .16 * np.exp(-((z + .2) / 1.3) ** 2) * np.exp(-(x / 1.7) ** 2) * step(.4, .9, np.abs(v))
    return f


def cusp(x, y, c, drop=0., k=1.):
    cx, cy, H = c; dx, dy = x - cx, y - cy
    t0 = np.arctan2(FOSSA[1] - cy, FOSSA[0] - cx); t = np.arctan2(dy, dx) - t0
    q = np.sqrt(dx * dx + dy * dy); inner = .5 + .5 * np.cos(t)
    s = .47 + .17 * (1 - np.cos(4 * t)) / 2 + .045 * np.cos(9 * t + 2 * cx) * inner + .10 * (1 - inner)
    r = 1.25
    return H - drop - k * s * (np.sqrt(q * q + r * r) - r) - k * .062 * q * q


def occlusal(x, y, seed=3, hh=.1):
    """Шайнау бетінің биіктігі және фиссураға жақындық (0..1)."""
    sh = np.broadcast(x, y).shape
    wx, wy = noise(sh, 1.5 / hh, seed) * .24 + noise(sh, .55 / hh, seed + 5) * .06, noise(sh, 1.5 / hh, seed + 1) * .24 + noise(sh, .55 / hh, seed + 6) * .06
    X, Y = x + wx, y + wy
    hs = [cusp(X, Y, c) for c in CUSPS.values()]
    hs.append(6.2 - .85 * (np.sqrt((X - 4.5) ** 2 + .5) - .7) - .05 * (Y + .3) ** 2)
    hs.append(5.85 - .85 * (np.sqrt((X + 4.7) ** 2 + .5) - .7) - .06 * (Y + .8) ** 2)
    a = np.stack([np.broadcast_to(h, sh) for h in hs]); srt = np.sort(a, 0); gap = srt[-1] - srt[-2]
    h = a[0]
    for q in a[1:]: h = smax(h, q, .16)
    inside = step(4.6, 3.0, np.abs(Y + .1)) * step(5.0, 4.0, np.abs(X))
    fis = np.exp(-(gap / .085) ** 2) * inside
    # қосымша ұсақ жүлгелер
    sup = np.exp(-(np.sin(2.6 * X + 1.1 * noise(sh, .9 / hh, seed + 8)) / .16) ** 2) * inside * np.exp(-((gap - .35) / .5) ** 2)
    return (h - .26 * fis * (.75 + .25 * noise(sh, .5 / hh, seed + 9).clip(-1, 1)) - .10 * sup - .012 * noise(sh, .35 / hh, seed + 11)).astype(np.float32), (fis + .2 * sup).astype(np.float32)


ROOT_M = [(-1.5, 2.35), (-5, 2.55), (-9, 2.35), (-12, 1.65), (-14, .85)]
ROOT_D = [(-1.5, -2.35), (-5, -2.85), (-9, -3.25), (-13, -3.75)]


def root(x, y, z, pts, bl, md, tip, cy, flute, inset=0.):
    cx = curve(pts)(z); end = np.sqrt(np.clip((z - tip) / 2.2, 0, 1) * (2 - np.clip((z - tip) / 2.2, 0, 1)))
    ry, rx = curve(bl)(z) * (.12 + .88 * end) - inset, curve(md)(z) * (.15 + .85 * end) - inset
    rx, ry = np.maximum(rx, .02), np.maximum(ry, .02)
    v = (y - cy) / ry; u = (x - cx) / rx
    f = ((np.abs(u) ** 2.3 + np.abs(v) ** 2.3 + 1e-9) ** (1 / 2.3) - 1) * np.minimum(rx, ry)
    f = f + flute * np.exp(-(v / .42) ** 2) * step(-1, -5, z) * step(tip, tip + 4, z)
    return smax(smax(f, tip + inset - z, .25), z + .6, .8)


def roots(x, y, z, inset=0.):
    m = root(x, y, z, ROOT_M, [(-1.5, 4.0), (-5, 3.85), (-9, 3.1), (-12, 2.1), (-14, 1.3)], [(-1.5, 2.0), (-5, 1.75), (-9, 1.45), (-12, 1.1), (-14, .8)], -14, -.05, .34, inset)
    d = root(x, y, z, ROOT_D, [(-1.5, 3.8), (-5, 3.4), (-9, 2.6), (-13, 1.2)], [(-1.5, 1.95), (-5, 1.7), (-9, 1.4), (-13, .8)], -13, -.05, .2, inset)
    zf = -2.1 - .8 * step(1, -3.5, y)
    trunk = smax(body(x, y, z, inset + .06, False), (zf + inset - z) * .8, 1.6)
    trunk = smax(trunk, z - 1.2, .3)
    r = smin(trunk, smin(m, d, .35), 1.5) + .10 + .22 * step(-7, -2.5, z)
    w = step(-2.6, -.3, z)
    return smax(r * (1 - w) + body(x, y, z, inset + .04, False) * w, z - 1.6, .3)


def cej(x, y):
    """Мойын сызығы: медиальды жағында сауытқа қарай көбірек иіледі."""
    r = np.sqrt(x * x + y * y) + 1e-6; c, s = x / r, y / r
    return np.where(c > 0, 1.05, .55) * c * c - .35 * s * s


def build(h=.07):
    g = Grid((-6.4, -6.2, -14.8), (6.4, 6.2, 8.8), h); x, y, z = g.P
    H, fis = occlusal(x, y, 3, h); zc = cej(x, y)
    B = body(x, y, z); R = roots(x, y, z)
    crown = smax(B, (z - H) * .78, .5); crown = smax(crown, (zc - .25 - z) * .9, .05)
    outer = smin(crown, R, .10)
    # дентин-эмаль шекарасы
    hd = None
    for c in CUSPS.values():
        q = cusp(x * .97, y * .97, c, 2.15, .82); hd = q if hd is None else smax(hd, q, .7)
    hd = np.minimum(hd, H - 1.05 - .35 * (1 - fis)); up = z - zc
    side = .10 + 1.25 * step(0, 3.8, up) + .35 * step(3, 6.5, up)
    dej = smax(B + side, (z - hd) * .8, .7); dej = smax(dej, (zc - .4 - z), .05)
    cem_t = .30 + .22 * step(-5, -13.5, z)
    rootdent = R + cem_t
    dent = smin(dej, smax(rootdent, z - zc - .3, .1), .12)
    # пульпа
    ch = smax(ellipsoid(g.P, (-.1, -.15, .2), (3.0, 2.5, 2.6)), z - 1.7 - .10 * np.cos(x * 1.6) * 1., 1.0)
    ch = smax(ch, -1.75 - z, .9)
    for n, t in {'MB': (2.3, 1.95, 3.35), 'DB': (-.7, 1.95, 2.9), 'D': (-2.7, 1.0, 2.6), 'ML': (2.05, -2.15, 3.3), 'DL': (-1.8, -2.1, 3.0)}.items():
        ch = smin(ch, capsule(g.P, (t[0] * .72, t[1] * .72, .6), t, .72, .13), .55)
    P = g.P
    mx, dx = curve(ROOT_M), curve(ROOT_D); f = lambda a: float(a)
    for s, e in ((1, -13.95), (-1, -13.95)):
        zs = np.linspace(-1.2, e, 40); ys = s * curve([(-14, .42), (-9, 1.35), (-4, 1.75), (-1.2, 1.35)])(zs)
        ch = smin(ch, tube(P, [(f(mx(a)), b - .05, a) for a, b in zip(zs, ys)], np.interp(zs, [-14, -8, -1.2], [.13, .30, .55]), .02), .45)
    zs = np.linspace(-1.2, -12.95, 40)
    ch = smin(ch, tube((P[0], P[1] * .62, P[2]), [(f(dx(a)), 0, a) for a in zs], np.interp(zs, [-13, -8, -1.2], [.13, .33, .6]), .02), .45)
    # 1-класс: қуыс фиссура бойымен, түбі дентинде
    seg = [(3.1, -.25), (1.35, .05), (-.2, -.3), (-1.7, .1), (-3.05, -.35)]
    out = None
    for a, b in zip(seg, seg[1:]):
        q = capsule((x, y, z * 0), (*a, 0), (*b, 0), .78, .78); out = q if out is None else smin(out, q, .35)
    for a, b in (((1.3, .1), (1.2, 1.75)), ((-.1, -.3), (.05, -1.6)), ((-1.8, .1), (-2.25, 1.1))):
        out = smin(out, capsule((x, y, z * 0), (*a, 0), (*b, 0), .7, .58), .35)
    prep = smax(out - .035 * (z - 3.7), 3.62 - z, .22)
    # тісжегі ошағы: эмальда ұшы жоғары қараған үшбұрыш, дентинде табаны DEJ-де
    n1 = noise(g.n, .35 / h, 21); n2 = noise(g.n, 1. / h, 22); dz = z - hd
    en = (1 - fis) * .32 - .10 + .10 * step(1.1, 0, dz) * -4 * step(.5, 1, fis)
    spread = ellipsoid(P, (-.1, -.05, 4.25), (1.75, 1.0, .75)); spread2 = ellipsoid(P, (1.6, .15, 4.25), (.75, .6, .5))
    lesion = smin(smin(spread, spread2, .4), ellipsoid(P, (-.1, -.1, 3.7), (.9, .6, 1.0)), .4) - .10 * n2 - .05 * n1
    hole = capsule(P, (-.42, -.25, 6.6), (-.2, -.2, 4.3), .36, .62) - .13 * n1 - .06 * n2
    stain = smax(smax((.42 - np.broadcast_to(fis, B.shape)) * .5, H - .42 - z, .05), out - .55, .1) - .03 * n1
    lesion = smin(lesion, hole, .12)
    return dict(g=g, crown=crown, outer=outer, dej=dej, dent=dent, pulp=ch, root=R, zc=zc, H=H, fis=fis, prep=prep, lesion=lesion, hole=hole, hd=hd)
