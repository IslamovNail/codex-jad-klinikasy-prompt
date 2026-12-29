/** Ортақ 3D көрініс: бір WebGL контексті, шексіз айналдыру, қабат, қима, жарылған көрініс, белгі. */
import * as THREE from 'three';
import { imageTags, LITE, shrink } from './light-textures.ts';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { asset } from '../lib/asset.ts';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { calm } from '../lib/device.ts';
import type { LabelDef, ModelDef, PartDef } from './models.ts';

THREE.Mesh.prototype.raycast = acceleratedRaycast;
export type Mode = 'show' | 'ghost' | 'hide';
export type Quality = 'high' | 'low';
export type Vec = [number, number, number];
export interface LabelPos { id: string; x: number; y: number; hidden: boolean }
const BASE = import.meta.env.BASE_URL;

/** Айналу мен масштабты ұстайтын топ: ішінде модель. */
export class Turnable {
  root = new THREE.Group(); pivot = new THREE.Group();
  q = new THREE.Quaternion(); target: THREE.Quaternion | null = null; spin = new THREE.Vector3(); radius = 1;
  name: string;
  constructor(name: string) { this.name = name; this.root.add(this.pivot); this.root.name = name; }
}
export class Model {
  parts = new Map<string, { def: PartDef; mesh: THREE.Mesh; mode: Mode; cap: Cap; glow: number }>();
  group = new THREE.Group(); clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4); clipLocal = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4); clipOn = false; /** Қима бетіндегі белгілердің орны (модель осінде). */ cutAt = new Map<string, THREE.Vector3>(); cutTimer = 0; def: ModelDef; gltf: GLTF; box = new THREE.Box3(); anchors = new Map<string, THREE.Vector3>();
  constructor(def: ModelDef, gltf: GLTF) { this.def = def; this.gltf = gltf; }
}
interface Cap { group: THREE.Group; plane: THREE.Mesh }

