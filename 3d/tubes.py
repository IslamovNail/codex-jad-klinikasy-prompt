"""Қисық бойымен түтік: тамыр, жүйке талшығы. UV.x – жол бойымен 0..1, сигнал шейдері осыны қолданады."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
import bake as B


def tube(name, pts, r, n=12, per=.012):
    """pts – нүктелер, r – жуандық (сан не тізім), per – қадам."""
    p = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; m = max(8, int(L[-1] / per)); u = np.linspace(0, L[-1], m); c = np.stack([PchipInterpolator(L, p[:, i])(u) for i in range(3)], -1); c = np.stack([gaussian_filter(np.pad(c[:, i], 6, mode='reflect', reflect_type='odd'), 2.)[6:-6] for i in range(3)], -1)
    T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T[0], [0, 0, 1.]); N /= np.linalg.norm(N); fr = []
    for i in range(m): N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N); fr.append((N, np.cross(T[i], N)))
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); R = np.interp(u / L[-1], np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)) if np.ndim(r) else np.full(m, r); v = np.concatenate([c[i] + R[i] * (np.cos(a)[:, None] * fr[i][0] + np.sin(a)[:, None] * fr[i][1]) for i in range(m)])
    f = np.array([[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n)]); o = B.mesh(name, v, f); uv = o.data.uv_layers.new(name='UVMap'); li = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); ring = li // n; ang = (li % n) / n; uv.data.foreach_set('uv', np.c_[ring / (m - 1), ang].astype(np.float32).ravel()); return o, c
