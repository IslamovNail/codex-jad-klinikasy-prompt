"""Екіге ашылатын азу тіс: артқы жартысында эмаль, дентин, цемент, кариес, ұлпа, тамыр мен жүйке, қызылиек пен сүйек көрінеді.
Қолдану: BAKE_TMP=... PLATE_H=.08 python section_build.py  ->  build/section.glb. Бірлік: 1 см, y – жоғары, кесілген беті +z жаққа қарайды."""
import os
import sys
import time
import numpy as np
ARGS = sys.argv[1:]; sys.argv = ['x', 'none']
import bpy
from mathutils import Matrix
import bake as B
import schemes_molar as S
from sdf import Grid, capsule, curve, ellipsoid, noise, smax, smin, step
from tubes import tube
import molar_shape as M

t0 = time.time(); G, F, N, CUT, half, paint = S.G, S.F, S.N, S.CUT, S.half, S.paint; x, y, z = G.P; gap = .012
B.reset(); lows = []


def add(name, mesh, g, col, rough, tris, size, bump, ext=.09, ao=True, dist=None):
    v, f = mesh; hi = B.mesh(name + '_hi', v, f, dict(col=np.clip(col, 0, 1), rough=np.broadcast_to(np.float32(rough), len(v)).copy())); hm = B.hi_material(hi, bump, detail=(9, .035)); lo = B.lowpoly(hi, tris, name); B.bake(hi, lo, hm, size, ext=ext, ao=ao, dist=dist); bpy.data.objects.remove(hi); lows.append(lo); print(name, len(f), '->', len(lo.data.polygons), round(time.time() - t0), flush=True)


# --- артқы жартысы
n1, n2 = N[0], N[1]
hole = capsule(G.P, (-.35, -.15, 7.2), (-.2, -.15, 4.5), .5, .72) - .10 * n2 - .05 * n1
rot = smin(ellipsoid(G.P, (-.1, -.1, 4.0), (2.0, 1.6, .85)), ellipsoid(G.P, (-.1, -.1, 3.35), (1.0, .9, 1.0)), .5) - .08 * n2 - .03 * n1
rot = np.maximum(smin(rot, hole - .26, .15), -hole)
en = np.maximum(np.maximum(F['outer'], -(F['dent'] - gap)), F['zc'] - .05 - z); de = np.maximum(F['dent'], -(F['pulp'] - gap)); ce = np.maximum(np.maximum(F['outer'], -(F['dent'] - gap)), z - F['zc'] - .05)
keep = lambda f: np.maximum(np.maximum(f, -hole), -(rot - .004)); front = lambda f: np.maximum(f, half)
m = G.mesh(front(keep(en))); add('enamel', m, G, paint('enamel', m[0]), .2, 17000, 1024, [(22, .004, (1, 1, 1))])
m = G.mesh(front(keep(de))); add('dentin', m, G, paint('dentin', m[0]), .5, 15000, 1024, [(26, .02, (1, 1, 1))])
m = G.mesh(front(ce)); add('cementum', m, G, paint('cement', m[0]), .62, 7000, 512, [(18, .03, (1, 1, .4))])
m = G.mesh(front(np.maximum(rot, F['outer'] + .02))); add('caries', m, G, paint('caries', m[0]), .78, 7000, 512, [(6, .09, (1, 1, 1)), (18, .05, (1, 1, 1))])

# --- ұлпа: кесілген беттен сәл дөңес шығып тұрады, тамырлары бетінде
bulge = .34 * step(.1, -.75, F['pulp']); m = G.mesh(smax(F['pulp'] + .02, CUT - bulge - y, .08)); v = m[0]; a = [G.at(q, v) for q in N]
c = B.ramp(a[2] + .3 * a[1], [(-2, '#c25d57'), (0, '#d97f78'), (2, '#e9a39a')]); w = np.exp(-(np.abs(a[1] + .4 * a[0]) / .10) ** 2)[:, None] * .5; c = c * (1 - w) + B.lin('#b23a38') * w
add('pulp', m, G, c, .28, 14000, 1024, [(5, .03, (1, 1, 1)), (22, .012, (1, 1, 1))], ao=False)
PV = m[0]; PV = PV[PV[:, 1] < CUT + .3]
from scipy.spatial import cKDTree
KD = cKDTree(PV[:, [0, 2]])


