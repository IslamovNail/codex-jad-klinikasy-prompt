"""15 билеттегі материалдың суреті: қаптаманың өзіміз мүсіндеген үлгісі (фото емес). PLATE_OUT=content/bilet python bilet_packs.py [атауы ...]"""
import os
import sys
import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
import bake as B
import plate
from plate import Plate, material
from teeth import lathe, pipe

W, HH = 800, 600; FD = '/usr/share/fonts/opentype/inter/'; Mx = {}
def M(key, **k):
    if key not in Mx: Mx[key] = material(key, **k)
    return Mx[key]


plastic = lambda c, r=.32: M(f'pl{c}{r}', color=c, rough=r, coat=.25, sss=.05)
amber = lambda: M('amber', color='#6b2f08', rough=.06, coat=1., trans=.35, ior=1.5)
frost = lambda c='#eef3f3': M('fr' + c, color=c, rough=.38, sss=.5, coat=.1, trans=.15)


def art(w, h, bg, items, k=8):
    """Жапсырма: тік төртбұрыш пен мәтін. items: ('r', x0, y0, x1, y1, түс) не ('t', мәтін, x, y, биіктік, түс[, 'm'])"""
    im = Image.new('RGB', (int(w * k), int(h * k)), bg); d = ImageDraw.Draw(im)
    for q in items:
        if q[0] == 'r': d.rectangle([a * k for a in q[1:5]], fill=q[5])
        elif q[0] == 'c': d.ellipse([(q[1] - q[3]) * k, (q[2] - q[3]) * k, (q[1] + q[3]) * k, (q[2] + q[3]) * k], fill=q[4])
        else: d.text((q[2] * k, q[3] * k), q[1], font=ImageFont.truetype(FD + ('Inter-Bold.otf' if len(q) < 8 else 'Inter-Medium.otf'), int(q[4] * k)), fill=q[5], anchor=q[6] if len(q) > 6 else 'lm')
    return im


def pic(name, im, rough=.35, coat=.3):
    path = os.path.join(plate.TMP, f'lab_{name}.png'); im.save(path); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=False); p = nt.nodes['Principled BSDF']; nt.links.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; return m


def uvmesh(name, v, f, uv, mat, smooth=True):
    o = B.mesh(name, v, f, smooth=smooth); l = o.data.uv_layers.new(name='u'); l.data.foreach_set('uv', np.asarray(uv, np.float32)[np.asarray(f).ravel()].ravel()); o.data.materials.append(mat); return o


