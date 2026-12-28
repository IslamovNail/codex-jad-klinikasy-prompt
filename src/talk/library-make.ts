/** Молекула не үдеріс сипаттамасынан кітапхана жазбасын жасау. */
import { cast, GROUP_INFO } from './cast.ts';
import type { Make, ModelInfo } from './script.ts';

export function infoOf(m: Make): ModelInfo {
  const names = { kk: m.name, ru: '', la: '', en: '' }; if (m.kind === 'molecule') return { id: m.id, names, synonyms: [], about: `${m.name} молекуласы.`, size: '', accuracy: 'есептелген: атомдардың орны химиялық формуладан есептеліп шықты', parts: Object.entries(GROUP_INFO).map(([id, g]) => ({ id, ...g })), clips: [{ id: 'build', name: 'Атомдар жиналады', about: 'атомдар ұшып келіп, байланысады', seconds: 3.6 }, { id: 'vibrate', name: 'Жылулық тербеліс', about: 'атомдар дірілдейді', seconds: 4, loop: true }], notes: [], source: m.smiles, licence: '', build: { kind: 'molecule', smiles: m.smiles } };
  const n = Math.max(1, ...m.items.flatMap((i) => (i.moves ?? []).map((x) => x.step))); return { id: m.id, names, synonyms: [], about: `${m.name}.`, size: '', accuracy: 'сызба: дайын пішіндерден жиналған, өлшемдері шартты', parts: m.items.map((i) => ({ id: i.id, name: i.name, latin: '', about: `Бұл ${i.name.toLowerCase()}. Мұнда ол шартты пішінмен көрсетілген: ${cast[i.actor]?.about ?? 'қарапайым белгі'}.` })), clips: [...Array.from({ length: n }, (_, k) => ({ id: `step${k + 1}`, name: `${k + 1}-қадам`, about: 'үдерістің кезегі', seconds: 3 })), { id: 'play', name: 'Бәрі ретімен', about: 'барлық қадам', seconds: n * 3.7 }], notes: [], source: '', licence: '', build: { kind: 'stage', place: m.place, items: m.items } };
}
/** SMILES жазбасы бүлінбеген бе: жақшалар мен сақина нөмірлері жұп болуы керек. */
export function wellFormed(s: string): boolean {
  if (!/^[A-Za-z0-9@+\-[\]()=#$:/\\.%*]+$/.test(s)) return false; let d = 0; for (const c of s.replace(/\[[^\][]*\]/g, 'C')) { if (c === '[' || c === ']') return false; if (c === '(') d++; if (c === ')' && --d < 0) return false; } if (d) return false;
  const ring = new Map<string, number>(); for (const m of s.replace(/\[[^\][]*\]/g, 'C').matchAll(/%\d\d|\d/g)) ring.set(m[0], (ring.get(m[0]) ?? 0) + 1); return [...ring.values()].every((n) => n % 2 === 0);
}
