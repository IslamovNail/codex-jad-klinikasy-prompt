"""Азу ұстаз: азу тіс пішінді кейіпкер. z жоғары, беті -y жаққа қарайды, оның оң қолы -x жағында. Биіктігі шамамен 8,6 бірлік."""
import numpy as np
from sdf import Grid, capsule, curve, ellipsoid, noise, smax, smin, step

# Беттің үш нұсқасы: көз радиусы, арақашықтығы, биіктігі, ауыз биіктігі, қарашық қабығының үлесі
FACES = {'A': dict(er=.72, ex=.92, ez=5.20, mz=3.86, iris=.60), 'B': dict(er=.80, ex=.98, ez=5.10, mz=3.72, iris=.70), 'C': dict(er=.62, ex=.80, ez=5.30, mz=4.02, iris=.62)}
W = curve([(1.6, 1.55), (2.4, 1.82), (3.2, 2.18), (4.4, 2.58), (5.6, 2.70), (6.6, 2.48), (7.6, 2.0)])
D = curve([(1.6, 1.2), (2.4, 1.42), (3.2, 1.68), (4.4, 1.98), (5.6, 2.06), (6.6, 1.90), (7.6, 1.5)])
A0, B0 = .56, .38                       # ауыздың мүсінделген (ашық) тесігі
LA, LB = .90, .84                       # қабақ саңылауы, көз радиусына үлеспен


def surf(x, z, n=2.5):
    """Беттің алдыңғы жағының y мәні."""
    u = np.clip(np.abs(x) / W(z), 0, .97); return -D(z) * (1 - u ** n) ** (1 / n)


def eye_c(F, s):
    x = s * F['ex']; return np.array([x, float(surf(np.array(abs(x)), np.array(F['ez']))) + F['er'] * .60, F['ez']])


def body(F, h=.045):
    g = Grid((-3.1, -3.2, .3), (3.1, 2.5, 8.0), h); x, y, z = g.P; n = 2.5
    f = ((np.abs(x / W(z)) ** n + np.abs(y / D(z)) ** n + 1e-9) ** (1 / n) - 1) * D(z)
    tops = [(-1.30, -.82, 7.35), (1.30, -.82, 7.40), (-1.22, .92, 7.32), (1.26, .90, 7.25)]
    H = None; cs = []
    for cx, cy, ch in tops:
        q = np.sqrt((x - cx) ** 2 + (y - cy) ** 2); c = ch - .50 * (np.sqrt(q * q + .30) - .55) - .16 * q * q; cs.append(np.broadcast_to(c, (g.n[0], g.n[1], 1))); H = c if H is None else smax(H, c, .10)
    so = np.sort(np.stack(cs), 0); gap = so[-1] - so[-2]; fis = np.exp(-(gap / .055) ** 2) * step(1.9, 1.3, np.abs(x)) * step(1.5, 1.0, np.abs(y)); H = H - .10 * fis
    crown = smax(f, (z - H) * .85, .55); crown = smax(crown, 2.2 - z, .8)
    crown = crown + .05 * np.exp(-(x / .22) ** 2) * step(5.9, 7.1, z)
    legs = None
    for s in (-1, 1):
        k = capsule((x * 1.0, y * 1.12, z), (s * 1.05, 0, 2.9), (s * 1.22, 0, 1.15), .98, .56); legs = k if legs is None else np.minimum(legs, k)
    f = smin(crown, legs, .55)
    lipz = z - F['mz']; ys = surf(np.broadcast_to(x, (g.n[0], 1, g.n[2])), np.broadcast_to(z, (g.n[0], 1, g.n[2])))
    # қабақ: көздің айналасындағы жұмсақ дөңес, ішінде шар қуысы
    r = F['er']
    for s in (-1, 1):
        c = eye_c(F, s); d = np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2); f = smin(f, d - (r + .075), .30)
    for s in (-1, 1):
        c = eye_c(F, s); d = np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2); ux, uz = (x - c[0]) / (r * LA), (z - c[2] - .02) / (r * LB)
        hole = (np.sqrt(ux * ux + uz * uz + 1e-9) - 1) * r * LB; hole = smax(hole, y - c[1], .05); f = smax(f, -(d - (r + .022)), .02); f = smax(f, -hole, .06)
        crease = np.abs(np.sqrt((ux * .86) ** 2 + ((uz - .05) * .80) ** 2 + 1e-9) - 1.0) * r; f = f + .030 * np.exp(-(crease / .045) ** 2) * step(-.1, .5, uz) * step(.3, -.1, y - c[1])
    # ерін мен ауыз
    rho = np.sqrt((x / A0) ** 2 + (lipz / B0) ** 2 + 1e-9); t = np.arctan2(lipz / B0, x / A0); th = .105 + .026 * np.abs(np.sin(t)) - .035 * np.abs(np.cos(t)) ** 3
    ring = np.sqrt(((rho - 1.27) * B0 * 1.05) ** 2 + (y - ys + .01) ** 2) - th; f = smin(f, ring, .12)
    cav = smax((rho - 1) * B0, y - (ys + .95), .25); cav = smax(cav, ys - .4 - y, .02); f = smax(f, -cav, .07)
    bowl = ellipsoid(g.P, (0, float(surf(np.array(0.), np.array(F['mz']))) + .72, F['mz'] - .02), (.74, .55, .52)); f = smax(f, -bowl, .08)
    cheek = 0
    for s in (-1, 1): cheek = cheek + np.exp(-(((x - s * 1.12) / .42) ** 2 + ((z - F['mz'] - .28) / .32) ** 2)) * step(0, -.6, y)
    return g, f - .035 * cheek, dict(fis=fis, H=H, cheek=cheek)


