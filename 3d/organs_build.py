"""Z-Anatomy (CC BY-SA 4.0) атласынан ағза модельдерін жинайды: бөлік сайын бір тор, түсі мен көлеңкесі нүктелерде.
Қолдану: python organs_build.py Startup.blend ШЫҒАТЫН_ҚАЛТА [атауы ...]"""
import fnmatch, sys, os, json, re, time
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from organs import SETS, rows
SRC, OUT, *ONLY = sys.argv[1:]
BUDGET = 125000
bpy.ops.wm.open_mainfile(filepath=SRC, use_scripts=False, load_ui=False)
BAD = ('.j', '.i', '.g', '.t', '.s', '.e', '.o')
o = bpy.data.objects['Oesophagus']; o.modifiers.clear(); o.data.bevel_mode = 'ROUND'; o.data.bevel_depth = .009; o.data.bevel_resolution = 6  # атластағы өзіне тәуелді профиль есептелмейді
objs = {}
for o in bpy.data.objects:
    if o.type not in ('MESH', 'CURVE') or o.name.endswith(BAD): continue
    if o.type == 'MESH' and len(o.data.polygons) < 8: continue
    b = o.name[:-2] if o.name.endswith(('.l', '.r')) else o.name; objs.setdefault(b.strip(), []).append(o)
def find(pats, side):
    out = []
    for p in pats:
        for n, l in objs.items():
            if fnmatch.fnmatchcase(n, p.replace('[', '[[]')): out += [o for o in l if side is None or not o.name.endswith(('.l', '.r')) or o.name.endswith('.' + side)]
    return list(dict.fromkeys(out))
scene = bpy.data.scenes.new('out'); 
def tri(o, dg):
    e = o.evaluated_get(dg); m = e.to_mesh(preserve_all_data_layers=False, depsgraph=dg)
    if m is None or not len(m.polygons): return None
    m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); M = np.array(o.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]; t = t.reshape(-1, 3)
    if np.linalg.det(M[:3, :3]) < 0: t = t[:, ::-1]
    e.to_mesh_clear(); return v, t
def split(v, t, half):
    """Бір тордан үстіңгі не астыңғы байланысқан бөлігін алу."""
    lab = np.arange(len(v))
    while True:
        m = lab[t].min(1); new = lab.copy()
        for i in range(3): np.minimum.at(new, t[:, i], m)
        if (new == lab).all(): break
        lab = new
    mid = v[:, 2].mean(); means = {l: v[lab == l, 2].mean() for l in np.unique(lab)}; keep = np.array([(means[l] > mid) == (half == 'up') for l in lab[t[:, 0]]])
    t = t[keep]; ids, inv = np.unique(t, return_inverse=True); return v[ids], inv.reshape(-1, 3)
for k in ONLY or SETS:
    t0 = time.time(); S = SETS[k]; use = {}; seen = set()
    for r in rows(k):
        half = r['src'][0].split('@')[1] if '@' in r['src'][0] else None; r['half'] = half
        l = [o for o in find([x.split('@')[0] for x in r['src']], S.get('side')) if (half or o.name not in seen) and not (S.get('skip') and re.search(S['skip'], o.name))]; seen |= {o.name for o in l}; use[r['id']] = (r, l)
        if not l: print('!! БОС', k, r['id'], r['src'])
    vl = bpy.context.view_layer
    for _, l in use.values():
        for o in l:
            for c in list(o.users_collection)[:0]: pass
            o.hide_viewport = False; o.hide_set(False) if o.name in vl.objects else None
            for m in o.modifiers: m.show_viewport = m.type != 'SUBSURF' or (o.type == 'MESH' and len(o.data.polygons) < 1500)
            if o.type == 'CURVE': o.data.resolution_u = min(o.data.resolution_u, 4); o.data.bevel_resolution = min(o.data.bevel_resolution, 2)
    dg = bpy.context.evaluated_depsgraph_get(); data = {}
    for pid, (r, l) in use.items():
        V, T, n = [], [], 0
        for o in l:
            g = tri(o, dg)
            if g is None: continue
            if r['half']: g = split(*g, r['half'])
            V.append(g[0]); T.append(g[1] + n); n += len(g[0])
        if V: data[pid] = (np.concatenate(V), np.concatenate(T))
    allv = np.concatenate([v for v, _ in data.values()]); lo, hi = allv.min(0), allv.max(0); c = (lo + hi) / 2; sc = 2.6 / np.linalg.norm(hi - lo)
    total = sum(len(t) for _, t in data.values()); w = {p: len(t) ** .72 for p, (_, t) in data.items()}; ws = sum(w.values()); out = {}
    for pid, (v, t) in data.items():
        me = bpy.data.meshes.new(pid); me.from_pydata(((v - c) * sc).tolist(), [], t.tolist()); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(pid, me); scene.collection.objects.link(ob); want = min(len(t), max(900, BUDGET * w[pid] / ws))
        if want < len(me.polygons):
            d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = want / len(me.polygons)
        elif len(me.polygons) < 5000 and total < BUDGET * .8:
            s = ob.modifiers.new('s', 'SUBSURF'); s.levels = 1; s.render_levels = 1
        out[pid] = ob
    bpy.context.window.scene = scene; dg = bpy.context.evaluated_depsgraph_get(); final = {}
    for pid, ob in out.items(): final[pid] = tri(ob, dg)
    AV, AT, n = [], [], 0
    for v, t in final.values(): AV.append(v); AT.append(t + n); n += len(v)
    AV = np.concatenate(AV); AT = np.concatenate(AT); tree = BVHTree.FromPolygons(AV.tolist(), AT.tolist()); rng = np.random.default_rng(3); D = rng.normal(size=(14, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    for ob in out.values(): bpy.data.objects.remove(ob)
    res = {}
    for pid, (v, t) in final.items():
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v)
        for i in range(3): np.add.at(N, t[:, i], fn)
        N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; ao = np.ones(len(v))
        for i in range(len(v)):
            p = Vector(v[i] + N[i] * .004); s = 0
            for d in D:
                q = d if d @ N[i] > 0 else -d; q = q + N[i] * .35; h = tree.ray_cast(p, Vector(q), .42)
                if h[0] is not None: s += 1 - h[3] / .42 * .8
            ao[i] = 1 - s / len(D)
        hx = use[pid][0]['color']; col = np.array([int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2; f = np.sin(v * 31 + 1.3) @ [.5, .3, .4] * .035 + np.sin(v * 77) @ [.3, .4, .3] * .03; C = np.clip(col * (1 + f)[:, None] * (.38 + .62 * ao ** 1.25)[:, None], 0, 1)
        me = bpy.data.meshes.new(pid); me.from_pydata(v.tolist(), [], t.tolist()); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(v))].ravel()); me.color_attributes.active_color = a; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ob = bpy.data.objects.new(pid, me); scene.collection.objects.link(ob); res[pid] = ob; m = bpy.data.materials.new(pid); me.materials.append(m)
    for o in scene.collection.objects: o.select_set(True, view_layer=scene.view_layers[0])
    bpy.context.window.scene = scene; bpy.ops.export_scene.gltf(filepath=f'{OUT}/{k}.glb', use_active_scene=True, export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='NONE', export_yup=True, export_texcoords=False)
    for ob in res.values(): bpy.data.objects.remove(ob)
    bpy.context.window.scene = bpy.data.scenes[0]; print(k, sum(len(t) for _, t in final.values()), 'үшбұрыш', {p: len(t) for p, (_, t) in final.items()}, round(time.time() - t0), 'с', flush=True)
