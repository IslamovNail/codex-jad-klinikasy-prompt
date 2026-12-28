"""Атлас схемаларының суретін рендерлеуге ортақ бөлік: мм-дегі көріністі мөлдір фонды webp-ке түсіреді.
Камера ортографиялық, сондықтан кез келген нүктенің viewBox-тағы орнын at() дәл береді."""
import json
import os
import bpy
import numpy as np
from PIL import Image
from mathutils import Vector
import bake as B
import studio

OUT = os.environ.get('PLATE_OUT', 'content/images'); PX = float(os.environ.get('PLATE_PX', 3.2)); SAMPLES = int(os.environ.get('PLATE_SAMPLES', 32))
TMP = os.environ.get('BAKE_TMP', '/tmp/bake')


class Plate:
    def __init__(self, w, h, mm, centre=(0, 0, 0), view=(0, -1, .22), exposure=0.):
        """w, h – viewBox; mm – енінің миллиметрі; view – камера тұрған бағыт."""
        s = self.s = B.reset(); self.w, self.h, self.k = w, h, w / mm; s.cycles.samples = SAMPLES; s.cycles.use_denoising = True; s.cycles.max_bounces = 8
        s.render.resolution_x, s.render.resolution_y = round(w * PX), round(h * PX); s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
        s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = exposure
        wd = s.world; wd.use_nodes = True; nt = wd.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = studio.image(); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0])
        mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0])
        d = Vector(view).normalized(); q = (-d).to_track_quat('-Z', 'Y'); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(mm, mm * h / w); cam.clip_end = 1000
        co = bpy.data.objects.new('c', cam); co.location = Vector(centre) + d * 200; co.rotation_euler = q.to_euler(); s.collection.objects.link(co); s.camera = co
        mp.inputs['Rotation'].default_value = (0, 0, -q.to_euler().z); m = q.to_matrix(); self.c, self.right, self.up = Vector(centre), m.col[0], m.col[1]; self.marks = {}

    def at(self, name, *p):
        v = Vector(p) - self.c; self.marks[name] = [round(self.w / 2 + v.dot(self.right) * self.k), round(self.h / 2 - v.dot(self.up) * self.k)]

    def solid(self, name, mesh, mat, col=None, sharp=35):
        v, f = mesh
        o = B.mesh(name, v, f, {'col': np.clip(col, 0, 1)} if col is not None else None)
        if sharp: o.data.set_sharp_from_angle(angle=np.radians(sharp))
        o.data.materials.append(mat if not isinstance(mat, dict) else material(name, col is not None, **mat)); return o

    def render(self, name):
        os.makedirs(TMP, exist_ok=True); p = os.path.join(TMP, name + '.png'); self.s.render.filepath = p; bpy.ops.render.render(write_still=True)
        os.makedirs(OUT, exist_ok=True); Image.open(p).save(f'{OUT}/{name}.webp', quality=86, alpha_quality=95, method=6)
        print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'КБ', json.dumps(self.marks), flush=True)


def material(name, attr=False, color='#ffffff', rough=.4, metal=0., sss=0., radius=(.6, .4, .25), scale=.6, coat=0., ior=1.5, bump=(), alpha=1., trans=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes.new, nt.links.new; p = nt.nodes['Principled BSDF']; I = p.inputs
    if attr: a = N('ShaderNodeAttribute'); a.attribute_name = 'col'; L(a.outputs['Color'], I['Base Color'])
    else: I['Base Color'].default_value = (*B.lin(color), 1)
    I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['IOR'].default_value = ior; I['Alpha'].default_value = alpha; I['Transmission Weight'].default_value = trans
    I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = radius; I['Subsurface Scale'].default_value = scale; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08
    g = N('ShaderNodeNewGeometry'); last = None
    for sc, st in bump:
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = 4; L(g.outputs['Position'], n.inputs['Vector'])
        b = N('ShaderNodeBump'); b.inputs['Distance'].default_value = st; L(n.outputs[0], b.inputs['Height'])
        if last: L(last, b.inputs['Normal'])
        last = b.outputs[0]
    if last: L(last, I['Normal'])
    return m
