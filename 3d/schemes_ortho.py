"""Ортопедиялық стоматология схемаларының суреттері: кертпелер, тұқыл пішіні, егеу тереңдігі, протез түрлері, көпір."""
import sys
import numpy as np
import bake as B
import molar_shape as M
from sdf import Grid, ellipsoid, noise, smax, smin, step

ONLY = set(sys.argv[1:]); sys.argv = sys.argv[:1]
from plate import Plate  # noqa: E402
from schemes_molar import BONE, paint  # noqa: E402
from teeth import CERAM, DENT, ENAMEL, F, G, GOLD, GUM, INC, N, PULP, STEEL, flat, pipe, rot, skin  # noqa: E402


def dentin(v, cut, seed=1):
    """Дентин түсі, кесінді бетінде түтікшелердің нәзік жолағы."""
    n = np.sin(v[:, 2] * 9 + 3 * np.abs(v[:, 0])) * .5 + .5; c = B.ramp(-v[:, 2], [(-7, '#ecd8a8'), (0, '#e2c589'), (8, '#cda868')]); q = step(.05, .01, np.abs(v[:, 1] - cut)); return c * (1 - q * .05 * n)[:, None]


def stump(kind, g, taper=.07, top=6.6, R0=3.45, w=1.05, m=0.):
    """Айналу денесі тәрізді тұқыл. kind: knife, chamfer, shoulder, bevel"""
    x, y, z = g.P; rr = (np.abs(x) ** 2.4 + np.abs(y * 1.06) ** 2.4) ** (1 / 2.4); R = R0 - .10 * np.maximum(0, -z - 1) - .012 * np.maximum(0, -z - 1) ** 2 + .05 * np.minimum(0, z); a = R0 - w
    if kind == 'knife': ax = R0 - .235 * np.maximum(0, z); body = np.maximum(rr - ax, -.4 - z); base = np.maximum(rr - R, z - m)
    else:
        ax = a - taper * np.maximum(0, z - m); t = np.clip(rr - a + (taper * w if kind == 'chamfer' else 0), 0, w)
        if kind == 'chamfer': ro = 1.28 * w; f = lambda q: ro - np.sqrt(np.maximum(0, ro ** 2 - (ro - q) ** 2)); top_m = m + f(t) - f(w)
        elif kind == 'shoulder': top_m = m + 0 * t
        else: top_m = m - .95 * np.maximum(0, t - .55 * w)
        body = np.maximum(rr - ax, -.5 - z); base = np.maximum(rr - R, (z - top_m) * .75)
    return smax(smin(base, body, .22 if kind == 'chamfer' else .05), z - top + .05 * rr ** 2, .7), rr


def margins():
    p = Plate(360, 225, 37.5, (0, 0, -2.5), (0, -1, .30)); h = .07
    for i, (k, X) in enumerate(zip(('knife', 'chamfer', 'shoulder', 'bevel'), (-14.0, -4.7, 4.7, 14.0))):
        g = Grid((-4, 0, -12.5), (4, 4, 7), h); x, y, z = g.P; f0, rr = stump(k, g, w=1.3); f = np.maximum(np.maximum(f0, .05 - y), -12.2 - z); pu = np.maximum(smax(rr - np.interp(np.ravel(z), [-13, -3, 0, 3.4], [.45, .8, 1.05, .7]).reshape(z.shape), z - 3.6, .5), np.maximum(.05 - y, f0 + .45))
        v, t = g.mesh(np.maximum(f, -pu)); p.solid(k, (v + (X, 0, 0), t), DENT, dentin(v, .05)); v, t = g.mesh(pu); p.solid(k + 'p', (v + (X, 0, 0), t), PULP, B.ramp(np.sin(v[:, 0] * 5 + v[:, 2]), [(-1, '#c65046'), (1, '#d8695e')]))
        p.at(k, X - {'knife': 3.35, 'chamfer': 2.9, 'shoulder': 2.8, 'bevel': 3.2}[k], 0, {'knife': .1, 'chamfer': .25, 'shoulder': 0, 'bevel': -.4}[k])
    p.render('odonto-margins')


