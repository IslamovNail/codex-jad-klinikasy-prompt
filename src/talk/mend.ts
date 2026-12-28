/** Claude жазған сахнаны тексеру мен түзету. Белгісіз id-ге бола жауап тоқтап қалмайды: артығы алынып, қалғаны көрсетіледі. */
import { normalize } from '../lib/check.ts';
import { cast } from './cast.ts';
import { findModels } from './find.ts';
import { wellFormed } from './library-make.ts';
import { DOES, MakeZ, PLACES, POSES, FACES, ShotZ, VIEWS, WHOLE, type Library, type Make, type ModelInfo, type Shot } from './script.ts';

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x), str = (x: unknown, n: number) => (typeof x === 'string' ? x.trim().slice(0, n) : ''), arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []), has = <T extends string>(l: readonly T[], x: unknown): x is T => (l as readonly unknown[]).includes(x);
const num = (x: unknown, a: number, b: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : undefined), three = (x: unknown, a: number, b: number) => { const v = arr(x).map((n) => num(n, a, b)); return v.length === 3 && v.every((n) => n !== undefined) ? (v as [number, number, number]) : undefined; };
const clean = <T extends Obj>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** Құрылатын сахнаның қатаң тексеруі: қатесі Claude-қа айтылады. */
export function checkMake(raw: unknown): { make: Make[]; errors: string[] } {
  const make: Make[] = [], errors: string[] = [], seen = new Set<string>(); arr(raw).forEach((x, i) => {
    const r = MakeZ.safeParse(x); if (!r.success) { errors.push(`make[${i}]: ${r.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`); return; } const m = r.data; if (seen.has(m.id)) errors.push(`make: «${m.id}» id-і екі рет берілген`); seen.add(m.id);
    if (m.kind === 'molecule') { if (!wellFormed(m.smiles)) errors.push(`make «${m.id}»: SMILES жазбасы бұзылған`); } else {
      const ids = new Set(m.items.map((t) => t.id)); if (ids.size < m.items.length) errors.push(`make «${m.id}»: item id-і қайталанған`); for (const t of m.items) { if (!cast[t.actor]) errors.push(`make «${m.id}»: «${t.actor}» деген actor жоқ`); for (const v of t.moves ?? []) if (v.to && !ids.has(v.to)) errors.push(`make «${m.id}»: ${t.id} қозғалысындағы to «${v.to}» жоқ`); }
    } make.push(m);
  }); return { make, errors };
}
/** Ұқсас кейіпкерді аты бойынша табу. */
export function actorOf(id: string, name = ''): string {
  if (cast[id]) return id; const k = id.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); if (cast[k]) return k; if (cast[k.replace(/s$/, '')]) return k.replace(/s$/, ''); const part = Object.keys(cast).find((c) => c.length > 3 && (k.includes(c) || (k.length > 4 && c.includes(k)))); if (part) return part;
  const n = normalize(name); return Object.entries(cast).find(([, c]) => { const w = normalize(c.kk).split(' ')[0]; return w.length > 3 && n.includes(w); })?.[0] ?? 'ball';
}
/** Кең тексеру: түзетуге болатынын түзетеді, болмайтынын алып тастайды. */
export function mendMake(raw: unknown): Make[] {
  const out: Make[] = []; for (const x of arr(raw).slice(0, 4)) {
    if (!isObj(x)) continue; const id = str(x.id, 60) || `m${out.length + 1}`, name = str(x.name, 80) || 'Сахна'; if (typeof x.smiles === 'string' || x.kind === 'molecule') { const smiles = str(x.smiles, 400); if (smiles && wellFormed(smiles)) out.push({ id, kind: 'molecule', name, smiles }); continue; }
    const items = arr(x.items).filter(isObj).slice(0, 14), taken = new Set<string>(), list = items.map((t, i) => { let q = str(t.id, 60) || `i${i + 1}`; while (taken.has(q)) q += '_'; taken.add(q); return { t, q }; }), steps = [...new Set(items.flatMap((t) => arr(t.moves).filter(isObj).map((v) => num(v.step, 1, 99) ?? 1)))].sort((a, b) => a - b), step = (v: unknown) => Math.min(12, steps.indexOf(num(v, 1, 99) ?? 1) + 1);
    const color = (c: unknown) => { const s = str(c, 9).replace('#', ''); return /^[0-9a-fA-F]{6}$/.test(s) ? s : undefined; };
    const made = MakeZ.safeParse({ id, kind: 'stage', name, place: has(PLACES, x.place) ? x.place : 'tissue', items: list.map(({ t, q }) => clean({ id: q, actor: actorOf(str(t.actor, 60), str(t.name, 60)), name: str(t.name, 60) || cast[actorOf(str(t.actor, 60))].kk, n: num(t.n, 1, 40) && Math.round(num(t.n, 1, 40)!), at: three(t.at, -8, 8), size: num(t.size, .15, 5), color: color(t.color), form: has(['cluster', 'row', 'ring', 'grid'] as const, t.form) ? t.form : undefined, tilt: three(t.tilt, -7, 7), moves: arr(t.moves).filter(isObj).filter((v) => has(DOES, v.do)).slice(0, 12).map((v) => clean({ step: step(v.step), do: v.do, to: taken.has(str(v.to, 60)) && str(v.to, 60) !== q ? str(v.to, 60) : undefined, by: three(v.by ?? v.to, -8, 8) })) })) }); if (made.success) out.push(made.data);
  } return out;
}
/** Бөлікті id-і не аты бойынша табу. */
function partOf(m: ModelInfo, v: unknown): string | null { const s = str(v, 60); if (!s) return null; if (m.parts.some((p) => p.id === s)) return s; const n = normalize(s.replace(/_/g, ' ')); return m.parts.find((p) => p.id.toLowerCase() === s.toLowerCase() || normalize(p.name) === n || (p.latin && normalize(p.latin) === n))?.id ?? null; }

