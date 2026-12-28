/** Мұғалім көрсететін 3D сахналар: әр модельдің бөліктері, көрінісі және анимациясы. Id-лері library/manifest.json-мен бірдей. */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Viewer } from './viewer.ts';

export type Look = 'show' | 'ghost' | 'hide';
type U<T> = { value: T };
export interface Uni { uGhost: U<number>; uGlow: U<number>; uTime: U<number>; uGlowC: U<THREE.Color>; [k: string]: U<unknown> }
export interface Part { id: string; objs: THREE.Object3D[]; uni: Uni; look: Look; ghost: number; vis: number; glow: number; glowTo: number; c: THREE.Vector3; r: number; order: number }
export interface Clip { t: number; speed: number; loop: boolean; on: boolean }
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }; const step = (a: number, b: number, x: number) => ease((x - a) / (b - a));
export const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const NOISE = /* glsl */`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export interface Hook { head?: string; vert?: string; frag?: string; emit?: string; key?: string; uni?: Record<string, U<unknown>> }

/** Материалға ортақ мүмкіндік: мөлдірлену (шеті жарық), жарқырау және бөліктің өз қозғалысы. */
export function dress(mat: THREE.MeshPhysicalMaterial, uni: Uni, h: Hook = {}) {
  Object.assign(uni, h.uni); const names = Object.entries(uni).map(([k, u]) => `uniform ${u.value instanceof THREE.Color || u.value instanceof THREE.Vector3 ? 'vec3' : 'float'} ${k};`).join('\n');
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni); const head = `${names}\nvarying vec3 vO; varying vec2 vT;\n${h.head ?? ''}`;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${head.replace('uniform mat3 normalMatrix;', '')}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO = position; vT = uv;\n${h.vert ?? ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${h.frag ?? ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat fr_ = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.2);\ntotalEmissiveRadiance += uGlowC * uGlow * (.12 + .55 * fr_) * (.75 + .25 * sin(uTime * 5.));\n${h.emit ?? ''}`)
      .replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, .045 + .62 * fr_, uGhost);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => `dress-${h.key ?? ''}`;
}
export const newUni = (glow = 0xffd27a): Uni => ({ uGhost: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uGlowC: { value: new THREE.Color(glow) } });

