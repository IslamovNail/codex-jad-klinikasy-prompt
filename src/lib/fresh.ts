/** Сессия сайын жаңа сұрақ: көрілгені ең соңына ысырылады. Нәтиже дерегіне тимейді, бөлек сақталады. */
import { shuffle } from './srs.ts';
const KEY = 'jad-seen', MAX = 3000;
export interface Seen { n: number; at: Record<string, number> }
export const load = (): Seen => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '') as Seen; if (Number.isFinite(x.n) && x.at && typeof x.at === 'object') return x; } catch { /* бос не бұзылған */ } return { n: 0, at: {} }; };
/** Араластырып, сосын көрілмегенін алдыға, ең бұрын көрілгенін содан кейін қояды. */
export const freshFirst = <T>(list: readonly T[], id: (x: T) => string, seen: Seen = load(), rnd = Math.random): T[] => shuffle(list, rnd).sort((a, b) => (seen.at[id(a)] ?? 0) - (seen.at[id(b)] ?? 0));
export function markSeen(ids: string[]) {
  const s = load(); s.n++; for (const i of ids) s.at[i] = s.n;
  const all = Object.entries(s.at); if (all.length > MAX) s.at = Object.fromEntries(all.sort((a, b) => b[1] - a[1]).slice(0, MAX));
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* жеке терезе */ }
}
/** Біреуін алып, бірден белгілейді. */
export function drawOne<T>(list: readonly T[], id: (x: T) => string): T { const x = freshFirst(list, id)[0]; markSeen([id(x)]); return x; }
