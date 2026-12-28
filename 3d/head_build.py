"""Бас: тері, бассүйек, ми, үшкіл жүйке және тістен миға баратын жол. Пішіні – Z-Anatomy (CC BY-SA 4.0).
Қолдану: python head_build.py head.npz  ->  build/head.glb. Осьтер: x – оң жақ +, y – жоғары, z – алға (GLB). Бірлік: 0,1 м."""
import os
import sys
import bpy
import numpy as np
from scipy.ndimage import binary_closing, binary_dilation, binary_fill_holes, gaussian_filter
from skimage.measure import marching_cubes
import bake as B
from tubes import tube

D = np.load(sys.argv[1]); C = np.array([0, -.005, 1.585]); K = 10.
os.makedirs('build', exist_ok=True); s = B.reset(); s.cycles.samples = 32


def names(g): return sorted({k.split('|')[1] for k in D.files if k.startswith(g + '|') and k.endswith('|v')})
def join(g, only=lambda n: True):
    vs, ts, o = [], [], 0
    for n in names(g):
        if only(n): v, t = D[f'{g}|{n}|v'], D[f'{g}|{n}|t']; vs.append(v); ts.append(t + o); o += len(v)
    return (np.vstack(vs) - C) * K, np.vstack(ts)


def ops(o, sub=0, tris=None, weld=0., smooth=0):
    B.only(o)
    if weld: m = o.modifiers.new('w', 'WELD'); m.merge_threshold = weld; bpy.ops.object.modifier_apply(modifier='w')
    if sub: m = o.modifiers.new('s', 'SUBSURF'); m.levels = sub; bpy.ops.object.modifier_apply(modifier='s')
    if smooth: m = o.modifiers.new('c', 'CORRECTIVE_SMOOTH' if False else 'SMOOTH'); m.iterations = smooth; m.factor = .5; bpy.ops.object.modifier_apply(modifier='c')
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris and n > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; bpy.ops.object.modifier_apply(modifier='d')
    o.data.shade_smooth(); return o


def co(o): v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)


