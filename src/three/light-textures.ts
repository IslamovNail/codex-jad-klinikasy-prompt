/** Телефонға жеңіл текстура: iPhone үлкен суреттерді видеожадқа сыйғыза алмай, модельді қап-қара етіп көрсетеді. */
import * as THREE from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { apple } from '../lib/device.ts';

export const LITE = typeof navigator !== 'undefined' && (apple() || /[?&]lite\b/.test(location.search));
/** Сурет тегімен ашу: ImageBitmap жолы iPhone-да сенімсіз. */
export const imageTags = (l: GLTFLoader) => l.register((p) => { (p as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader((p as unknown as { options: { manager: THREE.LoadingManager } }).options.manager); return { name: 'jad_image_tags' }; });
/** Әр текстураны кішірейтіп, дайын пиксельге айналдырады. Түсі 1024, қалғаны 512. */
export function shrink(root: THREE.Object3D) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true })!, done = new Map<unknown, { data: Uint8Array; width: number; height: number }>(), seen = new Set<THREE.Texture>();
  root.traverse((o) => { const m = (o as THREE.Mesh).material; for (const mat of Array.isArray(m) ? m : m ? [m] : []) for (const [k, t] of Object.entries(mat)) {
    if (!(t instanceof THREE.Texture) || seen.has(t)) continue; seen.add(t); const im = t.image as (CanvasImageSource & { width: number; height: number }) | null; if (!im?.width || t instanceof THREE.DataTexture) continue; let d = done.get(im);
    if (!d) { const q = Math.min(1, (k === 'map' ? 1024 : 512) / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * q)), h = Math.max(1, Math.round(im.height * q)); cv.width = w; cv.height = h; c.drawImage(im, 0, 0, w, h); d = { data: new Uint8Array(c.getImageData(0, 0, w, h).data.buffer), width: w, height: h }; done.set(im, d); }
    t.source = new THREE.Source(d); (t as unknown as { isDataTexture: boolean }).isDataTexture = true; t.needsUpdate = true;
  } }); cv.width = cv.height = 1;
}