class Kit:
    def __init__(self, mm, c=(0, 0, 14), view=(.0, -1, .46)): self.p = Plate(W, HH, mm, c, view, .1); self.i = 0; self.p.s.cycles.max_bounces = 10; self.floor()

    def nm(self): self.i += 1; return f'o{self.i}'

    def floor(self):
        v = np.array([[-300, -300, 0], [300, -300, 0], [300, 300, 0], [-300, 300, 0]], float); o = B.mesh('floor', v, np.array([[0, 1, 2], [0, 2, 3]]), smooth=False); o.is_shadow_catcher = True

    def add(self, mesh, mat, at=(0, 0, 0), rz=0, ry=0, rx=0, sharp=35):
        a, b, c = np.radians([rx, ry, rz]); R = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]) @ np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]) @ np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        o = B.mesh(self.nm(), mesh[0] @ R.T + at, mesh[1]); o.data.set_sharp_from_angle(angle=np.radians(sharp)); o.data.materials.append(mat); return o

    def box(self, x, y, w, d, h, front, side='#eef1f2', rz=0, top=None):
        c, s = np.cos(np.radians(rz)), np.sin(np.radians(rz)); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); q = lambda *p: np.array(p, float) @ R.T + (x, y, 0); a, b = w / 2, d / 2; uv = [(0, 0), (1, 0), (1, 1), (0, 1)]; f = [[0, 1, 2], [0, 2, 3]]
        uvmesh(self.nm(), q((-a, -b, 0), (a, -b, 0), (a, -b, h), (-a, -b, h)), f, uv, pic(self.nm() + 'f', front), False); sd = plastic(side, .5)
        for p4 in ([(a, -b, 0), (a, b, 0), (a, b, h), (a, -b, h)], [(-a, b, 0), (-a, -b, 0), (-a, -b, h), (-a, b, h)], [(a, b, 0), (-a, b, 0), (-a, b, h), (a, b, h)], [(-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)]): o = B.mesh(self.nm(), q(*p4), np.array(f), smooth=False); o.data.materials.append(plastic(top, .5) if top and p4[0][2] == h else sd)

    def label(self, x, y, r, z0, z1, im, arc=150, turn=0):
        n = 60; a = np.radians(np.linspace(-90 - arc / 2, -90 + arc / 2, n) + turn); v = np.concatenate([np.stack([x + r * np.cos(a), y + r * np.sin(a), np.full(n, z)], -1) for z in (z0, z1)]); u = np.linspace(0, 1, n); uv = np.concatenate([np.stack([u, np.full(n, t)], -1) for t in (0, 1)]); i = np.arange(n - 1); uvmesh(self.nm(), v, np.concatenate([np.stack([i, i + 1, i + 1 + n], -1), np.stack([i, i + 1 + n, i + n], -1)]), uv, pic(self.nm() + 'l', im))

    def cap(self, x, y, r, z0, z1, mat, ribs=40):
        n = 160; a = np.linspace(0, 2 * np.pi, n, endpoint=False); k = 1 + .018 * np.sign(np.sin(a * ribs)); prof = [(0, z0), (r * .97, z0), (r, z0 + .4), (r, z1 - .9), (r * .95, z1 - .2), (r * .88, z1), (0, z1)]; v, f = lathe(prof, n); m = len(prof); g = np.tile(k, m).reshape(m, n); g[[0, 5, 6]] = 1; v = v * np.stack([g.ravel(), g.ravel(), np.ones(m * n)], -1); self.add((v, f), mat, (x, y, 0), sharp=50)

    def jar(self, x, y, r, h, mat, capc, im, caph=None, arc=160, z=(.12, .74), wide=1.04):
        ch = caph or h * .2; b = h - ch; self.add(lathe([(0, 0), (r * .9, 0), (r, r * .12), (r, b - r * .28), (r * .93, b - r * .08), (r * .80, b), (r * .80, b + 1), (0, b + 1)]), mat, (x, y, 0), sharp=60); self.cap(x, y, r * wide, b + .3, h, plastic(capc)); self.label(x, y, r + .06, b * z[0], b * z[1] + b * .1, im, arc)

    def drop(self, x, y, r, h, mat, capc, im, arc=160):
        b = h * .62; self.add(lathe([(0, 0), (r * .9, 0), (r, r * .15), (r, b - r * .5), (r * .85, b - r * .15), (r * .45, b), (r * .42, b + 1.4), (0, b + 1.4)]), mat, (x, y, 0), sharp=60); self.cap(x, y, r * .56, b + 1.2, b + 1.2 + h * .16, plastic(capc), 24); self.add(lathe([(0, b + h * .17), (r * .40, b + h * .17), (r * .22, h - .8), (r * .14, h), (0, h)]), plastic(capc), (x, y, 0)); self.label(x, y, r + .05, b * .12, b * .78, im, arc)

    def syringe(self, x, y, l, r, barrel, plunger, rz=0, band=None, z=None, up=False, cap='#1c1f21'):
        """Шприц: ұшы +x жағында."""
        z = r * 1.25 if z is None else z; k = dict(at=(x, y, z), rz=rz, ry=90 if not up else 0); a = l * .55
        self.add(lathe([(0, 0), (r, 0), (r, a - r * .6), (r * .7, a), (r * .45, a + r * .3), (0, a + r * .3)]), plastic(barrel, .25), **k); self.add(lathe([(0, a - r * .2), (r * .82, a - r * .2), (r * .78, a + r * 1.5), (r * .5, a + r * 2), (0, a + r * 2)]), plastic(cap), **k)
        self.add(lathe([(0, -.5), (r * 1.55, -.5), (r * 1.55, .5), (0, .5)]), plastic(plunger), **k); self.add(lathe([(0, -l * .36), (r * .62, -l * .36), (r * .62, 0), (0, 0)]), plastic(plunger), **k); self.add(lathe([(0, -l * .39), (r * 1.25, -l * .39), (r * 1.25, -l * .36), (0, -l * .36)]), plastic(plunger), **k)
        if band: self.add(lathe([(r * 1.012, a * .22), (r * 1.014, a * .22), (r * 1.014, a * .72), (r * 1.012, a * .72)]), plastic(band, .4), **k)

    def tube(self, x, y, l, r, c, capc, rz=0, im=None):
        n, m = 48, 30; t = np.linspace(0, 1, m); a = np.linspace(0, 2 * np.pi, n, endpoint=False); w = r * (1 + .35 * (1 - t)); th = r * (.10 + .90 * np.clip(t * 1.5, 0, 1) ** .7); v = np.stack([np.outer(t * l, np.ones(n)), np.outer(w, np.cos(a)), np.outer(th, np.sin(a)) + (r * .1 + th - 0)[:, None] * .98], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij'); q = (j + 1) % n; f = np.concatenate([np.stack([i * n + j, i * n + q, (i + 1) * n + q], -1).reshape(-1, 3), np.stack([i * n + j, (i + 1) * n + q, (i + 1) * n + j], -1).reshape(-1, 3)])
        self.add((v, f), plastic(c, .28), (x, y, 0), rz); cx = np.array([l, 0, r * 1.08]); c_, s_ = np.cos(np.radians(rz)), np.sin(np.radians(rz)); p = (x + cx[0] * c_, y + cx[0] * s_, cx[2]); self.add(lathe([(0, -.1), (r, -.1), (r * .7, r * .35), (r * .45, r * .5), (0, r * .5)]), plastic(c, .28), p, rz, 90); self.add(lathe([(0, r * .4), (r * .62, r * .4), (r * .55, r * 1.7), (0, r * 1.7)]), plastic(capc), p, rz, 90)
        if im is not None: s = np.linspace(.28, .82, 14); b = np.radians(np.linspace(150, 30, 16)); ww, tt = np.interp(s, t, w), np.interp(s, t, th); vv = np.stack([np.outer(s * l, np.ones(16)), np.outer(ww * 1.02, np.cos(b)), np.outer(tt * 1.02, np.sin(b)) + (r * .1 + tt)[:, None] * .98 + .05], -1).reshape(-1, 3); R = np.array([[c_, -s_, 0], [s_, c_, 0], [0, 0, 1]]); uv = np.stack([np.outer((s - s[0]) / (s[-1] - s[0]), np.ones(16)), np.outer(np.ones(14), np.linspace(1, 0, 16))], -1).reshape(-1, 2); i, j = np.meshgrid(np.arange(13), np.arange(15), indexing='ij'); k = (i * 16 + j).ravel(); uvmesh(self.nm(), vv @ R.T + (x, y, 0), np.concatenate([np.stack([k, k + 17, k + 1], -1), np.stack([k, k + 16, k + 17], -1)]), uv, pic(self.nm() + 't', im))

    def spoon(self, x, y, l, c, rz=0):
        t = np.linspace(0, 1, 40); self.add(pipe(np.stack([t * l, 0 * t, 1.1 + 0 * t], -1), 1.5 + 0 * t, 20, (1, .5)), plastic(c, .2), (x, y, 0), rz)
        for q in (0, l): self.add(lathe([(0, .3), (1.6, .3), (2.9, 2.3), (2.6, 2.3), (1.3, .8), (0, .8)], 48), plastic(c, .2), (x + q * np.cos(np.radians(rz)), y + q * np.sin(np.radians(rz)), 0))

    def pad(self, x, y, w, d, h=3, rz=0, c='#fbfaf5'): self.box(x, y, w, d, h, art(w, h, '#d8d2c2', []), '#e4dfd2', rz, c)

    def puck(self, x, y, r, h, c, im, tilt=58, z=None):
        """Жапсырмасы көрінетін жалпақ банка, сәл қисайып тұр."""
        a = np.radians(tilt); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); z0 = r * np.sin(a) + .2 if z is None else z; self.add(lathe([(0, -h), (r * .97, -h), (r, -h + .6), (r, -.6), (r * .97, 0), (0, 0)]), plastic(c), (x, y, z0), rx=tilt); n = 80; t = np.linspace(0, 2 * np.pi, n, endpoint=False); q = r * .9; v = np.concatenate([[[0, 0, .08]], np.stack([q * np.cos(t), q * np.sin(t), np.full(n, .08)], -1)]); uv = np.concatenate([[[.5, .5]], np.stack([.5 + .5 * np.cos(t), .5 + .5 * np.sin(t)], -1)]); i = np.arange(n); uvmesh(self.nm(), v @ R.T + (x, y, z0), np.stack([0 * i, i + 1, (i + 1) % n + 1], -1), uv, pic(self.nm() + 'p', im))

    def save(self, name):
        self.p.render('m_' + name); im = Image.open(os.path.join(plate.TMP, f'm_{name}.png')).convert('RGBA'); w, h = im.size; g = np.linspace(0, 1, h)[:, None, None]; bg = np.array([240, 244, 244]) * (1 - g) + np.array([205, 214, 214]) * g; bg = Image.fromarray(np.broadcast_to(bg, (h, w, 3)).astype(np.uint8)).convert('RGBA'); bg.alpha_composite(im); ImageEnhance.Color(ImageEnhance.Contrast(bg.convert('RGB')).enhance(1.16)).enhance(1.3).save(f'{plate.OUT}/{name}.webp', quality=86, method=6)