def lay(pts, off=.05):
    """Қисықты ұлпаның алдыңғы бетіне жатқызады."""
    out = []
    for p in pts: i = KD.query_ball_point(p, .22) or [KD.query(p)[1]]; out.append((p[0], PV[i, 1].min() - off, p[1]))
    return out


mx, dx = curve([(-14, 1.45), (-13, 1.6), (-10, 2.3), (-6, 2.55), (-3, 2.55), (-1.2, 2.2)]), curve(M.ROOT_D); f1 = lambda c, z, o: (float(c(z)) + o, z)
def branch(o, side): return [f1(mx, q, o) for q in (-13.2, -11, -9, -7, -5, -3)] if side > 0 else [f1(dx, q, o) for q in (-12.6, -11, -9, -7, -5, -3)]
def net(o, r, kind):
    """Екі түбірден кіріп, қуыста тарамдалып, мүйіздерге жетеді."""
    out = []; tw = lambda p, k: [(a + .05 * np.sin(b * 1.3 + k), b) for a, b in p]
    med = tw(branch(o, 1), o * 9) + [(1.9 + o, -1.5), (1.35 + o, -.3)]; dis = tw(branch(o, -1), 2 + o * 9) + [(-1.9 + o, -1.5), (-1.45 + o, -.3)]
    main, twig = [r, r * .97, r * .92, r * .85, r * .72, r * .5, r * .22, .004], [r * .42, r * .38, r * .3, r * .17, .004]; ka, kz = dict(a=(1, 1), v=(.74, 1.12), n=(1.2, .84))[kind]
    for path, tip, sg in ((med, [(1.52 + o, .9), (1.95 + o * .8, 1.7), (2.12 + o * .6, 2.3), (2.2 + o * .4, 2.72)], 1), (dis, [(-1.38 + o, .9), (-1.62 + o * .8, 1.55), (-1.74 + o * .6, 2.05), (-1.8 + o * .4, 2.35)], -1)):
        out.append((path + tip, main)); x0 = 1.36 if sg > 0 else -1.45                       # тармақтар ұлпаның шетіне қарай жіңішкереді
        for z, dx, dz in ((-.9, -.85, 1.25), (-.25, -1.0, 1.55), (.45, -.72, 1.45), (.2, .72, 1.0), (1.05, -.42, 1.15), (1.35, .34, .85)):
            dx, dz = dx * ka, dz * kz; x = x0 + sg * (.14 if z > .3 else 0) + o; q = sg * dx; out.append(([(x, z), (x + q * .22, z + dz * .35), (x + q * .62 - o * .15, z + dz * .66), (x + q * .9 - o * .3, z + dz * .88), (x + q * 1.0 - o * .4, z + dz)], twig))
            for k, w in ((.45, .34), (.75, -.26)): xx, zz = x + q * k * .85 - o * .1, z + dz * (.16 + k * .6); out.append(([(xx, zz), (xx + q * w * .4 + .05, zz + dz * .13), (xx + q * w, zz + dz * .34)], [r * .24, r * .16, .003]))
    return out
def flesh(name, items, stops, rough, off):
    obs = []
    for i, (p, r) in enumerate(items):
        o, c = tube(f'{name}{i}', lay(p, off), r, n=9 if len(p) > 6 else 7, per=.2 if len(p) > 6 else .11); obs.append(o); (np.savetxt('build/section_nerve.txt', c, fmt='%.3f') if name == 'nerve' and i == 0 else None)
    B.only(*obs[::-1]); bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = name; v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); q = np.sin(v[:, 2] * 7 + v[:, 0] * 5) * .5 + .5; at = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[B.ramp(q, stops), np.ones(len(v))].astype(np.float32).ravel())
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = rough; o.data.materials.clear(); o.data.materials.append(m); o.data.shade_smooth(); lows.append(o); print(name, len(o.data.polygons))
flesh('artery', net(-.16, .075, 'a'), [(0, '#a81616'), (1, '#d23329')], .3, .03); flesh('vein', net(.16, .085, 'v'), [(0, '#2f3f86'), (1, '#5468b4')], .3, .03); flesh('nerve', net(0, .085, 'n'), [(0, '#d9a92e'), (1, '#f7dc7a')], .38, .07)

