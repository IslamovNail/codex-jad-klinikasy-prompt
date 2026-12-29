/** Сабақ сахнасы: ұстаз, үстел және модель бір WebGL контексінде. */
import * as THREE from 'three';
import { Azu, type Impact } from './azu.ts';
import { modelDef } from './models.ts';
import { calm } from '../lib/device.ts';
import { Turnable, Viewer, type Model } from './viewer.ts';
import type { Scene } from '../lib/lesson.ts';

const S = 2.35;
export class Stage {
  v: Viewer; azu: Azu; tooth = new Turnable('tooth'); model: Model | null = null; drill: Model | null = null; private drillLoad: Promise<void> | null = null; private drilling = false; private frame = { x: -.45, w: 13 }; private to = { ...this.frame }; private cut: { n: [number, number, number]; pos: number; to: number } | null = null; private ex = 0; private exTo = 0; private point: string | null = null; onImpact: (k: Impact) => void = () => { };
  constructor(canvas: HTMLCanvasElement) {
    const v = this.v = new Viewer(canvas); this.azu = new Azu(v); v.turn = [this.tooth, this.azu.turn]; v.scene.add(this.tooth.root, this.azu.turn.root); this.azu.turn.root.position.set(1.5, 4, 0); this.tooth.root.position.set(-4.45, 4.0, 1.1);
    v.camera.position.set(-1, 7.4, 46); v.camera.lookAt(-1, 4.1, 0); v.camera.near = 20; v.camera.far = 80; const k = v.key; k.position.set(-7, 15, 13); k.target.position.set(-1, 3, 0); Object.assign(k.shadow.camera, { left: -11, right: 9, top: 9, bottom: -9, near: 2, far: 45 }); k.shadow.camera.updateProjectionMatrix();
    v.onResize = () => this.fit(); v.onFrame.add((dt) => this.tick(dt)); this.fit(); v.look(this.tooth, [.35, .75, -1], [0, 1, 0], true);
  }
  async load(progress: (p: number) => void, alone = false) {
    const p = [0, 0], up = (i: number) => (x: number) => { p[i] = x; progress(p[0] * .55 + p[1] * .45); }; void this.v.environment();
    if (alone) p[1] = 1; const [, m] = await Promise.all([this.azu.load(up(0)), alone ? null : this.v.load({ ...modelDef('molar')!, scale: S }, this.tooth, up(1))]); if (this.v.dead) return; this.model = m; if (this.azu.props) this.v.scene.add(this.azu.props);
    this.azu.onImpact = (k) => { if (k === 'table') this.v.shake = calm() ? 0 : .9; if (k === 'glass') this.v.shake = calm() ? 0 : 1.3; if (k === 'land') this.v.shake = calm() ? 0 : .3; this.onImpact(k); };
    this.azu.pointAt = () => { const l = this.model?.def.labels.find((x) => x.id === this.point); return l && this.model!.anchors.has(l.id) ? this.v.labelWorld(this.model!, l) : this.tooth.root.position.clone().add(new THREE.Vector3(.6, .8, .6)); }; this.v.alive = true; this.v.invalidate();
  }
  /** Кең экранда да, телефонда да үстелдің алдыңғы шеті кадрдың астына тура келеді. */
  private fit() { const a = this.v.w / this.v.h, w = Math.max(this.frame.w, 10.9 * (this.frame.w / 13) * a), vis = 2 * 46.1 * Math.tan((12 * Math.PI) / 180) * a; this.v.fit = vis / w; return -1.05 + w / a / 2; }
  /** Сабақ дерегіндегі көріністі модельге қолдану. */
  show(s: Scene, point?: string) {
    const m = this.model; if (!m) return; const st = m.def.states!.find((x) => x.id === s.state)!; m.parts.forEach((p, id) => { const on = (s.only ?? st.show).includes(id); this.v.setMode(m, id, on ? (s.ghost?.includes(id) ? 'ghost' : 'show') : 'hide'); if (id === 'enamel' || id === 'dentin') void p; });
    this.point = point ?? null; this.v.highlight(m, s.highlight && m.parts.has(s.highlight) ? s.highlight : null); this.v.look(this.tooth, s.cam); this.v.reset(); this.exTo = s.explode ?? 0; if (calm()) this.ex = this.exTo; const c = s.cut && m.def.cuts.find((x) => x.id === s.cut![0]); if (c) this.cut = { n: c.n, pos: calm() ? s.cut![1] : 1, to: s.cut![1] }; else { this.cut = null; this.v.setClip(m, null); }
    this.to = s.close || (s.explode ?? 0) > .3 ? { x: -1.5, w: 11.6 } : { x: -.45, w: 13 }; void this.setDrill(!!s.drill); this.v.invalidate();
  }
  private async setDrill(on: boolean) {
    this.drilling = on; if (on && !this.drill) { this.drillLoad ??= this.v.load(modelDef('handpiece')!, this.tooth).then((d) => { this.drill = d; d.group.scale.setScalar(S); d.group.rotation.set(0, .5, .16); d.group.position.set(.0, 2.42 * S, .02); d.parts.forEach((p) => { p.mesh.castShadow = true; }); }); await this.drillLoad.catch(() => { this.drillLoad = null; }); }
    if (this.drill) { this.drill.group.visible = this.drilling; this.v.invalidate(); }
  }
  private tick(dt: number) {
    this.azu.update(dt); const k = calm() ? 1 : 1 - Math.exp(-dt * 4), f = this.frame, m = this.model; for (const q of ['x', 'w'] as const) f[q] += (this.to[q] - f[q]) * k; const c = this.v.camera; const y = this.fit(); c.position.set(f.x, y + 3.3, 46); c.lookAt(f.x, y, 0);
    if (!m) return; if (Math.abs(this.ex - this.exTo) > .002) { this.ex += (this.exTo - this.ex) * (1 - Math.exp(-dt * 2.2)); this.v.explode(m, this.ex); } if (this.cut && Math.abs(this.cut.pos - this.cut.to) > .002) { this.cut.pos += (this.cut.to - this.cut.pos) * (1 - Math.exp(-dt * 2.6)); this.v.setClip(m, this.cut.n, this.cut.pos); } else if (this.cut && !m.clipOn) this.v.setClip(m, this.cut.n, this.cut.pos);
    if (this.drill && this.drilling && !calm()) { const d = this.drill, t = performance.now() / 1000; for (const id of ['bur', 'rotor']) d.parts.get(id)!.mesh.rotation.y += dt * 38; d.group.position.y = 2.42 * S + .03 * Math.sin(t * 40) + .22 * (.5 + .5 * Math.sin(t * 1.3)); }
  }
  /** Модельге түрту белгіге сай ма. */
  hits(hit: THREE.Intersection | null, label: string): boolean {
    const m = this.model, l = m?.def.labels.find((x) => x.id === label), a = m?.anchors.get(label); if (!hit || !m || !l || !a) return false; const p = m.group.worldToLocal(hit.point.clone()), part = hit.object.userData.part as string;
    if (label === 'fissure') return part.startsWith('enamel') && p.y > .42 && Math.abs(p.z) < .16 && Math.abs(p.x) < .36 || p.distanceTo(a) < .16; if (label === 'ridge') return part.startsWith('enamel') && p.y > .38 && Math.abs(p.x) > .35 && Math.abs(p.z) < .27;
    return part === l.part && (!l.tapR || p.distanceTo(a) < l.tapR);
  }
  /** Кадр қап-қара шықты ма: текстура видеожадқа сыймаса, осылай болады. Онда суретке ауысамыз. */
  black(): boolean {
    const r = this.v.renderer, n = 48, t = new THREE.WebGLRenderTarget(n, n), px = new Uint8Array(n * n * 4); this.azu.update(0); r.setRenderTarget(t); r.clear(); r.render(this.v.scene, this.v.camera); r.readRenderTargetPixels(t, 0, 0, n, n, px); r.setRenderTarget(null); t.dispose(); this.v.invalidate();
    let all = 0, lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { all++; if (Math.max(px[i], px[i + 1], px[i + 2]) > 26) lit++; } return all > 40 && lit / all < .3;
  }
  dispose() { this.v.dispose(); }
}