def taper():
    p = Plate(360, 320, 19, (0, 0, .8), (0, -1, .16)); g = Grid((-5.2, -5.2, -8), (5.2, 5.2, 7.6), .08); x, y, z = g.P; f, rr = stump('shoulder', g, taper=.16, top=6.4, R0=4.3, w=1.05, m=.6); v, t = g.mesh(np.maximum(f, -7.8 - z)); p.solid('st', (v, t), DENT, dentin(v, 99))
    g = Grid((-9.4, -6, -8), (9.4, 6, 1.6), .1); x, y, z = g.P; rr = (np.abs(x) ** 2.4 + np.abs(y * 1.06) ** 2.4) ** (1 / 2.4); n = noise(g.n, 12, 3); top = -.35 + .55 * step(4.3, 7, rr); gum = smax(z - top, 4.38 - .10 * np.maximum(0, -z - 1) - .012 * np.maximum(0, -z - 1) ** 2 - rr, .4); gum = np.maximum(gum, np.maximum(np.maximum(np.abs(x) - 9.2, -7.8 - z), y - 5.5))
    gum = np.maximum(gum, .15 - y); v, t = g.mesh(gum); p.solid('gum', (v, t), GUM, B.ramp(g.at(n, v), [(-2, '#d1746a'), (2, '#e6998e')])); T = lambda z_: 3.25 - .16 * (z_ - .6)
    for k, q in dict(taper=(0, 0, 8.0), occl=(0, 0, 6.35), axial=(-2.75, -1, 3.6), margin=(-3.75, 0, .6), gum=(-5.4, 0, -.1), t1=(-T(.6), 0, .6), t2=(-T(8.4), 0, 8.4), t3=(T(.6), 0, .6), t4=(T(8.4), 0, 8.4), h1=(5.8, 0, .6), h2=(5.8, 0, 6.4), height=(5.8, 0, 3.5)).items(): p.at(k, *q)
    p.render('odonto-taper')


def shrink(b=1.35, l=.8, o=1.75, mz=.95):
    """Азу тістің егелген тұқылы: ұрт жақтан b, тіл жақтан l, шайнау бетінен o мм алынған."""
    x, y, z = G.P; a = b * step(-.5, 1.5, y) + l * (1 - step(-.5, 1.5, y)); st = smax(M.body(x, y, z, 0., False) + a + .08 * np.maximum(0, z - 2), (z - (F['H'] * .45 + 6.4 * .55 - o)) * .85, .5); low = np.maximum(F['outer'], (z - F['zc'] - mz) * .8); return G.full(np.minimum(np.maximum(st, F['zc'] - z), low))


def depth():
    """Ұрт–тіл бағытындағы кесінді, медиальды түбір арқылы."""
    p = Plate(360, 320, 17.6, (0, 0, 2.0), (-1, 0, .12)); x, y, z = G.P; cx = 1.95; face = cx - x; st = shrink(); gone = np.maximum(np.maximum(F['outer'], -(st - .02)), F['zc'] + .5 - z)
    en = np.maximum(np.maximum(st, -(F['dent'] - .012)), F['zc'] - .05 - z); ro = np.maximum(np.maximum(st, F['outer']), -(F['pulp'] - .012)); ro = np.maximum(ro, np.minimum(F['dent'], z - F['zc']))
    for nm, f, mat in (('dentin', ro, DENT), ('enamel', en, ENAMEL), ('pulp', np.maximum(F['pulp'], F['outer'] + .03), PULP)): v, t = G.mesh(np.maximum(f, face)); p.solid(nm, (v, t), mat, paint(nm, v * (1, 1, 1)))
    v, t = G.mesh(np.maximum(gone, face)); p.solid('gone', (v, t), dict(color='#6fa3dd', rough=.25, coat=.5, sss=.3))
    for k, q in dict(occl=(.0, 6.3), o1=(.0, 7.1), vest=(4.75, 3.4), ling=(-4.65, 3.6), pulp=(0, 1.0)).items(): p.at(k, cx, *q)
    p.render('odonto-depth')