export abstract class Scenery {
  scene = new THREE.Scene(); root = new THREE.Group(); parts = new Map<string, Part>(); clips = new Map<string, Clip>(); time = 0; hi: boolean; dead = false;
  /** Бүкіл көріністің ортасы мен радиусы, камера ең жақын қашықтығы. */
  center = V(0, 0, 0); radius = 1; near = .3; home: [number, number, number] = [0, .12, 1]; /** Камера бағытына түзету: биіктік пен қай жақтан қарау. */ lift = 0; hand = 1; ambient = .7; key = new THREE.DirectionalLight(0xfff0dd, 2.4); rim = new THREE.DirectionalLight(0xbfd8ff, 1.3); plane = new THREE.Plane(V(0, 0, -1), 1e6); cutTo = 1e6; protected bin: { dispose(): void }[] = [];
  constructor(hi: boolean) { this.hi = hi; this.scene.add(this.root, this.key, this.key.target, this.rim, this.rim.target, new THREE.HemisphereLight(0xffffff, 0x6b5a50, .35)); }
  abstract load(progress: (p: number) => void): Promise<void>;
  protected back(top: string, mid: string, low: string) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!, l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, top); l.addColorStop(.5, mid); l.addColorStop(1, low); g.fillStyle = l; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.scene.background = t; this.bin.push(t);
  }
  protected part(id: string, objs: THREE.Object3D[], uni: Uni, order: number, look: Look = 'show', c?: THREE.Vector3, r?: number) {
    const b = new THREE.Box3(); for (const o of objs) { b.expandByObject(o); o.traverse((x) => { x.userData.part = id; }); } const s = b.isEmpty() ? new THREE.Sphere(V(0, 0, 0), 1) : b.getBoundingSphere(new THREE.Sphere());
    const p: Part = { id, objs, uni, look, ghost: look === 'ghost' ? 1 : 0, vis: look === 'hide' ? 0 : 1, glow: 0, glowTo: 0, c: c ?? s.center, r: r ?? s.radius, order }; this.parts.set(id, p); this.paint(p); return p;
  }
  /** GLB-ден бөлік: материалын дайындап, мөлдір күйі үшін тереңдік қабатын қосады. */
  protected mesh(g: THREE.Object3D, name: string, uni: Uni, hook: Hook = {}, set: THREE.MeshPhysicalMaterialParameters = {}, order = 1) {
    const m = g.getObjectByName(name) as THREE.Mesh; m.removeFromParent(); m.updateMatrix(); const pos = m.geometry.getAttribute('position'), a = new Float32Array(pos.count * 3), v = V(0, 0, 0); for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix).toArray(a, i * 3); m.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); m.position.set(0, 0, 0); m.scale.set(1, 1, 1); m.quaternion.identity(); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
    const old = m.material as THREE.MeshStandardMaterial, mat = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(mat, old); mat.defines = { STANDARD: '', PHYSICAL: '' }; if (m.geometry.getAttribute('color')) mat.vertexColors = true; mat.setValues(set); for (const t of [mat.map, mat.normalMap]) if (t) t.anisotropy = 4;
    dress(mat, uni, hook); m.material = mat; m.castShadow = m.receiveShadow = true; m.geometry.boundsTree = new MeshBVH(m.geometry);
    const pre = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })); pre.raycast = () => { }; pre.visible = false; pre.renderOrder = order * 10; m.renderOrder = order * 10 + 1; m.userData.pre = pre; m.add(pre); this.root.add(m); return m;
  }
  private paint(p: Part) {
    const k = p.ghost, v = p.vis; for (const o of p.objs) { o.visible = v > .01; o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || !(m.material instanceof THREE.MeshPhysicalMaterial) || !p.uni.uGhost) return; const t = k > .01 || v < .99; if (m.material.transparent !== t && !m.userData.glass) { m.material.transparent = t; m.material.needsUpdate = true; } if (!m.userData.glass) m.material.opacity = v; m.castShadow = k < .5 && v > .9 && !m.userData.glass; const pre = m.userData.pre as THREE.Mesh | undefined; if (pre) pre.visible = t; }); } p.uni.uGhost.value = k;
  }
  setLook(id: string, look: Look) { const p = this.parts.get(id); if (p) p.look = look; }
  play(id: string, speed = 1, loop?: boolean) { const c = this.clips.get(id); if (!c) return; c.on = true; c.speed = speed; if (loop !== undefined) c.loop = loop; c.t = 0; }
  protected clip(id: string, loop = false) { this.clips.set(id, { t: 0, speed: 1, loop, on: false }); }
  /** Кадр ортасына дейінгі күй: анимацияларды бастапқы қалпына келтіру. */
  reset() { for (const c of this.clips.values()) { c.on = false; c.t = 0; } for (const p of this.parts.values()) p.glowTo = 0; this.cutTo = 1e6; }
  protected abstract animate(dt: number): void;
  update(dt: number) {
    this.time += dt; for (const c of this.clips.values()) if (c.on) c.t += dt * c.speed; this.animate(dt);
    for (const p of this.parts.values()) { const k = 1 - Math.exp(-dt * 5), g = p.look === 'ghost' ? 1 : 0, v = p.look === 'hide' ? 0 : 1; if (Math.abs(p.ghost - g) + Math.abs(p.vis - v) > .002) { p.ghost += (g - p.ghost) * k; p.vis += (v - p.vis) * k; if (Math.abs(p.ghost - g) < .006) p.ghost = g; if (Math.abs(p.vis - v) < .006) p.vis = v; this.paint(p); } p.glow += (p.glowTo - p.glow) * k; p.uni.uGlow.value = p.glow; p.uni.uTime.value = this.time; }
  }
  /** Кадр алдында: сол анимациядан кейінгі орындар керек болса, есептеледі. */
  expect(clip: string | undefined) { void clip; }
  /** Белгі нүктесі: бөліктің ортасы (сахна осінде). */
  anchor(id: string) { return this.parts.get(id)?.c ?? this.center; }
  dispose() { this.dead = true; for (const b of this.bin) b.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh && !(o as THREE.Points).isPoints) return; m.geometry.dispose(); for (const t of [m.material].flat()) { for (const v of Object.values(t)) if (v instanceof THREE.Texture) v.dispose(); t.dispose(); } if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); }
}
/** Жүйке бойымен жүретін жарық: uv.x – жолдың басынан аяғына дейін. */
const PULSE = (n: string, w = '.035') => `{ float a_ = 0.; for (int i = 0; i < ${n}; i++) { float d_ = vT.x - fract(uFlow + float(i) / float(${n})); a_ += exp(-d_ * d_ / (2. * ${w} * ${w})); } totalEmissiveRadiance += vec3(1., .86, .45) * a_ * uSig * 2.6; }`;

