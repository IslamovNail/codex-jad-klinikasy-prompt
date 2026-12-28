/** Модельдерді көзбен тексеруге арналған бет (тек әзірлеу кезінде): window.look(id, {clip, t, view, target, make}). */
import { addMade, library } from '../src/talk/library.ts';
import type { Make } from '../src/talk/script.ts';
import { Theatre } from '../src/three/theatre.ts';
const t = new Theatre(document.querySelector('canvas')!, 'high'); t.teacher = false; t.pad = 0; cancelAnimationFrame((t as unknown as { raf: number }).raf);
const ready = t.start(() => { });
Object.assign(window, { lib: library, theatre: t, async look(id: string, o: { clip?: string; t?: number; view?: string; target?: string; make?: Make } = {}) {
  await ready; if (o.make) id = addMade([o.make]).ids.get(o.make.id)!; (t as unknown as { tick: () => void }).tick = () => { };
  const t0 = performance.now(); await t.stageShot({ say: '', scene: { model: id, enter: 'fade' }, camera: { target: o.target ?? 'whole', view: (o.view ?? 'front') as 'front', move: 'cut' }, ...(o.clip ? { action: { clip: o.clip } } : {}), teacher: { pose: 'idle', face: 'calm' } } as never); const load = performance.now() - t0; if (o.clip) t.act({ clip: o.clip } as never);
  t.paused = false; const s = o.t ?? .3; for (let i = 0; i < Math.ceil(s / .05); i++) t.set!.update(.05); t.step(.001); for (let i = 0; i < 3; i++) t.step(.4); t.set!.update(0); (t as unknown as { draw(f: boolean): void }).draw(false);
  const inf = t.renderer.info; return { load: Math.round(load), tri: inf.render.triangles, parts: [...t.set!.parts.keys()], r: t.set!.radius };
} });