# ---------- морфтар ----------
def aperture(v, cx, cz, a, b, target, reach, ydepth):
    """Тесіктің жиегін target(θ) пішініне жылжытады; әсері reach радиусында сөнеді."""
    x, y, z = v.T; dx, dz = x - cx, z - cz; rho = np.sqrt((dx / a) ** 2 + (dz / b) ** 2) + 1e-6; t = np.arctan2(dz / b, dx / a); ex, ez = a * np.cos(t), b * np.sin(t); tx, tz = target(t); k = np.clip(rho, 0, 1) * step(reach, 1.0, rho)
    out = v.copy(); out[:, 0] += (tx - ex) * k; out[:, 2] += (tz - ez) * k; out[:, 1] = ydepth(v, out, rho); return out


def mouth(F, w=.42, up=.02, lo=.02, smile=0., pout=0., skew=0., roll=0.):
    """w – жарты ені, up/lo – ерін ашылуы, smile – езу көтерілуі, pout – алға шығуы."""
    def tgt(t):
        c, s = np.cos(t), np.sin(t); p = np.where(s > 0, up, lo) * np.abs(s) ** .8 * np.sign(s); return w * np.sign(c) * np.abs(c) ** .85, p + smile * (np.abs(c) ** 1.8 - .35) + skew * c

    def f(v):
        def yd(a, b, rho):
            front = step(.15, -.35, a[:, 1] - surf(a[:, 0], a[:, 2])); k = step(2.9, 1.0, rho); near = np.abs(a[:, 0]) < 1.9
            return a[:, 1] + (surf(b[:, 0], b[:, 2]) - surf(a[:, 0], a[:, 2])) * near * (.35 + .65 * front) - pout * k * step(2.0, 1.0, rho) * front
        m = (v[:, 1] < -.2) & (np.abs(v[:, 2] - F['mz']) < 1.3) & (np.abs(v[:, 0]) < 1.7); out = v.copy()
        if m.any(): out[m] = aperture(v[m], 0, F['mz'], A0, B0, tgt, 2.9, yd)
        return out
    return f


def lids(F, s, up, lo, tilt=0., arc=0.):
    """up/lo – үстіңгі және астыңғы қабақтың биіктігі (көз радиусына үлес), tilt – ішкі бұрышы, arc – күлген доға."""
    r = F['er']; c = eye_c(F, s)

    def tgt(t):
        cc, ss = np.cos(t), np.sin(t); e = 1 - np.abs(cc) ** 2.2; m = (up + lo) / 2; edge = np.where(ss > 0, up, lo); return r * LA * cc, r * ((edge * e + (1 - e) * np.clip(m, -.15, .15)) + tilt * cc * s * e * (ss > 0) + arc * (e - .5)) + .02 * 0

    def f(v):
        def yd(a, b, rho):
            ra = np.linalg.norm(a - c, axis=1); q = np.maximum(ra ** 2 - (b[:, 0] - c[0]) ** 2 - (b[:, 2] - c[2]) ** 2, .02); return np.where((a[:, 1] < c[1] + .02) & (ra < r * 1.75), a[:, 1] + (c[1] - np.sqrt(q) - a[:, 1]) * step(1.72, 1.25, ra / r), a[:, 1])
        d = np.linalg.norm(v - c, axis=1); m = (d < r * 1.75) & (v[:, 1] < c[1] + .12); out = v.copy()
        if m.any(): out[m] = aperture(v[m], c[0], c[2] + .02, r * LA, r * LB, tgt, 1.75, yd)
        return out
    return f


def both(F, up, lo, tilt=0., arc=0.):
    a, b = lids(F, -1, up, lo, tilt, arc), lids(F, 1, up, lo, tilt, arc); return lambda v: b(a(v))


REST = dict(w=.56, up=.010, lo=.010, smile=.12)


def shapes(F):
    m = lambda **k: mouth(F, **{**REST, **k}); e = lambda *a, **k: both(F, *a, **k)
    return {'rest': (m(), e(.80, -.70)), 'blink': (None, e(-.36, -.40)), 'happyEyes': (None, e(.12, .06, arc=.30)), 'angryEyes': (None, e(.46, -.55, tilt=.24)), 'wideEyes': (None, e(.92, -.80)), 'mehEyes': (None, e(.20, -.55)), 'sadEyes': (None, e(.52, -.62, tilt=-.20)),
            'smile': (m(w=.62, up=.02, lo=.03, smile=.17), None), 'laugh': (m(w=.60, up=.10, lo=.36, smile=.15), None), 'frown': (m(w=.44, smile=-.12), None), 'angry': (m(w=.50, up=.06, lo=.08, smile=-.10), None), 'wow': (m(w=.27, up=.25, lo=.30, smile=0, pout=.07), None),
            'A': (m(w=.44, up=.16, lo=.34, smile=.03), None), 'O': (m(w=.27, up=.20, lo=.24, smile=0, pout=.09), None), 'U': (m(w=.17, up=.09, lo=.10, smile=0, pout=.13), None), 'E': (m(w=.56, up=.09, lo=.15, smile=.07), None), 'M': (m(w=.42, up=-.015, lo=-.015, smile=.03, pout=-.02), None), 'F': (m(w=.46, up=.05, lo=-.02, smile=.03), None)}
