/** Барлық 3D модельдің тізімі: дайындары файлдан, жауапқа арнап құрылғандары осында қосылады. */
import manifest from '../../library/manifest.json' with { type: 'json' };
import organs from '../../library/organs.json' with { type: 'json' };
import proteins from '../../library/proteins.json' with { type: 'json' };
import { infoOf } from './library-make.ts';
import { molecules } from './molecules.ts';
import { processes } from './processes.ts';
import type { Answer, Library, Make, ModelInfo } from './script.ts';

const base = manifest as unknown as Library;
export const library: Library = { version: base.version, models: [...base.models, ...(organs as unknown as ModelInfo[]), ...(proteins as unknown as ModelInfo[]), ...processes, ...molecules] };
/** Құрылған сахналардың саны шектеулі: ескісі тізімнен шығады, сақталған жауап ашылса, қайта қосылады. */
const MADE = 'x-', KEEP = 60;
const hash = (s: string) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 31) ^ s.charCodeAt(i); } return ((a >>> 0) * 4096 + ((b >>> 0) & 4095)).toString(36); };
export const isMade = (id: string) => id.startsWith(MADE);
/** Құрылған сахнаны тізімге қосып, кадрларға түсетін тұрақты id береді. */
export function addMade(list: Make[]): { make: Make[]; ids: Map<string, string> } {
  const ids = new Map<string, string>(), make = list.map((m) => { const id = m.id.startsWith(MADE) ? m.id : MADE + hash(JSON.stringify(m)); ids.set(m.id, id); const q = { ...m, id }; if (!library.models.some((x) => x.id === id)) library.models.push(infoOf(q)); return q; });
  const extra = library.models.filter((x) => isMade(x.id)); for (const x of extra.slice(0, Math.max(0, extra.length - KEEP))) library.models.splice(library.models.indexOf(x), 1); return { make, ids };
}
/** Сақталған не жаңа жауапты ойнатуға дайындау. */
export function adopt(a: Answer): Answer { if (!a.make?.length) return a; const { make, ids } = addMade(a.make); return { ...a, make, shots: a.shots.map((s) => (s.scene && ids.has(s.scene.model) ? { ...s, scene: { ...s.scene, model: ids.get(s.scene.model)! } } : s)) }; }
