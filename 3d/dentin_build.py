"""Дентин түтікшелерінің үлкейтілген кесіндісі: тісжегі шеті, түтікшелер, одонтобласттар, жүйке ұштары.
Қолдану: python dentin_build.py  ->  build/dentin.glb. Бірлік: 10 мкм (түтікше диаметрі 2,2 мкм). Ұзындығы қысқартылған: шын түтікше 1,5–3 мм."""
import os
import time
import bpy
import numpy as np
from mathutils import Matrix
import bake as B
from sdf import Grid, capsule, noise, smax, smin, step
from tubes import tube

t0 = time.time(); H = float(os.environ.get('DENTIN_H', .018)); B.reset(); lows = []; P = .56
rows = [(j, i) for j in range(-1, 4) for i in range(-6, 7)]; wob = lambda z, i, j: .055 * np.sin(1.5 * z + .7 * i) + .03 * np.sin(3.7 * z + 1.9 * i + j)
def axis(i, j): return P * (i + .5 * (j % 2)), .5 * j       # j=0 қатары кесілген жазықтықта жатыр


def add(name, g, vol, col, rough, tris, size, bump, ext=.05, ao=True, dist=None):
    v, f = g.mesh(vol); hi = B.mesh(name + '_hi', v, f, dict(col=np.clip(col(v), 0, 1), rough=np.broadcast_to(np.float32(rough), len(v)).copy())); hm = B.hi_material(hi, bump, detail=(7, .05)); lo = B.lowpoly(hi, tris, name); B.bake(hi, lo, hm, size, ext=ext, ao=ao, dist=dist); bpy.data.objects.remove(hi); lows.append(lo); print(name, len(f), '->', len(lo.data.polygons), round(time.time() - t0), flush=True)


g = Grid((-2.7, -.02, -1.5), (2.7, 1.75, 2.5), H); x, y, z = g.P; n1, n2, n3 = (noise(g.n, q / H, 11 + i) for i, q in enumerate((.05, .16, .5)))
soft = step(.9, 2.1, z + .16 * n3)                         # жоғарғы жағы – қышқыл жұмсартқан дентин
d = np.full(g.n, 9., np.float32); ring = d.copy()
for j, i in rows:
    ax, ay = axis(i, j)
    if abs(ax) > 2.95 or not -.4 < ay < 1.9: continue
    q = np.sqrt((x - ax - wob(z, i, j)) ** 2 + (y - ay - .02 * np.sin(2 * z + i)) ** 2); d = np.minimum(d, q - (.105 + .015 * step(0, -1.5, z) + (.045 + .02 * np.sin(i * 2.3)) * soft)); ring = np.minimum(ring, q)
    if j == 0:                                               # жіңішке бүйір тармақтар
        for k in range(5): zz = -1.2 + .72 * k + .23 * np.sin(i * 3.1 + k); s = 1 if (i + k) % 2 else -1; c0 = ax + wob(zz, i, j); d = smin(d, capsule(g.P, (c0, ay, zz), (c0 + s * .24, ay + .05, zz + .13), .034, .026), .03)
top = z - 2.15 + .16 * n3 + .07 * n2 * soft; bot = -1.32 + .03 * np.sin(5 * x) - z; body = np.maximum(np.maximum(np.abs(x) - 2.6, .0 - y), y - 1.65); f = smax(smax(np.maximum(body, bot), top, .05), -d, .02); pits = .5 * soft * (.10 - np.abs(n1 * .12)); f = np.maximum(f, np.where(soft > .55, pits - .035, -9))
def cd(v):
    a = lambda q: g.at(q, v); s = a(soft); r = a(ring); c = B.ramp(a(n2) + .7 * a(n3), [(-2, '#cfa770'), (0, '#dcba86'), (2, '#e8cda0')]); w = step(.24, .15, r)[:, None] * .75; c = c * (1 - w) + B.lin('#f4e6c8') * w; q = step(-.9, -1.3, v[:, 2])[:, None] * .5; c = c * (1 - q) + B.lin('#e7bfa0') * q
    c = c * (1 - s[:, None] * .92) + B.ramp(a(n2) + .4 * a(n1) - 1.2 * (s - .6), [(-2, '#2a160b'), (-.4, '#54301a'), (.8, '#8a5a30'), (2, '#b88a52')]) * s[:, None] * .92; return c * (1 - .35 * step(.12, .02, a(d) + r * 0)[:, None] * step(.02, .2, v[:, 1])[:, None])
