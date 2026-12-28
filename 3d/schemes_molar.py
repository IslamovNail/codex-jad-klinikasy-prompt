"""Кесілген азу тіс схемалары: қуыс элементтері және «тісжегіден пломбаға дейін» қадамдары."""
import os
import sys
import numpy as np
from PIL import Image
import bake as B
import molar_shape as M
from plate import OUT, TMP, Plate
from sdf import Grid, capsule, ellipsoid, noise, smax, smin, step, tube

ONLY = set(sys.argv[1:]); H = float(os.environ.get('PLATE_H', .08)); CUT = -.15


def load():
    """Тіс көлемі бір рет есептеліп, уақытша файлда сақталады."""
    path = os.path.join(TMP, f'molar_{H}.npz'); g = Grid((-6.4, -6.2, -14.8), (6.4, 6.2, 8.8), H)
    if not os.path.exists(path): os.makedirs(TMP, exist_ok=True); d = M.build(H); np.savez(path, **{k: g.full(d[k]) for k in ('outer', 'dent', 'pulp', 'H', 'zc', 'fis')})
    return g, dict(np.load(path))


G, F = load(); x, y, z = G.P
# медиальды түбірдің екі өзегін жалғайтын жіңішке саңылау (истмус): кесіндіде өзек көрініп тұруы керек
F['pulp'] = smin(F['pulp'], tube(G.P, [(2.3, CUT, .4), (2.55, CUT, -3), (2.55, CUT, -6), (2.3, CUT, -10), (1.6, CUT, -13)], [.6, .34, .26, .2, .1]), .5)
N = [noise(G.n, q / H, 60 + i) for i, q in enumerate((.25, .7, 1.8))]
half = CUT - y                                    # камера жақ жартысы алынады
front = lambda f: np.maximum(f, half)
ENAMEL = dict(rough=.22, sss=.35, coat=.4, ior=1.62, bump=[(9, .01)]); DENT = dict(rough=.5, sss=.2, radius=(.8, .5, .3), bump=[(14, .012)])
PULP = dict(rough=.3, sss=.4, radius=(1, .3, .2), coat=.5, bump=[(5, .04)]); GUM = dict(rough=.32, sss=.5, radius=(1, .35, .25), coat=.5, bump=[(3, .05)]); BONE = dict(rough=.6, sss=.2, bump=[(4, .05)])
COMP = dict(rough=.25, sss=.4, coat=.4)


def box(x0, x1, z0, bevel=0., r=.35, top=9.):
    """Қуыс: қабырғалары сәл ашылған, түбі тегіс."""
    q = np.maximum(np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 - .05 * (z - z0), np.abs(y + .1) - 1.55 - .05 * (z - z0))
    f = smax(q, z0 - z, r)
    return np.minimum(f, smax(q - .55 * np.maximum(0, .55 - (F['H'] - z)), z0 - z, r)) if bevel else f


def paint(kind, v):
    a = lambda f: G.at(f, v); n = [a(q) for q in N]; X, Y, Z = v.T
    if kind == 'enamel':
        t = np.clip(a(F['dent']), 0, 2.5); c = B.ramp(t + .1 * n[2], [(0, '#d9c39a'), (.35, '#e3d6b8'), (1, '#e9e4d6'), (2.3, '#e6e9ea')])
        cut = step(.05, .01, np.abs(Y - CUT)); rods = np.sin(26 * np.arctan2(Z - 1.5, X) + 1.6 * n[1]) * .5 + .5; ret = np.exp(-(np.sin(t * 7 + .5 * n[2]) / .25) ** 2)
        c = c * (1 - cut * (.10 * rods + .10 * ret))[:, None]
        fi = (np.clip(a(F['fis']) * step(.3, .02, np.abs(a(F['outer']))), 0, 1) * .55)[:, None]; return c * (1 - fi) + B.lin('#8a5a30') * fi
    if kind == 'dentin':
        dep = np.clip(-a(F['dent']), 0, 3); c = B.ramp(dep + .12 * n[1], [(0, '#ecd49a'), (.8, '#e2c281'), (2.4, '#d3aa66')])
        cut = step(.05, .01, np.abs(Y - CUT)); w = step(-.5, 2.2, Z); s = np.sin(48 * np.arctan2(Z + .4, X) + 1.4 * n[1]) * w + np.sin(17 * (Z + .35 * np.abs(np.abs(X) - 2.8)) + 1.4 * n[1]) * (1 - w)
        return c * (1 - cut * .13 * (s * .5 + .5))[:, None]
    if kind == 'pulp':
        c = B.ramp(n[2], [(-2, '#b8423c'), (0, '#cf5a50'), (2, '#df8074')]); ar = (step(.16, .03, np.abs(n[1] + .25 * n[0])) * .7)[:, None]; ve = (step(.12, .03, np.abs(n[1] * .8 + n[2] * .5)) * .45)[:, None]
        c = c * (1 - ar) + B.lin('#8d1414') * ar; return c * (1 - ve) + B.lin('#3f3a78') * ve
    if kind == 'caries': return B.ramp(n[1] + .5 * n[0], [(-2, '#24140b'), (-.6, '#40240f'), (.5, '#643b1a'), (1.6, '#96622f')])
    if kind == 'cement': return B.ramp(n[2], [(-2, '#c2a06a'), (2, '#d6ba88')])


