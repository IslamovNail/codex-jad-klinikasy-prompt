/** Ағза модельдері (Z-Anatomy, CC BY-SA 4.0): бөліктері бөлек тор, қимылы шейдермен беріледі. */
import * as THREE from 'three';
import type { ModelInfo } from '../talk/script.ts';
import { dress, newUni, Scenery, V, ease, rng, type Look } from './sets.ts';
import { Viewer } from './viewer.ts';

type Mode = 'rigid' | 'soft' | 'under' | null;
/** Төменгі жақпен бірге қозғалатын бөліктер: rigid – тұтас, soft – төменгі ұшы, under – жоғарғы ұшы. */
const JAW: Record<string, Mode> = { mandible: 'rigid', lower_teeth: 'rigid', lower_incisors: 'rigid', lower_canines: 'rigid', lower_premolars: 'rigid', lower_molars: 'rigid', lower_gingiva: 'rigid', masseter: 'soft', medial_pterygoid: 'soft', temporalis: 'soft', buccinator: 'soft', orbicularis: 'soft', mimic: 'soft', suprahyoid: 'under', inferior_alveolar: 'soft', mental: 'rigid' };
/** Ағынның жолы: бөліктер ретімен өтеді. */
const FLOW: Record<string, { path: string[]; color: number }[]> = {
  heart: [{ path: ['vena_cava', 'right_atrium', 'tricuspid', 'right_ventricle', 'pulmonary_valve', 'pulmonary_trunk'], color: 0x3f5fd0 }, { path: ['pulmonary_veins', 'left_atrium', 'mitral', 'left_ventricle', 'aortic_valve', 'aorta'], color: 0xf0402f }],
  lungs: [{ path: ['larynx', 'trachea', 'bronchi', 'right_upper'], color: 0x9fe0ff }, { path: ['larynx', 'trachea', 'bronchi', 'left_upper'], color: 0x9fe0ff }, { path: ['trachea', 'bronchi', 'right_lower'], color: 0x9fe0ff }, { path: ['trachea', 'bronchi', 'left_lower'], color: 0x9fe0ff }],
  digestive: [{ path: ['tongue', 'oesophagus', 'stomach', 'duodenum', 'small', 'appendix', 'colon'], color: 0xffd27a }],
  kidneys: [{ path: ['artery', 'kidney:l', 'pelvis:l', 'ureter:l', 'bladder'], color: 0xffd86a }, { path: ['artery', 'kidney:r', 'pelvis:r', 'ureter:r', 'bladder'], color: 0xffd86a }],
};
const SOLID = new Set(['skull', 'mandible', 'skeleton', 'maxilla']);