export class SectionSet extends Scenery {
  private s = { uSwell: { value: 0 }, uBeat: { value: 0 }, uFlow: { value: 0 }, uSig: { value: 0 } }; private front!: Part;
  async load(progress: (p: number) => void) {
    const g = (await Viewer.gltf('models/section.glb', progress, 3092620)).scene; this.back('#5d7480', '#33464f', '#182126'); const s = this.s;
    const add = (id: string, order: number, hook: Hook = {}, set: THREE.MeshPhysicalMaterialParameters = {}, look: Look = 'show', c?: THREE.Vector3, r?: number, glow?: number) => { const u = newUni(glow); return this.part(id, [this.mesh(g, id, u, hook, set, order)], u, order, look, c, r); };
    add('enamel', 6, {}, { clearcoat: .55, clearcoatRoughness: .18, ior: 1.6 }, 'show', V(.02, .46, -.02), .62); add('dentin', 4, {}, {}, 'show', V(.27, .1, 0), .45); add('cementum', 5, {}, {}, 'show', V(.36, -.75, 0), .4); add('caries', 5, {}, { clearcoat: .3, clearcoatRoughness: .5 }, 'show', V(0, .46, -.02), .24, 0xff9a4a);
    add('pulp', 3, { key: 'pulp', uni: { uSwell: s.uSwell, uBeat: s.uBeat }, vert: 'transformed += normal * (uSwell * (.017 + .008 * uBeat)) * smoothstep(-1.35, -.2, position.y);', frag: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .035, .04), uSwell * (.52 + .16 * uBeat));', emit: 'totalEmissiveRadiance += vec3(.5, .02, .01) * uSwell * (.22 + .3 * uBeat);' }, { clearcoat: .7, clearcoatRoughness: .22 }, 'show', V(-.01, .06, .04), .4, 0xff8a7a);
    for (const id of ['artery', 'vein']) add(id, 2, { key: `v-${id}`, uni: { uSwell: s.uSwell, uBeat: s.uBeat }, vert: 'transformed += normal * (uSwell * (.0035 + .003 * uBeat)) * (1. - smoothstep(.55, .95, vT.x)); transformed.z += uSwell * .024;' }, { roughness: .3, clearcoat: .6, color: 0xffffff }, 'show', V(id === 'artery' ? -.09 : .1, .06, .06), .28);
    add('nerve', 2, { key: 'nerve', uni: { uSwell: s.uSwell, uFlow: s.uFlow, uSig: s.uSig }, vert: 'transformed.z += uSwell * .026;', emit: PULSE('2', '.05') }, { roughness: .35, clearcoat: .5 }, 'show', V(.02, .1, .07), .3, 0xffe27a);
    add('gum', 6, {}, { clearcoat: .6, clearcoatRoughness: .25 }, 'hide', V(.7, 0, -.1), .4); add('bone', 5, {}, {}, 'hide', V(.7, -.7, -.1), .5); this.front = add('front', 7, {}, { clearcoat: .5, clearcoatRoughness: .2 }, 'show', V(0, .2, .4), .8);
    this.center.set(0, -.32, 0); this.radius = 1.08; this.near = .5; this.home = [.1, .16, 1]; this.clip('open'); this.clip('inflame'); this.clip('signal', true); this.key.position.set(-2.4, 2.8, 3.4); this.rim.position.set(2.6, 1.4, -2.2); this.key.castShadow = this.hi; Object.assign(this.key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.8, near: .5, far: 9 }); this.key.shadow.mapSize.setScalar(1024); this.key.shadow.bias = -.0005; this.key.shadow.normalBias = .012; this.key.shadow.radius = 4;
  }
  /** Ішкі бөлік керек болса, тіс өзі ашылады. */
  reveal() { if (!this.clips.get('open')!.on) this.play('open', 1.6); }
  get isOpen() { return this.clips.get('open')!.on; }
  reset() { super.reset(); this.front.look = 'show'; }
  protected animate() {
    const o = this.clips.get('open')!, i = this.clips.get('inflame')!, n = this.clips.get('signal')!, t = o.on ? ease(o.t / 2.6) : 0; const f = this.front.objs[0]; f.position.set(-1.5 * t, .1 * Math.sin(Math.PI * t), .75 * Math.sin(Math.PI * Math.min(1, t * .8)) + .1 * t); f.rotation.y = -1.15 * t; if (o.on && this.front.look !== 'hide' && o.t > 2.1) this.front.look = 'hide';
    const w = i.on ? ease(i.t / 3.2) : 0, ph = (this.time * 1.25) % 1; this.s.uSwell.value = w; this.s.uBeat.value = w * (Math.exp(-((ph - .12) ** 2) / .006) + .55 * Math.exp(-((ph - .36) ** 2) / .008)); this.s.uSig.value += ((n.on ? 1 : 0) - this.s.uSig.value) * .08; this.s.uFlow.value = 1 - ((n.t / 2.2) % 1);
  }
}

