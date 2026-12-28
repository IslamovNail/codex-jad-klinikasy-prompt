/** Молекулалар: SMILES жазбасынан кеңістіктегі пішіні есептеледі (openchemlib, MMFF94). Ақуыздар: PDB координаталары. */
import * as THREE from 'three';
import { GROUP_INFO as GROUPS } from '../talk/cast.ts';
import type { ModelInfo } from '../talk/script.ts';
import { dress, ease, newUni, rng, Scenery, V, type Hook, type Uni } from './sets.ts';

/** Атом түстері мен өлшемі – химияда қабылданған белгі (CPK). */
export const ATOM: Record<string, [color: number, radius: number]> = { H: [0xf2f2f2, .3], C: [0x4a4f57, .44], N: [0x3560e0, .43], O: [0xe0342c, .42], P: [0xf08a1c, .56], S: [0xf2cf2e, .54], F: [0x7fe06a, .4], Cl: [0x35c24a, .52], Br: [0xa04020, .58], I: [0x8a2bb8, .66], Na: [0x9a6af0, .62], K: [0x9040d8, .72], Ca: [0x7ad86a, .72], Mg: [0x4ac890, .6], Fe: [0xe07028, .66], Zn: [0x8f94c8, .62], Cu: [0xc8803a, .62], Co: [0xe07a9a, .62], Si: [0xe0b890, .58], Ag: [0xc8ccd2, .68], Hg: [0xb8bcc8, .7], Al: [0xc0a8a8, .6], Sr: [0x5ae04a, .74], B: [0xf0b0a0, .46], Mn: [0x9c7ac7, .62] };
const atomOf = (e: string) => ATOM[e] ?? ATOM[e[0] + e.slice(1).toLowerCase()] ?? [0xc86ac0, .55];
const Y = V(0, 1, 0);
interface Ball { p: string; pos: THREE.Vector3; r: number; c: number }
interface Rod { p: string; a: THREE.Vector3; b: THREE.Vector3; r: number; ca: number; cb: number }