export class AnatSet extends Scenery {
  info: ModelInfo; private u = { uBeat: { value: 0 }, uBeat2: { value: 0 }, uJaw: { value: 0 }, uHin: { value: V(0, 0, 0) }, uY: { value: V(0, 1, 0) }, uSig: { value: 0 } }; private flows: { im: THREE.InstancedMesh; curve: THREE.CatmullRomCurve3; off: number[] }[] = []; private far = new Map<string, THREE.Vector3>(); private o = new THREE.Object3D(); private hidden = new Map<string, Look>();
  constructor(hi: boolean, info: ModelInfo) { super(hi); this.info = info; }
  async load(progress: (p: number) => void) {
    const b = this.info.build as { home?: [number, number, number]; ghost?: string[] }, g = (await Viewer.gltf(`models/${this.info.id}.glb`, progress, 720000)).scene, has = (c: string) => this.info.clips.some((x) => x.id === c); this.back('#6b7d86', '#3d4e57', '#1b252b');
    const jaw = has('open') ? (g.getObjectByName('mandible') as THREE.Mesh) : null; if (jaw) this.hinge(jaw);
    this.info.parts.forEach((p, i) => {
      if (!g.getObjectByName(p.id)) { console.warn(`${this.info.id}: ${p.id} жоқ`); return; } const u = newUni(), mode = jaw ? JAW[p.id] ?? null : null, sig = has('signal') && /nerve|ophthalmic|maxillary$|mandibular|alveolar|mental|lingual|trigeminal|optic|cochlea/.test(p.id); const uni: Record<string, { value: unknown }> = {}; let vert = '', head = '', emit = '', key = 'an';
      if (has('beat') || has('breathe')) { const k = has('breathe') ? 'uBeat' : /atrium|vena|veins/.test(p.id) ? 'uBeat2' : 'uBeat', amp = has('breathe') ? (/lobe|upper|lower|middle/.test(p.id) ? .035 : p.id === 'diaphragm' ? 0 : .004) : /ventricle|atrium|coronary|cardiac/.test(p.id) ? -.03 : .008; uni[k] = this.u[k]; vert = p.id === 'diaphragm' ? `transformed.y -= ${k} * .07;` : `transformed += normal * ${k} * ${amp.toFixed(4)};${has('breathe') && amp > .01 ? ` transformed.y -= ${k} * .05 * smoothstep(.6, -.6, position.y);` : ''}`; key = `an-${k}-${amp}-${p.id === 'diaphragm'}`; }
      if (mode) { Object.assign(uni, { uJaw: this.u.uJaw, uHin: this.u.uHin, uY: this.u.uY }); const w = mode === 'rigid' ? '1.' : mode === 'soft' ? 'smoothstep(uY.y, uY.x, position.y)' : 'smoothstep(uY.x - .22, uY.x + .02, position.y)'; vert = `{ float a_ = uJaw * ${w}; vec3 q_ = transformed - uHin; float c_ = cos(a_), s_ = sin(a_); transformed = uHin + vec3(q_.x, c_ * q_.y - s_ * q_.z, s_ * q_.y + c_ * q_.z) + vec3(0., -.03, .06) * a_; }`; key = `an-jaw-${mode}`; }
      if (sig) { uni.uSig = this.u.uSig; head = ''; emit = '{ float d_ = fract(length(vO) * 1.1 + uTime * .55); totalEmissiveRadiance += vec3(1., .85, .4) * uSig * exp(-pow((d_ - .5) * 9., 2.)) * 1.7; }'; key += '-sig'; }
      const m = this.mesh(g, p.id, u, { key, uni: uni as never, vert, head, emit }, { color: 0xffffff, roughness: SOLID.has(p.id) ? .62 : .42, clearcoat: SOLID.has(p.id) || /teeth|molar|canine|incisor/.test(p.id) ? .2 : .5, clearcoatRoughness: .3, side: THREE.DoubleSide }, 2 + (i % 5)); if (mode) m.frustumCulled = false; this.part(p.id, [m], u, 2 + (i % 5), b.ghost?.includes(p.id) ? 'ghost' : p.off ? 'hide' : 'show');
    });
    const box = new THREE.Box3(); for (const p of this.parts.values()) box.expandByObject(p.objs[0]); const s = box.getBoundingSphere(new THREE.Sphere()), size = box.getSize(V(0, 0, 0)); this.center.copy(s.center); this.radius = Math.max(size.x, size.y, size.z) * .56; this.near = .16; if (b.home) this.home = b.home; this.hand = this.home[0] < 0 ? -1 : 1; this.ambient = .62; this.key.intensity = 2.1;
    for (const p of this.parts.values()) { const d = p.c.clone().sub(this.center); if (d.length() < .02) d.set(0, 0, .05); this.far.set(p.id, d.multiplyScalar(.85)); } for (const c of this.info.clips) this.clip(c.id, c.loop); if (has('flow')) this.pipes(); this.key.castShadow = this.hi; Object.assign(this.key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .3, far: 9 }); this.key.shadow.mapSize.setScalar(1024); this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .014;
  }
  /** Самай-жақ буынының орны: төменгі жақтың артқы-жоғарғы ұшы. */
  private hinge(m: THREE.Mesh) {
    m.updateMatrix(); const a = m.geometry.getAttribute('position'), v = V(0, 0, 0), L: THREE.Vector3[] = []; for (let i = 0; i < a.count; i += 2) L.push(v.fromBufferAttribute(a, i).applyMatrix4(m.matrix).clone()); const ys = L.map((p) => p.y).sort((x, y) => x - y), top = ys[Math.floor(ys.length * .985)], low = ys[0], hi = L.filter((p) => p.y > top - (top - low) * .12), z = Math.min(...hi.map((p) => p.z)); this.u.uHin.value.set(0, top - (top - low) * .06, z + .03); this.u.uY.value.set(low + (top - low) * .3, top + .02, 0);
  }
  /** Ағын жолдары бөліктердің ішімен өтеді. */
  private pipes() {
    const mid = (id: string): THREE.Vector3[] => { const [k, side] = id.split(':'), p = this.parts.get(k); if (!p) return []; const a = (p.objs[0] as THREE.Mesh).geometry.getAttribute('position'), L: THREE.Vector3[] = []; for (let i = 0; i < a.count; i += 3) { const v = V(0, 0, 0).fromBufferAttribute(a, i); if (!side || (side === 'l') === v.x > this.center.x) L.push(v); } const b = new THREE.Box3().setFromPoints(L), s = b.getSize(V(0, 0, 0)), n = Math.max(s.x, s.y, s.z) > 2.2 * Math.min(s.x, s.y, s.z) ? 4 : 1; if (n === 1) return [b.getCenter(V(0, 0, 0))]; const ax = s.y >= s.x && s.y >= s.z ? 'y' : s.x >= s.z ? 'x' : 'z', bins: THREE.Vector3[][] = Array.from({ length: n }, () => []); for (const v of L) bins[Math.min(n - 1, Math.floor(((v[ax] - b.min[ax]) / s[ax]) * n))].push(v); return bins.filter((q) => q.length > 6).map((q) => q.reduce((x, y) => x.add(y), V(0, 0, 0)).divideScalar(q.length)); };
    const r = rng(9); for (const f of FLOW[this.info.id] ?? []) { let pts: THREE.Vector3[] = []; for (const id of f.path) { let q = mid(id); const last = pts.at(-1); if (last && q.length > 1 && q[0].distanceTo(last) > q.at(-1)!.distanceTo(last)) q = q.reverse(); else if (!last && q.length > 1 && q[0].y < q.at(-1)!.y) q = q.reverse(); pts = pts.concat(q); } if (pts.length < 3) continue; const n = this.hi ? 60 : 34, m = new THREE.MeshPhysicalMaterial({ color: f.color, emissive: f.color, emissiveIntensity: .75, roughness: .3, clearcoat: .8 }); const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), m, n); im.frustumCulled = false; im.visible = false; im.raycast = () => { }; im.renderOrder = 1; this.root.add(im); this.flows.push({ im, curve: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), off: Array.from({ length: n }, (_, i) => (i + r() * .7) / n) }); }
  }
  play(id: string, speed = 1, loop?: boolean) { if (id === 'flow') for (const p of this.parts.values()) if (p.look === 'show') { this.hidden.set(p.id, 'show'); p.look = 'ghost'; } super.play(id, speed, loop); }
  private base = 0;
  /** Бөліктер жан-жаққа жылжығанда, камера алысырақ тұрады. */
  expect(clip: string | undefined) { this.base ||= this.radius; if (clip) this.radius = this.base * (clip === 'apart' ? 1.5 : 1); }
  reset() { super.reset(); if (this.base) this.radius = this.base; const g = (this.info.build as { ghost?: string[] }).ghost ?? []; for (const p of this.info.parts) this.setLook(p.id, g.includes(p.id) ? 'ghost' : p.off ? 'hide' : 'show'); this.hidden.clear(); }
  protected animate() {
    const c = (k: string) => this.clips.get(k), t = this.time, b = c('beat'), br = c('breathe'), ph = (t * 1.15) % 1, bump = (x: number, w: number) => Math.exp(-((ph - x) ** 2) / w); if (b) { const k = b.on ? 1 : .18; this.u.uBeat.value = k * (bump(.42, .012) + .35 * bump(.56, .01)); this.u.uBeat2.value = k * bump(.2, .009); } if (br) this.u.uBeat.value = (br.on ? 1 : .15) * (.5 - .5 * Math.cos(t * 1.7));
    const op = c('open'); if (op) { const q = op.t; this.u.uJaw.value += ((op.on ? (op.loop ? .2 - .2 * Math.cos(q * 3.2) : .42 * ease(q / 1.4)) : 0) - this.u.uJaw.value) * .2; } const s = c('signal'); if (s) this.u.uSig.value += ((s.on ? 1 : 0) - this.u.uSig.value) * .08;
    const ap = c('apart'), k = ap?.on ? ease(ap.t / 2.2) : 0; for (const p of this.parts.values()) { const o = p.objs[0], d = this.far.get(p.id); if (o && d) { o.position.copy(d).multiplyScalar(k); } }
    const f = c('flow'), O = this.o; for (const q of this.flows) { q.im.visible = !!f?.on; if (!f?.on) continue; q.off.forEach((a, i) => { const x = (a + f.t * .09) % 1; q.curve.getPointAt(x, O.position); O.position.x += .02 * Math.sin(i * 2.3 + t); O.position.z += .02 * Math.cos(i * 1.7 + t); O.scale.setScalar(.019 * Math.min(1, x * 14, (1 - x) * 14) * Math.min(1, f.t)); O.updateMatrix(); q.im.setMatrixAt(i, O.matrix); }); q.im.instanceMatrix.needsUpdate = true; }
  }
  anchor(id: string) { const p = this.parts.get(id); return p ? p.c.clone().add(p.objs[0]?.position ?? V(0, 0, 0)) : this.center; }
}
void dress;