const GLOWY = (c: number, size: number, op = .9) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), color: c, size, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }); };
/** Диплококк: екі жарты шар, ортасында бөліну белдеуі. */
function coccus(seg: number) { const p: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const y = -1 + (2 * i) / 12, a = Math.sqrt(Math.max(0, 1 - ((Math.abs(y) - .42) / .58) ** 2)); p.push(new THREE.Vector2(i === 0 || i === 12 ? .0001 : Math.abs(y) < .42 ? .93 + .07 * Math.sin((Math.abs(y) / .42) * Math.PI / 2) : a, y * 1.22)); } return new THREE.LatheGeometry(p, seg); }
const wob = (y: number, i: number, j: number) => .055 * Math.sin(1.5 * y + .7 * i) + .03 * Math.sin(3.7 * y + 1.9 * i + j);

export class DentinSet extends Scenery {
  private s = { uFlow: { value: 0 }, uSig: { value: 0 } }; private bugs!: THREE.InstancedMesh; private path: { i: number; j: number; off: number; sp: number; sc: number; side: number; roll: number; end: number }[] = []; private fluid!: THREE.Points; private drops: { i: number; y: number; sp: number }[] = []; private o = new THREE.Object3D();
  async load(progress: (p: number) => void) {
    const g = (await Viewer.gltf('models/dentin.glb', progress, 3029556)).scene; this.back('#5b4334', '#3a2620', '#1d1013'); this.scene.fog = new THREE.Fog(0x2a1a16, 9, 20); const s = this.s;
    const add = (id: string, order: number, c: THREE.Vector3, r: number, hook: Hook = {}, set: THREE.MeshPhysicalMaterialParameters = {}) => { const u = newUni(); return this.part(id, [this.mesh(g, id, u, hook, set, order)], u, order, 'show', c, r); };
    add('dentin', 5, V(0, .7, 0), 2.6, { key: 'dn', head: `uniform mat3 normalMatrix;\n${NOISE}`, frag: 'diffuseColor.rgb *= .84 + .3 * vn(vec3(vO.x * 34., vO.y * 9., vO.z * 34.));', emit: '{ vec3 q_ = vec3(vO.x * 40., vO.y * 13., vO.z * 40.); float e_ = .6, a_ = vn(q_); normal = normalize(normal - .34 * (normalMatrix * vec3(vn(q_ + vec3(e_, 0., 0.)) - a_, vn(q_ + vec3(0., e_, 0.)) - a_, vn(q_ + vec3(0., 0., e_)) - a_))); }' }, { clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide }); add('odontoblast', 3, V(0, -1.75, 0), 1.6, { key: 'od', vert: 'transformed.x += .012 * sin(uTime * 1.3 + position.y * 4. + position.x * 2.);' }, { clearcoat: .8, clearcoatRoughness: .2, sheen: .3 }); add('nerve', 2, V(.1, -1.5, .25), 1.5, { key: 'dnv', uni: s, emit: PULSE('2', '.045') }, { clearcoat: .6, roughness: .35 }); add('capillary', 2, V(0, -2.65, .1), 1.5, {}, { clearcoat: .8, roughness: .28 });
    const r = rng(77), n = this.hi ? 110 : 60, u = newUni(0xc6ff8a), mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .38, clearcoat: .7, clearcoatRoughness: .2 }); dress(mat, u, { key: 'bug' }); this.bugs = new THREE.InstancedMesh(coccus(14), mat, n); this.bugs.frustumCulled = false; this.bugs.castShadow = this.hi;
    for (let k = 0; k < n; k++) { this.path.push({ i: Math.round(-4 + r() * 8), j: 0, off: r() * 3.2, sp: .32 + r() * .22, sc: .046 + r() * .012, side: (r() - .5) * .08, roll: r() * 6.3, end: -.75 + r() * 1.2 }); this.bugs.setColorAt(k, new THREE.Color().setHSL(.11 + r() * .1, .4 + r() * .18, .42 + r() * .16)); } this.root.add(this.bugs); this.part('bacteria', [this.bugs], u, 2, 'show', V(0, 1.1, .05), 1.2);
    const tu = newUni(); this.part('tubules', [], tu, 5, 'show', V(.05, .3, .02), 1.15);
    const m = this.hi ? 260 : 130, pos = new THREE.BufferAttribute(new Float32Array(m * 3), 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', pos); for (let k = 0; k < m; k++) this.drops.push({ i: Math.round(-4 + r() * 8), y: -1.2 + r() * 3, sp: .5 + r() * .5 }); this.fluid = new THREE.Points(geo, GLOWY(0x9fdcff, .075, .75)); this.fluid.frustumCulled = false; this.root.add(this.fluid);
    this.ambient = .45; this.key.intensity = 2; this.center.set(0, -.35, 0); this.radius = 2.75; this.near = 1.5; this.home = [.16, .2, 1]; this.clip('invade'); this.clip('signal', true); this.key.position.set(-5, 6, 8); this.rim.position.set(5, 3, -4); this.key.castShadow = this.hi; Object.assign(this.key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); this.key.shadow.mapSize.setScalar(1024); this.key.shadow.normalBias = .02; this.key.shadow.bias = -.0005;
  }
  protected animate(dt: number) {
    const v = this.clips.get('invade')!, n = this.clips.get('signal')!, o = this.o, t = v.on ? v.t : 0; this.path.forEach((p, k) => {
      const y = Math.max(p.end, 2.35 - Math.max(0, t * p.sp * 1.15 - p.off * (v.on ? .75 : 1)) + (p.off < .6 && !v.on ? 0 : 0)), wait = y > 2.3, x = .56 * p.i + wob(y, p.i, 0); o.position.set(x + p.side * (wait ? 3 : 1), wait ? 2.24 + .09 * Math.sin(p.roll * 3) : y, wait ? -.1 - 1.2 * ((p.roll * 7) % 1) : .015 + .02 * Math.sin(p.roll)); o.rotation.set(.3 * Math.sin(this.time * 1.7 + p.roll), p.roll, .35 * Math.sin(this.time * 2.1 + p.roll * 2)); o.scale.setScalar(p.sc); o.updateMatrix(); this.bugs.setMatrixAt(k, o.matrix);
    }); this.bugs.instanceMatrix.needsUpdate = true; this.s.uSig.value += ((n.on ? 1 : 0) - this.s.uSig.value) * .08; this.s.uFlow.value = 1 - ((n.t / 2.4) % 1);
    const a = this.fluid.geometry.getAttribute('position') as THREE.BufferAttribute, push = n.on ? 1.9 : .12; this.drops.forEach((d, k) => { d.y -= dt * d.sp * push; if (d.y < -1.25) d.y += 3.1; a.setXYZ(k, .56 * d.i + wob(d.y, d.i, 0) + .05 * Math.sin(k), d.y, .02 + .03 * Math.sin(k * 1.7)); }); a.needsUpdate = true; (this.fluid.material as THREE.PointsMaterial).opacity = n.on ? .85 : .28; this.fluid.visible = this.parts.get('dentin')!.vis > .5;
  }
}