WT, INK = '#ffffff', '#1b2226'
def lines(x, y, w, n, dy=1.5, c='#aab3b6'): return [('r', x, y + i * dy, x + w * (1 if i % 3 else .8), y + i * dy + .45, c) for i in range(n)]
def simple(w, h, bg, t, c=WT, s=3.4, sub=None, band=None): return art(w, h, bg, ([('r', 0, h * .55, w, h, band)] if band else []) + [('t', t, w / 2, h * (.32 if sub or band else .5), s, c, 'mm')] + ([('t', sub, w / 2, h * .74, s * .62, c if not band else WT, 'mm')] if sub else []))


def adhesor():
    k = Kit(80, (0, 0, 18)); L = lambda a, b: art(34, 20, '#f4eef5', [('r', 0, 0, 34, 9, '#7b1f7a'), ('t', 'Adhesor', 17, 4.6, 5, WT, 'mm'), ('t', a, 17, 12.4, 3, INK, 'mm'), ('t', b, 17, 16.6, 2.6, '#7b1f7a', 'mm')])
    k.drop(-15, 2, 9, 42, frost(), '#f7f8f8', L('LIQUID', 'сұйық')); k.jar(11, 0, 12, 43, amber(), '#fafafa', L('POWDER', 'ұнтақ'), 9); k.spoon(-15, -17, 34, '#1d6fd6', -8); k.save('adhesor')