abstract class Sticks extends Scenery {
  protected balls: Ball[] = []; protected rods: Rod[] = []; protected ims: { im: THREE.InstancedMesh; balls?: Ball[]; rods?: { a: THREE.Vector3; b: THREE.Vector3; r: number }[] }[] = []; protected o = new THREE.Object3D();
  protected mat(u: Uni, hook: Hook = {}, set: THREE.MeshPhysicalMaterialParameters = {}) { const m = new THREE.MeshPhysicalMaterial({ roughness: .32, clearcoat: .7, clearcoatRoughness: .2, ...set }); dress(m, u, hook); return m; }
  /** Бөлік сайын бір шар торы, бір таяқша торы. */
  protected sticks(id: string, u: Uni): THREE.Object3D[] {
    const out: THREE.Object3D[] = [], b = this.balls.filter((x) => x.p === id), r = this.rods.filter((x) => x.p === id).flatMap((x) => { const m = x.a.clone().add(x.b).multiplyScalar(.5); return x.ca === x.cb ? [{ a: x.a, b: x.b, r: x.r, c: x.ca }] : [{ a: x.a, b: m, r: x.r, c: x.ca }, { a: m, b: x.b, r: x.r, c: x.cb }]; }), many = b.length > 700, C = new THREE.Color();
    if (b.length) { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, many ? 2 : this.hi ? 4 : 3), this.mat(u, { key: 'atom' }), b.length); b.forEach((x, i) => im.setColorAt(i, C.setHex(x.c))); this.ims.push({ im, balls: b }); out.push(im); }
    if (r.length) { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, many ? 8 : 14, 1, true), this.mat(u, { key: 'atom' }), r.length); r.forEach((x, i) => im.setColorAt(i, C.setHex(x.c))); this.ims.push({ im, rods: r }); out.push(im); }
    for (const x of out as THREE.InstancedMesh[]) { x.frustumCulled = false; x.castShadow = x.receiveShadow = this.hi; this.root.add(x); } this.pose((_p, v) => v, 1); return out;
  }
  protected pose(f: (p: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3, grow: number | ((p: THREE.Vector3) => number), only?: Set<THREE.InstancedMesh>) {
    const o = this.o, A = V(0, 0, 0), B = V(0, 0, 0), g = typeof grow === 'number' ? () => grow : grow; for (const { im, balls, rods } of this.ims) { if (only && !only.has(im)) continue; balls?.forEach((b, i) => { o.position.copy(f(b.pos, A.copy(b.pos))); o.quaternion.identity(); o.scale.setScalar(Math.max(.0001, b.r * g(b.pos))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); rods?.forEach((r, i) => { f(r.a, A.copy(r.a)); f(r.b, B.copy(r.b)); const k = Math.min(g(r.a), g(r.b)), d = A.distanceTo(B); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize()); o.scale.set(r.r * k + .0001, Math.max(.0001, d * k), r.r * k + .0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }
  }
  protected lights(r: number) { this.radius = r; this.near = r * .5; this.ambient = .75; this.key.intensity = 2.2; this.key.castShadow = this.hi; Object.assign(this.key.shadow.camera, { left: -r * 1.2, right: r * 1.2, top: r * 1.2, bottom: -r * 1.2, near: r * .4, far: r * 7 }); this.key.shadow.mapSize.setScalar(1024); this.key.shadow.bias = -.0005; this.key.shadow.normalBias = r * .012; }
}

export class MoleculeSet extends Sticks {
  info: ModelInfo; private order: number[] = []; private seed: THREE.Vector3[] = []; private idx = new Map<THREE.Vector3, number>();
  constructor(hi: boolean, info: ModelInfo) { super(hi); this.info = info; }
  async load(progress: (p: number) => void) {
    const { solve } = await import('./smiles.ts'); progress(.4); const m = await solve((this.info.build as { smiles: string }).smiles); progress(.9); this.back('#7c9aa6', '#40586a', '#18222e');
    const P = m.atoms.map((a) => V(a.x, a.y, a.z)), box = new THREE.Box3().setFromPoints(P), c = box.getCenter(V(0, 0, 0)); P.forEach((p) => p.sub(c)); let R = Math.max(...P.map((p) => p.length())) + .8; if (P.length === 1) R = 1.6; P.forEach((p, i) => this.idx.set(p, i));
    m.atoms.forEach((a, i) => { const [col, r] = atomOf(a.el); this.balls.push({ p: a.group, pos: P[i], r, c: col }); });
    for (const b of m.bonds) { const g = m.atoms[b.a].group, h = m.atoms[b.b].group, p = m.atoms[b.a].el === 'H' ? h : m.atoms[b.b].el === 'H' ? g : g === h ? g : g === 'chain' ? g : h, d = P[b.b].clone().sub(P[b.a]).normalize(), side = d.clone().cross(Math.abs(d.y) < .9 ? Y : V(1, 0, 0)).normalize(), off = b.order === 2 ? [-.13, .13] : b.order === 3 ? [-.18, 0, .18] : [0]; for (const k of off) { const A = P[b.a].clone().addScaledVector(side, k), B = P[b.b].clone().addScaledVector(side, k); this.idx.set(A, b.a); this.idx.set(B, b.b); this.rods.push({ p, a: A, b: B, r: b.order > 1 ? .08 : .115, ca: atomOf(m.atoms[b.a].el)[0], cb: atomOf(m.atoms[b.b].el)[0] }); } }
    const ids = [...new Set(m.atoms.map((a) => a.group))], have = this.info.parts.map((p) => p.id); this.info.parts = ids.map((id) => ({ id, ...GROUPS[id] })); void have; for (const id of ids) { const u = newUni(); this.part(id, this.sticks(id, u), u, 2, 'show', new THREE.Box3().setFromPoints(this.balls.filter((b) => b.p === id).map((b) => b.pos)).getCenter(V(0, 0, 0)), Math.max(1.6, ...this.balls.filter((b) => b.p === id).map((b) => b.pos.length() * .5))); }
    // жиналу реті: бірінші атомнан байланыс бойымен
    const near: number[][] = P.map(() => []); for (const b of m.bonds) { near[b.a].push(b.b); near[b.b].push(b.a); } this.order = P.map(() => -1); let n = 0; for (let s = 0; s < P.length; s++) { if (this.order[s] >= 0) continue; const q = [s]; this.order[s] = n++; while (q.length) for (const k of near[q.shift()!]) if (this.order[k] < 0) { this.order[k] = n++; q.push(k); } } const r = rng(3); this.seed = P.map(() => V(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(R * 1.4));
    this.lights(R); this.clip('build'); this.clip('vibrate', true); this.home = [.15, .25, 1];
  }
  reset() { super.reset(); this.posed = false; }
  private posed = false;
  protected animate() {
    const b = this.clips.get('build')!, v = this.clips.get('vibrate')!, t = this.time, n = this.order.length; const at = (i: number) => (b.on ? ease((b.t - (2.6 * this.order[i]) / n) / .8) : 1), amp = v.on ? .11 : .018; if (this.posed && !v.on && !b.on && !this.hi) return; this.posed = true;
    this.pose((p, out) => { const i = this.idx.get(p) ?? 0, k = at(i); out.x += amp * Math.sin(t * 7 + i * 1.9); out.y += amp * Math.sin(t * 6.1 + i * 2.7); out.z += amp * Math.cos(t * 6.7 + i * 1.3); return k < 1 ? out.addScaledVector(this.seed[i], 1 - k) : out; }, (p) => Math.max(.02, at(this.idx.get(p) ?? 0)));
  }
}

interface Pack { pdb: string; r: number; segs: { p: string; n: 0 | 1; xyz: string; dir: string; ss: string }[]; het: { p: string; el: string; xyz: string; b: [number, number][] }[] }
const i16 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
const vec = (s: string, k: number) => { const a = i16(s), o: THREE.Vector3[] = []; for (let i = 0; i < a.length; i += 3) o.push(V(a[i] / k, a[i + 1] / k, a[i + 2] / k)); return o; };
/** Тізбекті лента қылып сыпыру: спираль – жалпақ лента, қабат – ұшы жебе, қалғаны – жіңішке жіп. */
function ribbon(pos: THREE.Vector3[], dir: THREE.Vector3[], ss: string, nuc: boolean, sub: number, side: number, out: { p: number[]; n: number[]; c: number[]; i: number[] }, tone: (q: THREE.Vector3, f: number) => number) {
  const N = pos.length, D = dir.map((d) => d.clone().normalize()); if (!nuc) for (let i = 1; i < N; i++) if (D[i].dot(D[i - 1]) < 0) D[i].negate(); const P = pos.map((p, i) => (ss[i] === '2' && i && i < N - 1 ? p.clone().multiplyScalar(.5).add(pos[i - 1].clone().add(pos[i + 1]).multiplyScalar(.25)) : p)), curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'), M = (N - 1) * sub, base = out.p.length / 3; const w: number[] = [], h: number[] = []; for (let i = 0; i < N; i++) { const s = nuc ? '0' : ss[i]; w.push(s === '1' ? 1.35 : s === '2' ? 1.15 : nuc ? .75 : .3); h.push(s === '1' ? .22 : s === '2' ? .22 : nuc ? .75 : .3); }
  const T = V(0, 0, 0), S = V(0, 0, 0), U = V(0, 0, 0), C = V(0, 0, 0), L = V(0, 0, 0), prev = V(0, 0, 0); for (let k = 0; k <= M; k++) {
    const f = k / sub, i = Math.min(N - 2, Math.floor(f)), t = f - i, e = t * t * (3 - 2 * t); curve.getPoint(k / M, C); curve.getTangent(k / M, T); S.copy(D[i]).lerp(D[i + 1], t); S.addScaledVector(T, -S.dot(T)); if (S.lengthSq() < 1e-4) S.copy(prev.lengthSq() ? prev : V(.3, .5, .8)).addScaledVector(T, -prev.dot(T)); S.normalize(); prev.copy(S); U.crossVectors(T, S).normalize(); let a = w[i] + (w[i + 1] - w[i]) * e; const b = h[i] + (h[i + 1] - h[i]) * e;
    if (!nuc && ss[i] === '2') { let end = i; while (ss[end + 1] === '2') end++; const left = end - f; if (left < 1.4 && end < N) a = Math.max(.3, 1.9 * (left / 1.4) + .1); } const c = tone(C, f / N);
    for (let j = 0; j < side; j++) { const q = (j / side) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q); L.copy(S).multiplyScalar(x * a).addScaledVector(U, y * b); out.p.push(C.x + L.x, C.y + L.y, C.z + L.z); L.copy(S).multiplyScalar(x / a).addScaledVector(U, y / b).normalize(); out.n.push(L.x, L.y, L.z); out.c.push(c, c, c); if (k < M) { const A = base + k * side + j, B = base + k * side + ((j + 1) % side); out.i.push(A, B, A + side, B, B + side, A + side); } }
  }
  for (const [k, z] of [[0, 1], [M, -1]]) { const c = out.p.length / 3, s = base + k * side; curve.getPoint(k / M, C); curve.getTangent(k / M, T).multiplyScalar(-z); out.p.push(C.x, C.y, C.z); out.n.push(T.x, T.y, T.z); out.c.push(.8, .8, .8); for (let j = 0; j < side; j++) if (z > 0) out.i.push(c, s + ((j + 1) % side), s + j); else out.i.push(c, s + j, s + ((j + 1) % side)); }
}
const TURN = new Set(['axle', 'ring']);
export class ProteinSet extends Sticks {
  info: ModelInfo; private turn: THREE.Object3D[] = []; private guest: THREE.Object3D[] = []; private far = V(0, 0, 0); private ions: { im: THREE.InstancedMesh; seed: number[] } | null = null;
  constructor(hi: boolean, info: ModelInfo) { super(hi); this.info = info; }
  async load(progress: (p: number) => void) {
    const f = await fetch(`${import.meta.env.BASE_URL}pdb/${this.info.id}.json`); if (!f.ok) throw new Error(`pdb ${this.info.id}`); const d = (await f.json()) as Pack; progress(.6); this.back('#5f7486', '#33455a', '#141c28'); const total = d.segs.reduce((n, s) => n + s.ss.length, 0), sub = total > 9000 ? 1 : total > 3000 ? 2 : total > 1200 ? 3 : 5, side = total > 9000 ? 5 : total > 3000 ? 6 : total > 1200 ? 8 : 12, R = d.r, colors = new Map((this.info.build as { colors: Record<string, string> }).colors ? Object.entries((this.info.build as { colors: Record<string, string> }).colors) : []);
    let k = 0; for (const p of this.info.parts) {
      const col = parseInt(colors.get(p.id) ?? '7a9fd9', 16), u = newUni(), objs: THREE.Object3D[] = [], out = { p: [] as number[], n: [] as number[], c: [] as number[], i: [] as number[] }, segs = d.segs.filter((s) => s.p === p.id); for (const s of segs) { const pos = vec(s.xyz, 20), dir = vec(s.dir, 100), z = k++; if (pos.length < 2) continue; ribbon(pos, dir, s.ss, !!s.n, sub, side, out, (q) => (.55 + .45 * Math.min(1, q.length() / (R * .8))) * (.93 + .07 * ((z * 7) % 3))); if (s.n && total < 6000) pos.forEach((q, i) => { const e = q.clone().add(dir[i]); this.rods.push({ p: p.id, a: q, b: e, r: .42, ca: col, cb: [0xe06a5a, 0x6ac07a, 0xe8c84a, 0x5a9fe0][(i * 7 + z * 3) % 4] }); }); await new Promise((ok) => setTimeout(ok, 0)); if (this.dead) return; }
      if (out.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3)); g.setIndex(out.i); const m = new THREE.Mesh(g, this.mat(u, { key: 'prot' }, { color: col, vertexColors: true, roughness: .42, clearcoat: .45, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = this.hi && total < 9000; this.root.add(m); objs.push(m); }
      const small = d.het.filter((h) => h.p === p.id), pts: THREE.Vector3[] = []; for (const h of small) { const el = h.el.split(' '), pos = vec(h.xyz, 20); pts.push(...pos); el.forEach((e, i) => { const E = e[0] + e.slice(1).toLowerCase(), one = el.length === 1; this.balls.push({ p: p.id, pos: pos[i], r: one ? 1.25 : E === 'Fe' || E === 'Co' ? .95 : .52, c: E === 'C' || one ? col : atomOf(E)[0] }); }); for (const [a, b] of h.b) this.rods.push({ p: p.id, a: pos[a], b: pos[b], r: .24, ca: el[a] === 'C' ? col : atomOf(el[a][0] + el[a].slice(1).toLowerCase())[0], cb: el[b] === 'C' ? col : atomOf(el[b][0] + el[b].slice(1).toLowerCase())[0] }); }
      const st = this.sticks(p.id, u); objs.push(...st); if (small.length && !segs.length) this.guest.push(...st); if (TURN.has(p.id) && this.info.clips.some((c) => c.id === 'turn')) this.turn.push(...objs); const bb = pts.length && !out.p.length ? new THREE.Box3().setFromPoints(pts) : null, sph = bb?.getBoundingSphere(new THREE.Sphere()); this.part(p.id, objs, u, 2, 'show', sph?.center, sph ? Math.max(sph.radius + 3, 6) : undefined);
    }
    this.lights(R * 1.02); this.near = Math.min(R * .6, 14); this.home = [.2, .12, 1]; this.far.set(R * 1.5, R * .9, R * 1.2); for (const c of this.info.clips) this.clip(c.id, c.loop); this.scene.fog = new THREE.Fog(0x22303f, R * 3, R * 8);
    if (this.clips.has('pass')) { const n = 26, u = newUni(), m = this.mat(u, { key: 'ion' }, { color: (this.info.build as { ion?: string }).ion ? parseInt((this.info.build as { ion: string }).ion, 16) : 0xc07aff, emissive: 0x5a2a9a, emissiveIntensity: .5 }), im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.35, 3), m, n), r = rng(4); im.frustumCulled = false; im.visible = false; im.raycast = () => { }; this.root.add(im); this.ions = { im, seed: Array.from({ length: n }, (_, i) => (i + r() * .6) / n) }; }
    progress(1);
  }
  reset() { super.reset(); for (const x of [...this.guest, ...this.turn]) { x.position.set(0, 0, 0); x.rotation.set(0, 0, 0); } }
  protected animate(dt: number) {
    const b = this.clips.get('bind'), t = this.clips.get('turn'), p = this.clips.get('pass'); if (b) { const k = b.on ? 1 - ease(b.t / 2.6) : 0; for (const g of this.guest) g.position.copy(this.far).multiplyScalar(k); } if (t?.on) for (const x of this.turn) x.rotation.y += dt * 1.5 * t.speed;
    if (this.ions) { const { im, seed } = this.ions, o = this.o, R = this.radius; im.visible = !!p?.on; if (p?.on) { seed.forEach((s, i) => { const x = (s + p.t * .13) % 1, y = (.5 - x) * 2.3 * R, w = Math.abs(y) > R * .62 ? (Math.abs(y) - R * .62) * .55 : 0; o.position.set(w * Math.sin(i * 2.4), y, w * Math.cos(i * 2.4)); o.quaternion.identity(); o.scale.setScalar(Math.min(1, x * 9, (1 - x) * 9)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; } }
  }
}
