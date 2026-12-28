/** Сахна сценарийі: Claude (немесе жазылған үлгі) қайтаратын кадрлардың пішіні. Сервер де, браузер де осыны қолданады. */
import { z } from 'zod';

const id = z.string().min(1).max(60), ids = z.array(id).max(12);
export const VIEWS = ['front', 'side', 'top', 'bottom', 'inside', 'close'] as const;
export const POSES = ['talk', 'point', 'hold_model', 'think', 'praise', 'slam'] as const;
export const FACES = ['calm', 'happy', 'angry', 'surprised'] as const;
export const ShotZ = z.object({
  say: z.string().trim().min(1).max(420),
  board: z.array(z.string().max(80)).max(3).optional(),
  scene: z.object({ model: id, enter: z.enum(['fade', 'slide', 'zoom_into']).optional() }).optional(),
  show: ids.optional(), hide: ids.optional(), ghost: ids.optional(),
  highlight: z.array(z.object({ part: id, label: z.string().max(60) })).max(4).optional(),
  camera: z.object({ target: id, view: z.enum(VIEWS), move: z.enum(['cut', 'fly', 'orbit']) }).optional(),
  action: z.object({ clip: id, speed: z.number().min(.25).max(3).optional(), loop: z.boolean().optional() }).optional(),
  cut: z.object({ axis: z.enum(['x', 'y', 'z']), at: z.number().min(0).max(1) }).optional(),
  teacher: z.object({ pose: z.enum(POSES), face: z.enum(FACES) }),
});
export const SURE = z.enum(['high', 'medium', 'low']);
export const CheckZ = z.object({ question: z.string().min(1).max(300), answer: z.string().min(1).max(400), part: id.optional() });
/** Сұраққа арнап құрылатын сахна: молекула (SMILES) не дайын кейіпкерлерден жиналған үдеріс. */
export const DOES = ['appear', 'enter', 'emerge', 'to', 'bind', 'engulf', 'split', 'burst', 'vanish', 'leave', 'spread', 'gather', 'grow', 'shrink', 'spin', 'shake', 'pulse', 'flow', 'glow'] as const;
export const PLACES = ['tissue', 'blood', 'mouth', 'bone', 'cell', 'lab', 'dark'] as const;
const num = z.number().min(-8).max(8), three = z.tuple([num, num, num]);
export const MoveZ = z.object({ step: z.number().int().min(1).max(12), do: z.enum(DOES), to: id.optional(), by: three.optional() });
export const ItemZ = z.object({ id, actor: id, name: z.string().trim().min(1).max(60), n: z.number().int().min(1).max(40).optional(), at: three.optional(), size: z.number().min(.15).max(5).optional(), color: z.string().regex(/^#?[0-9a-fA-F]{6}$/).optional(), form: z.enum(['cluster', 'row', 'ring', 'grid']).optional(), tilt: z.tuple([z.number(), z.number(), z.number()]).optional(), moves: z.array(MoveZ).max(12).optional() });
export const MakeZ = z.discriminatedUnion('kind', [z.object({ id, kind: z.literal('molecule'), name: z.string().trim().min(1).max(80), smiles: z.string().trim().min(1).max(400) }), z.object({ id, kind: z.literal('stage'), name: z.string().trim().min(1).max(80), place: z.enum(PLACES).optional(), items: z.array(ItemZ).min(1).max(14) })]);
export type Make = z.infer<typeof MakeZ>;
export type StageItem = z.infer<typeof ItemZ>;
export type Build = { kind: 'anat'; home?: [number, number, number]; ghost?: string[] } | { kind: 'protein'; pdb: string; colors: Record<string, string>; ion?: string } | { kind: 'molecule'; smiles: string } | { kind: 'stage'; place?: (typeof PLACES)[number]; items: StageItem[]; steps?: string[] };
export const AnswerZ = z.object({ title: z.string().min(1).max(120), make: z.array(MakeZ).max(4).optional(), shots: z.array(ShotZ).min(1).max(16), check: CheckZ.optional(), sure: SURE });
export type Shot = z.infer<typeof ShotZ>;
export type Answer = z.infer<typeof AnswerZ>;

export interface PartInfo { id: string; name: string; latin: string; about: string; off?: boolean }
export interface ClipInfo { id: string; name: string; about: string; seconds: number; loop?: boolean }
export interface ModelInfo { id: string; names: { kk: string; ru: string; la: string; en: string }; synonyms: string[]; about: string; size: string; accuracy: string; parts: PartInfo[]; clips: ClipInfo[]; notes: string[]; source: string; licence: string; /** Сахна қалай құрылады. Жоқ болса, sets.ts ішіндегі дайын класс. */ build?: Build }
export interface Library { version: number; models: ModelInfo[] }
/** Камера нысанасы: бүкіл модель. */
export const WHOLE = 'whole';

/** Кадрдағы id-лердің бәрі каталогта бар ма. current – осыған дейін сахнада тұрған модель. */
export function checkShot(shot: Shot, lib: Library, current: string | null): { model: string | null; errors: string[] } {
  const model = shot.scene?.model ?? current, errors: string[] = [], m = lib.models.find((x) => x.id === model);
  if (!model) errors.push('бірінші кадрда scene.model болуы керек'); else if (!m) errors.push(`model «${model}» каталогта жоқ. Барлары: ${lib.models.map((x) => x.id).join(', ')}`);
  if (m) {
    const parts = new Set(m.parts.map((p) => p.id)), bad = (list: string[] | undefined, where: string) => { for (const p of list ?? []) if (!parts.has(p)) errors.push(`${where}: «${p}» бөлігі ${m.id} ішінде жоқ. Барлары: ${[...parts].join(', ')}`); };
    bad(shot.show, 'show'); bad(shot.hide, 'hide'); bad(shot.ghost, 'ghost'); bad(shot.highlight?.map((h) => h.part), 'highlight'); if (shot.camera && shot.camera.target !== WHOLE) bad([shot.camera.target], 'camera.target');
    if (shot.action && !m.clips.some((c) => c.id === shot.action!.clip)) errors.push(`action.clip «${shot.action.clip}» ${m.id} ішінде жоқ. Барлары: ${m.clips.map((c) => c.id).join(', ') || 'анимация жоқ'}`);
  }
  return { model: m ? m.id : current, errors };
}
/** Тұтас жауапты тексеру: үлгі мен сақталған жауапқа. */
export function checkAnswer(a: Answer, lib: Library): string[] {
  let cur: string | null = null; const out: string[] = []; a.shots.forEach((s, i) => { const r = checkShot(s, lib, cur); cur = r.model; out.push(...r.errors.map((e) => `${i + 1}-кадр: ${e}`)); }); return out;
}

/** Ағынмен келе жатқан JSON ішінен толық біткен кадрларды бір-бірлеп бөліп алады. */
export class ShotReader {
  private text = ''; private pos = 0; private start = -1; private depth = 0; private str = false; private esc = false; private inShots = false; private over = false;
  push(chunk: string): string[] {
    this.text += chunk; const out: string[] = [];
    if (!this.inShots) { const m = /"shots"\s*:\s*\[/.exec(this.text); if (!m) return out; this.inShots = true; this.pos = m.index + m[0].length; }
    for (; this.pos < this.text.length && !this.over; this.pos++) {
      const c = this.text[this.pos];
      if (this.str) { if (this.esc) this.esc = false; else if (c === '\\') this.esc = true; else if (c === '"') this.str = false; continue; }
      if (c === '"') this.str = true;
      else if (c === '{' || c === '[') { if (this.depth++ === 0) this.start = this.pos; }
      else if (c === '}' || c === ']') { if (this.depth === 0) { this.over = true; break; } if (--this.depth === 0) { out.push(this.text.slice(this.start, this.pos + 1)); this.start = -1; } }
    }
    return out;
  }
  /** Кадрлардан бұрынғы бөлік тұтас: make осында келеді. Кадрлар басталмайынша null. */
  before(): Record<string, unknown> | null { const m = /"shots"\s*:\s*\[/.exec(this.text); if (!m) return null; const i = this.text.indexOf('{'); try { return JSON.parse(`${this.text.slice(i, m.index).replace(/,\s*$/, '')}}`) as Record<string, unknown>; } catch { return {}; } }
  /** Кадрлардан бұрын келетін өріс (title, sure): толық жазылып біткенде ғана. */
  head(key: 'title' | 'sure'): string | null { const m = new RegExp(`"${key}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(this.text.slice(0, this.inShots ? this.pos : undefined)); if (!m) return null; try { return JSON.parse(m[1]) as string; } catch { return null; } }
  get raw() { return this.text; }
}

/** Claude-қа берілетін JSON Schema. Реті маңызды: атауы мен сенімділігі кадрлардан бұрын келеді. */
export function answerSchema() {
  const s = { type: 'string' }, list = { type: 'array', items: s }, obj = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, properties, required }), en = (v: readonly string[]) => ({ type: 'string', enum: [...v] });
  const shot = obj({
    say: s, scene: obj({ model: s, enter: en(['fade', 'slide', 'zoom_into']) }, ['model']), camera: obj({ target: s, view: en(VIEWS), move: en(['cut', 'fly', 'orbit']) }), action: obj({ clip: s, speed: { type: 'number' }, loop: { type: 'boolean' } }, ['clip']),
    highlight: { type: 'array', items: obj({ part: s, label: s }) }, show: list, hide: list, ghost: list, cut: obj({ axis: en(['x', 'y', 'z']), at: { type: 'number' } }), board: list, teacher: obj({ pose: en(POSES), face: en(FACES) }),
  }, ['say', 'teacher']);
  const n = { type: 'number' }, xyz = { type: 'array', items: n }, move = obj({ step: { type: 'integer' }, do: en(DOES), to: s, by: xyz }, ['step', 'do']), item = obj({ id: s, actor: s, name: s, n: { type: 'integer' }, at: xyz, size: n, color: s, form: en(['cluster', 'row', 'ring', 'grid']), moves: { type: 'array', items: move } }, ['id', 'actor', 'name', 'at', 'size', 'moves']);
  const make = { type: 'array', items: { anyOf: [obj({ id: s, kind: en(['molecule']), name: s, smiles: s }), obj({ id: s, kind: en(['stage']), name: s, place: en(PLACES), items: { type: 'array', items: item } }, ['id', 'kind', 'name', 'items'])] } };
  return obj({ title: s, sure: en(['high', 'medium', 'low']), make, shots: { type: 'array', items: shot, minItems: 1 }, check: obj({ question: s, answer: s, part: s }, ['question', 'answer']) }, ['title', 'sure', 'shots']) as Record<string, unknown>;
}