# --- алдыңғы жартысы: сыртқы беті мен кесілген беті бір бөлік
f = np.maximum(np.maximum(F['outer'], -half + .01), -hole); m = G.mesh(f); v = m[0]; d = lambda q: G.at(q, v); isen = d(F['dent']) > 0; crown = d(np.broadcast_to(z - F['zc'], G.n).astype(np.float32)) > -.05
c = np.where((isen & crown)[:, None], paint('enamel', v), np.where(isen[:, None], paint('cement', v), paint('dentin', v))); p = step(.03, -.05, d(F['pulp']))[:, None]; c = c * (1 - p) + B.lin('#c9655c') * p; r = step(.05, -.03, d(rot))[:, None]; c = c * (1 - r) + paint('caries', v) * r
add('front', m, G, c, np.where(isen & crown, .2, .55), 18000, 1024, [(22, .006, (1, 1, 1))])

# --- қызылиек пен сүйек
h = .1; g = Grid((-9.4, CUT, -16.2), (9.4, 5.2, 2.2), h); X, Y, Z = g.P; pts = np.stack(np.meshgrid(*[np.ravel(q) for q in g.P], indexing='ij'), -1).reshape(-1, 3); out = G.at(F['outer'], pts).reshape(g.n); away = np.sqrt(np.maximum(0, np.abs(X) - 6.3) ** 2 + np.maximum(0, np.abs(Y) - 6.1) ** 2 + np.maximum(0, -14.7 - Z) ** 2); out = out + away
k1, k2 = noise(g.n, .3 / h, 4), noise(g.n, 1.4 / h, 5); lim = smax(smax(np.abs(X) - 9.2, Y - 5., .8), -16.0 - Z, .8); face = CUT + .1 - Y
top = .55 + .95 * step(5.0, 7.6, np.abs(X)) - 1.1 * step(2.5, 5, Y); bt = -2.1 + .9 * step(5, 7.6, np.abs(X)) + .12 * k2; gum = np.maximum(np.maximum(smax(smax(Z - top, -(out - .06), .3), bt - Z, .1), lim), face)
m = g.mesh(gum); v = m[0]; add('gum', m, g, B.ramp(g.at(k2, v) + .4 * g.at(k1, v) + 1.4 * step(1., 0, g.at(out, v)), [(-2, '#c9685f'), (0, '#dc857a'), (2, '#e9a297')]), .32, 7000, 512, [(3, .05, (1, 1, 1))], ext=.14, ao=False)
bone = np.maximum(np.maximum(smax(Z - bt + .06, -(out - .26), .1), lim), face); core = step(.35, .9, np.minimum(np.minimum(out - .26, bt - Z), -lim)); spong = np.maximum(bone, np.where(core > .5, (.36 - np.abs(k1) + .02) * .5, -9)); spong = np.maximum(spong, face)
m = g.mesh(spong); v = m[0]; add('bone', m, g, B.ramp(g.at(k2, v) - 1.6 * step(.02, .5, v[:, 1] - CUT - .12), [(-2.6, '#8a4a34'), (-1, '#c9a97c'), (2, '#efe0c0')]), .6, 14000, 1024, [(4, .04, (1, 1, 1))], ext=.14)

for lo in lows: lo.data.transform(Matrix.Scale(.1, 4)); lo.data.update()
os.makedirs('build', exist_ok=True); B.export('build/section.glb', lows, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('дайын', round(time.time() - t0))