# ұсақ тесігі көп бет UV-ге жақсы жайылмайды: түсі мен көлеңкесі төбелерде сақталады, ұсақ рельефті шейдер қосады
v, t = g.mesh(f); lo = B.lowpoly(B.mesh('dentin_hi', v, t, dict(col=np.ones((len(v), 3), np.float32))), 62000, 'dentin', uv=False); n = len(lo.data.vertices); p = np.empty(n * 3, np.float32); lo.data.vertices.foreach_get('co', p); p = p.reshape(-1, 3); nr = np.empty(n * 3, np.float32); lo.data.vertices.foreach_get('normal', nr); nr = nr.reshape(-1, 3)
ao = np.mean([np.clip(g.at(f, p + nr * q) / q, 0, 1) for q in (.04, .09, .18, .3)], 0); outside = np.maximum(step(.06, -.02, p[:, 1]), step(2.0, 2.2, p[:, 2])) * .5; col = np.clip(cd(p), 0, 1) * (.28 + .72 * np.maximum(ao, outside))[:, None]
at = lo.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel()); lo.data.color_attributes.active_color = at; lo.data.color_attributes.render_color_index = 0; m = bpy.data.materials.new('dentin'); m.use_nodes = True; nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = .55
lo.data.materials.clear(); lo.data.materials.append(m); bpy.data.objects.remove(bpy.data.objects['dentin_hi']); lows.append(lo); print('dentin', len(t), len(lo.data.polygons), round(time.time() - t0))

# --- одонтобласттар: алмұрт пішінді жасуша, өсіндісі түтікшеге кіреді
h = .02; g = Grid((-2.75, -.5, -2.75), (2.75, 1.4, -.35), h); x, y, z = g.P; n1, n2 = noise(g.n, .06 / h, 31), noise(g.n, .25 / h, 32); f = np.full(g.n, 9., np.float32); nuc = f.copy(); idf = np.zeros(g.n, np.float32); rng = np.random.default_rng(4)
for j, i in rows:
    ax, ay = axis(i, j)
    if abs(ax) > 2.7 or not -.1 < ay < 1.2: continue
    o = .12 * rng.standard_normal(3); o[2] = o[2] * 1.3; X, Y, zt = ax + wob(-1.45, i, j), ay + .02, -1.42; zb = -2.15 + o[2]
    q = smin(capsule(g.P, (X, Y, zt - .12), (X + .04 * o[0], Y, zb), .205, .15), capsule(g.P, (X, Y, zt), (ax + wob(-.95, i, j), ay, -.95), .13, .062), .10); q = smin(q, capsule(g.P, (ax + wob(-.95, i, j), ay, -.95), (ax + wob(-.5, i, j), ay, -.5), .062, .02), .05); q = smin(q, capsule(g.P, (X, Y, zb), (X + .1 * np.sin(i * 5.), Y - .02, zb - .35), .07, .02), .1)
    idf = np.where(q < f, np.float32(rng.random()), idf); f = np.minimum(f, q); nuc = np.minimum(nuc, np.sqrt((x - X) ** 2 + ((y - Y) * 1.1) ** 2 + ((z - zb - .08) / 1.35) ** 2) - .115)
f = f + .010 * n1
def cc(v):
    a = lambda q: g.at(q, v); c = B.ramp(a(n2) + 1.5 * (a(idf) - .5), [(-2, '#c98d8a'), (0, '#dfaaa2'), (2, '#efc9bb')]); w = (step(.11, .02, a(nuc)) * .8)[:, None]; return c * (1 - w) + B.lin('#7a3f78') * w
add('odontoblast', g, f, cc, .36, 30000, 1024, [(24, .012, (1, 1, 1)), (8, .012, (1, 1, 1))], dist=.2)


# --- жүйке талшықтары мен капилляр
def strand(name, items, stops, rough):
    obs = []
    for i, (p, r) in enumerate(items): o, c = tube(f'{name}{i}', p, r, n=12, per=.03); obs.append(o); (np.savetxt('build/dentin_nerve.txt', c, fmt='%.3f') if name == 'nerve' and i == 0 else None)
    B.only(*obs[::-1]); bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = name; v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); q = np.sin(v[:, 2] * 19 + v[:, 0] * 13) * .5 + .5; at = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[B.ramp(q, stops), np.ones(len(v))].astype(np.float32).ravel())
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = rough; o.data.materials.clear(); o.data.materials.append(m); o.data.shade_smooth(); lows.append(o); print(name, len(o.data.polygons))
os.makedirs('build', exist_ok=True); fib = []
for k, i in enumerate((0, -2, 2, -4, 3, 1, -1)):            # ұшы түтікшеге кіретін талшықтар
    ax, ay = axis(i, 0); s = 1 if k % 2 else -1; t = lambda q: ax + wob(q, i, 0)
    fib.append(([(ax * .35 + s * .25, -.32, -3.3), (ax * .55 + s * .22, -.36, -2.85), (ax * .85 + s * .26, -.34, -2.4), (t(-1.9) + s * .24, -.27, -1.95), (t(-1.6) + s * .20, -.18, -1.6), (t(-1.35) + s * .07, -.06, -1.33), (t(-1.1) + s * .02, -.03, -1.05), (t(-.6), -.02, -.6), (t(-.2), .0, -.2)], [.05, .05, .045, .04, .032, .024, .016]))
strand('nerve', fib, [(0, '#d9a92e'), (1, '#f7dc7a')], .38)
strand('capillary', [([(-3.1, .1, -2.62), (-2.0, -.12, -2.72), (-.9, -.2, -2.55), (.2, -.12, -2.74), (1.4, -.2, -2.6), (2.4, -.05, -2.75), (3.1, .1, -2.6)], .115)], [(0, '#b32a26'), (1, '#d9544a')], .3)
B.export('build/dentin.glb', lows, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('дайын', round(time.time() - t0))