function capTexture(def: PartDef) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = def.cap; g.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (def.grain !== 'metal') for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,250,240' : '90,50,25'},${def.grain === 'dots' ? .10 : .05})`; const x = r() * 256, y = r() * 256; if (def.grain === 'lines') g.fillRect(x, y, 1.1, 5 + r() * 18); else { g.beginPath(); g.arc(x, y, .5 + r() * .9, 0, 7); g.fill(); } }
  else for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > .5 ? 255 : 40},${r() > .5 ? 255 : 40},${r() > .5 ? 255 : 40},.08)`; g.fillRect(r() * 256, r() * 256, 60, .8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Қысылған (quantize) тордың масштабын нүктелерге көшіру: бөліктің өз орны 0 болады. */
function flatten(mesh: THREE.Mesh) {
  mesh.updateMatrix(); const g = mesh.geometry, p = g.getAttribute('position'), a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix).toArray(a, i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.updateMatrixWorld(true);
}
/** Мөлдір шыны: шағылысы мөлдірлікке қарамай толық көрінеді. */
export function glassy(m: THREE.MeshPhysicalMaterial, base = .06) {
  m.transparent = true; m.opacity = base; m.color.set(0x05070a); m.depthWrite = false; m.roughness = .03; m.metalness = 0; m.envMapIntensity = 1.1;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float spec_ = clamp(max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b), 0., 1.); gl_FragColor = vec4(outgoingLight / max(spec_ + diffuseColor.a, .05), clamp(spec_ + diffuseColor.a, 0., .96));'); };
  m.customProgramCacheKey = () => 'glassy';
}

export class Viewer {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(24, 1, .1, 200);
  key = new THREE.DirectionalLight(0xfff1de, 2.6); quality: Quality; w = 1; h = 1;
  turn: Turnable[] = []; active: Turnable | null = null; models: Model[] = []; zoom = 1; zoomTo = 1; pan = new THREE.Vector2(); panTo = new THREE.Vector2();
  onFrame = new Set<(dt: number, t: number) => void>(); onLabels: ((l: LabelPos[]) => void) | null = null; onTap: ((hit: THREE.Intersection | null, turn: Turnable | null) => void) | null = null; onZoom: ((z: number) => void) | null = null;
  labels: { model: Model; def: LabelDef }[] = []; alive = false; fps = 60; frames = 0; shake = 0;
  private dirty = true; private raf = 0; private last = 0; private t = 0; private visible = true; private off: (() => void)[] = []; private ray = new THREE.Raycaster(); private lastCap = 0; private slow = 0; private still = 0; dead = false;

  canvas: HTMLCanvasElement;
  constructor(canvas: HTMLCanvasElement, quality?: Quality) {
    this.canvas = canvas;
    const nav = navigator as Navigator & { deviceMemory?: number };
    this.quality = quality ?? ((nav.deviceMemory ?? 4) < 4 || (navigator.hardwareConcurrency ?? 4) < 4 ? 'low' : 'high');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
    const r = this.renderer; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true; r.setClearColor(0, 0);
    this.key.position.set(-4, 9, 8); this.key.castShadow = true; this.key.shadow.radius = 5; this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .06; this.scene.add(this.key, this.key.target);
    this.applyQuality(); this.camera.position.set(0, 0, 20);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas.parentElement!); this.off.push(() => ro.disconnect());
    const io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; this.wake(); }); io.observe(canvas); this.off.push(() => io.disconnect());
    const vis = () => this.wake(); document.addEventListener('visibilitychange', vis); this.off.push(() => document.removeEventListener('visibilitychange', vis));
    this.pointers(); this.resize();
  }
  private envs = new Map<string, Promise<THREE.Texture | null>>();
  private env(name: string) {
    let e = this.envs.get(name); if (!e) { e = Viewer.hdr(name).then((hdr) => { if (this.dead) { hdr.dispose(); return null; } const p = new THREE.PMREMGenerator(this.renderer), rt = p.fromEquirectangular(hdr); hdr.dispose(); p.dispose(); this.off.push(() => rt.dispose()); return rt.texture; }); this.envs.set(name, e); }
    return e;
  }
  async environment(name = 'studio') { this.scene.environment = await this.env(name); this.scene.environmentIntensity = .85; this.invalidate(); }
  applyQuality() {
    const hi = this.quality === 'high'; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, hi ? 2 : 1.2)); this.key.shadow.mapSize.setScalar(hi ? 2048 : 1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; this.invalidate();
  }
  setQuality(q: Quality) { this.quality = q; this.applyQuality(); this.resize(); }
  resize() {
    const b = this.canvas.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.renderer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix(); this.onResize?.(); this.invalidate();
  }
  onResize: (() => void) | null = null;

  static async hdr(name: string) { const f = await asset(`${BASE}models/${name}.hdr`); return new HDRLoader().loadAsync(f.url).finally(f.free); }
  static async gltf(url: string, progress: (p: number) => void, size = 0): Promise<GLTF> {
    const f = await asset(BASE + url), l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); if (LITE) imageTags(l);
    return new Promise<GLTF>((ok, no) => l.load(f.url, (g) => { if (LITE) shrink(g.scene); ok(g); }, (e) => progress(Math.min(1, e.loaded / (e.total || size || 5e6))), no)).finally(f.free);
  }
  async load(def: ModelDef, host: Turnable, progress: (p: number) => void = () => { }): Promise<Model> {
    const g = await Viewer.gltf(def.url, progress, def.bytes), m = new Model(def, g); if (this.dead) { disposeTree(g.scene); throw new Error('dead'); }
    const metal = def.dark ? await this.env('steel').catch(() => null) : null; if (this.dead) { disposeTree(g.scene); throw new Error('dead'); }
    const s = def.scale ?? 1; m.group.scale.setScalar(s); m.group.add(g.scene); g.scene.updateMatrixWorld(true);
    def.parts.forEach((p, i) => {
      const mesh = g.scene.getObjectByName(p.id) as THREE.Mesh | undefined; if (!mesh) return;
      flatten(mesh); const src = mesh.material as THREE.MeshStandardMaterial, mat = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(mat, src); mat.ior = 1.5; mat.setValues(p.mat ?? {}); /* setValues түс санын Color-ға айналдырады */
      if (metal) mat.envMap = metal; mat.aoMapIntensity = .9; mat.clippingPlanes = [m.clip]; mat.clipShadows = true; mat.side = THREE.FrontSide; for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 4; mesh.material = mat;
      mesh.geometry.boundsTree = new MeshBVH(mesh.geometry); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.part = p.id; mesh.renderOrder = 100 + i; m.box.expandByObject(mesh);
      const cap = this.makeCap(m, mesh, p, i); m.parts.set(p.id, { def: p, mesh, mode: p.off ? 'hide' : 'show', cap, glow: 0 });
    });
    const ray = new THREE.Raycaster(); for (const l of def.labels) { const p = m.parts.get(l.part); if (!p) continue; ray.set(new THREE.Vector3(...l.ray[0]), new THREE.Vector3(...l.ray[1]).normalize()); const mw = p.mesh.matrixWorld.clone(); p.mesh.matrixWorld.identity(); const v = p.mesh.visible; p.mesh.visible = true; const h = ray.intersectObject(p.mesh, false)[0]; p.mesh.visible = v; p.mesh.matrixWorld.copy(mw); if (h) m.anchors.set(l.id, h.point.clone()); }
    const c = def.center ?? m.box.getCenter(new THREE.Vector3()).toArray(); m.group.position.set(-c[0] * s, -c[1] * s, -c[2] * s); host.pivot.add(m.group); host.radius = def.radius * s;
    this.models.push(m); m.parts.forEach((p, id) => this.setMode(m, id, p.mode)); this.invalidate(); return m;
  }
  /** Стенсіл арқылы жабылған қима беті. */
  private makeCap(m: Model, mesh: THREE.Mesh, def: PartDef, i: number): Cap {
    const group = new THREE.Group(), base = { depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, clippingPlanes: [m.clip] };
    for (const [side, op] of [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]] as const) {
      const x = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ ...base, side, stencilFail: op, stencilZFail: op, stencilZPass: op })); x.renderOrder = 10 + i * 3; x.raycast = () => { }; group.add(x);
    }
    mesh.add(group); group.visible = false; const size = m.def.radius * 2.4, tx = capTexture(def); tx.repeat.set(3, 3);
    const mat = new THREE.MeshPhysicalMaterial({ map: tx, roughness: def.grain === 'metal' ? .35 : .42, metalness: def.grain === 'metal' ? .8 : 0, clearcoat: def.grain === 'metal' ? 0 : .35, clearcoatRoughness: .25, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); plane.renderOrder = 11 + i * 3; plane.visible = false; plane.receiveShadow = true; plane.raycast = () => { }; plane.onAfterRender = (r) => r.clearStencil(); m.group.add(plane); return { group, plane };
  }
  setMode(m: Model, id: string, mode: Mode) {
    const p = m.parts.get(id); if (!p) return; p.mode = mode; const mat = p.mesh.material as THREE.MeshPhysicalMaterial;
    p.mesh.visible = mode !== 'hide'; mat.transparent = mode === 'ghost'; mat.opacity = mode === 'ghost' ? .22 : 1; mat.depthWrite = mode !== 'ghost'; mat.side = THREE.FrontSide; p.mesh.castShadow = mode === 'show'; p.mesh.renderOrder = mode === 'ghost' ? 400 : 100; mat.needsUpdate = true; this.refreshCaps(m); this.invalidate();
  }
  private refreshCaps(m: Model) { m.parts.forEach((p) => { const on = m.clipOn && p.mode === 'show'; p.cap.group.visible = on; p.cap.plane.visible = on; }); }
  /** Қима: normal – модельдің өз осінде; pos: 0..1, null – қима жоқ. */
  setClip(m: Model, normal: Vec | null, pos = .5) {
    m.clipOn = !!normal;
    if (normal) {
      const n = new THREE.Vector3(...normal).normalize(), c = m.box.getCenter(new THREE.Vector3()), e = m.box.getSize(new THREE.Vector3()).multiplyScalar(.5), r = Math.abs(n.x) * e.x + Math.abs(n.y) * e.y + Math.abs(n.z) * e.z;
      const at = c.clone().addScaledVector(n, (pos * 2 - 1) * r * .995); m.clipLocal.setFromNormalAndCoplanarPoint(n.clone().negate(), at);
      m.parts.forEach((p) => { const pl = p.cap.plane; pl.position.copy(at); pl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); });
    }
    this.refreshCaps(m); this.invalidate(); m.cutAt.clear(); clearTimeout(m.cutTimer); if (normal && this.onLabels) m.cutTimer = window.setTimeout(() => { if (this.dead) return; m.group.updateWorldMatrix(true, true); this.placeCut(m); this.invalidate(); }, 160);
  }
  explode(m: Model, k: number) { m.parts.forEach((p) => { const e = p.def.explode ?? [0, 0, 0]; p.mesh.position.set(e[0] * k, e[1] * k, e[2] * k); }); this.invalidate(); }
  highlight(m: Model, id: string | null) { m.parts.forEach((p, k) => { (p.mesh.material as THREE.MeshPhysicalMaterial).emissive.set(k === id ? 0xff8a30 : 0); (p.mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity = k === id ? .2 : 0; }); this.invalidate(); }
  /** Берілген бағыттан қарау (модель өсінде). */
  look(t: Turnable, dir: Vec, up: Vec = [0, 1, 0], instant = false) {
    const z = new THREE.Vector3(...dir).normalize(), u = new THREE.Vector3(...up), x = u.cross(z).normalize(), y = z.clone().cross(x), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).invert();
    t.spin.set(0, 0, 0); if (instant || calm()) { t.q.copy(q); t.target = null; } else t.target = q; this.invalidate();
  }
  setZoom(z: number, instant = false) { this.zoomTo = THREE.MathUtils.clamp(z, .6, 8); if (instant) { this.zoom = this.zoomTo; } if (this.zoomTo <= 1.02) this.panTo.set(0, 0); this.invalidate(); }
  reset() { this.setZoom(1); this.panTo.set(0, 0); }
  invalidate() { this.dirty = true; this.still = 0; this.wake(); }
  private wake() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }

  private fence: WebGLSync | null = null;
  private get gl() { return this.renderer.getContext() as WebGL2RenderingContext; }
  /** Алдыңғы кадр видеокартада бітпесе, жаңасын салмаймыз: әлсіз телефонда кезек жиналып, экран қатып қалмайды. */
  private gpuReady() { if (!this.fence) return true; const g = this.gl, s = g.clientWaitSync(this.fence, 0, 0); if (s === g.TIMEOUT_EXPIRED) return false; g.deleteSync(this.fence); this.fence = null; return true; }
  private loop = (now: number) => {
    this.raf = 0; if (this.dead || !this.visible || document.hidden) return;
    if (!this.gpuReady()) { this.raf = requestAnimationFrame(this.loop); return; }
    const min = this.quality === 'low' && this.alive ? 31 : 0; if (now - this.lastCap < min) { this.raf = requestAnimationFrame(this.loop); return; } this.lastCap = now;
    const real = (now - this.last) / 1000, dt = Math.min(.05, real); this.last = now; this.t += dt; let move = this.dirty; this.dirty = false;
    if (real > 0 && real < .5) { this.fps += (1 / real - this.fps) * Math.min(1, real * 3); if (this.alive && this.quality === 'high') { this.slow = this.fps < 24 ? this.slow + real : 0; if (this.slow > 3) { this.slow = 0; this.setQuality('low'); } } }
    for (const t of this.turn) {
      if (t.target) { t.q.slerp(t.target, 1 - Math.exp(-dt * 7)); if (t.q.angleTo(t.target) < .002) { t.q.copy(t.target); t.target = null; } move = true; }
      const w = t.spin.length(); if (w > .02 && t !== this.active) { t.q.premultiply(new THREE.Quaternion().setFromAxisAngle(t.spin.clone().divideScalar(w), w * dt)).normalize(); t.spin.multiplyScalar(Math.exp(-dt * 3.2)); move = true; }
      t.pivot.quaternion.copy(t.q);
    }
    const k = calm() ? 1 : 1 - Math.exp(-dt * 9); if (Math.abs(this.zoomTo - this.zoom) > .001 || this.panTo.distanceTo(this.pan) > .0005) { this.zoom += (this.zoomTo - this.zoom) * k; this.pan.lerp(this.panTo, k); move = true; this.onZoom?.(this.zoom); }
    this.onFrame.forEach((f) => f(dt, this.t)); this.shake *= Math.exp(-dt * 9); const c = this.camera;
    c.zoom = this.zoom * this.fit; const sx = this.shake * Math.sin(this.t * 71) * 6, sy = this.shake * Math.cos(this.t * 57) * 6; c.setViewOffset(this.w, this.h, -this.pan.x * this.w + sx, this.pan.y * this.h + sy, this.w, this.h); c.updateProjectionMatrix();
    if (move || this.alive) {
      this.scene.updateMatrixWorld(); for (const m of this.models) { if (m.clipOn) m.clip.copy(m.clipLocal).applyMatrix4(m.group.matrixWorld); else m.clip.set(new THREE.Vector3(0, 0, -1), 1e4); }
      this.renderer.render(this.scene, c); this.fence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.gl.flush(); this.frames++; this.still = move ? 0 : this.still + 1; this.placeLabels(move && this.frames % 6 !== 0);
    }
    if (move || this.alive || this.dirty) this.raf = requestAnimationFrame(this.loop); else if (this.labels.length) this.placeLabels(false);
  };
  /** Кадрға сыйғызу көбейткіші (сахна өзі қояды). */
  fit = 1;
  private seen = new Map<string, boolean>();
  labelWorld(m: Model, l: LabelDef) { const p = m.parts.get(l.part), v = m.anchors.get(l.id)!.clone(); if (p) v.add(p.mesh.position); return v.applyMatrix4(m.group.matrixWorld); }
  private placeLabels(quick: boolean) {
    if (!this.onLabels) return; const out: LabelPos[] = [], n = new THREE.Vector3();
    for (const { model, def } of this.labels) {
      const p = model.parts.get(def.part); if (!p || !model.anchors.has(def.id)) continue; const q = model.clipOn && p.mode !== 'hide' ? model.cutAt.get(def.id) : undefined;
      if (q) { const s = q.clone().applyMatrix4(model.group.matrixWorld), away = n.copy(model.clip.normal).dot(this.camera.position.clone().sub(s)) > 0; s.project(this.camera); out.push({ id: def.id, x: (s.x * .5 + .5) * this.w, y: (-s.y * .5 + .5) * this.h, hidden: away }); continue; }
      const w = this.labelWorld(model, def); let hid = p.mode === 'hide' || (model.clipOn && model.clip.distanceToPoint(w) < -.02 * model.def.radius);
      if (!hid) { if (quick) hid = this.seen.get(def.id) ?? false; else { const cam = n.copy(this.camera.position), d = w.clone().sub(cam), L = d.length(); this.ray.set(cam, d.divideScalar(L)); hid = this.cast(model).some((h) => h.distance < L - .02 * model.def.radius * (model.def.scale ?? 1) && (h.object as THREE.Mesh).userData.part !== undefined && model.parts.get(h.object.userData.part as string)!.mode === 'show'); this.seen.set(def.id, hid); } }
      const s = w.project(this.camera); out.push({ id: def.id, x: (s.x * .5 + .5) * this.w, y: (-s.y * .5 + .5) * this.h, hidden: hid });
    }
    this.onLabels(out);
  }
  /** Қима бетіндегі белгі: бөліктің кесілген ауданынан, өз орнына ең жақын, шетінен алыс нүкте. */
  private placeCut(m: Model) {
    m.cutAt.clear(); const defs = m.def.labels.filter((l) => l.cut); if (!m.clipOn || !defs.length) return;
    const N = m.clipLocal.normal, B = m.box, size = B.getSize(new THREE.Vector3()), mid = B.getCenter(new THREE.Vector3()), O = m.clipLocal.projectPoint(mid, new THREE.Vector3()), ax = Math.abs(N.x) > .5 ? 0 : Math.abs(N.y) > .5 ? 1 : 2, [a, b] = [0, 1, 2].filter((i) => i !== ax), step = Math.max(Math.min(size.getComponent(a), size.getComponent(b)) / 26, Math.sqrt(size.getComponent(a) * size.getComponent(b) / 2600)), na = Math.ceil(size.getComponent(a) / step), nb = Math.ceil(size.getComponent(b) / step), grid: (string | null)[] = [], mw = m.group.matrixWorld, at = (i: number, j: number) => { const p = O.clone(); p.setComponent(a, B.min.getComponent(a) + (i + .5) * step); p.setComponent(b, B.min.getComponent(b) + (j + .5) * step); return p; };
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) grid.push(this.inside(m, at(i, j).applyMatrix4(mw)));
    const base = (q: string) => q.replace(/_(prep|caries)$/, ''), is = (i: number, j: number, p: string) => { const g = i < 0 || j < 0 || i >= na || j >= nb ? null : grid[j * na + i]; return !!g && base(g) === p; };
    for (const l of defs) {
      const p = base(l.part), an = m.anchors.get(l.id); if (!an) continue; let best: THREE.Vector3 | null = null, bs = 1e9;
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) if (is(i, j, p)) { let e = 1; while (e < 5 && is(i - e, j, p) && is(i + e, j, p) && is(i, j - e, p) && is(i, j + e, p)) e++; const q = at(i, j), d = Math.hypot(q.getComponent(a) - an.getComponent(a), q.getComponent(b) - an.getComponent(b)) / step, s = d * 1.3 - e * 1.6; if (s < bs) { bs = s; best = q; } }
      if (best) m.cutAt.set(l.id, best);
    }
  }
  private cast(m: Model) {
    const list: THREE.Object3D[] = []; m.parts.forEach((p) => { if (p.mode !== 'hide') list.push(p.mesh); });
    return this.ray.intersectObjects(list, false).filter((h) => !m.clipOn || m.clip.distanceToPoint(h.point) >= 0);
  }
  pick(x: number, y: number): THREE.Intersection | null {
    const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), this.camera); let best: THREE.Intersection | null = null;
    for (const m of this.models) if (m.group.parent && m.group.visible) {
      const capHit = m.clipOn ? this.ray.ray.intersectPlane(m.clip, new THREE.Vector3()) : null;
      let h = this.cast(m)[0]; if (capHit) { // қима бетін басу: сол нүктені қамтитын ең ішкі бөлік
        const d = capHit.distanceTo(this.ray.ray.origin); if (!h || d < h.distance - 1e-4) { const id = this.inside(m, capHit); if (id) h = { distance: d, point: capHit, object: m.parts.get(id)!.mesh } as THREE.Intersection; }
      }
      if (h && (!best || h.distance < best.distance)) best = h;
    }
    return best;
  }
  /** Нүкте қай бөліктің ішінде: жұп-тақ ережесі. */
  private inside(m: Model, p: THREE.Vector3): string | null {
    const r = new THREE.Raycaster(p, new THREE.Vector3(.31, .9, .27).normalize());
    for (const [id, q] of m.parts) if (q.mode === 'show') { const mat = q.mesh.material as THREE.Material, s = mat.side; mat.side = THREE.DoubleSide; const n = r.intersectObject(q.mesh, false).length; mat.side = s; if (n % 2) return id; } return null;
  }
  private turnAt(x: number, y: number): Turnable | null {
    if (this.turn.length < 2) return this.turn[0] ?? null; const b = this.canvas.getBoundingClientRect(); let best: Turnable | null = null, bd = 1e9;
    for (const t of this.turn) if (t.root.visible) { const s = t.root.getWorldPosition(new THREE.Vector3()).project(this.camera), d = Math.abs((s.x * .5 + .5) * b.width + b.left - x) + .4 * Math.abs((-s.y * .5 + .5) * b.height + b.top - y); if (d < bd) { bd = d; best = t; } } return best;
  }
  /** Трекбол: саусақтың экрандағы жолын экран осьтеріне айналдырамыз, сондықтан полюс жоқ. */
  rotate(t: Turnable, dx: number, dy: number, dt = 0) {
    const k = 3.6 / Math.min(this.w, this.h) / Math.sqrt(Math.max(1, this.zoom)), v = new THREE.Vector3(dy * k, dx * k, 0), a = v.length(); if (!a) return; t.target = null; t.q.premultiply(new THREE.Quaternion().setFromAxisAngle(v.clone().divideScalar(a), a)).normalize(); if (dt > 0) t.spin.lerp(v.divideScalar(Math.max(dt, .008)).clampLength(0, 9), .5); this.invalidate();
  }
  twist(t: Turnable, a: number) { t.target = null; t.q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a)).normalize(); this.invalidate(); }
  private zoomAt(f: number, x: number, y: number) {
    const b = this.canvas.getBoundingClientRect(), z = THREE.MathUtils.clamp(this.zoomTo * f, .6, 8), r = z / this.zoomTo, cx = (x - b.left) / b.width - .5, cy = -((y - b.top) / b.height - .5);
    this.panTo.set(cx - (cx - this.panTo.x) * r, cy - (cy - this.panTo.y) * r); if (z <= 1) this.panTo.set(0, 0); this.zoomTo = z; this.clampPan(); this.invalidate();
  }
  private clampPan() { const l = .5 * Math.max(.2, this.zoomTo); this.panTo.clamp(new THREE.Vector2(-l, -l), new THREE.Vector2(l, l)); }
  private pointers() {
    const c = this.canvas, pts = new Map<number, { x: number; y: number }>(); let t: Turnable | null = null, moved = 0, lastT = 0, tap = { t: 0, x: 0, y: 0 }, d0 = 0, a0 = 0, m0 = { x: 0, y: 0 }, multi = false; c.style.touchAction = 'none'; c.tabIndex = 0;
    const two = () => { const [p, q] = [...pts.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y), a: Math.atan2(q.y - p.y, q.x - p.x), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; };
    const on = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { c.addEventListener(n, f, o); this.off.push(() => c.removeEventListener(n, f)); };
    on('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch { /* синтетикалық оқиға */ } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { t = this.turnAt(e.clientX, e.clientY); this.active = t; t?.spin.set(0, 0, 0); if (t) t.target = null; moved = 0; multi = false; lastT = e.timeStamp; }
      if (pts.size === 2) { const g = two(); d0 = g.d; a0 = g.a; m0 = g; multi = true; }
    });
    on('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1 && !multi && t) { if (e.buttons === 2 || e.shiftKey) { this.panTo.x += dx / this.w; this.panTo.y -= dy / this.h; this.clampPan(); this.invalidate(); } else if (moved > 4) this.rotate(t, dx, dy, (e.timeStamp - lastT) / 1000); lastT = e.timeStamp; }
      if (pts.size === 2) { const g = two(); this.panTo.x += (g.x - m0.x) / this.w; this.panTo.y -= (g.y - m0.y) / this.h; this.zoomAt(g.d / Math.max(20, d0), g.x, g.y); let da = g.a - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; if (t) this.twist(t, da); d0 = g.d; a0 = g.a; m0 = g; }
    });
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return; if (pts.size) return; if (t && e.timeStamp - lastT > 90) t.spin.set(0, 0, 0); if (calm()) t?.spin.set(0, 0, 0); this.active = null; this.invalidate();
      if (moved < 8 && !multi && e.type === 'pointerup') { if (e.timeStamp - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30) { if (this.zoomTo > 1.6) this.reset(); else this.zoomAt(2.4, e.clientX, e.clientY); tap.t = 0; } else { tap = { t: e.timeStamp, x: e.clientX, y: e.clientY }; this.onTap?.(this.pick(e.clientX, e.clientY), t); } }
    };
    on('pointerup', up); on('pointercancel', up); on('contextmenu', (e) => e.preventDefault());
    on('wheel', (e) => { if (!e.ctrlKey && document.activeElement !== c && !e.shiftKey) return; e.preventDefault(); this.zoomAt(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
    on('keydown', (e) => { const a = this.turn[0], s = 28; if (!a) return; const k = e.key; if (k === 'ArrowLeft') this.rotate(a, -s, 0); else if (k === 'ArrowRight') this.rotate(a, s, 0); else if (k === 'ArrowUp') this.rotate(a, 0, -s); else if (k === 'ArrowDown') this.rotate(a, 0, s); else if (k === '+' || k === '=') this.setZoom(this.zoomTo * 1.25); else if (k === '-') this.setZoom(this.zoomTo / 1.25); else if (k === '0' || k === 'Home') { this.reset(); this.onHome?.(); } else return; e.preventDefault(); });
  }
  onHome: (() => void) | null = null;
  unload(m: Model) { this.models = this.models.filter((x) => x !== m); m.group.removeFromParent(); disposeTree(m.group); this.labels = this.labels.filter((l) => l.model !== m); this.invalidate(); }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); disposeTree(this.scene); this.key.shadow.map?.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
export function disposeTree(o: THREE.Object3D) {
  o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const t of [m.material].flat()) { for (const v of Object.values(t)) if (v instanceof THREE.Texture) v.dispose(); t.dispose(); } if ((x as THREE.SkinnedMesh).isSkinnedMesh) (x as THREE.SkinnedMesh).skeleton.dispose(); });
}