def alpha():
    k = Kit(122, (3, 0, 24)); k.box(6, 26, 74, 16, 56, art(74, 56, '#f6f8fa', [('r', 0, 0, 74, 10, '#2b86cc'), ('t', 'alpha-dent', 5, 5, 5, WT), ('t', 'SELF CURE', 5, 18, 6, '#1d3f63'), ('t', 'COMPOSITE', 5, 26, 6, '#1d3f63'), ('r', 0, 48, 74, 56, '#e8801c')]))
    D = lambda c, t: art(40, 40, c, [('t', 'alpha-dent', 20, 9, 4, WT, 'mm'), ('r', 3, 13, 37, 23, WT), ('t', 'Composite', 20, 18, 5.8, c, 'mm'), ('t', t, 20, 28, 4.6, WT, 'mm'), ('t', 'PASTE', 20, 33.4, 3.4, WT, 'mm')])
    k.puck(-33, -4, 16.5, 9, '#f4f6f6', D('#e36a0c', 'CATALYST')); k.puck(0, -9, 16.5, 9, '#f4f6f6', D('#1277bd', 'BASE'))
    for x, t, c in ((24, 'BOND A', '#1277bd'), (36, 'BOND B', '#1277bd'), (48, 'ETCH', '#4c9b3f')): k.drop(x, 0, 5, 27, frost(), c if t != 'ETCH' else '#f7f8f8', simple(14, 11, WT, t, c, 2.7))
    k.save('alpha')
