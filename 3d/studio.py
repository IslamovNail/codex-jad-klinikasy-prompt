"""Өз студиялық жарығымыз: жұмсақ жәшік шамдар салынған панорама (HDR). Сыртқы файл қолданылмайды."""
import os
import sys
import bpy
import numpy as np


def make(w=512, steel=False):
    h = w // 2; lon = (np.arange(w) + .5) / w * 2 * np.pi - np.pi; lat = np.pi / 2 - (np.arange(h) + .5) / h * np.pi; lo, la = np.meshgrid(lon, lat)
    st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    base = .34 + .30 * st(-.6, 1.3, la); img = np.stack([base * 1.0, base * 1.0, base * 1.02], -1); fl = st(-.15, -1.0, la)[..., None]; img = img * (1 - fl) + np.array([.30, .27, .24]) * fl

    if steel: img = img * np.array([.16, .17, .19]) + (.05 * st(-.05, .05, la))[..., None]  # металға қараңғы бөлме керек: жарық пен көлеңке жолақ болып түседі

    def box(clon, clat, sw, sh, col, soft=.05):
        d = (lo - clon + np.pi) % (2 * np.pi) - np.pi; m = st(sw + soft, sw - soft, np.abs(d) * np.cos(la)) * st(sh + soft, sh - soft, np.abs(la - clat)); fall = .75 + .25 * (la - clat) / sh
        return (m * fall)[..., None] * np.array(col)
    img += box(-.9, .75, .42, .34, (9, 8.7, 8.2)); img += box(1.35, .35, .16, .55, (4.2, 4.5, 5.0)); img += box(2.75, .5, .35, .22, (3.2, 3.3, 3.6)); img += box(-2.4, .1, .10, .6, (3.2, 3.0, 2.8))
    img += box(.2, 1.35, .5, .16, (3.5, 3.5, 3.5), .1); img -= box(.45, .15, .10, .5, (.22, .22, .22)); img -= box(-1.7, .05, .12, .45, (.2, .2, .2)); return np.clip(img, .02, None).astype(np.float32)


def image(path=None, steel=False):
    a = make(steel=steel); h, w, _ = a.shape; im = bpy.data.images.new('studio', w, h, float_buffer=True); im.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], -1)[::-1].ravel())
    if path: im.filepath_raw = path; im.file_format = 'HDR'; im.save()
    return im


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); image(os.path.abspath(sys.argv[1]), len(sys.argv) > 2)
