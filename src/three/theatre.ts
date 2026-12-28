/** Мұғалімнің 3D сахнасы: камера ұшуы, сахнаға кіру, мөлдірлену, қолмен айналдыру, бұрыштағы ұстаз. Бір WebGL контексі. */
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { calm } from '../lib/device.ts';
import { Azu, type Action, type Impact } from './azu.ts';
import { build } from './build.ts';
import { SectionSet, type Look, type Scenery } from './sets.ts';
import type { Viewer } from './viewer.ts';
import { WHOLE, type Shot } from '../talk/script.ts';

const DEG = Math.PI / 180, FOV = 30, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t: number) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export type Quality = 'high' | 'low';
interface Rig { t: THREE.Vector3; q: THREE.Quaternion; d: number }
export interface Tag { part: string; label: string; x: number; y: number }
interface Pin { o: THREE.Mesh; i: number }
const P = new THREE.Vector3(), Q = new THREE.Matrix4();
const DIRS: Record<string, [number, number, number]> = { front: [0, .12, 1], side: [1, .14, .55], top: [0, 1, .4], bottom: [0, -.9, .6], inside: [.16, .1, 1], close: [-.22, .2, 1] };
/** Камераның бағыты: z осі нысанадан камераға қарайды. */
const aim = (d: [number, number, number]) => { const m = new THREE.Matrix4().lookAt(V(...d), V(), V(0, 1, 0)); return new THREE.Quaternion().setFromRotationMatrix(m); };

export class Theatre {
  renderer: THREE.WebGLRenderer; camera = new THREE.PerspectiveCamera(FOV, 1, .02, 200); set: Scenery | null = null; model: string | null = null; azu: Azu; w = 1; h = 1; quality: Quality; frames = 0; fps = 60; free = false; teacher = true; /** Төменгі субтитр жолағының биіктігі, px. */ pad = 78;
  onTags: ((t: Tag[]) => void) | null = null; onTouch: (() => void) | null = null; onTap: ((part: string | null) => void) | null = null; onImpact: (k: Impact) => void = () => { }; onAfterRender: (() => void) | null = null; paused = false; pace = 1;
  private canvas: HTMLCanvasElement; private sets = new Map<string, Promise<Scenery>>(); private rig: Rig = { t: V(), q: new THREE.Quaternion(), d: 6 }; private from: Rig | null = null; private to: Rig | null = null; private ft = 1; private fdur = 1; private orbit = 0; private vel = new THREE.Vector2(); private zoomV = 0;
  private stage = new THREE.Scene(); private cam2 = new THREE.PerspectiveCamera(24, 1, 5, 90); private key2 = new THREE.DirectionalLight(0xfff1de, 2.4); private box = { x: 0, y: 0, w: 1, h: 1 }; private size = 1; private sizeTo = 1; private env: THREE.Texture | null = null; private raf = 0; private last = 0; private off: (() => void)[] = []; private ray = new THREE.Raycaster(); private tags: { part: string; label: string }[] = []; private focus: string | null = null; dead = false; private slow = 0; private visible = true;
  private snap: THREE.FramebufferTexture | null = null; private veil: THREE.Mesh; private veilCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private veilT = 1; private veilMode: 'fade' | 'zoom' | 'slide' = 'fade'; private wantSnap: (() => void) | null = null; private clock = 0;