def z550():
    k = Kit(120, (0, 0, 24)); k.box(4, 24, 76, 14, 56, art(76, 56, '#fbfbfa', [('t', '3M ESPE', 5, 7, 4.4, '#d3202a'), ('t', 'Filtek™ Z550', 5, 16, 8, INK), ('t', 'Nano Hybrid Universal Restorative', 5, 23, 3.2, '#4b565b'), ('r', 0, 48, 76, 56, '#5a666c')] + lines(5, 28, 40, 11)))
    for i, x in enumerate((-37, -19, -1, 17, 35)): k.syringe(x, -11, 27, 2.6, '#1d2022', '#e8641b' if i else '#b9c2c5', -28, '#f5f5f3')
    k.jar(-42, 6, 5, 20, plastic('#d4560f', .2), '#1c1f21', simple(13, 8, '#1c1f21', 'BOND', WT, 3), 6); k.save('z550')
def ketac():
    k = Kit(92, (0, 0, 21)); L = lambda t: art(32, 22, '#fdfdfd', [('r', 0, 0, 32, 7, '#1b63a8'), ('t', '3M ESPE', 2, 3.6, 3.4, WT), ('t', 'Ketac™ Molar', 2, 11, 4, INK), ('t', 'Easymix', 2, 15.4, 3.4, '#1b63a8'), ('t', t, 2, 19.6, 2.6, '#4b565b')])
    k.pad(6, -6, 60, 34, 5, 6); k.jar(-14, 14, 11.5, 45, amber(), '#fafafa', L('powder / ұнтақ'), 10); k.drop(13, 14, 9, 44, frost('#e4f0ee'), '#2a92dc', L('liquid / сұйық')); t = np.linspace(0, 1, 30); k.add(pipe(np.stack([-6 + 34 * t, -14 + 7 * t, 6.6 + 0 * t], -1), 1.3 + 1.6 * t ** 4, 20, (1, .5)), plastic('#2a92dc', .2)); k.save('ketac')
def dentin():
    k = Kit(96, (0, 0, 18)); k.box(-20, 8, 42, 24, 42, art(42, 42, '#f7f9fa', [('r', 0, 0, 42, 12, '#2f8fd6'), ('t', 'ДЕНТИН-', 21, 19, 6.4, INK, 'mm'), ('t', 'ПОРОШОК', 21, 26, 6.4, INK, 'mm'), ('r', 0, 31, 42, 42, '#2f8fd6'), ('t', '80 г', 34, 36.6, 5, WT, 'mm')] + lines(4, 3, 24, 4, 1.7, '#d5e8f7')), '#dce9f3', 14)
    k.jar(20, 0, 17, 38, plastic('#f7f7f5', .4), '#fcfcfb', art(60, 24, '#eaf3fa', [('r', 0, 0, 60, 3, '#2f8fd6'), ('r', 0, 21, 60, 24, '#2f8fd6'), ('t', 'ДЕНТИН-ПОРОШОК', 30, 9.4, 5.2, INK, 'mm'), ('t', '80 г', 30, 16, 4.4, '#1d6fb0', 'mm')]), 10); k.save('dentin')
def life():
    k = Kit(108, (0, 0, 21)); k.box(0, 20, 66, 12, 48, art(66, 48, '#f5f5f0', [('r', 0, 0, 66, 7, '#176d63'), ('t', 'Life', 33, 17, 12, INK, 'mm'), ('t', 'Regular Set', 33, 25.4, 4.4, '#4b565b', 'mm'), ('r', 0, 30, 66, 48, '#189cb8'), ('t', 'Kerr', 12, 39, 7, WT, 'mm')] + lines(30, 34, 30, 7, 1.7, '#8fd4e2')))
    k.pad(-26, -9, 22, 18, 3.4, 12); k.tube(-4, -4, 23, 4.4, '#17191b', '#101213', -12, art(22, 10, '#1593ad', [('t', 'Life  Catalyst', 11, 5, 3, WT, 'mm')])); k.tube(3, -17, 25, 4.4, '#f8f8f6', '#fafafa', -8, art(22, 10, '#1593ad', [('t', 'Life  Base', 11, 5, 3.4, WT, 'mm')])); k.save('life')