def shade(c, v, cut):
    """Қуыстың іші сәл қоюлатылады: бос жер екені бірден көрінсін."""
    if cut is None: return c
    q = (step(.09, .03, np.abs(G.at(cut, v))) * step(CUT + .03, CUT + .3, v[:, 1]))[:, None]; return c * (1 - q * np.array([.50, .47, .42]))


def bed(p, wide=9.6, low=-8.6):
    """Қызылиек пен сүйек. Тіс түбірі периодонт саңылауымен бөлінген."""
    h = max(.07, H); g = Grid((-wide, CUT, low), (wide, 5.5, 2.4), h); X, Y, Z = g.P; mg = np.meshgrid(*[np.ravel(q) for q in g.P], indexing='ij'); pts = np.stack([q.ravel() for q in mg], -1)
    out = G.at(F['outer'], pts).reshape(g.n); away = np.sqrt(np.maximum(0, np.abs(X) - 6.3) ** 2 + np.maximum(0, np.abs(Y) - 6.1) ** 2 + np.maximum(0, -14.7 - Z) ** 2); out = out + away
    n1, n2 = noise(g.n, .3 / h, 4), noise(g.n, 1.4 / h, 5); lim = np.maximum(np.abs(X) - wide + .15, np.maximum(Y - 5.3, low + .1 - Z)); face = CUT + .1 - Y
    top = .55 + .95 * step(5.0, 7.6, np.abs(X)) - 1.1 * step(2.5, 5, Y); gum = smax(Z - top, -(out - .06), .3); bt = -2.1 + .9 * step(5, 7.6, np.abs(X)) + .12 * n2
    gum = np.maximum(np.maximum(smax(gum, bt - Z, .1), lim), face); bone = np.maximum(np.maximum(smax(Z - bt + .06, -(out - .26), .1), lim), face)
    holes = .36 - np.abs(n1) ; core = step(.35, .9, np.minimum(out - .26, bt - Z)); spong = np.maximum(bone, np.where(core > .5, -(holes + .02) * .5, -9)); marrow = np.maximum(bone + .12, -spong)
    pdl = np.maximum(np.maximum(np.maximum(Z + 1.2, -(out - .02)), out - .24), np.maximum(lim, face))
    def add(nm, f, mat, c): v, t = g.mesh(f); p.solid(nm, (v, t), mat, c(v, g))
    add('gum', gum, GUM, lambda v, g: B.ramp(g.at(n2, v) + .4 * g.at(n1, v) + 1.4 * step(1.0, .0, g.at(out, v)), [(-2, '#c9685f'), (0, '#dc857a'), (2, '#e9a297')]))
    add('bone', spong, BONE, lambda v, g: B.ramp(g.at(n2, v), [(-2, '#dcc59c'), (2, '#efe0c0')])); add('marrow', marrow, dict(rough=.45, sss=.3), lambda v, g: B.ramp(g.at(n1, v), [(-2, '#8f3b2c'), (2, '#c4694d')]))
    add('pdl', pdl, dict(rough=.5), lambda v, g: B.ramp(np.sin(v[:, 2] * 14), [(-1, '#b9675f'), (1, '#e3aaa0')]))


def tooth(p, cut=None, caries=None, fills=(), root=True):
    """cut – алынған көлем, caries – қара ошақ, fills – [(аты, көлем, түсі немесе бояу)]"""
    gap = .012; keep = (lambda f: np.maximum(f, -cut)) if cut is not None else (lambda f: f); les = (lambda f: np.maximum(f, -caries)) if caries is not None else (lambda f: f)
    en = np.maximum(np.maximum(F['outer'], -(F['dent'] - gap)), F['zc'] - .05 - z); de = np.maximum(F['dent'], -(F['pulp'] - gap)); ce = np.maximum(np.maximum(F['outer'], -(F['dent'] - gap)), z - F['zc'] - .05)
    for nm, f, mat in (('enamel', les(keep(en)), ENAMEL), ('dentin', les(keep(de)), DENT), ('cement', ce, DENT), ('pulp', np.maximum(F['pulp'], F['outer'] + .03), PULP)):
        v, t = G.mesh(front(f)); p.solid(nm, (v, t), mat, shade(paint(nm, v), v, cut))
    if caries is not None: v, t = G.mesh(front(keep(np.maximum(caries, F['outer'] + .02)))); p.solid('caries', (v, t), dict(rough=.75, bump=[(6, .09), (18, .04)]), paint('caries', v))
    for nm, f, col, mat in fills:
        v, t = G.mesh(front(f)); p.solid(nm, (v, t), mat, np.tile(B.lin(col), (len(v), 1)) * (1 + .05 * G.at(N[0], v)[:, None]))


FRAME = (360, 300, 18.4, (0, 0, .35)); MAIN = (-2.6, 2.3)