  constructor(canvas: HTMLCanvasElement, quality?: Quality) {
    this.canvas = canvas; const nav = navigator as Navigator & { deviceMemory?: number }; this.quality = quality ?? ((nav.deviceMemory ?? 4) < 4 || (navigator.hardwareConcurrency ?? 4) < 4 ? 'low' : 'high');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; r.setPixelRatio(this.dpr());
    this.azu = new Azu({ dead: false, invalidate() { } } as unknown as Viewer); this.stage.add(this.azu.turn.root, this.key2, this.key2.target, new THREE.HemisphereLight(0xffffff, 0x8a7a6a, .5)); this.key2.position.set(-7, 13, 14); this.azu.turn.root.position.y = 4; this.azu.onImpact = (k) => this.onImpact(k);
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, a: { value: 0 }, z: { value: 1 }, s: { value: 0 }, c: { value: new THREE.Vector2(.5, .5) } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D map; uniform float a, z, s; uniform vec2 c; varying vec2 v; void main(){ vec2 u = c + (v - c) / z + vec2(s, 0.); vec4 t = texture2D(map, u); float e = step(0., u.x) * step(u.x, 1.); gl_FragColor = vec4(t.rgb, a * e); }' }));
    const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas.parentElement!); this.off.push(() => ro.disconnect()); const io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; }); io.observe(canvas); this.off.push(() => io.disconnect()); this.resize(); this.listen(); this.raf = requestAnimationFrame(this.tick);
  }
  private dpr() { return Math.min(devicePixelRatio || 1, this.quality === 'high' ? 2 : 1.25); }
  resize() { const b = this.canvas.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.renderer.setPixelRatio(this.dpr()); this.renderer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix(); this.snap?.dispose(); this.snap = null; this.veilT = 1; if (this.to && !this.free) this.refit(); }

  /** Ұстаз бен жарықтандыру. Ұстаз жүктелмесе де, модель көрсетіле береді. */
  async start(progress: (p: number) => void) {
    const env = new HDRLoader().loadAsync(`${import.meta.env.BASE_URL}models/studio.hdr`).then((hdr) => { if (this.dead) { hdr.dispose(); return; } const p = new THREE.PMREMGenerator(this.renderer), rt = p.fromEquirectangular(hdr); hdr.dispose(); p.dispose(); this.env = rt.texture; this.off.push(() => rt.dispose()); this.stage.environment = this.env; this.stage.environmentIntensity = .85; if (this.set) this.lit(this.set); }).catch(() => { });
    await Promise.all([env, this.azu.load(progress)]);
  }
  private lit(s: Scenery) { s.scene.environment = this.env; s.scene.environmentIntensity = s.ambient; }
  /** Келесі кадрдың моделін алдын ала жүктеу. */
  preload(id: string, progress: (p: number) => void = () => { }): Promise<Scenery> {
    let p = this.sets.get(id); if (!p) { const s = build(id, this.quality === 'high'); if (!s) return Promise.reject(new Error(`модель жоқ: ${id}`)); p = s.load(progress).then(async () => { if (this.dead) { s.dispose(); throw new Error('dead'); } this.lit(s); try { await this.renderer.compileAsync(s.scene, this.camera); } catch { /* шейдер бірінші кадрда жиналады */ } return s; }); this.sets.set(id, p); p.catch(() => this.sets.delete(id)); } return p;
  }
  private refit() { const s = this.set; if (!s || !this.to) return; const f = this.goal(this.focus ?? WHOLE, null); this.to.d = f.d; if (this.ft >= 1) this.rig.d = f.d; }
  private goal(target: string, view: string | null): Rig {
    const s = this.set!, p = target === WHOLE ? null : s.parts.get(target), c = p ? s.anchor(target) : s.center, r = p ? p.r : s.radius, dir = view ? DIRS[view] : null; const a = this.w / this.h, vf = Math.tan(FOV * DEG / 2), eff = Math.min(vf * .88 * (1 - this.pad / this.h), vf * a * (a > 1.15 ? .74 : .93)); const k = view === 'inside' ? .8 : view === 'close' ? .72 : 1; const d = Math.max(s.near, (r * k) / Math.sin(Math.atan(eff)));
    return { t: c.clone(), q: dir ? aim(view === 'front' && !p ? s.home : [dir[0] * s.hand, dir[1] + (view === 'bottom' ? 0 : s.lift), dir[2]]) : this.rig.q.clone(), d };
  }
  private fly(g: Rig, move: 'cut' | 'fly' | 'orbit', dur?: number) {
    this.vel.set(0, 0); this.zoomV = 0; this.orbit = move === 'orbit' ? 1 : 0; this.swing = 0; this.to = g; if (move === 'cut' || calm()) { this.rig = { t: g.t.clone(), q: g.q.clone(), d: g.d }; this.ft = 1; return; }
    this.from = { t: this.rig.t.clone(), q: this.rig.q.clone(), d: this.rig.d }; this.ft = 0; const far = this.from.t.distanceTo(g.t) / Math.max(g.d, this.from.d) + this.from.q.angleTo(g.q) * .6 + Math.abs(Math.log(g.d / this.from.d)) * .6; this.fdur = dur ?? THREE.MathUtils.clamp(1.1 + far * .7, 1.1, 2.6);
  }

  /** Кадрды сахнаға шығару. Анимация мен белгі режиссёр айтқан сәтте қосылады. */
  async stageShot(shot: Shot): Promise<void> {
    const id = shot.scene?.model ?? this.model; if (!id) return; const enter = shot.scene?.enter ?? 'fade'; if (id !== this.model) { const next = await this.preload(id); if (this.dead) return; if (this.set && enter === 'zoom_into' && !calm()) await this.dive(); if (this.dead) return; this.swap(id, next, enter); }
    const s = this.set!; this.free = false; s.expect(shot.action?.clip); const ghost = new Set(shot.ghost); if (shot.show || shot.hide || shot.ghost) for (const [k] of s.parts) { const l: Look | null = shot.hide?.includes(k) ? 'hide' : ghost.has(k) ? 'ghost' : shot.show?.includes(k) ? 'show' : null; if (l) s.setLook(k, l); }
    if (s instanceof SectionSet && !s.isOpen && shot.action?.clip !== 'open') { const inner = ['pulp', 'nerve', 'artery', 'vein', 'dentin', 'caries']; if ([shot.camera?.target, ...(shot.highlight?.map((h) => h.part) ?? [])].some((x) => x && inner.includes(x)) || shot.action) s.reveal(); }
    s.cutTo = 1e6; if (shot.cut) { const b = new THREE.Box3().setFromObject(s.root), ax = shot.cut.axis; s.plane.normal.set(ax === 'x' ? -1 : 0, ax === 'y' ? -1 : 0, ax === 'z' ? -1 : 0); s.cutTo = b.min[ax] + (b.max[ax] - b.min[ax]) * (1 - shot.cut.at); if (s.plane.constant > 1e5) s.plane.constant = b.max[ax]; }
    this.mark([]); const cam = shot.camera; if (cam) { this.focus = cam.target; this.fly(this.goal(cam.target, cam.view), cam.move); } else if (shot.scene) { this.focus = WHOLE; this.fly(this.goal(WHOLE, 'front'), 'fly'); } this.sizeTo = shot.teacher.pose === 'hold_model' ? 1.25 : 1;
  }
  private dive() { return new Promise<void>((ok) => { const p = this.rig, d = Math.max(this.set!.near * .5, p.d * .3); this.from = { t: p.t.clone(), q: p.q.clone(), d: p.d }; this.to = { t: p.t.clone(), q: p.q.clone(), d }; this.ft = 0; this.fdur = .8; this.orbit = 0; const t = setInterval(() => { if (this.dead || this.ft >= .82) { clearInterval(t); ok(); } }, 30); setTimeout(() => { clearInterval(t); ok(); }, 1500); }); }
  private swap(id: string, next: Scenery, enter: 'fade' | 'slide' | 'zoom_into') {
    const go = () => { this.pins.clear(); next.reset(); for (const p of next.parts.values()) p.glow = 0; this.set = next; this.model = id; this.focus = WHOLE; const g = this.goal(WHOLE, 'front'); this.rig = { t: g.t.clone(), q: g.q.clone(), d: g.d * (enter === 'zoom_into' ? 2.1 : 1.25) }; this.ft = 1; }; if (this.set && this.frames) { this.veilMode = enter === 'zoom_into' ? 'zoom' : enter === 'slide' ? 'slide' : 'fade'; this.capture(); this.veilT = 0; } go();
  }
  /** Соңғы кадрды суретке алу: жаңа сахна соның астынан шығады. */
  private capture() { const size = this.renderer.getDrawingBufferSize(new THREE.Vector2()); if (!this.snap) { this.snap = new THREE.FramebufferTexture(size.x, size.y); this.snap.minFilter = this.snap.magFilter = THREE.LinearFilter; } this.draw(false); this.renderer.copyFramebufferToTexture(this.snap); (this.veil.material as THREE.ShaderMaterial).uniforms.map.value = this.snap; }

  mark(all: { part: string; label: string }[]) { const list = all.filter((x) => !this.set || this.set.parts.has(x.part)); this.tags = list; for (const k of [...this.pins.keys()]) if (!list.some((x) => x.part === k)) this.pins.delete(k); const s = this.set; if (!s) return; for (const p of s.parts.values()) p.glowTo = list.some((x) => x.part === p.id) ? 1 : 0; if (!list.length) this.onTags?.([]); }
  act(a: Shot['action']) { if (a) this.set?.play(a.clip, a.speed, a.loop); }
  pose(a: Action, then: Action = 'idle') { this.azu.play(a, then); }
  /** Қозғалысты режиссёрге қайтару. */
  resume() { this.free = false; if (this.to) this.fly({ t: this.to.t.clone(), q: this.to.q.clone(), d: this.to.d }, 'fly', .9); }
  /** Жауап бітті: камера модельді толық көрсетіп тынығады. */
  rest() { if (!this.set || this.free) return; this.focus = WHOLE; this.fly(this.goal(WHOLE, 'front'), 'fly', 1.8); }
  look(target: string) { if (!this.set) return; this.focus = target; this.fly(this.goal(target, 'close'), 'fly'); this.free = false; }
  setQuality(q: Quality) { if (q === this.quality) return; this.quality = q; this.resize(); }

  private listen() {
    const c = this.canvas, pts = new Map<number, { x: number; y: number }>(); let moved = 0, t0 = 0, gap = 0; const add = (n: string, f: (e: never) => void, o?: AddEventListenerOptions) => { c.addEventListener(n, f as EventListener, o); this.off.push(() => c.removeEventListener(n, f as EventListener)); }, grab = () => { if (!this.free) { this.free = true; this.orbit = 0; if (this.ft < 1) this.ft = 1; this.onTouch?.(); } };
    add('pointerdown', (e: PointerEvent) => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; t0 = performance.now(); this.vel.set(0, 0); } if (pts.size === 2) { const [a, b] = [...pts.values()]; gap = Math.hypot(a.x - b.x, a.y - b.y); } });
    add('pointermove', (e: PointerEvent) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; grab(); if (pts.size === 1) { this.turn(dx, dy); this.vel.set(dx, dy); } else if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) this.zoom(gap / Math.max(1, g)); gap = g; this.shift(dx / 2, dy / 2); } });
    const up = (e: PointerEvent) => { if (!pts.delete(e.pointerId)) return; gap = 0; if (pts.size === 0 && moved < 7 && performance.now() - t0 < 600 && e.type === 'pointerup') { const b = c.getBoundingClientRect(); this.onTap?.(this.pick(e.clientX - b.left, e.clientY - b.top)); } }; add('pointerup', up); add('pointercancel', up);
    add('wheel', (e: WheelEvent) => { e.preventDefault(); grab(); this.zoom(Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false }); add('keydown', (e: KeyboardEvent) => { const k: Record<string, [number, number]> = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }, z = e.key === '+' || e.key === '=' ? .88 : e.key === '-' ? 1.14 : 0; if (k[e.key]) { e.preventDefault(); grab(); this.turn(...k[e.key]); } else if (z) { grab(); this.zoom(z); } });
    const lost = (e: Event) => { e.preventDefault(); }; add('webglcontextlost', lost);
  }
  private turn(dx: number, dy: number) { const k = 5.2 / Math.min(this.w, this.h) / 1.6, q = this.rig.q; q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -dx * k)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -dy * k)).normalize(); }
  private zoom(k: number) { const s = this.set; if (s) this.rig.d = THREE.MathUtils.clamp(this.rig.d * k, s.near * .55, s.radius * 9); }
  private shift(dx: number, dy: number) { const s = this.set; if (!s) return; const k = (2 * this.rig.d * Math.tan(FOV * DEG / 2)) / this.h; this.rig.t.add(V(-dx * k, dy * k, 0).applyQuaternion(this.rig.q)); const o = this.rig.t.clone().sub(s.center); if (o.length() > s.radius) this.rig.t.copy(s.center).add(o.setLength(s.radius)); }
  pick(x: number, y: number): string | null {
    const s = this.set; if (!s) return null; const b = this.box; if (this.teacher && x > b.x + b.w * .15 && y > b.y + b.h * .2 && x < b.x + b.w && y < b.y + b.h) return 'teacher'; this.ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera); const hits = this.ray.intersectObject(s.root, true).filter((h) => h.object.visible && h.object.userData.part && (s.plane.constant > 1e5 || s.plane.distanceToPoint(h.point) > 0)); const solid = hits.find((h) => { const p = s.parts.get(h.object.userData.part as string); return p && p.look === 'show' && p.vis > .5; }); return (solid?.object.userData.part as string | undefined) ?? (hits[0]?.object.userData.part as string | undefined) ?? null;
  }

  private tick = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.tick); const real = Math.min(.1, (now - this.last) / 1000 || .016); this.last = now; if (document.hidden || !this.visible) return; this.step(real);
  };
  step(real: number) {
    this.clock += real; this.fps += (1 / Math.max(real, .001) - this.fps) * .05; const dt = this.paused ? 0 : real * this.pace, s = this.set, r = this.rig; this.azu.update(real); this.size += (this.sizeTo - this.size) * (1 - Math.exp(-real * 4)); if (!s) return;
    if (this.fps < 22 && this.quality === 'high') { if ((this.slow += real) > 4) { this.slow = 0; this.setQuality('low'); } } else this.slow = 0;
    if (this.ft < 1 && this.from && this.to && !this.free) { this.ft = Math.min(1, this.ft + real / this.fdur); const e = ease(this.ft), a = this.from, b = this.to, jump = Math.min(1, a.t.distanceTo(b.t) / (Math.max(a.d, b.d) * 1.2)); r.t.lerpVectors(a.t, b.t, e); r.q.slerpQuaternions(a.q, b.q, e); r.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * e) * (1 + .22 * jump * Math.sin(Math.PI * e)); }
    else if (!this.free && !calm() && !this.paused) { if (this.orbit) { this.swing += real; this.turn(-real * this.w * .055 * (this.focus === WHOLE ? 1 : Math.cos(this.swing * .55)), 0); } else { r.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(this.clock * .5) * .00022, Math.cos(this.clock * .37) * .0005, 0))).normalize(); r.d *= 1 - real * .006 * (r.d > s.near ? 1 : 0); } }
    if (this.free && this.vel.lengthSq() > .02) { this.vel.multiplyScalar(Math.exp(-real * 5)); this.turn(this.vel.x * .35, this.vel.y * .35); } void this.zoomV;
    if (s.cutTo > 1e5 && s.plane.constant < 1e5) { s.plane.constant += real * s.radius * 1.6; if (s.plane.constant > s.radius * 3) s.plane.constant = 1e6; } else if (s.cutTo < 1e5) s.plane.constant += (s.cutTo - s.plane.constant) * (1 - Math.exp(-real * 3)); s.update(dt); this.draw(true); if (this.veilT < 1) this.veilT = Math.min(1, this.veilT + real / .75); this.wantSnap?.(); this.frames++; this.labels(); this.onAfterRender?.();
  }
  private draw(full: boolean) {
    const s = this.set!, c = this.camera, r = this.rig, R = this.renderer; c.quaternion.copy(r.q); c.position.set(0, 0, r.d).applyQuaternion(r.q).add(r.t); c.near = Math.max(.02, r.d * .04); c.far = r.d * 4 + s.radius * 8; const fog = s.scene.fog as THREE.Fog | null; if (fog) { fog.near = r.d + s.radius * .5; fog.far = r.d + s.radius * 3.4; } const wide = this.w / this.h > 1.15; c.setViewOffset(this.w, this.h, this.teacher ? (wide ? this.w * .1 : this.w * .03) : 0, this.h * (wide ? .0 : .015) + this.pad / 2, this.w, this.h); c.updateMatrixWorld();
    const up = V(0, 1, 0).applyQuaternion(r.q), right = V(1, 0, 0).applyQuaternion(r.q), back = V(0, 0, 1).applyQuaternion(r.q), k = s.radius * 3.2; s.key.target.position.copy(s.center); s.key.position.copy(s.center).addScaledVector(up, k * .75).addScaledVector(right, -k * .62).addScaledVector(back, k * .8); s.rim.target.position.copy(s.center); s.rim.position.copy(s.center).addScaledVector(up, k * .5).addScaledVector(right, k * .8).addScaledVector(back, -k * .7);
    R.clippingPlanes = s.plane.constant < 1e5 ? [s.plane] : []; R.setViewport(0, 0, this.w, this.h); R.setScissorTest(false); R.clear(); R.render(s.scene, c); R.clippingPlanes = [];
    if (this.veilT < 1 && this.snap && full) { const u = (this.veil.material as THREE.ShaderMaterial).uniforms, t = this.veilT, e = ease(t); u.a.value = 1 - THREE.MathUtils.smoothstep(t, this.veilMode === 'zoom' ? .15 : 0, 1); u.z.value = this.veilMode === 'zoom' ? 1 + e * 2.6 : 1; u.s.value = this.veilMode === 'slide' ? e * .35 : 0; R.render(this.veil, this.veilCam); }
    if (this.teacher && this.azu.ready) this.drawTeacher(wide);
  }
  /** Ұстаз – оң жақ төменгі бұрышта, өз камерасымен. */
  private drawTeacher(wide: boolean) {
    const H = (wide ? Math.min(this.h * .56, this.w * .3) : Math.min(this.h * .33, this.w * .46)) * this.size, W = H * .92, x = this.w - W + H * .04, y = this.h - H - this.pad + 4; this.box = { x, y, w: W, h: H }; const c = this.cam2; c.aspect = W / H; c.position.set(-.35, 6.6, 28); c.lookAt(-.35, 4.0, 0); const L = W * .7; c.setViewOffset(W, H, -L, 0, W + L, H); /* көрсеткен қолы қиылмасын */ c.updateProjectionMatrix(); c.updateMatrixWorld(); const R = this.renderer; R.setViewport(x - L, this.pad - 4, W + L, H); R.setScissor(Math.max(0, x - L), this.pad - 4, W + L, H); R.setScissorTest(true); R.clearDepth(); R.render(this.stage, c); R.setScissorTest(false); R.setViewport(0, 0, this.w, this.h);
  }
  /** Экрандағы нүктені ұстаз кеңістігіне көшіру: сызғыш соған қарайды. */
  /** Белгінің ұшы бөліктің көрініп тұрған бетінен таңдалады: жасырын жерді не көрші бөлікті көрсетпейді. */
  private swing = 0; private pins = new Map<string, Pin | null>(); private pinAt = 0; /** Тақырып пен тақта жауып тұрған сол жақ жоғарғы бұрыш, px. */ busy = { w: 0, h: 0 };
  /** Ұстаз тұрған жер. */ get zone() { return this.teacher ? { x: this.box.x + this.box.w * .1, y: this.box.y + this.box.h * .12, w: this.box.w, h: this.box.h } : { x: 0, y: 0, w: 0, h: 0 }; }
  private spot({ o, i }: Pin, out: THREE.Vector3) { if (o instanceof THREE.InstancedMesh) { o.getMatrixAt(i, Q); out.setFromMatrixPosition(Q); } else out.fromBufferAttribute(o.geometry.getAttribute('position'), i); return out.applyMatrix4(o.matrixWorld); }
  private sees(id: string, sx: number, sy: number, far: number, inst: boolean) {
    const s = this.set!; this.ray.setFromCamera(new THREE.Vector2((sx / this.w) * 2 - 1, 1 - (sy / this.h) * 2), this.camera);
    for (const h of this.ray.intersectObject(s.root, true)) { const k = h.object.userData.part as string | undefined, q = k ? s.parts.get(k) : undefined; if (!q || !h.object.visible || (s.plane.constant < 1e5 && s.plane.distanceToPoint(h.point) <= 0)) continue; if (k === id) return true; if (h.object instanceof THREE.InstancedMesh || q.look !== 'show' || q.vis < .5) continue; return inst && h.distance > far - .02; } return inst;
  }
  private ok(id: string, pin: Pin, strict: boolean) {
    const w = this.spot(pin, P), far = w.distanceTo(this.camera.position), inst = pin.o instanceof THREE.InstancedMesh; if (inst && Q.getMaxScaleOnAxis() < .004) return null; w.project(this.camera); const x = (w.x * .5 + .5) * this.w, y = (.5 - w.y * .5) * this.h, b = this.box; if (w.z > 1 || x < 16 || x > this.w - 16 || y < 60 || y > this.h - this.pad - 16) return null; if ((x < this.busy.w + 8 && y < this.busy.h + 8) || (this.teacher && x > b.x - 6 && y > b.y - 6)) return null;
    if (!this.sees(id, x, y, far, inst)) return null; if (strict && !inst) for (const [u, v] of [[9, 0], [-9, 0], [0, 9], [0, -9]]) if (!this.sees(id, x + u, y + v, far, false)) return null; return { x, y };
  }
  private findPin(id: string): Pin | null {
    const s = this.set!, objs = (s.parts.get(id)?.objs ?? []).filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh); if (!objs.length) return null; const list: { pin: Pin; d: number }[] = [], cx = this.w * .5, cy = this.h * .42;
    for (const o of objs) { o.updateWorldMatrix(true, false); const n = o instanceof THREE.InstancedMesh ? o.count : o.geometry.getAttribute('position').count, step = Math.max(1, Math.floor(n / 420)); for (let i = 0; i < n; i += step) { const pin = { o, i }, w = this.spot(pin, P).project(this.camera), x = (w.x * .5 + .5) * this.w, y = (.5 - w.y * .5) * this.h; if (w.z < 1 && x > 0 && x < this.w && y > 0 && y < this.h) list.push({ pin, d: Math.hypot(x - cx, y - cy) }); } }
    list.sort((a, b) => a.d - b.d); for (const strict of [true, false]) { let n = 0; for (const { pin } of list) { if (++n > 140) break; if (this.ok(id, pin, strict)) return pin; } } return null;
  }
  /** Бөліктің экрандағы орны. Көрінбесе, null. */
  private pinned(id: string, fresh: boolean): THREE.Vector3 | null {
    const s = this.set; if (!s) return null; let pin = this.pins.get(id); if (pin === undefined || (fresh && (!pin || !this.ok(id, pin, false)))) { pin = this.findPin(id); this.pins.set(id, pin); } if (pin) return this.spot(pin, new THREE.Vector3()); return s.parts.get(id)?.objs.length ? null : s.anchor(id).clone();
  }
  aimAt(part: string | null) { this.azu.pointAt = part ? () => { const s = this.set; if (!s) return null; const p = (this.pins.get(part) ? this.spot(this.pins.get(part)!, new THREE.Vector3()) : s.anchor(part).clone()).project(this.camera), sx = (p.x * .5 + .5) * this.w, sy = (.5 - p.y * .5) * this.h, b = this.box; return V(((sx - b.x) / b.w - .5) * 11.5, 4 + (.5 - (sy - b.y) / b.h) * 11.5, 3); } : null; }
  private labels() {
    if (!this.onTags || !this.tags.length || !this.set) return; const out: Tag[] = [], now = performance.now(), fresh = now - this.pinAt > 350; if (fresh) this.pinAt = now; for (const t of this.tags) { const p = this.pinned(t.part, fresh)?.project(this.camera); if (!p || p.z > 1) continue; out.push({ ...t, x: THREE.MathUtils.clamp((p.x * .5 + .5) * this.w, 14, this.w - 14), y: THREE.MathUtils.clamp((.5 - p.y * .5) * this.h, 52, this.h - this.pad - 20) }); } this.onTags(out);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); for (const p of this.sets.values()) p.then((s) => s.dispose()).catch(() => { }); this.stage.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const t of [m.material].flat()) { for (const v of Object.values(t)) if (v instanceof THREE.Texture) v.dispose(); t.dispose(); } } }); this.snap?.dispose(); this.veil.geometry.dispose(); (this.veil.material as THREE.Material).dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