def etch():
    k = Kit(98, (6, 0, 9), (0, -1, .9)); r = 7.4; at = (28, 0, r * 1.02); g = dict(at=at, rz=180 + 9, ry=90); k.add(lathe([(0, -13), (r * .82, -13), (r * .82, 40), (0, 40)]), plastic('#1a2fa0', .12), **g); k.add(lathe([(r, 0), (r, 41), (r * .8, 44), (r * .35, 46), (0, 46)]), M('clear', color='#dfe8f4', rough=.05, trans=.92, ior=1.3, coat=1.), **g); k.add(lathe([(0, 44), (r * .42, 44), (r * .36, 53), (0, 53)]), plastic('#14217a', .2), **g); k.add(lathe([(0, -1), (r * 1.4, -1), (r * 1.4, 1), (0, 1)]), plastic('#dfe6ee', .2), **g); k.add(lathe([(0, -16), (r * 1.15, -16), (r * 1.15, -13), (0, -13)]), plastic('#1a2fa0', .2), **g)
    n = 40; a = np.radians(np.linspace(-82, 82, n)); u = np.linspace(0, 1, n); xs = np.array([6., 37.]); c, s = np.cos(np.radians(9)), np.sin(np.radians(9)); v = np.concatenate([np.stack([np.full(n, -(37 if q == 0 else 6)), -(r + .1) * np.sin(a) * 1., (r + .1) * np.cos(a)], -1) for q in (0, 1)]); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); uv = np.concatenate([np.stack([np.full(n, float(q)), 1 - u], -1) for q in (0, 1)]); i = np.arange(n - 1); uvmesh(k.nm(), v @ R.T + at, np.concatenate([np.stack([i, i + n, i + 1 + n], -1), np.stack([i, i + 1 + n, i + 1], -1)]), uv, pic(k.nm() + 'e', art(42, 28, '#f3f6fa', [('t', '37% phosphoric acid', 21, 9, 3.7, '#1a2fa0', 'mm'), ('t', 'ETCHANT', 21, 15, 6.4, INK, 'mm'), ('t', 'GEL', 21, 20.6, 5, INK, 'mm')])))
    for i, (x, y, q) in enumerate(((-20, -15, 12), (-6, -18, -6), (9, -16, 20))): k.add(lathe([(0, 0), (2.1, 0), (2.1, 4), (1.2, 5.2), (0, 5.2)]), plastic('#2b63d9'), (x, y, 2.1), q, 90); k.add(lathe([(0, 5), (.45, 5), (.4, 13), (0, 13)]), M('st', color='#c9ced2', rough=.2, metal=1.), (x, y, 2.1), q, 90)
    k.save('etch')
def tempit():
    k = Kit(86, (0, 0, 24), (0, -1, .28))
    for x, c, t in ((-27, '#f5c400', 'Temp-it'), (-14, '#f5c400', 'Temp-it'), (7, '#1f95dd', 'Temp-it blu'), (20, '#1f95dd', 'Temp-it blu')): upright(k, x, c, t)
    k.save('tempit')
def upright(k, x, c, t):
    r = 4; pl = plastic(c, .22); g = dict(at=(x, 0, 0)); k.add(lathe([(0, 0), (6, 0), (6, 1), (3.2, 5), (2.6, 7), (0, 7)]), plastic('#15181a'), **g); k.add(lathe([(0, 7), (2.4, 7), (r, 9.5), (r, 32), (0, 32)]), pl, **g); k.add(lathe([(0, 32), (6.6, 32), (6.6, 33.4), (0, 33.4)]), pl, **g); k.add(lathe([(0, 33), (2.2, 33), (2.2, 48), (0, 48)]), pl, **g); k.add(lathe([(0, 48), (5.2, 48), (5.2, 49.4), (0, 49.4)]), pl, **g)
    im = art(20, 9, '#15181a', [('t', t, 10, 4.6, 3.3 if len(t) > 8 else 4.2, c, 'mm')]).rotate(90, expand=True); k.label(x, 0, r + .06, 11, 29, im, 150)
