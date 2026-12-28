"""Төменгі бірінші азу тіс (46): қабаттары бөлек GLB. Іске қосу: npm run 3d:molar"""
import sys
import time
import numpy as np
import bake as B
import molar_shape as M
from sdf import noise, smax, step

OUT = sys.argv[1] if len(sys.argv) > 1 else 'build/molar.glb'; h = float(sys.argv[2]) if len(sys.argv) > 2 else .06
t0 = time.time(); d = M.build(h); g = d['g']; s = B.reset()
F = {k: g.full(d[k]) for k in ('crown', 'outer', 'dent', 'pulp', 'prep', 'lesion', 'root', 'hole', 'fis', 'H', 'hd', 'zc')}
z = g.P[2]; gap = .012
prep, les = F['prep'], F['lesion']
enamel = smax(smax(F['outer'], -(F['dent'] - gap), .02), F['zc'] - .05 - z, .02); cement = smax(smax(F['outer'], -(F['dent'] - gap), .02), z - F['zc'] - .05, .02)
dent = smax(F['dent'], -(F['pulp'] - gap), .02)
vols = {'enamel': enamel, 'dentin': dent, 'cementum': cement, 'pulp': smax(F['pulp'], F['outer'] + .03, .02), 'enamel_prep': smax(enamel, -prep, .07), 'dentin_prep': smax(dent, -prep, .07), 'enamel_caries': smax(enamel, -F['hole'], .10), 'caries': smax(smax(les, F['outer'] - .006, .02), -(F['hole'] + .10), .06)}
N = [noise(g.n, q / h, 60 + i) for i, q in enumerate((.25, .7, 1.8))]
print('көлем', round(time.time() - t0, 1), flush=True)


def paint(name, v):
    a = lambda f: g.at(f, v); n = [a(x) for x in N]; x, y, zz = v.T; up = zz - a(F['zc']); r = np.zeros(len(v)); one = np.ones(len(v))
    if 'enamel' in name:
        th = np.clip(a(F['dent']), 0, 2.5) + .10 * n[2]
        c = B.ramp(th, [(0, '#c79a5a'), (.35, '#d3b17a'), (.8, '#dcc498'), (1.4, '#e0d0ae'), (2.3, '#d9d3c4')])
        tip = step(1.7, 2.4, th)[:, None]; c = c * (1 - .32 * tip) + B.lin('#b9c3ca') * .32 * tip
        milk = np.clip(n[2] * .5 + n[1] * .5 - .6, 0, 1)[:, None] * .30; c = c * (1 - milk) + B.lin('#ece4d2') * milk
        fi = np.clip(a(F['fis']) * step(.35, .02, np.abs(a(F['outer'] * 1.)) + np.maximum(0, a(F['H']) - .5 - zz)), 0, 1)
        st = (fi * (.62 + .25 * n[1]).clip(0, .9))[:, None]; c = c * (1 - st) + B.lin('#7a4d26') * st
        nk = (step(2.2, 0, up) * .45 * (.8 + .3 * n[1]))[:, None]; c = c * (1 - nk) + B.lin('#b98645') * nk
        r = .20 + .03 * n[1] + .25 * fi + .08 * step(1, 0, up)
    elif 'dentin' in name:
        dep = np.clip(-a(F['dent']), 0, 3); c = B.ramp(dep + .15 * n[1], [(0, '#d8b670'), (.8, '#cfa55c'), (2.5, '#bf9049')]); r = .52 + .05 * n[0]
    elif name == 'cementum':
        c = B.ramp(zz + 1.2 * n[2], [(-14, '#a47e48'), (-7, '#b99762'), (-1, '#c2a16c'), (1, '#b78f57')]); q = np.clip(n[1] * .5 + n[0] * .3 - .45, 0, 1)[:, None] * .5; c = c * (1 - q) + B.lin('#94703f') * q; r = .60 + .05 * n[0]
    elif name == 'pulp':
        w = np.abs(n[1] + .25 * n[0]); w2 = np.abs(a(N[0]) * .8 + n[2] * .5)
        c = B.ramp(n[2], [(-2, '#a93a34'), (0, '#c4564c'), (2, '#d6786a')])
        ar = step(.16, .03, w)[:, None] * .75; ve = step(.10, .02, w2)[:, None] * .55; c = c * (1 - ar) + B.lin('#8d1414') * ar; c = c * (1 - ve) + B.lin('#4b2a52') * ve; r = .36 + .06 * n[1]
    else:
        c = B.ramp(n[1] + .5 * n[0], [(-2, '#1f120a'), (-.6, '#3a2112'), (.5, '#5c3719'), (1.6, '#8a5a2a')]); r = .62 + .10 * n[0]
    if name in ('enamel', 'enamel_caries', 'dentin'):  # зақым айналасындағы ақ дақ, қараю
        q = a(les); hal = (step(.40, .02, q) * step(-.2, .15, a(F['outer']) + .3))[:, None] * (0 if name == 'enamel' else .55); c = c * (1 - hal) + B.lin('#f3ede0') * hal
    if name == 'enamel_caries':
        q = step(.55, .05, np.abs(a(F['hole'])))[:, None]; c = c * (1 - .75 * q) + B.lin('#6a4322') * .75 * q; r = r + .3 * q[:, 0]
    if 'prep' in name:
        cut = step(.10, .02, np.abs(a(prep)))[:, None]; c = c * (1 - .35 * cut) + (B.lin('#efe6d2') if 'enamel' in name else B.lin('#dcbd84')) * .35 * cut; r = r * (1 - cut[:, 0]) + (.42 if 'enamel' in name else .55) * cut[:, 0]
    return {'col': np.clip(c, 0, 1), 'rough': np.clip(r * one, .05, 1)}


SPEC = {  # үшбұрыш саны, текстура, рельеф
    'enamel': (26000, 2048, [(22, .004, (1, 1, 1)), (9, .010, (.35, .35, 5))]), 'dentin': (16000, 1024, [(26, .02, (1, 1, 1)), (60, .012, (1, 1, .3))]), 'cementum': (14000, 1024, [(18, .035, (1, 1, .4)), (55, .018, (1, 1, 1))]),
    'pulp': (9000, 1024, [(7, .03, (1, 1, 1)), (30, .008, (1, 1, 1))]), 'enamel_prep': (24000, 1024, [(22, .004, (1, 1, 1)), (9, .010, (.35, .35, 5))]), 'dentin_prep': (16000, 1024, [(26, .02, (1, 1, 1))]), 'enamel_caries': (24000, 1024, [(22, .004, (1, 1, 1)), (9, .010, (.35, .35, 5))]), 'caries': (7000, 512, [(12, .07, (1, 1, 1)), (40, .03, (1, 1, 1))])}
lows = []
for name, vol in vols.items():
    v, f = g.mesh(vol); hi = B.mesh(name + '_hi', v, f, paint(name, v)); tris, size, bump = SPEC[name]
    hm = B.hi_material(hi, bump, detail=(9, .035)); lo = B.lowpoly(hi, tris, name); B.bake(hi, lo, hm, size, ext=.07, ao=name != 'pulp')
    hi.hide_render = True; lows.append(lo); print(name, len(f), '->', len(lo.data.polygons), round(time.time() - t0, 1), flush=True)
for lo in lows:
    lo.data.transform(__import__('mathutils').Matrix.Scale(.1, 4)); lo.data.update()
B.export(OUT, lows)
import bpy
for o in list(bpy.data.objects):
    if o.name.endswith('_hi'): bpy.data.objects.remove(o)
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '.blend')); print('дайын', round(time.time() - t0, 1))
