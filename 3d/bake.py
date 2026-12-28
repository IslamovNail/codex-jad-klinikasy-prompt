"""Жоғары полигонды модельден төменгісіне түс, рельеф, AO, кедір картасын пісіреді, GLB шығарады."""
import os
import bpy
import numpy as np

TMP = os.environ.get('BAKE_TMP', '/tmp/bake'); os.makedirs(TMP, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('w'); return s


def mesh(name, v, f, attrs=None, smooth=True):
    v, f = np.asarray(v, np.float32), np.asarray(f, np.int32); me = bpy.data.meshes.new(name); k = f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); me.update()
    for n, a in (attrs or {}).items():
        a = np.asarray(a, np.float32)
        if a.ndim == 1: at = me.attributes.new(n, 'FLOAT', 'POINT'); at.data.foreach_set('value', a)
        else: at = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[a[:, :3], np.ones(len(a))].astype(np.float32).ravel())
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def lin(h):
    """#hex -> сызықтық RGB"""
    c = np.array([int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def ramp(t, stops):
    """stops: [(t, '#hex')]"""
    ts = [s[0] for s in stops]; cs = np.array([lin(s[1]) for s in stops])
    return np.stack([np.interp(t, ts, cs[:, i]) for i in range(3)], -1)


def only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


def lowpoly(hi, tris, name, angle=60, uv=True):
    o = hi.copy(); o.data = hi.data.copy(); o.name = o.data.name = name; bpy.context.scene.collection.objects.link(o); only(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (len(o.data.polygons) * (1 if len(o.data.polygons[0].vertices) == 3 else 2))); bpy.ops.object.modifier_apply(modifier='d')
    for a in [a.name for a in o.data.color_attributes]: o.data.color_attributes.remove(o.data.color_attributes[a])
    if uv: unwrap(o, angle)
    o.data.shade_smooth(); return o


def unwrap(o, angle=60, margin=.004):
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=np.radians(angle), island_margin=margin, area_weight=.5, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')


def hi_material(hi, bump=(), col='col', rough='rough', detail=None):
    """Жоғары модельдің материалы: төбе түсі + шудан құралған ұсақ рельеф. bump: [(масштаб, күш, (sx, sy, sz))]"""
    m = bpy.data.materials.new(hi.name + '_hi'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); di = N('ShaderNodeBsdfDiffuse')
    a = N('ShaderNodeAttribute'); a.attribute_name = col; r = N('ShaderNodeAttribute'); r.attribute_name = rough; g = N('ShaderNodeNewGeometry'); last = None
    if detail:  # ұсақ түс өзгерісі
        sc, amt = detail; n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = 5; L(g.outputs['Position'], n.inputs['Vector'])
        mr = N('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - amt; mr.inputs['To Max'].default_value = 1 + amt; mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; L(n.outputs[0], mr.inputs['Value'])
        mx = N('ShaderNodeVectorMath'); mx.operation = 'SCALE'; L(a.outputs['Color'], mx.inputs[0]); L(mr.outputs[0], mx.inputs['Scale']); csock = mx.outputs[0]
    else: csock = a.outputs['Color']
    for sc, st, xyz in bump:
        mp = N('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY'; mp.inputs[1].default_value = xyz; L(g.outputs['Position'], mp.inputs[0])
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = 4; L(mp.outputs[0], n.inputs['Vector'])
        b = N('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = st; L(n.outputs[0], b.inputs['Height'])
        if last: L(last, b.inputs['Normal'])
        last = b.outputs[0]
    if last: L(last, di.inputs['Normal'])
    hi.data.materials.clear(); hi.data.materials.append(m)
    return dict(m=m, color=lambda: (L(csock, em.inputs['Color']), L(em.outputs[0], out.inputs['Surface'])),
                rough=lambda: (L(r.outputs['Fac'], em.inputs['Color']), L(em.outputs[0], out.inputs['Surface'])), shade=lambda: L(di.outputs[0], out.inputs['Surface']))


def occl(hm, dist):
    # көлеңкелену: тек өз торынан, белгілі қашықтыққа дейін
    nt = hm['m'].node_tree; N, L = nt.nodes.new, nt.links.new; a = N('ShaderNodeAmbientOcclusion'); a.only_local = True; a.samples = 16; a.inputs['Distance'].default_value = dist; e = N('ShaderNodeEmission'); L(a.outputs['AO'], e.inputs['Color']); L(e.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])


def bake(hi, lo, hm, size, ext=.12, metal=0, ao_samples=24, hide=(), ao=True, dist=None):
    s = bpy.context.scene; m = bpy.data.materials.new(lo.name); m.use_nodes = True; lo.data.materials.clear(); lo.data.materials.append(m); nt = m.node_tree
    for o in s.objects: o.hide_render = o not in (hi, lo)
    dist = dist or max(hi.dimensions) * .18; img = {}
    for k in ('color', 'rough', 'normal', 'ao'):
        if k == 'ao' and not ao: continue
        im = bpy.data.images.new(f'{lo.name}_{k}', size, size, float_buffer=False); im.colorspace_settings.name = 'sRGB' if k == 'color' else 'Non-Color'
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n; only(hi, lo); s.cycles.samples = ao_samples if k == 'ao' else 1
        {'color': hm['color'], 'rough': hm['rough'], 'ao': lambda: occl(hm, dist)}.get(k, hm['shade'])()
        bpy.ops.object.bake(type={'color': 'EMIT', 'rough': 'EMIT', 'normal': 'NORMAL', 'ao': 'EMIT'}[k], use_selected_to_active=True, cage_extrusion=ext, max_ray_distance=ext * 2.5, margin=12)
        img[k] = im; nt.nodes.remove(n)
    from scipy.ndimage import distance_transform_edt
    A = {k: np.array(v.pixels[:], np.float32).reshape(size, size, 4) for k, v in img.items()}  # сәуле тимеген дақтарды көршісімен толтыру
    bad = (A['normal'][..., :3].sum(-1) < .05) | (A['rough'][..., 0] < .02)
    if bad.any() and not bad.all():
        ix = distance_transform_edt(bad, return_distances=False, return_indices=True)
        for k, v in img.items(): v.pixels.foreach_set(A[k][ix[0], ix[1]].ravel())
    px = {k: np.array(v.pixels[:], np.float32).reshape(size, size, 4) for k, v in img.items() if k in ('rough', 'ao')}
    orm = np.ones((size, size, 4), np.float32); orm[..., 0] = np.clip(px['ao'][..., 0] / max(.3, np.percentile(px['ao'][..., 0], 92)), 0, 1) if ao else 1; orm[..., 1] = px['rough'][..., 0]; orm[..., 2] = metal
    im = bpy.data.images.new(f'{lo.name}_orm', size, size); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(orm.ravel()); img['orm'] = im
    for k in ('color', 'normal', 'orm'):
        img[k].filepath_raw = f'{TMP}/{lo.name}_{k}.png'; img[k].file_format = 'PNG'; img[k].save()
    finish(lo, m, img['color'], img['normal'], img['orm'])
    for o in s.objects: o.hide_render = False
    return img


def finish(lo, m, color, normal, orm):
    nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    out = N('ShaderNodeOutputMaterial'); p = N('ShaderNodeBsdfPrincipled'); L(p.outputs[0], out.inputs[0])
    t = N('ShaderNodeTexImage'); t.image = color; L(t.outputs[0], p.inputs['Base Color'])
    t = N('ShaderNodeTexImage'); t.image = orm; sp = N('ShaderNodeSeparateColor'); L(t.outputs[0], sp.inputs[0]); L(sp.outputs[1], p.inputs['Roughness']); L(sp.outputs[2], p.inputs['Metallic'])
    g = bpy.data.node_groups.get('glTF Material Output')
    if not g:
        g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    gn = N('ShaderNodeGroup'); gn.node_tree = g; L(sp.outputs[0], gn.inputs[0])
    t = N('ShaderNodeTexImage'); t.image = normal; nm = N('ShaderNodeNormalMap'); L(t.outputs[0], nm.inputs['Color']); L(nm.outputs[0], p.inputs['Normal'])


def export(path, obs, anim=False, **kw):
    only(*obs); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_tangents=False, export_animations=anim, export_image_format='AUTO', export_apply=False, **kw)