def bond():
    k = Kit(72, (0, 0, 20)); r = 9.5; k.add(lathe([(0, 0), (r * .92, 0), (r, 1), (r, 23), (r * .85, 26), (r * .5, 27.5), (0, 27.5)]), plastic('#c94d0c', .12), sharp=60); k.cap(0, 0, r * .62, 27, 31, plastic('#17191b'), 30); k.add(lathe([(0, 31), (r * .56, 31), (r * .5, 38), (r * .3, 43), (0, 43.5)]), plastic('#f07a1a', .22)); k.label(0, 0, r + .06, 4, 22, art(30, 20, '#17191b', [('t', '3M ESPE', 3, 3.4, 3.2, '#ff5a4d'), ('t', 'Adper™', 3, 8, 3.8, '#f58a34'), ('t', 'Single Bond 2', 3, 12.4, 3.3, '#f58a34'), ('t', 'Adhesive', 3, 16.8, 3, WT)]), 165); k.save('bond')
def flow():
    k = Kit(110, (0, 0, 19)); k.box(-6, 24, 72, 12, 44, art(72, 44, '#9fd3da', [('r', 0, 0, 72, 9, '#2f8c98'), ('t', 'Megafill Flow', 36, 20, 9, '#0f4f5a', 'mm'), ('t', 'сұйық композит', 36, 28, 4, '#0f4f5a', 'mm'), ('r', 0, 35, 72, 44, '#d8eef1')]), '#bfe2e6', 4)
    for i in range(4): k.syringe(-34 + i * 16, -7 - i * 1.5, 29, 2, '#15181a', '#15181a', -24, '#1fb0bd', cap='#1fb0bd')
    k.jar(38, 10, 5, 19, plastic('#17191b', .15), '#17191b', simple(13, 8, '#f07a1a', 'BOND', WT, 3), 6); k.pad(37, -10, 20, 16, 3, -8); k.save('flow')
def evicrol():
    k = Kit(114, (0, 0, 24)); k.box(2, 24, 62, 14, 56, art(62, 47, '#f8f9f9', [('r', 0, 0, 62, 5, '#f0c419'), ('r', 0, 13, 62, 27, '#1f3f9b'), ('t', 'EVICROL', 31, 20.2, 10, WT, 'mm'), ('t', 'композит, химиялық қатаю', 31, 32, 3.6, '#1f3f9b', 'mm'), ('r', 0, 41, 62, 47, '#f0c419')]))
    L = lambda t: simple(22, 9, WT, 'Evicrol', '#1f3f9b', 4, t)
    k.jar(-28, -2, 8, 17, plastic('#fafafa', .3), '#c81f2d', L('ұнтақ'), 6); k.jar(-11, -11, 8, 17, plastic('#fafafa', .3), '#c81f2d', L('ұнтақ'), 6); k.drop(7, -8, 6, 24, frost(), '#f7f8f8', L('сұйық')); k.drop(22, -4, 6, 24, amber(), '#17191b', L('сұйық')); k.save('evicrol')
def charisma():
    k = Kit(112, (0, 0, 19), (0, -1, .7)); k.box(0, 14, 84, 8, 52, art(84, 52, '#f7f8f8', [('r', 0, 0, 30, 9, '#d01f2c'), ('t', 'Charisma® PPF', 5, 19, 8, INK), ('t', 'химиялық композит, паста-паста', 5, 28, 3.6, '#4b565b'), ('r', 0, 49, 84, 52, '#d01f2c')]), '#3b4246'); k.pad(0, -14, 88, 42, 3, 0, '#e8edef')
    D = lambda t: art(36, 36, '#fbfbfb', [('c', 18, 18, 17.6, INK), ('c', 18, 18, 15.6, '#fbfbfb'), ('r', 4, 9, 32, 15, '#d01f2c'), ('t', 'Charisma', 18, 12.1, 4.6, WT, 'mm'), ('t', t, 18, 21.5, 7, INK, 'mm'), ('t', 'PASTE', 18, 28, 3.6, INK, 'mm')])
    k.puck(-28, -16, 14, 8, '#fbfbfb', D('BASE'), 24, 13); k.puck(28, -16, 14, 8, '#fbfbfb', D('CAT.'), 24, 13); k.jar(-6, -9, 4.6, 22, plastic('#f7f7f7', .2), '#17191b', simple(12, 7, '#d01f2c', 'BOND', WT, 2.8), 6); k.jar(6, -9, 4.6, 22, plastic('#17191b', .2), '#17191b', simple(12, 7, WT, 'BOND', INK, 2.8), 6); k.syringe(-9, -25, 26, 2.2, '#f1f4f5', '#f1f4f5', 0, '#d01f2c', 6, cap='#1f55c9'); k.save('charisma')