def paint(o, stops, dist, tint=None):
    """Төбе түсі: AO бойынша ойысы қою, төбесі ашық."""
    me = o.data; at = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; m = bpy.data.materials.new(o.name + '_m'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); me.materials.clear(); me.materials.append(m)
    a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 24; a.inputs['Distance'].default_value = dist; e = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs['AO'], e.inputs['Color']); nt.links.new(e.outputs[0], ou.inputs[0])
    B.only(o); s.cycles.samples = 12; bpy.ops.object.bake(type='EMIT', target='VERTEX_COLORS'); c = np.empty(len(me.vertices) * 4, np.float32); at.data.foreach_get('color', c); q = c.reshape(-1, 4)[:, 0]
    q = np.clip((q - np.percentile(q, 3)) / (np.percentile(q, 97) - np.percentile(q, 3) + 1e-6), 0, 1); col = B.ramp(q, stops)
    if tint: col = tint(col, co(o), q)
    me.color_attributes.remove(at); at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel()); me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
    nt.nodes.clear(); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], ou.inputs[0]); v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; nt.links.new(v.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .5; return o


def skin():
    """Аймақтарға бөлінген жұқа қабықтан тұтас, жабық бет жасайды."""
    v, t = join('skin'); o = ops(B.mesh('skin0', v, t), sub=2, weld=.004); v = co(o); f = np.array([p.vertices[:] for p in o.data.polygons]); h = .012; lo = v.min(0) - .15; lo[2] = -1.62
    n = np.ceil((v.max(0) + .15 - lo) / h).astype(int); q = v[f]; pts = [q.mean(1)] + [q[:, i] * a + q[:, (i + 1) % 4] * b + q[:, (i + 2) % 4] * c for i in range(4) for a, b, c in ((.5, .5, 0), (.6, .2, .2), (1, 0, 0), (.25, .25, .5), (.75, .25, 0))]
    sk, _ = join('skull'); md, _ = join('mandible'); g = np.zeros(n, bool); i = ((np.vstack(pts) - lo) / h).astype(int); ok = ((i >= 0) & (i < n)).all(1); i = i[ok]; g[i[:, 0], i[:, 1], i[:, 2]] = True
    g = binary_closing(binary_dilation(g, iterations=2), iterations=6); g[:, :, 0] = binary_fill_holes(binary_closing(np.pad(g[:, :, 2], 20), iterations=18))[20:-20, 20:-20]; g = binary_fill_holes(g)
    d = gaussian_filter(np.pad(g, 3).astype(np.float32), 2.1); v, t, _, _ = marching_cubes(d, .5); v = (v - 3) * h + lo; bpy.data.objects.remove(o); print('skin', len(v), v.min(0), v.max(0)); return ops(B.mesh('skin', v, t[:, ::-1]), tris=26000, smooth=6)


if __name__ == '__main__':
    parts = []; bone = [(0, '#7a5a3a'), (.35, '#c9ab7c'), (1, '#efe3c8')]; gyr = [(0, '#5e2422'), (.3, '#a9635a'), (.7, '#d9a598'), (1, '#ecc7b8')]
    parts.append(skin())
    parts.append(paint(ops(B.mesh('skull', *join('skull')), tris=42000), bone, .25))
    parts.append(paint(ops(B.mesh('mandible', *join('mandible')), tris=15000), bone, .2))
    parts.append(paint(ops(B.mesh('teeth', *join('teeth')), tris=22000), [(0, '#b99a68'), (.4, '#e6dcc2'), (1, '#f6f2e6')], .08))
    post = lambda n: n.startswith('Postcentral gyrus.l')
    parts.append(paint(ops(B.mesh('cortex', *join('cortex', lambda n: not post(n))), sub=1, tris=90000), gyr, .16))
    parts.append(paint(ops(B.mesh('postcentral', *join('cortex', post)), sub=1, tris=5000), gyr, .16))
    parts.append(paint(ops(B.mesh('cerebellum', *join('cerebellum')), tris=26000), [(0, '#54201e'), (.4, '#a0655a'), (1, '#d9aa9a')], .06))
    parts.append(paint(ops(B.mesh('brainstem', *join('stem', lambda n: 'entricle' not in n and 'queduct' not in n)), tris=16000), [(0, '#8a5a4a'), (.5, '#d8b59c'), (1, '#eed9c6')], .08))
    parts.append(paint(ops(B.mesh('thalamus', *join('thalamus')), sub=1, tris=4000), [(0, '#8a4a4a'), (1, '#d79a94')], .1))
    nv = [(0, '#9a7426'), (.5, '#e0b94c'), (1, '#f4dc86')]
    parts.append(paint(ops(B.mesh('trigeminal', *join('nerve', lambda n: 'ensory root' not in n)), tris=26000), nv, .04))
    X = lambda p: (np.array(p) - C) * K
    ian = D['nerve|Inferior alveolar nerve.r|c0']; pdm = D['nerve|Posterior division of mandibular nerve.r|c0']
    way = [(-.0240, -.0540, 1.5145), (-.0250, -.0515, 1.5118)] + list(ian[4::-1]) + list(pdm[2:0:-1]) + [(-.0235, -.0150, 1.5775), (-.0205, -.0070, 1.5835), (-.0135, .0045, 1.5885), (-.0065, .0105, 1.5900), (-.0010, .0125, 1.5945), (.0045, .0125, 1.6020), (.0085, .0110, 1.6130), (.0120, .0135, 1.6260), (.0230, .0120, 1.6420), (.0400, .0060, 1.6550), (.0560, .0030, 1.6640)]
    o, c = tube('pathway', [X(p) for p in way], [.013, .013, .017, .019, .021, .021, .016, .014, .013, .013]); parts.append(paint(o, nv, .04))
    np.savetxt('build/head_path.txt', c, fmt='%.4f')
    for o in parts: print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    B.export('build/head.glb', parts, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
