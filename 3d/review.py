"""Контакт-парақ: python review.py <glb> <шығыс.png> [--hide a,b] [--only a,b] [--res 420] [--views n]"""
import argparse
import subprocess
import bpy
import numpy as np
from mathutils import Vector
import studio

ap = argparse.ArgumentParser(); ap.add_argument('glb'); ap.add_argument('out'); ap.add_argument('--hide', default=''); ap.add_argument('--only', default=''); ap.add_argument('--res', type=int, default=420); ap.add_argument('--samples', type=int, default=40); ap.add_argument('--zoom', type=float, default=1); ap.add_argument('--at', default=''); ap.add_argument('--dirs', default=''); ap.add_argument('--cols', type=int, default=5); a = ap.parse_args()
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a.glb); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = a.samples; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = a.res; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .1
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = studio.image(); nt.links.new(e.outputs[0], bg.inputs[0]); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0])
# фонды камераға бейтарап қыламыз
lp = nt.nodes.new('ShaderNodeLightPath'); b2 = nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value = (.62, .64, .66, 1); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['World Output'].inputs[0])
SSS = {'enamel': (.35, (.6, .45, .3), 1.62), 'enamel_prep': (.35, (.6, .45, .3), 1.62), 'dentin': (.2, (.8, .4, .2), 1.54), 'pulp': (.5, (1, .25, .15), 1.4), 'body': (.35, (.6, .45, .3), 1.62)}
for m in bpy.data.materials:
    p = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if p and m.name.split('.')[0] in SSS: w_, r_, i_ = SSS[m.name.split('.')[0]]; p.inputs['Subsurface Weight'].default_value = w_; p.inputs['Subsurface Radius'].default_value = r_; p.inputs['Subsurface Scale'].default_value = .06; p.inputs['IOR'].default_value = i_; p.inputs['Coat Weight'].default_value = .5; p.inputs['Coat Roughness'].default_value = .06
hide, only = [set(filter(None, x.split(','))) for x in (a.hide, a.only)]; vis = []
for o in s.objects:
    if o.type != 'MESH': continue
    o.hide_render = o.name in hide or (bool(only) and o.name not in only)
    if not o.hide_render: vis.append(o)
P = np.concatenate([np.array([o.matrix_world @ Vector(c) for c in o.bound_box]) for o in vis]); c = Vector((P.min(0) + P.max(0)) / 2); r = np.linalg.norm(P.max(0) - P.min(0)) / 2 / a.zoom
if a.at: c = Vector(map(float, a.at.split(',')))
cam = bpy.data.cameras.new('c'); cam.lens = 85; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; dist = r * 1.02 * 85 / 18
D = [tuple(map(float, q.split(','))) for q in a.dirs.split(';')] if a.dirs else [(0, 1, .12), (.8, .8, .45), (1, 0, .12), (0, -1, .12), (-1, 0, .12), (-.7, .7, .9), (0, .02, 1), (.6, .8, -.7), (0, .02, -1), (-.8, -.7, .4)]
fs = []
for i, d in enumerate(D):
    d = Vector(d).normalized(); q = (-d).to_track_quat('-Z', 'Y'); co.location = c + d * dist; co.rotation_euler = q.to_euler(); mp.inputs['Rotation'].default_value = (0, 0, -q.to_euler().z)
    s.render.filepath = f'/tmp/rv_{i}_{abs(hash(a.out))}.png'; bpy.ops.render.render(write_still=True); fs.append(s.render.filepath)
subprocess.run(['montage', *fs, '-tile', f'{a.cols}x', '-geometry', '+4+4', a.out], check=True); subprocess.run(['rm', *fs])