/** Бір кадрды түзету. ids – осы жауапқа құрылған сахналардың тұрақты id-лері. Мәтіні жоқ кадр алынбайды. */
export function mendShot(raw: unknown, lib: Library, cur: string | null, ids: Map<string, string>, hint: string): { shot: Shot; model: string } | null {
  if (!isObj(raw)) return null; const say = typeof raw.say === 'string' ? raw.say.replace(/\s+/g, ' ').trim() : ''; if (!say) return null; const scene = isObj(raw.scene) ? raw.scene : typeof raw.scene === 'string' ? { model: raw.scene } : null, asked = scene ? str(scene.model, 60) : '';
  const near = (q: string) => findModels(q, lib, 1)[0]?.model.id; let id: string | null = asked ? ids.get(asked) ?? (lib.models.some((m) => m.id === asked) ? asked : null) : cur; if (!id && asked) id = near(asked.replace(/_/g, ' ')) ?? cur; id ??= [...ids.values()][0] ?? near(`${hint} ${say}`) ?? 'tooth_section';
  const m = lib.models.find((x) => x.id === id) ?? lib.models[0], list = (v: unknown) => { const l = [...new Set(arr(v).map((p) => partOf(m, p)).filter((p): p is string => !!p))].slice(0, 12); return l.length ? l : undefined; }, cam = isObj(raw.camera) ? raw.camera : null, act = isObj(raw.action) ? raw.action : typeof raw.action === 'string' ? { clip: raw.action } : null, t = isObj(raw.teacher) ? raw.teacher : {}, cut = isObj(raw.cut) ? raw.cut : null, clip = act && m.clips.find((c) => c.id === act.clip || c.id === `step${String(act.clip).replace(/\D+/g, '')}`)?.id;
  const marks = arr(raw.highlight).map((h) => (typeof h === 'string' ? { part: h, label: '' } : h)).filter(isObj).flatMap((h) => { const p = partOf(m, h.part); return p ? [{ part: p, label: str(h.label, 60) || m.parts.find((x) => x.id === p)!.name }] : []; }).slice(0, 4), fresh = m.id !== cur, target = cam ? (cam.target === WHOLE ? WHOLE : partOf(m, cam.target) ?? WHOLE) : null;
  // барлығын жасырып тастаған кадр бос көрінеді: ондай hide алынбайды
  let hide = list(raw.hide); if (hide && hide.length >= m.parts.filter((p) => !p.off).length) hide = undefined;
  const fin = ShotZ.safeParse(clean({ say: say.length > 420 ? `${say.slice(0, Math.max(200, say.lastIndexOf('.', 419) + 1 || 418)).trim()}` : say, board: arr(raw.board).map((b) => str(b, 80)).filter(Boolean).slice(0, 3), scene: fresh ? { model: m.id, enter: scene && has(['fade', 'slide', 'zoom_into'] as const, scene.enter) ? scene.enter : 'fade' } : undefined, show: list(raw.show), hide, ghost: list(raw.ghost), highlight: marks.length ? marks : undefined, camera: target ? { target, view: has(VIEWS, cam!.view) ? cam!.view : target === WHOLE ? 'front' : 'close', move: has(['cut', 'fly', 'orbit'] as const, cam!.move) ? cam!.move : 'fly' } : fresh ? { target: WHOLE, view: 'front', move: 'fly' } : undefined, action: clip ? clean({ clip, speed: num(act!.speed, .25, 3), loop: typeof act!.loop === 'boolean' ? act!.loop : undefined }) : undefined, cut: cut && has(['x', 'y', 'z'] as const, cut.axis) && num(cut.at, 0, 1) !== undefined ? { axis: cut.axis, at: num(cut.at, 0, 1) } : undefined, teacher: { pose: has(POSES, t.pose) ? t.pose : marks.length ? 'point' : 'talk', face: has(FACES, t.face) ? t.face : 'calm' } }));
  if (!fin.success) return null; if (!fin.data.board?.length) delete fin.data.board; return { shot: fin.data, model: m.id };
}