def cavity():
    p = Plate(*FRAME); bed(p); tooth(p, box(*MAIN, 3.05))
    for n, q in dict(enamel=(-4.75, 3.4), dentin=(-3.4, 1.6), pulp=(0, .4), wall=(2.42, 4.4), floor=(-.2, 3.1), edge=(-2.8, 6.0), angle=(-2.45, 3.2), gum=(7.6, .2)).items(): p.at(n, q[0], CUT, q[1])
    p.render('biomat-cavity')


def steps():
    n1, n2 = N[0], N[1]; rot = smin(ellipsoid(G.P, (-.1, -.1, 3.95), (2.0, 1.5, .85)), ellipsoid(G.P, (-.1, -.1, 3.4), (1.0, .9, 1.0)), .5) - .07 * n2 - .03 * n1
    hole = capsule(G.P, (-.35, -.15, 7), (-.2, -.15, 4.2), .42, .62) - .07 * n2 - .03 * n1; spoon = smin(box(-2.6, 2.3, 4.0), ellipsoid(G.P, (-.15, -.1, 3.9), (2.3, 1.75, 1.05)), .3)
    form, bev = box(*MAIN, 3.05), box(*MAIN, 3.05, .45); inside = lambda t: np.maximum(np.maximum(bev, -(bev + t)), F['outer'] - .03)
    full = np.maximum(bev + .11, F['outer'] - .01); L1 = z - 3.95; tilt = z - 4.9 + .62 * (x + .1); bondc = ('bond', np.maximum(np.maximum(bev, -(bev + .11)), F['outer'] + .08), '#d99a2b', dict(rough=.15, coat=.6))
    fr = [
        (dict(cut=hole, caries=smin(rot, hole - .28, .15))), (dict(cut=box(-1.75, 1.5, 4.75), caries=rot)), (dict(cut=box(*MAIN, 4.3), caries=rot)), (dict(cut=spoon)), (dict(cut=form)), (dict(cut=bev)),
        (dict(cut=bev, fills=[('etch', inside(.34), '#2467c9', dict(rough=.12, sss=.2, coat=.8, bump=[(5, .05)]))])),
        (dict(cut=bev, fills=[('bond', inside(.16), '#e09a1f', dict(rough=.06, coat=1.))])),
        (dict(cut=bev, fills=[bondc, ('c1', np.maximum(full, L1), '#d9b67c', COMP), ('c2', np.maximum(np.maximum(full, -(L1 - .03)), np.maximum(tilt, z - 5.0)), '#e6cc9c', COMP)])),
        (dict(cut=bev, fills=[bondc, ('c1', np.maximum(full, L1), '#d9b67c', COMP), ('c2', np.maximum(np.maximum(full, -(L1 - .03)), tilt), '#e6cc9c', COMP), ('c3', np.maximum(full, .03 - np.minimum(L1, tilt)), '#efe0c2', COMP)])),
    ]
    for i, kw in enumerate(fr, 1):
        if ONLY and f's{i}' not in ONLY: continue
        p = Plate(*FRAME); bed(p); tooth(p, **kw); p.render(f'biomat-steps-{i}')


def sandwich():
    cav = smin(box(-.9, 5.2, 3.75), np.maximum(smax(np.maximum(3.05 - x, 1.45 - z), np.abs(y + .1) - 1.9, .3), z - 9), .15); skin = np.maximum(cav + .02, F['outer'] - .01)
    for nm, g in (('closed', np.maximum(np.maximum(skin, x - M.MES(z) + 1.0), z - 3.0)), ('open', np.maximum(skin, z - 2.75))):
        if ONLY and nm not in ONLY and 'sandwich' not in ONLY: continue
        p = Plate(200, 230, 13.4, (1.0, 0, .3)); bed(p); tooth(p, cav, fills=[('gic', g, '#8fc7a0', dict(rough=.55, sss=.2, bump=[(16, .02)])), ('comp', np.maximum(skin, -(g - .03)), '#8fb4dc', COMP)])
        for n, q in dict(gic=(3.6, 2.3) if nm == 'closed' else (4.6, 2.1), comp=(1.6, 4.7), gum=(7.2, .1)).items(): p.at(n, q[0], CUT, q[1])
        p.render(f'biomat-sandwich-{nm}')


def pair():
    """Жабық және ашық түрін бір суретке қатар қояды, астында жазуға орын қалады."""
    a, b = (Image.open(f'{TMP}/biomat-sandwich-{n}.png') for n in ('closed', 'open')); k = a.width / 200; im = Image.new('RGBA', (2 * a.width, round(254 * k))); im.paste(a, (0, 0)); im.paste(b, (a.width, 0)); im.save(f'{OUT}/biomat-sandwich.webp', quality=86, alpha_quality=95, method=6)
    for n in ('closed', 'open'): os.remove(f'{OUT}/biomat-sandwich-{n}.webp')


if __name__ == '__main__':
    if not ONLY or 'cavity' in ONLY: cavity()
    if not ONLY or any(o[0] == 's' and o[1:].isdigit() for o in ONLY): steps()
    if not ONLY or ONLY & {'sandwich', 'closed', 'open'}: sandwich()
    if not ONLY or ONLY & {'sandwich', 'pair'}: pair()