def megacem():
    k = Kit(98, (3, 0, 19)); k.jar(-13, 6, 13, 44, frost('#f4f3ee'), '#f2d9d2', art(38, 26, '#fdf6f1', [('r', 0, 4, 38, 15, '#d8371b'), ('t', 'Megacem', 19, 9.6, 6.8, WT, 'mm'), ('r', 0, 15, 38, 21, '#ee7b3b'), ('t', 'Aqua Set', 19, 18.1, 4.6, WT, 'mm'), ('t', 'ұнтақ', 19, 23.6, 3, INK, 'mm')]), 10); k.drop(17, 8, 8.5, 41, frost(), '#f9fafa', simple(26, 14, '#e8f3fb', 'СУ', '#1d6fb0', 6, 'бос құты')); k.pad(2, -15, 32, 18, 3, -10); k.spoon(20, -16, 20, '#dfe7ea', 14); k.save('megacem')
def ultimate():
    k = Kit(116, (0, 0, 21)); k.box(-10, 26, 76, 12, 50, art(76, 50, '#fafbfc', [('t', '3M ESPE', 5, 7, 4.4, '#d3202a'), ('t', 'Filtek™ Ultimate', 5, 15.6, 7.6, '#1b4fa6'), ('r', 0, 23, 76, 43, '#cfe3f6'), ('t', 'НАНО', 38, 33, 11, '#1b4fa6', 'mm'), ('r', 0, 45, 76, 50, '#1b4fa6')]))
    seg = art(40, 40, '#f4f8fc', [('c', 20, 20, 19.4, '#2d82d6'), ('c', 20, 20, 13, '#f4f8fc'), ('t', '3M ESPE', 20, 17.5, 4, '#d3202a', 'mm'), ('t', 'реңк шеңбері', 20, 22.6, 3, '#1b4fa6', 'mm')]); k.puck(38, 12, 15, 3, '#e9f1f8', seg, 74)
    for i in range(6): k.syringe(-42 + i * 14, -8 - (i % 2) * 6, 27, 2.6, '#1b4fa6' if i < 3 else '#7dbdeb', '#1b4fa6' if i < 3 else '#7dbdeb', -26, '#17191b')
    k.save('ultimate')
def vitremer():
    k = Kit(114, (0, 0, 23)); k.box(0, 24, 80, 12, 56, art(80, 56, '#f6f9f8', [('t', '3M ESPE', 5, 7, 4.2, '#d3202a'), ('r', 0, 12, 80, 27, '#2a8f86'), ('t', 'Vitremer™', 40, 19.6, 10, WT, 'mm'), ('t', 'Tri-Cure Glass Ionomer System', 40, 33, 3.8, '#1f6b64', 'mm'), ('r', 0, 52, 80, 56, '#2a8f86')]))
    for i in range(6): k.jar(-35 + i * 10.5, 2, 4.6, 19, amber(), '#4cc4d0', simple(12, 7, WT, 'ABCDEF'[i] + str(2 + i % 3), '#1f6b64', 3.6), 6)
    for x, t, c in ((-30, 'PRIMER', '#17191b'), (-15, 'LIQUID', '#17191b'), (0, 'GLOSS', '#4cc4d0')): k.jar(x, -13, 5.4, 18, plastic('#20272a', .15), c, simple(14, 7, WT, t, INK, 2.8), 6)
    k.pad(27, -13, 28, 16, 3, -8); k.save('vitremer')


for n in sys.argv[1:] or 'adhesor alpha z550 ketac dentin life etch tempit bond flow evicrol charisma megacem ultimate vitremer'.split(): Mx.clear(); globals()[n]()