/** Призманың «кілт ұясы» пішіні: дөңгелек басы мен тар құйрығы. Қадамы 5 мкм; бірлік – 10 мкм. */
function keyhole() { const s = new THREE.Shape(), k = .243; const P: [number, number][] = []; for (let i = 0; i <= 16; i++) { const a = -.62 + ((Math.PI + 1.24) * i) / 16; P.push([Math.cos(a) * k, Math.sin(a) * k + .1]); } P.push([-.1, -.2], [-.085, -.36], [0, -.39], [.085, -.36], [.1, -.2]); s.setFromPoints(P.map(([x, y]) => new THREE.Vector2(x, y))); return s; }
export class EnamelSet extends Scenery {
  private s = { uAcid: { value: 0 } }; private bugs!: THREE.InstancedMesh; private rods!: THREE.InstancedMesh; private base: { p: THREE.Vector3; e: THREE.Euler; s: number; w: number }[] = []; private base2: { p: THREE.Vector3; e: THREE.Euler; s: number; w: number }[] = []; private acid!: THREE.InstancedMesh; private ions!: THREE.InstancedMesh; private a: { x: number; z: number; t: number; sp: number; r: number }[] = []; private c: { x: number; z: number; t: number; sp: number; r: number }[] = []; private o = new THREE.Object3D();
  async load(progress: (p: number) => void) {
    this.back('#7d8f93', '#46585f', '#1b2529'); this.scene.fog = new THREE.Fog(0x46585f, 7, 17); const r = rng(5), geo = new THREE.ExtrudeGeometry(keyhole(), { depth: 3.2, steps: 1, bevelEnabled: true, bevelThickness: .035, bevelSize: .028, bevelSegments: 3, curveSegments: 4 }); geo.rotateX(-Math.PI / 2); geo.translate(0, -3.2, 0); { const wall = geo.groups[1], cut = (n: string) => { const a = geo.getAttribute(n); geo.setAttribute(n, new THREE.BufferAttribute(a.array.slice(wall.start * a.itemSize, (wall.start + wall.count) * a.itemSize), a.itemSize)); }; ['position', 'normal', 'uv'].forEach(cut); geo.clearGroups(); } // төбесі бөлек тор: сол еріп, шұңқыр болады
    // үстіңгі бетке көбірек төбе: еріген шұңқыр тегіс шығуы үшін
    const cap = capMesh(this.hi ? 7 : 5), U1 = newUni(0xbfe6ff);
    const head = NOISE, vert = /* glsl */`{ vec4 w_ = instanceMatrix * vec4(transformed, 1.); float r_ = length(vec2(position.x, position.z + .1) / .245); float id_ = h31(vec3(floor(instanceMatrix[3].xz * 4. + .5), 1.)); float where_ = smoothstep(2.9, .5, length(instanceMatrix[3].xz - vec2(0., 1.35)) + 1.0 * (id_ - .5)); float dep_ = uAcid * where_ * (.55 + .5 * id_); float core_ = 1. - smoothstep(.45, 1.02, r_); float up_ = smoothstep(-.35, .0, position.y); transformed.y -= up_ * (dep_ * (.16 + .78 * core_) + uAcid * .05 * vn(w_.xyz * 9.)); vDep = dep_ * (.25 + core_) * up_; vId = id_; }`;
    const frag = /* glsl */`{ float g_ = vn(vec3(vO.x * 60., vO.y * 7., vO.z * 60.)) * .5 + vn(vec3(vO.x * 26., vO.y * 3., vO.z * 26.) + vId * 40.) * .5; vec3 c_ = mix(vec3(.50, .56, .55), vec3(.86, .87, .81), g_ * g_ * 1.5); c_ *= .82 + .22 * vId; c_ *= mix(.55, 1., smoothstep(-2.2, -.1, vO.y)); c_ = mix(c_, vec3(.74, .62, .44) * (.35 + .75 * g_), clamp(vDep * 1.1, 0., 1.)); diffuseColor.rgb = c_; }`;
    const mk = () => { const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: .34, clearcoat: .35, clearcoatRoughness: .3, ior: 1.62 }); dress(m, U1, { key: 'prism', uni: this.s, head: `varying float vDep; varying float vId;\n${head}`, vert, frag, emit: '{ vec3 p_ = -vViewPosition; vec3 n_ = normalize(cross(dFdx(p_), dFdy(p_))); float g2_ = vn(vO * 48.) - .5; normal = normalize(mix(normal, n_ + .35 * g2_, clamp(vDep * 3., 0., .85))); }' }); return m; };
    const spots: [number, number][] = [], N = this.hi ? 9 : 7; for (let j = -5; j <= 7; j++) for (let i = -N; i <= N; i++) spots.push([.5 * (i + .5 * (Math.abs(j) % 2)), -.44 * j]); const body = new THREE.InstancedMesh(geo, mk(), spots.length), face = new THREE.InstancedMesh(cap, mk(), spots.length), o = this.o;
    spots.forEach(([x, z], k) => { o.position.set(x, .02 * (r() - .5), z); o.rotation.set((r() - .5) * .03, (r() - .5) * .1, (r() - .5) * .03); o.scale.setScalar(1); o.updateMatrix(); body.setMatrixAt(k, o.matrix); face.setMatrixAt(k, o.matrix); }); for (const m of [body, face]) { m.frustumCulled = false; m.receiveShadow = true; m.castShadow = this.hi; this.root.add(m); } this.part('prisms', [body, face], U1, 3, 'show', V(0, -.1, 1.5), 1.35);
    // тіс қағы: шар және таяқша бактериялар
    const n = this.hi ? 620 : 260, u2 = newUni(0xd8ff9a), mat = new THREE.MeshPhysicalMaterial({ roughness: .36, clearcoat: .75, clearcoatRoughness: .18, sheen: .4 }); dress(mat, u2, { key: 'bug2', head: NOISE, frag: 'diffuseColor.rgb *= .82 + .36 * vn(vO * 6.);' }); this.bugs = new THREE.InstancedMesh(coccus(this.hi ? 14 : 9), mat, n); this.rods = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 4.2, 6, this.hi ? 16 : 10), mat, Math.round(n / 8));
    const place = (arr: typeof this.base, count: number, sc: number) => { let tries = 0; while (arr.length < count && tries++ < count * 30) { const a = r() * 6.283, q = Math.sqrt(r()) * 2.9, x = Math.cos(a) * q * 1.35, z = Math.sin(a) * q * .62 - .75, hgt = Math.max(0, 1 - (x / 3.9) ** 2 - ((z + .75) / 1.95) ** 2) * (.62 + .3 * Math.sin(x * 2.3) * Math.cos(z * 2.1)), y = .07 + r() * hgt; if (hgt < .06) continue; const p = V(x, y, z); if (arr.concat(this.base).some((b) => b.p.distanceTo(p) < .082)) continue; arr.push({ p, e: new THREE.Euler(r() * 3, r() * 6, r() * 3), s: sc * (.88 + r() * .26), w: r() * 6.28 }); } };
    place(this.base, n, .047); place(this.base2, Math.round(n / 8), .034); this.base.forEach((_, k) => this.bugs.setColorAt(k, new THREE.Color().setHSL(.13 + r() * .1, .45 + r() * .2, .33 + r() * .16))); this.base2.forEach((_, k) => this.rods.setColorAt(k, new THREE.Color().setHSL(.95 + r() * .06, .3 + r() * .15, .5 + r() * .12))); this.bugs.count = this.base.length; this.rods.count = this.base2.length;
    for (const m of [this.bugs, this.rods]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = this.hi; this.root.add(m); } this.part('bacteria', [this.bugs, this.rods], u2, 2, 'show', V(0, .3, -.4), 1.35);
    const drop = (color: number, count: number, size: number, geoD: THREE.BufferGeometry, u: Uni, key: string) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: .12, clearcoat: 1, emissive: color, emissiveIntensity: .35 }); dress(m, u, { key }); const im = new THREE.InstancedMesh(geoD, m, count); im.frustumCulled = false; im.scale.setScalar(1); im.userData.size = size; this.root.add(im); return im; };
    const ua = newUni(0xff7a4a), uc = newUni(0xcfe9ff), na = this.hi ? 240 : 120, nc = this.hi ? 200 : 90; this.acid = drop(0xff6a2a, na, .034, new THREE.IcosahedronGeometry(1, 2), ua, 'acid'); this.ions = drop(0xe9f6ff, nc, .028, new THREE.IcosahedronGeometry(1, 1), uc, 'ion'); const gen = (k: number) => Array.from({ length: k }, () => { const a = r() * 6.283, q = Math.sqrt(r()) * 2.5; return { x: Math.cos(a) * q, z: Math.sin(a) * q * .7 + .8, t: r(), sp: .16 + r() * .16, r: r() * 6.28 }; }); this.a = gen(na); this.c = gen(nc); this.part('acid', [this.acid], ua, 1, 'show', V(.2, .1, 1.1), 1.2); this.part('minerals', [this.ions], uc, 1, 'show', V(.2, .3, 1.2), 1.3);
    this.center.set(0, -.25, .35); this.radius = 2.5; this.near = 1.1; this.home = [.22, .62, 1]; this.lift = .62; this.clip('acid'); this.key.position.set(-4, 6, 4.5); this.rim.position.set(4, 2.2, -4); this.ambient = .42; this.rim.intensity = 1.5; this.key.intensity = 1.7; this.key.castShadow = this.hi; Object.assign(this.key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); this.key.shadow.mapSize.setScalar(1024); this.key.shadow.normalBias = .02; progress(1);
  }
  protected animate(dt: number) {
    const c = this.clips.get('acid')!, on = c.on, o = this.o, t = this.time; this.s.uAcid.value = on ? step(1.1, 6.6, c.t) : 0; const set = (m: THREE.InstancedMesh, list: typeof this.base) => { list.forEach((b, k) => { o.position.set(b.p.x + .012 * Math.sin(t * 1.4 + b.w), b.p.y + .012 * Math.sin(t * 1.9 + b.w * 2), b.p.z); o.rotation.set(b.e.x + .08 * Math.sin(t + b.w), b.e.y, b.e.z); o.scale.setScalar(b.s * (1 + (on ? .05 : .015) * Math.sin(t * 3 + b.w))); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; set(this.bugs, this.base); set(this.rods, this.base2);
    const flow = (m: THREE.InstancedMesh, list: typeof this.a, up: boolean, amt: number) => { const s = m.userData.size as number; list.forEach((p, k) => { p.t = (p.t + dt * p.sp * (up ? 1 : 1.5) * c.speed) % 1; const q = p.t, y = up ? -.25 + q * 2.1 : .5 - q * .72, k2 = Math.sin(Math.PI * q) * amt; o.position.set(p.x + .16 * Math.sin(q * 5 + p.r), y, p.z + .12 * Math.cos(q * 4 + p.r) + (up ? q * .5 : 0)); o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(.0001, s * Math.min(1, k2 * 1.8))); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
    flow(this.acid, this.a, false, on ? step(.1, 1.2, c.t) : 0); flow(this.ions, this.c, true, on ? step(2.2, 4, c.t) : 0);
  }
}
/** Призма басының торы: көп нүктелі бет, ортасы төмен түсе алады. */
function capMesh(n: number) {
  const s = keyhole().getPoints(4), pos: number[] = [], idx: number[] = [], m = s.length; for (let k = 0; k <= n; k++) for (const p of s) { const q = Math.max(.001, k / n), cy = .1 * (1 - q); pos.push(p.x * 1.06 * q, .036 - .012 * q * q, -(p.y * 1.03 * q + cy * (1 - q))); }
  for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + ((i + 1) % m), c = a + m, d = b + m; idx.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class HeadSet extends Scenery {
  private s = { uFlow: { value: 0 }, uSig: { value: 0 } }; private hot = { value: 0 }; private light = new THREE.PointLight(0xffd98a, 0, 1.6); private way: THREE.Vector3[] = [];
  async load(progress: (p: number) => void) {
    const g = (await Viewer.gltf('models/head.glb', progress, 1596840)).scene; this.back('#2f4458', '#18242f', '#0a1016'); const s = this.s;
    const add = (id: string, order: number, look: Look, c?: THREE.Vector3, r?: number, hook: Hook = {}, set: THREE.MeshPhysicalMaterialParameters = {}, glow?: number) => { const u = newUni(glow); return this.part(id, [this.mesh(g, id, u, hook, set, order)], u, order, look, c, r); };
    const skin = add('skin', 9, 'ghost', V(0, .1, .2), 1.35, { key: 'skin' }, { roughness: .5 }); void skin; ((this.parts.get('skin')!.objs[0] as THREE.Mesh).material as THREE.MeshPhysicalMaterial).color.set(0xd9a184);
    add('skull', 8, 'ghost', V(0, .4, .1), 1.05, { key: 'bone' }, { roughness: .55 }); add('mandible', 6, 'ghost', V(0, -.45, .45), .62, { key: 'bone' }, { roughness: .5 }); add('teeth', 5, 'show', V(0, -.55, .65), .42, {}, { roughness: .2, clearcoat: .6 }); add('cortex', 7, 'ghost', V(0, .5, -.1), .95, { key: 'cx' }, { roughness: .42, clearcoat: .45, clearcoatRoughness: .3 }, 0xffb0a0);
    add('postcentral', 4, 'show', V(.42, .85, -.25), .4, { key: 'post', uni: { uHot: this.hot }, emit: 'totalEmissiveRadiance += vec3(1., .3, .12) * uHot * (.35 + .5 * fr_);' }, { roughness: .4, clearcoat: .5 }, 0xff9a7a); add('cerebellum', 5, 'ghost', V(0, .05, -.45), .5, { key: 'cx' }); add('brainstem', 4, 'show', V(0, -.02, -.2), .42, {}, { clearcoat: .5 }); add('thalamus', 3, 'show', V(0, .4, -.13), .28, {}, { clearcoat: .5 }); add('trigeminal', 3, 'show', V(-.4, -.1, .3), .75, {}, { roughness: .4, clearcoat: .4 }, 0xffe27a);
    const u = newUni(0xffe9a0), pw = this.mesh(g, 'pathway', u, { key: 'path', uni: s, emit: PULSE('1', '.055') }, { roughness: .35 }, 2), over = new THREE.Mesh(pw.geometry, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: s, vertexShader: 'varying float x; void main(){ x = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .004, 1.); }', fragmentShader: 'uniform float uFlow; uniform float uSig; varying float x; void main(){ float d = x - uFlow; float a = d < 0. ? exp(d * 9.) : exp(-d * d * 900.); gl_FragColor = vec4(vec3(1., .82, .38) * (.16 + a * uSig * 1.5), 1.); }' })); over.renderOrder = 200; over.raycast = () => { }; pw.add(over); this.part('pathway', [pw], u, 2, 'show', V(-.05, -.02, .2), 1);
    const p = pw.geometry.getAttribute('position'), uv = pw.geometry.getAttribute('uv'), acc = Array.from({ length: 61 }, () => ({ v: V(0, 0, 0), n: 0 })); for (let i = 0; i < p.count; i++) { const b = acc[Math.round(uv.getX(i) * 60)]; if (b) { b.v.add(V(p.getX(i), p.getY(i), p.getZ(i))); b.n++; } } this.way = acc.filter((b) => b.n).map((b) => b.v.divideScalar(b.n)); this.root.add(this.light);
    this.center.set(0, .02, .05); this.radius = 1.42; this.near = 1.1; this.home = [-.72, .1, 1]; this.hand = -1; this.clip('signal', true); this.key.position.set(-3, 3.4, 4); this.rim.position.set(3, 2, -4); this.rim.intensity = 2.4;
  }
  protected animate() {
    const n = this.clips.get('signal')!, T = 3.4, q = (n.t % T) / T, f = Math.min(1, q / .74); this.s.uFlow.value = n.on ? f : -1; this.s.uSig.value = n.on ? 1 - step(.74, .82, q) : 0; this.hot.value = n.on ? step(.66, .76, q) * (1 - step(.92, 1, q)) * (.8 + .2 * Math.sin(this.time * 14)) : 0; const w = this.way; if (w.length && n.on) { const x = f * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); this.light.position.lerpVectors(w[i], w[i + 1], x - i); this.light.intensity = 1.6 * this.s.uSig.value; } else this.light.intensity = 0;
  }
}
export const SETS: Record<string, new (hi: boolean) => Scenery> = { tooth_section: SectionSet, dentin_tubules: DentinSet, enamel_prisms: EnamelSet, head_nerve: HeadSet };