def types():
    p = Plate(360, 400, 40.5, (0, 0, 0), (0, -1, .0)); x, y, z = G.P; X, Y, Z = INC[0].P; f2 = INC[1]; spot = lambda i: (-13.4 + 13.4 * (i % 3), 0, 11.6 - 21.4 * (i // 3))
    def put(i, nm, mesh, mat, c, o, s, r, d=(0, 0, 0)): v, t = mesh; p.solid(f'{nm}{i}', (rot(v + d, **r, s=s, at=spot(i), o=o), t), mat, c)
    mo = ((0, 0, -2.6), .84, dict(rx=30, rz=-18)); w = lambda q, o, s, r, i: tuple(rot([q], **r, s=s, at=spot(i), o=o)[0])
    cut = smax(np.maximum(np.abs(x) - 2.7 - .06 * (z - 4), np.abs(y + .1) - 1.35 - .06 * (z - 4)), 4.2 - z, .3); cut = smin(cut, np.maximum(np.abs(x + .1) - 1.0, np.maximum(np.abs(y - .8) - 1.9, 4.3 - z)), .3)
    m, c = skin(cut=cut); put(0, 't', m, ENAMEL, c, *mo); fl = G.mesh(np.maximum(cut + .03, F['outer'] - .01)); put(0, 'g', fl, GOLD, None, *mo); p.at('inlay', *w((0, -.3, 5.6), *mo, 0))
    on = smin(cut, np.maximum(4.9 - z, -y - .2), .3); m, c = skin(cut=on); put(1, 't', m, ENAMEL, c, *mo); mo2 = (mo[0], mo[1], dict(rx=30, rz=162)); 
    p.s.collection.objects.unlink(p.s.collection.objects['t1']); put(1, 'u', m, ENAMEL, c, *mo2); put(1, 'g', G.mesh(np.maximum(on + .03, F['outer'] - .01)), GOLD, None, *mo2); p.at('onlay', *w((.2, 2.6, 6.9), *mo2, 1))
    io = ((0, 0, -1.4), .74, dict(rx=4, rz=56)); lab = np.maximum(f2['outer'], np.maximum(Y + 1.25 + .16 * (3.2 - Z), .9 + .05 * X * X - Z)); v_ = INC[0].full(lab); m, c = skin('inc', cut=np.maximum(np.maximum(Y + 1.25 + .16 * (3.2 - Z), .8 + .05 * X * X - Z), -9)); put(2, 't', m, ENAMEL, c, *io); put(2, 'v', INC[0].mesh(v_), dict(CERAM, color='#8fb9e6'), None, *io, (0, -1.5, 0)); p.at('veneer', *w((-1.2, -4.0, 5.6), *io, 2))
    # штифт: түбірдің алдыңғы жартысы алынған
    g = INC[0]; ro = np.maximum(np.maximum(f2['outer'], Z - 1.0), .02 - Y); post = np.sqrt(X * X + (Y - .05) ** 2) - (.62 + .02 * (Z + 8)); post = np.maximum(np.maximum(post, -8.4 - Z), Z - 5); core = smax(np.maximum((np.abs(X) ** 2.4 + np.abs(Y * 1.1) ** 2.4) ** (1 / 2.4) - 2.45 + .10 * Z, 1.03 - Z), Z - 7.2, .5); gut = np.maximum(np.sqrt(X * X + Y * Y) - .42, np.maximum(Z + 8.5, -12.6 - Z)); so = ((0, 0, -1.4), .74, dict(rx=0))
    v, t = g.mesh(np.maximum(np.maximum(ro, -(post - .05)), -(gut - .02))); put(3, 'r', (v, t), DENT, dentin(v, .02), *so); put(3, 'p', g.mesh(smin(post, core, .25)), dict(STEEL, rough=.25), None, *so); put(3, 'q', g.mesh(gut), dict(color='#d9776a', rough=.5), None, *so); p.at('post', *w((0, -.6, -3.6), *so, 3))
    st = shrink(1.2, 1.0, 1.6, .45); v, t = G.mesh(st); c = B.ramp(v[:, 2], [(-14, '#c4a36c'), (0, '#dcc291'), (1, '#ead9b0'), (6, '#efe3c6')]); co = ((0, 0, -.6), .74, dict(rx=14, rz=-18)); put(4, 't', (v, t), DENT, c, *co, (0, 0, -1.6)); cr = np.maximum(np.maximum(F['outer'], -(st - .05)), F['zc'] + .3 - z); put(4, 'c', G.mesh(cr), dict(CERAM, color='#8fb9e6'), None, *co, (0, 0, 3.4)); p.at('crown', *w((0, -4.6, 7.4), *co, 4))
    # көпір: екі тірек, бір аралық
    for j, dx in enumerate((-10.3, 0, 10.3)):
        q = np.maximum(F['outer'], F['zc'] + .55 - z) if j != 1 else smax(F['outer'], np.maximum(1.4 - z + .06 * (x * x + y * y), -9), .8); r = dict(rx=12); a = (0, 0, -2.6); v, t = G.mesh(q); v = v * (.92 if j == 1 else 1, 1, 1); 
        put(5, f'b{j}', (v, t), GOLD, None, a, .395, r, (dx, 0, 0))
        if j != 1: v, t = G.mesh(np.maximum(F['outer'], z - F['zc'] - .6)); put(5, f'r{j}', (v, t), DENT, B.ramp(v[:, 2], [(-14, '#c4a36c'), (1, '#e6d2a4')]), a, .395, r, (dx, 0, 0))
    g3 = Grid((-7, -3, 1), (7, 3, 7), .12); con = np.minimum(ellipsoid(g3.P, (-5.1, -.2, 4.2), (1.5, 1.7, 1.5)), ellipsoid(g3.P, (5.1, -.2, 4.2), (1.5, 1.7, 1.5))); put(5, 'k', g3.mesh(con), GOLD, None, (0, 0, -2.6), .395, dict(rx=12)); p.at('bridge', *w((0, -4.8, 4.8), (0, 0, -2.6), .395, dict(rx=12), 5))
    p.render('odonto-types')


def bridge():
    """Көпір протезінің кесіндісі: сол жақта қима, артқы жартысы көлемді."""
    p = Plate(360, 285, 36.5, (0, 0, -1.6), (0, -1, .20)); h = .11; g = Grid((-18, -.15, -13.4), (18, 6, 8.6), h); X, Y, Z = g.P; mg = np.stack([q.ravel() for q in np.meshgrid(*[np.ravel(q) for q in g.P], indexing='ij')], -1); st0 = shrink(1.25, 1.0, 1.7); L = 11.3; face = -.05 - Y
    def fld(f, dx, fl=1): return G.at(f, (mg - (dx, 0, 0)) * (fl, 1, 1)).reshape(g.n) + np.hypot(np.maximum(0, np.abs(X - dx) - 6.3), np.maximum(0, np.abs(Z + 3) - 11.7)).astype(np.float32)
    n1, n2 = noise(g.n, .32 / h, 4), noise(g.n, 1.5 / h, 5); out = np.minimum(fld(F['outer'], -L), fld(F['outer'], L, -1)); st = np.minimum(fld(st0, -L), fld(st0, L, -1)); pul = np.minimum(fld(F['pulp'], -L), fld(F['pulp'], L, -1)); zc = .75
    full = np.maximum(out, zc + .25 * np.minimum(np.abs(np.abs(X) - L), 5) * .25 - Z); shell = np.maximum(full, -(st - .06)); pon = fld(F['outer'], 0); pon = smax(pon, 1.15 - Z + .055 * (X * X + Y * Y), .9); con = np.minimum(ellipsoid(g.P, (-L / 2, 0, 4.4), (1.5, 1.9, 1.35)), ellipsoid(g.P, (L / 2, 0, 4.4), (1.5, 1.9, 1.35))); br = smin(np.minimum(shell, 9), np.maximum(smin(pon, con, .7), -(st - .06)), .3); br = np.maximum(br, -(st - .06))
    add = lambda nm, f, mat, c: (lambda v, t: p.solid(nm, (v, t), mat, c(v)))(*g.mesh(np.maximum(f, face)))
    add('br', br, dict(CERAM, rough=.18), lambda v: np.tile(B.lin('#8fb9e6'), (len(v), 1)) * (1 + .03 * g.at(n1, v))[:, None]); add('st', np.maximum(st, -(pul - .03)), DENT, lambda v: B.ramp(g.at(n2, v), [(-2, '#dfc184'), (2, '#ecd6a4')]) * (1 - .10 * (np.sin(v[:, 2] * 9 + 2 * np.abs(np.abs(v[:, 0]) - L)) * .5 + .5))[:, None]); add('pu', pul, PULP, lambda v: B.ramp(g.at(n1, v), [(-2, '#bf4a41'), (2, '#d8695e')]))
    lim = np.maximum(np.maximum(np.abs(X) - 17.8, Y - 5.7), -13.2 - Z); sad = step(5.6, 3.6, np.abs(X)); top = .25 + .55 * step(2, .3, np.abs(np.abs(X) - L / 2)) * 1.2 - .1 * sad; bt = top - 1.9 - .25 * sad; gum = np.maximum(np.maximum(smax(Z - top, -(out - .05), .3), bt - Z), lim); bone = np.maximum(np.maximum(smax(Z - bt + .06, -(out - .26), .1), lim), -9); core = step(.4, .9, np.minimum(out - .26, bt - Z)); sp = np.maximum(bone, np.where(core > .5, -(.38 - np.abs(n1)) * .5, -9))
    add('gum', gum, GUM, lambda v: B.ramp(g.at(n2, v), [(-3, '#d1746a'), (3, '#e6998e')])); add('bone', sp, BONE, lambda v: B.ramp(g.at(n2, v), [(-2, '#dcc59c'), (2, '#efe0c0')])); add('mar', np.maximum(bone + .12, -sp), dict(rough=.45, sss=.3), lambda v: B.ramp(g.at(n1, v), [(-2, '#8f3b2c'), (2, '#c4694d')])); add('pdl', np.maximum(np.maximum(np.maximum(Z + 1.4, -(out - .02)), out - .24), lim), dict(rough=.5), lambda v: B.ramp(np.sin(v[:, 2] * 14), [(-1, '#b9675f'), (1, '#e3aaa0')]))
    for k, q in dict(retainer=(-L - 4.6, 4.2), abut=(-L, 3.4), pontic=(0, 4.4), conn=(-L / 2, 4.5), ridge=(0, -4.6)).items(): p.at(k, q[0], -.05, q[1])
    p.render('odonto-bridge')


for n, f in dict(margins=margins, taper=taper, depth=depth, types=types, bridge=bridge).items():
    if __name__ == '__main__' and (not ONLY or n in ONLY): f()
